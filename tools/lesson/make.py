"""Story TOPIK 매일 수업 제작 도구 (2026-12-10)

원고(JSON) → 문장별 음성 + 낱말 시각 → 챕터 mp3 + 판서 타임라인 → '하루 묶음' JSON
만든 묶음 JSON과 mp3를 관리 화면 [📘 수업] → [수업 올리기]에 함께 올리면 '검수 전'으로 들어가고,
원장이 [미리보기]로 확인한 뒤 [✔ 승인]하면 그날 19:00 KST에 자동으로 올라간다.

쓰는 법
  python tools/lesson/make.py 새주간 2026-12-14          # 그 주 월~금 원고 틀 5개 만들기
  python tools/lesson/make.py 검사 <원고.json|폴더>        # 원고만 검사 (음성 안 만듦)
  python tools/lesson/make.py 만들기 <원고.json|폴더>      # 음성·타임라인·묶음 만들기
      --음성 sapi   (기본) Windows 한국어 음성 — 내 컴퓨터에서 들어 보기용. **관리 화면에 올릴 수 없음**
      --음성 azure  운영용. 목소리는 voice.json 한 곳에서만 정함(매일 같은 선생님).
                    환경변수 AZURE_SPEECH_KEY, AZURE_SPEECH_REGION 필요 (pip install azure-cognitiveservices-speech)
  python tools/lesson/make.py 목소리샘플                  # 후보 목소리로 같은 문단을 만들어 비교 (azure)

문장(sentences)에 쓸 수 있는 칸 (2026-12-11)
  say    자막에 보이는 한국어 (말하는 글)
  read   (선택) 실제로 읽을 글 — 판서 기호를 소리 나는 대로. 예: say "-(으)니까" → read "으니까"
  who    (선택) T 강사(기본) · M 남자 · F 여자 — 듣기 장면만 M/F
  slow   (선택) true 면 천천히 (예문)
  pause  (선택) 이 문장 뒤 쉼(초). 기본 0.7 · 질문 던진 뒤 2~3초 = 학생이 생각할 시간
문제(questions)에 script 를 넣으면 듣기 음성(q1.mp3 …)을 만든다: [{"who":"M","say":"…"}, {"who":"F","say":"…"}]

판서 규칙 (원고에는 '내용'만 쓰고, 시각은 음성 낱말 시각으로 계산)
  - 문장이 시작되면 그 문장의 판서 줄(board)을 0.35초 간격으로 쓴다 — 칠판은 챕터 안에서 계속 쌓인다
  - 표시(marks)는 그 낱말을 '말하는 순간'에 그린다. 레이저는 0.25초 먼저 대상으로 간다
  - 챕터가 바뀌면 칠판을 지운다
  - quiz 가 있는 문장은 끝에서 멈추고 학생 답을 기다린다
"""
from __future__ import annotations

import datetime as dt
import json
import os
import shutil
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")

GAP = 0.7    # 문장 사이 쉼(초)
LEAD = 0.3   # 챕터 시작 전 쉼(초)
OUT_ROOT = Path.home() / "OneDrive" / "Desktop" / "GIEC" / "STORY CONSULTING" / "스토리토픽수업"
KINDS = {"grammar": "문법", "listening": "듣기", "particles": "조사·어휘", "reading": "읽기", "writing": "쓰기", "test": "주간 평가", "live": "한국인 강사 문제풀이"}
KIND_BY_DAY = {0: "grammar", 1: "listening", 2: "particles", 3: "reading", 4: "writing", 5: "test"}  # 월=0
MARKS = {"circle", "underline", "highlight", "strike"}
VOICE = json.loads((Path(__file__).with_name("voice.json")).read_text(encoding="utf-8"))
WHO = {"T", "M", "F"}

