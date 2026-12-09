import re,sys,json,collections
data=open(sys.argv[1],'rb').read().decode('latin-1')
items=[]
for m in re.finditer(r'/Rect \[([\d\.\- ]+)\][^>]*?/Contents <feff([0-9a-fA-F]*)>',data):
    r=[float(x) for x in m.group(1).split()]
    try: t=bytes.fromhex(m.group(2)).decode('utf-16-be')
    except: continue
    x=(r[0]+r[2])/2; y=(r[1]+r[3])/2
    items.append((t.strip(),round(x,1),round(y,1)))
json.dump(items,open(sys.argv[2],'w'))
print(len(items))
c=collections.Counter(t for t,_,_ in items if re.fullmatch(r'B\d+',t))
print(sorted(c.items()))
