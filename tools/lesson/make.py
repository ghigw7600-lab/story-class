"""Story TOPIK 매일 수업 제작 도구 (2026-12-10)

원고(JSON) → 문장별 음성 + 낱말 시각 → 챕터 mp3 + 판서 타임라인 → '하루 묶음' JSON
만든 묶음 JSON과 mp3를 관리 화면 [📘 수업] → [수업 올리기]에 함께 올리면 '검수 전'으로 들어가고,
원장이 [미리보기]로 확인한 뒤 [✔ 승인]하면 그날 19:00 KST에 자동으로 올라간다.

쓰는 법
  python tools/lesson/make.py 새주간 2026-12-14          # 그 주 월~금 원고 틀 5개 만들기
  python tools/lesson/make.py 검사 <원고.json|폴더>        # 원고만 검사 (음성 안 만듦)
  python tools/lesson/make.py 만들기 <원고.json|폴더>      # 음성·타임라인·묶음 만들기
      --음성 sapi   (기본) Windows 한국어 음성 Heami — 시험용
      --음성 azure  Azure 공식 TTS ko-KR-SunHiNeural — 운영용. 환경변수 AZURE_SPEECH_KEY, AZURE_SPEECH_REGION 필요
                    (pip install azure-cognitiveservices-speech)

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
    return errs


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
    voice = os.environ.get("AZURE_SPEECH_VOICE", "ko-KR-SunHiNeural")
    rate = os.environ.get("AZURE_SPEECH_RATE", "-10%")  # 강의용으로 조금 천천히 (재생 속도 조절 없이 음성 자체를 느리게)
    out = []
    for it in items:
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
        clock = start + dur + GAP

    # ffmpeg: [쉼] 문장1 [쉼] 문장2 … → mp3 (48kbps 모노 — 5분 챕터 ≈ 1.8MB)
    args = ["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-t", str(LEAD), "-i", f"anullsrc=r={rate}:cl=mono"]
    seq, k = ["[0:a]"], 1
    for j, tm in enumerate(timing):
        args += ["-i", tm["wav"]]
        seq.append(f"[{k}:a]")
        k += 1
        if j < len(timing) - 1:
            args += ["-f", "lavfi", "-t", str(GAP), "-i", f"anullsrc=r={rate}:cl=mono"]
            seq.append(f"[{k}:a]")
            k += 1
    args += ["-filter_complex", "".join(seq) + f"concat=n={len(seq)}:v=0:a=1[o]", "-map", "[o]", "-ac", "1", "-b:a", "48k", str(mp3)]
    subprocess.run(args, check=True)
    events.sort(key=lambda e: e["t"])
    return {"title": ch["title"], "audio": mp3.name, "duration": round(clock - GAP, 2), "events": events}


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
    if src.get("chapters"):
        work = Path(tempfile.mkdtemp(prefix="storytopik-"))
        try:
            items = [{"wav": str(work / f"c{ci}_s{si}.wav"), "say": s["say"]}
                     for ci, ch in enumerate(src["chapters"]) for si, s in enumerate(ch["sentences"])]
            timing = (tts_azure if voice == "azure" else tts_sapi)(items, work)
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
    pack = {"publish_date": date, "kind": kind, "title_ko": src["title_ko"], "title_uz": src.get("title_uz"),
            "voice": voice, "lesson": lesson, "questions": src.get("questions", []), "words": src.get("words", [])}
    pj = out / f"{date}_묶음.json"
    pj.write_text(json.dumps(pack, ensure_ascii=False, indent=1), encoding="utf-8")
    return pj


# ───────── 새 주간 원고 틀 ─────────
def template(date: dt.date) -> dict:
    kind = KIND_BY_DAY[date.weekday()]
    return {
        "publish_date": date.isoformat(), "kind": kind,
        "title_ko": f"({KINDS[kind]}) 제목", "title_uz": "",
        "_안내": "say=읽을 한국어(쉬운 강의 말투) · uz=우즈벡어 설명(번역 말고 직접 쓴 문장) · board=칠판 줄 · marks=말하는 순간 표시(word는 say 안 글자, target은 칠판 글자) · quiz=수업 중 문제. 챕터 3개 × 약 5분.",
        "chapters": [
            {"title": {"ko": f"챕터 {i}", "uz": ""},
             "sentences": [{"say": "", "uz": "", "board": [{"id": f"c{i}l1", "text": "", "style": "title" if i == 1 else "line"}], "marks": []}]}
            for i in (1, 2, 3)
        ],
        "questions": [{"q": "", "choices": ["", "", "", ""], "answer": 0, "why_uz": "", "why_ko": ""} for _ in range(10)],
        "words": [{"ko": "", "uz": "", "ex_ko": "", "ex_uz": ""} for _ in range(5)],
    }


def files_of(p: Path) -> list[Path]:
    if p.is_dir():
        return sorted(x for x in p.glob("*.json") if not x.name.endswith("_묶음.json"))
    return [p]


def main(argv: list[str]) -> int:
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