# AI 티 나는 말투 (경고만 — 강의는 '말하는 글'이어야 함). 대표가 보면서 늘려 감
AI_PHRASES = ["중요한 포인트", "핵심 포인트", "정리해 보면", "정리하자면", "결론적으로", "다양한", "효과적으로", "살펴보겠습니다",
              "알아보겠습니다", "알아볼까요", "것이 중요합니다", "것이 중요해요", "자, 그럼", "자 그럼", "그렇다면", "또한,", "따라서",
              "이처럼", "뿐만 아니라", "에 대해 알아", "꼭 기억하세요", "기억해 두세요"]
STYLES = {"title", "line", "rule", "wrong", "right"}


class 원고오류(Exception):
    pass


# ───────── 원고 검사 ─────────
def check(src: dict, name: str) -> list[str]:
    """고쳐야 할 것 목록 (빈 목록 = 통과). 경고는 '⚠️'로 시작."""
    errs: list[str] = []
    e = errs.append
    date = src.get("publish_date", "")
    try:
        d = dt.date.fromisoformat(date)
    except ValueError:
        e("publish_date 가 YYYY-MM-DD 형식이 아니에요")
        d = None
    kind = src.get("kind") or (KIND_BY_DAY.get(d.weekday()) if d else None)
    if kind not in KINDS:
        e(f"kind 는 {', '.join(KINDS)} 중 하나")
    if not src.get("title_ko"):
        e("title_ko(강의 제목)가 비었어요")
    if not src.get("title_uz"):
        e("⚠️ title_uz(우즈벡어 제목)가 비었어요")

    chapters = src.get("chapters") or []
    if kind not in ("test", "live") and not chapters:
        e("chapters(강의)가 없어요")
    for ci, ch in enumerate(chapters, 1):
        where = f"챕터 {ci}"
        if not (ch.get("title") or {}).get("ko"):
            e(f"{where}: title.ko 가 비었어요")
        if not (ch.get("title") or {}).get("uz"):
            e(f"⚠️ {where}: title.uz 가 비었어요")
        board: list[str] = []  # 이 챕터 칠판에 쓴 글
        ids: set[str] = set()
        for si, s in enumerate(ch.get("sentences") or [], 1):
            w = f"{where} 문장 {si}"
            say = s.get("say", "")
            if not say:
                e(f"{w}: say(읽을 한국어)가 비었어요")
                continue
            if not s.get("uz"):
                e(f"⚠️ {w}: uz(우즈벡어 설명)가 비었어요")
            for line in s.get("board") or []:
                if not line.get("id") or not line.get("text"):
                    e(f"{w}: board 줄에는 id 와 text 가 필요해요")
                    continue
                if line["id"] in ids:
                    e(f"{w}: board id '{line['id']}' 가 챕터 안에서 겹쳐요")
                ids.add(line["id"])
                if line.get("style", "line") not in STYLES:
                    e(f"{w}: style 은 {', '.join(sorted(STYLES))} 중 하나")
                board.append(line["text"])
            pos = 0
            for m in s.get("marks") or []:
                if m.get("type") not in MARKS:
                    e(f"{w}: 표시 type 은 {', '.join(sorted(MARKS))} 중 하나")
                word = m.get("word", "")
                i = say.find(word, pos)
                if not word or i < 0:
                    e(f"{w}: 표시 word '{word}' 가 읽는 문장에 (순서대로) 없어요")
                else:
                    pos = i + len(word)
                if not any(m.get("target", "\0") in b for b in board):
                    e(f"{w}: 표시 target '{m.get('target')}' 가 칠판에 아직 없어요")
            q = s.get("quiz")
            if q is not None:
                if not isinstance(q.get("choices"), list) or len(q["choices"]) < 2 or not isinstance(q.get("answer"), int) or not 0 <= q["answer"] < len(q["choices"]):
                    e(f"{w}: quiz 는 choices(2개 이상)와 answer(0부터 번호)가 필요해요")
                if not q.get("q"):
                    e(f"⚠️ {w}: quiz 에 q(문제 문장)가 없어요")

    qs = src.get("questions") or []
    need_q = 20 if kind == "test" else 0 if kind == "live" else 10
    if need_q and len(qs) != need_q:
        e(f"{'⚠️ ' if qs else ''}문제가 {len(qs)}개예요 (기준 {need_q}개)")
    for qi, q in enumerate(qs, 1):
        ch = q.get("choices")
        if not q.get("q") or not isinstance(ch, list) or len(ch) < 2 or not isinstance(q.get("answer"), int) or not 0 <= q["answer"] < len(ch):
            e(f"문제 {qi}: q, choices, answer(0부터 번호)를 확인해 주세요")
        if len(set(ch or [])) != len(ch or []):
            e(f"문제 {qi}: 보기가 겹쳐요")
        if not q.get("why_uz"):
            e(f"⚠️ 문제 {qi}: why_uz(우즈벡어 해설)가 없어요")
    ws = src.get("words") or []
    if kind not in ("test", "live") and len(ws) != 5:
        e(f"⚠️ 단어가 {len(ws)}개예요 (기준 5개)")
    for wi, w in enumerate(ws, 1):
        if not w.get("ko") or not w.get("uz"):
            e(f"단어 {wi}: ko 와 uz 가 필요해요")

    # ── 품질 검사 (2026-12-11) ──
    if not src.get("sources"):
        e("⚠️ sources(근거 자료 메모 — 확인한 사전·교육과정 이름)가 비었어요")
    for qi, q in enumerate(qs, 1):
        if not q.get("why_ko"):
            e(f"⚠️ 문제 {qi}: why_ko(한국어 해설 — 왜 다른 답이 틀렸는지)가 없어요")
        for li, ln in enumerate(q.get("script") or [], 1):
            if ln.get("who", "T") not in WHO or not ln.get("say"):
                e(f"문제 {qi} 대본 {li}: who(M/F/T)와 say 가 필요해요")
    if kind == "listening" and qs and not any(q.get("script") for q in qs):
        e("⚠️ 듣기 날인데 script(듣기 대본)가 있는 문제가 없어요")
    answers = [q.get("answer") for q in qs if isinstance(q.get("answer"), int)]
    if len(answers) >= 8 and max(answers.count(a) for a in set(answers)) > len(answers) * 0.5:
        e("⚠️ 정답 번호가 한쪽에 몰려 있어요 (정답 위치를 섞어 주세요)")
    # 강의 속 문제는 사전 문제와 '같은 유형, 다른 문장'
    pre = {(q.get("q") or "").strip() for q in qs}
    for ci, ch in enumerate(chapters, 1):
        for si, s in enumerate(ch.get("sentences") or [], 1):
            q = s.get("quiz")
            if q and (q.get("q") or "").strip() in pre:
                e(f"챕터 {ci} 문장 {si}: 강의 속 문제가 사전 문제와 똑같아요 (같은 유형, 다른 문장으로)")
            if s.get("who", "T") not in WHO:
                e(f"챕터 {ci} 문장 {si}: who 는 T·M·F 중 하나")
    errs.extend(style_warnings(src))
    if VOICE["cast"]["M"]["name"] == VOICE["teacher"]["name"] or VOICE["cast"]["F"]["name"] == VOICE["teacher"]["name"]:
        e("voice.json: 듣기 배역(M/F) 목소리가 강사와 같아요")
    return errs


