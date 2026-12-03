import re,json,sys
s=open('/home/user/story-class/supabase/seed/autopilot_content.sql').read()
STR=r"'((?:[^']|'')*)'"
items=[]
for m in re.finditer(r"\('writing',\s*'(5[12])',\s*"+STR+r",\s*"+STR+r",\s*(\d+)\)",s):
    items.append({"tag":m.group(1),"q":m.group(2).replace("''","'"),"a":m.group(3).replace("''","'"),"sort":int(m.group(4))})
json.dump(items,open('items.json','w'),ensure_ascii=False,indent=1)
print(len(items), sum(i['tag']=='51' for i in items))