def style_warnings(src: dict) -> list[str]:
    """강의 말투 검사 — AI 티 나는 표현·너무 긴 문장·딱딱한 끝맺음·첫인사/끝인사"""
    out: list[str] = []
    says = [(ci, si, s.get("say", "")) for ci, ch in enumerate(src.get("chapters") or [], 1)
            for si, s in enumerate(ch.get("sentences") or [], 1) if s.get("who", "T") == "T"]
    for ci, si, t in says:
        hit = [p for p in AI_PHRASES if p in t]
        if hit:
            out.append(f"⚠️ 말투: 챕터 {ci} 문장 {si} — AI 티 나는 표현 {', '.join(hit)}")
        if len(t) > 70:
            out.append(f"⚠️ 말투: 챕터 {ci} 문장 {si} — {len(t)}자. 말로 하기엔 길어요(두 문장으로)")
    if says:
        formal = sum(1 for _, _, t in says if t.rstrip(" .?!").endswith(("습니다", "ㅂ니다", "입니다")))
        if formal > len(says) * 0.3:
            out.append(f"⚠️ 말투: '-습니다' 끝맺음이 {formal}/{len(says)}문장. 강의는 '-요' 말투가 기본이에요")
        ends = [t.rstrip(" .?!")[-3:] for _, _, t in says]
        for k in range(len(ends) - 3):
            if len(set(ends[k:k + 4])) == 1:
                out.append(f"⚠️ 말투: 같은 끝맺음 '{ends[k]}'가 4번 연속이에요")
                break
        asks = sum(1 for _, _, t in says if t.rstrip().endswith("볼까요?"))
        if asks > 3:
            out.append(f"⚠️ 말투: '-볼까요?'가 {asks}번 — 3번 이하로")
        p = VOICE["persona"]
        if not says[0][2].startswith(p["open"]):
            out.append(f"⚠️ 첫 문장이 고정 첫인사 '{p['open']}'로 시작하지 않아요")
        if p["close"] not in says[-1][2]:
            out.append(f"⚠️ 마지막 문장에 고정 끝인사 '{p['close']}'가 없어요")
    return out


# ───────── 음성: Windows SAPI (시험용) ─────────
SAPI_PS = r"""
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$job = Get-Content -Raw -Encoding UTF8 $args[0] | ConvertFrom-Json
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$v = $synth.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -eq 'ko-KR' } | Select-Object -First 1
if (-not $v) { throw 'Windows 한국어 음성이 없어요 (설정 → 시간 및 언어 → 음성에서 한국어 추가)' }
$synth.SelectVoice($v.VoiceInfo.Name)
$synth.Rate = -1
$script:words = New-Object System.Collections.ArrayList
$synth.add_SpeakProgress({ param($s, $e) [void]$script:words.Add(@{ c = $e.CharacterPosition; n = $e.CharacterCount; t = [math]::Round($e.AudioPosition.TotalSeconds, 3) }) })
$out = @()
foreach ($it in $job) {
  $script:words.Clear()
  $synth.SetOutputToWaveFile($it.wav)
  $synth.Speak($it.say)
  $synth.SetOutputToNull()
  $out += @{ wav = $it.wav; words = @($script:words) }
}
$synth.Dispose()
[System.IO.File]::WriteAllText($args[1], ($out | ConvertTo-Json -Depth 6), (New-Object System.Text.UTF8Encoding($false)))
"""


def tts_sapi(items: list[dict], work: Path) -> list[dict]:
    if any(it.get("who", "T") != "T" for it in items):
        print("   ⚠️ 시험용 음성은 목소리가 하나뿐이라 M/F 배역도 같은 목소리로 나와요")
    ps = work / "sapi.ps1"
    ps.write_text(SAPI_PS, encoding="utf-8-sig")
    job, res = work / "job.json", work / "timing.json"
    job.write_text(json.dumps(items, ensure_ascii=False), encoding="utf-8")
    subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(ps), str(job), str(res)], check=True)
    out = json.loads(res.read_text(encoding="utf-8-sig"))
    if isinstance(out, dict):
        out = [out]
    return [{"wav": o["wav"], "words": [w for w in (o.get("words") or []) if isinstance(w, dict)]} for o in out]


# ───────── 음성: Azure 공식 TTS (운영용) ─────────
def tts_azure(items: list[dict], work: Path) -> list[dict]:
    try:
        import azure.cognitiveservices.speech as speechsdk  # type: ignore
    except ImportError:
        raise 원고오류("Azure 음성을 쓰려면: pip install azure-cognitiveservices-speech")
    key, region = os.environ.get("AZURE_SPEECH_KEY", ""), os.environ.get("AZURE_SPEECH_REGION", "")
    if not key or not region:
        raise 원고오류("환경변수 AZURE_SPEECH_KEY, AZURE_SPEECH_REGION 이 없어요")
    out = []
    for it in items:
        voice, rate = it["voice"], it["rate"]  # voice.json 에서 정한 값만 (환경변수로 바꾸지 않음)
        cfg = speechsdk.SpeechConfig(subscription=key, region=region)
        cfg.set_speech_synthesis_output_format(speechsdk.SpeechSynthesisOutputFormat.Riff24Khz16BitMonoPcm)
        audio = speechsdk.audio.AudioOutputConfig(filename=it["wav"])
        syn = speechsdk.SpeechSynthesizer(speech_config=cfg, audio_config=audio)
        raw: list[tuple[float, str]] = []
        syn.synthesis_word_boundary.connect(lambda ev: raw.append((ev.audio_offset / 10_000_000, ev.text)))
        say = it["say"].replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        ssml = (f'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="ko-KR">'
                f'<voice name="{voice}"><prosody rate="{rate}">{say}</prosody></voice></speak>')
        r = syn.speak_ssml_async(ssml).get()
        if r.reason != speechsdk.ResultReason.SynthesizingAudioCompleted:
            raise 원고오류(f"Azure 음성 실패: {getattr(r, 'cancellation_details', r.reason)}")
        del syn
        # 낱말 → 원고 글자 위치 (앞에서부터 차례로 찾음)
        words, pos = [], 0
        for t, text in raw:
            i = it["say"].find(text, pos)
            if i < 0:
                continue
            words.append({"c": i, "n": len(text), "t": round(t, 3)})
            pos = i + len(text)
        out.append({"wav": it["wav"], "words": words})
    return out


# ───────── 타임라인 ─────────
def wav_info(p: str) -> tuple[float, int]:
    with wave.open(p) as w:
        return w.getnframes() / w.getframerate(), w.getframerate()


def word_time(say: str, words: list[dict], word: str, after: int) -> tuple[float, int]:
    """원고 문장에서 word 가 나오는 위치 → 그 글자를 말하기 시작한 시각(문장 안 초)."""
    idx = say.find(word, after)
    best = next((w for w in words if w["c"] <= idx < w["c"] + max(w["n"], 1) or w["c"] >= idx), words[-1] if words else None)
    if best is None:
        return 0.0, idx + len(word)
    inner = max(0, idx - best["c"])
    nxt = next((x["t"] for x in words if x["c"] > best["c"]), best["t"] + 0.5)
    return round(best["t"] + (nxt - best["t"]) * inner / max(best["n"], 1), 3), idx + len(word)


def build_chapter(ch: dict, timing: list[dict], mp3: Path) -> dict:
    events: list[dict] = [{"t": 0, "type": "clear"}]
    clock, rate = LEAD, 24000
    for s, tm in zip(ch["sentences"], timing):
        dur, rate = wav_info(tm["wav"])
        start = clock
        events.append({"t": round(start, 3), "type": "subtitle", "ko": s["say"], "uz": s.get("uz", ""),
                       "words": [[round(start + w["t"], 3), w["c"], w["n"]] for w in tm["words"]]})
        for li, line in enumerate(s.get("board") or []):
            events.append({"t": round(start + li * 0.35, 3), "type": "write", "id": line["id"], "text": line["text"], "style": line.get("style", "line")})
        cursor = 0
        for m in s.get("marks") or []:
            t, cursor = word_time(s["say"], tm["words"], m["word"], cursor)
            line = m.get("line") or next((e["id"] for e in reversed(events) if e["type"] == "write" and m["target"] in e["text"]), None)
            events.append({"t": round(max(start, start + t - 0.25), 3), "type": "laser", "line": line, "target": m["target"]})
            events.append({"t": round(start + t, 3), "type": m["type"], "line": line, "target": m["target"], "word": m["word"]})
        if s.get("quiz"):
            events.append({"t": round(start + dur + 0.2, 3), "type": "quiz", **s["quiz"]})
        clock = start + dur + pause_of(s)

    # ffmpeg: [쉼] 문장1 [쉼] 문장2 … → mp3 (48kbps 모노 — 5분 챕터 ≈ 1.8MB)
    args = ["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-t", str(LEAD), "-i", f"anullsrc=r={rate}:cl=mono"]
    seq, k = ["[0:a]"], 1
    for j, tm in enumerate(timing):
        args += ["-i", tm["wav"]]
        seq.append(f"[{k}:a]")
        k += 1
        if j < len(timing) - 1:
            args += ["-f", "lavfi", "-t", str(pause_of(ch["sentences"][j])), "-i", f"anullsrc=r={rate}:cl=mono"]
            seq.append(f"[{k}:a]")
            k += 1
    args += ["-filter_complex", "".join(seq) + f"concat=n={len(seq)}:v=0:a=1[o]", "-map", "[o]", "-ac", "1", "-b:a", "48k", str(mp3)]
    subprocess.run(args, check=True)
    events.sort(key=lambda e: e["t"])
    return {"title": ch["title"], "audio": mp3.name, "duration": round(clock - pause_of(ch["sentences"][-1]), 2), "events": events}


def pause_of(s: dict) -> float:
    try:
        return max(0.2, min(5.0, float(s.get("pause", GAP))))
    except (TypeError, ValueError):
        return GAP


def tts_item(wav: str, text: str, who: str = "T", slow: bool = False) -> dict:
    """voice.json 의 목소리로 읽을 항목"""
    v = VOICE["teacher"] if who == "T" else VOICE["cast"][who]
    return {"wav": wav, "say": text, "who": who, "voice": v["name"], "rate": VOICE["slow_rate"] if slow else v.get("rate", "0%")}


def to_say_space(words: list[dict], read: str, say: str) -> list[dict]:
    """read(읽은 글) 기준 낱말 위치를 say(자막) 기준으로 — 다르면 비율로 맞춤"""
    if read == say or not read:
        return words
    k = len(say) / len(read)
    return [{"c": min(len(say) - 1, int(w["c"] * k)), "n": max(1, int(w["n"] * k)), "t": w["t"]} for w in words]


def concat(wavs: list[str], gap: float, mp3: Path) -> float:
    """대본 줄들을 쉼 넣어 이어 붙인 mp3 (듣기 문제용). 길이(초) 돌려줌"""
    rate = wav_info(wavs[0])[1]
    args, seq, k, total = ["ffmpeg", "-y", "-loglevel", "error"], [], 0, 0.0
    for j, w in enumerate(wavs):
        args += ["-i", w]; seq.append(f"[{k}:a]"); k += 1; total += wav_info(w)[0]
        if j < len(wavs) - 1:
            args += ["-f", "lavfi", "-t", str(gap), "-i", f"anullsrc=r={rate}:cl=mono"]; seq.append(f"[{k}:a]"); k += 1; total += gap
    args += ["-filter_complex", "".join(seq) + f"concat=n={len(seq)}:v=0:a=1[o]", "-map", "[o]", "-ac", "1", "-b:a", "48k", str(mp3)]
    subprocess.run(args, check=True)
    return round(total, 2)


def make(path: Path, voice: str, out_root: Path) -> Path:
    src = json.loads(path.read_text(encoding="utf-8"))
    errs = [x for x in check(src, path.name) if not x.startswith("⚠️")]
    if errs:
        raise 원고오류("\n".join(errs))
    date = src["publish_date"]
    kind = src.get("kind") or KIND_BY_DAY[dt.date.fromisoformat(date).weekday()]
    out = out_root / date
    out.mkdir(parents=True, exist_ok=True)
    lesson = None
    tts = tts_azure if voice == "azure" else tts_sapi
    questions = [dict(q) for q in src.get("questions", [])]
    if any(q.get("script") for q in questions):
        work = Path(tempfile.mkdtemp(prefix="storytopik-q-"))
        try:
            for qi, q in enumerate(questions, 1):
                if not q.get("script"):
                    continue
                items = [tts_item(str(work / f"q{qi}_{li}.wav"), ln.get("read") or ln["say"], ln.get("who", "M"))
                         for li, ln in enumerate(q["script"])]
                tts(items, work)
                q["audio"] = f"q{qi}.mp3"
                sec = concat([it["wav"] for it in items], 0.6, out / q["audio"])
                print(f"  듣기 문제 {qi}: {sec:.0f}초")
        finally:
            shutil.rmtree(work, ignore_errors=True)
    if src.get("chapters"):
        work = Path(tempfile.mkdtemp(prefix="storytopik-"))
        try:
            items = [tts_item(str(work / f"c{ci}_s{si}.wav"), s.get("read") or s["say"], s.get("who", "T"), bool(s.get("slow")))
                     for ci, ch in enumerate(src["chapters"]) for si, s in enumerate(ch["sentences"])]
            timing = tts(items, work)
            flat = [s for ch in src["chapters"] for s in ch["sentences"]]
            for tm, s in zip(timing, flat):
                tm["words"] = to_say_space(tm["words"], s.get("read") or s["say"], s["say"])
            lesson = {"id": f"daily-{date}", "title": {"ko": src["title_ko"], "uz": src.get("title_uz", "")},
                      "level": src.get("level", "TOPIK II · 3"), "reviewedBy": "Direktor Choy Yujin", "chapters": []}
            k = 0
            for ci, ch in enumerate(src["chapters"]):
                n = len(ch["sentences"])
                c = build_chapter(ch, timing[k:k + n], out / f"ch{ci + 1}.mp3")
                k += n
                lesson["chapters"].append(c)
                print(f"  챕터 {ci + 1}: {c['duration']:.0f}초 · {(out / c['audio']).stat().st_size // 1024}KB")
        finally:
            shutil.rmtree(work, ignore_errors=True)
    # voice: azure 만 관리 화면에 올라감 (시험용 sapi 는 목소리가 달라서 거절)
    pack = {"publish_date": date, "kind": kind, "title_ko": src["title_ko"], "title_uz": src.get("title_uz"),
            "voice": voice, "voice_name": VOICE["teacher"]["name"] if voice == "azure" else "windows-sapi",
            "lesson": lesson, "questions": questions, "words": src.get("words", []), "sources": src.get("sources", [])}
    pj = out / f"{date}_묶음.json"
    pj.write_text(json.dumps(pack, ensure_ascii=False, indent=1), encoding="utf-8")
    return pj


# ───────── 새 주간 원고 틀 ─────────
def template(date: dt.date) -> dict:
    kind = KIND_BY_DAY[date.weekday()]
    return {
        "publish_date": date.isoformat(), "kind": kind,
        "title_ko": f"({KINDS[kind]}) 제목", "title_uz": "",
        "_안내": "순서: 학생은 문제 10개를 먼저 풀고 강의를 들음 → 강의 속 문제(quiz)는 사전 문제와 같은 유형·다른 문장. say=자막(말하는 글, -요 말투) · read=읽을 글(기호를 소리대로) · uz=우즈벡어 설명(번역 말고 직접, 짧게) · board=칠판 줄 · marks=말하는 순간 표시 · pause=뒤 쉼(질문 뒤 2~3초) · slow=예문 천천히. 챕터 3개 × 약 5분.",
        "sources": [""],
        "chapters": [
            {"title": {"ko": f"챕터 {i}", "uz": ""},
             "sentences": [{"say": VOICE["persona"]["open"] if i == 1 else VOICE["persona"]["close"] if i == 3 else "", "uz": "",
                            "board": [{"id": f"c{i}l1", "text": "", "style": "title" if i == 1 else "line"}], "marks": []}]}
            for i in (1, 2, 3)
        ],
        "questions": [{"q": "", "choices": ["", "", "", ""], "answer": 0, "why_uz": "", "why_ko": "",
                       **({"script": [{"who": "M", "say": ""}, {"who": "F", "say": ""}]} if kind == "listening" else {})} for _ in range(10)],
        "words": [{"ko": "", "uz": "", "ex_ko": "", "ex_uz": ""} for _ in range(5)],
    }


def voice_samples(folder: Path) -> int:
    """후보 목소리로 같은 문단 → 목소리샘플/이름.mp3 (대표가 듣고 고름)"""
    folder.mkdir(parents=True, exist_ok=True)
    work = Path(tempfile.mkdtemp(prefix="storytopik-v-"))
    try:
        for name in VOICE["candidates"]:
            it = {"wav": str(work / f"{name}.wav"), "say": VOICE["sample"], "who": "T", "voice": name, "rate": VOICE["teacher"]["rate"]}
            tts_azure([it], work)
            concat([it["wav"]], 0, folder / f"{name}.mp3")
            print(f"  만듦: {name}.mp3")
    except 원고오류 as ex:
        print(f"❌ {ex}")
        return 1
    finally:
        shutil.rmtree(work, ignore_errors=True)
    print(f"폴더: {folder}\n들어 보고 마음에 드는 이름을 알려 주세요 → voice.json teacher.name 에 넣고 confirmed: true")
    return 0


def files_of(p: Path) -> list[Path]:
    if p.is_dir():
        return sorted(x for x in p.glob("*.json") if not x.name.endswith("_묶음.json"))
    return [p]


def main(argv: list[str]) -> int:
    if argv[:1] == ["목소리샘플"]:
        return voice_samples(Path(argv[argv.index("--출력") + 1]) if "--출력" in argv else OUT_ROOT / "목소리샘플")
    if len(argv) < 2 or argv[0] not in ("새주간", "검사", "만들기"):
        print(__doc__)
        return 1
    cmd, target = argv[0], argv[1]
    voice = argv[argv.index("--음성") + 1] if "--음성" in argv else "sapi"
    out_root = Path(argv[argv.index("--출력") + 1]) if "--출력" in argv else None

    if cmd == "새주간":
        mon = dt.date.fromisoformat(target)
        if mon.weekday() != 0:
            print("월요일 날짜를 넣어 주세요")
            return 1
        folder = (out_root or OUT_ROOT) / f"{mon.isoformat()}_주간" / "원고"
        folder.mkdir(parents=True, exist_ok=True)
        for i in range(5):
            d = mon + dt.timedelta(days=i)
            f = folder / f"{d.isoformat()}_{KINDS[KIND_BY_DAY[i]]}.json"
            if f.exists():
                print(f"  있음(그대로 둠): {f.name}")
                continue
            f.write_text(json.dumps(template(d), ensure_ascii=False, indent=1), encoding="utf-8")
            print(f"  만듦: {f.name}")
        print(f"원고 폴더: {folder}")
        return 0

    if cmd == "만들기" and voice != "azure":
        print("ℹ️ 시험용 음성(윈도우)으로 만들어요 — 들어 보기용이라 관리 화면에는 올라가지 않아요. 운영용은 --음성 azure")
    elif cmd == "만들기" and not VOICE["teacher"].get("confirmed"):
        print(f"⚠️ 강사 목소리({VOICE['teacher']['name']})가 아직 확정 전이에요 — '목소리샘플'로 듣고 voice.json 에서 confirmed: true")
    files = files_of(Path(target))
    if not files:
        print("원고 JSON이 없어요")
        return 1
    bad = 0
    for f in files:
        src = json.loads(f.read_text(encoding="utf-8"))
        errs = check(src, f.name)
        hard = [x for x in errs if not x.startswith("⚠️")]
        print(f"{'❌' if hard else '✅'} {f.name}" + (f" — 고칠 것 {len(hard)}개" if hard else "") + (f" · 확인할 것 {len(errs) - len(hard)}개" if len(errs) > len(hard) else ""))
        for x in errs:
            print(f"   {x}")
        if hard:
            bad += 1
            continue
        if cmd == "만들기":
            root = out_root or (f.parent.parent if f.parent.name == "원고" else f.parent) / "올릴파일"
            try:
                pj = make(f, voice, root)
                print(f"   → {pj.parent}  (묶음 JSON + mp3 를 관리 화면 [📘 수업]에 함께 올리세요)")
            except 원고오류 as ex:
                print(f"   ❌ {ex}")
                bad += 1
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
