import argparse,csv,hashlib,json,re
from io import BytesIO,StringIO
from pathlib import Path
from zipfile import ZipFile
from PIL import Image

def main():
 p=argparse.ArgumentParser()
 p.add_argument("archive")
 p.add_argument("script")
 p.add_argument("--copy-to",type=Path)
 p.add_argument("--out",type=Path,default=Path("matches.json"))
 a=p.parse_args(); script=json.loads(Path(a.script).read_text())
 out=[]; binary={}
 with ZipFile(a.archive) as z:
  index,= [x for x in z.namelist() if x.endswith('/追加挿絵_対応表.csv')]
  table=list(csv.DictReader(StringIO(z.read(index).decode('utf-8-sig'))))
  assert [r['No'] for r in table]==[f'{x:02}' for x in range(1,13)]
  root=index.rsplit('/',1)[0]
  for r in table:
   no=r['No']; ep=int(re.fullmatch(r'第(\d+)話',r['話数'])[1]); rows=script[ep-1][1]
   data=z.read(root+'/'+r['実装素材パス'])
   assert len(data)==int(r['実装容量(bytes)'])
   digest=hashlib.sha256(data).hexdigest()
   assert digest==r['実装SHA-256'],no
   with Image.open(BytesIO(data)) as im:
    assert im.size==(1672,941) and im.format=='WEBP',no
    im.load()
   start, = [i for i,(body,who,*_) in enumerate(rows) if body==r['表示開始の行（引用）'] and not '心の声' in who]
   endquote=r['表示終了の行（引用）']; separator=endquote=='---（場面区切り）'
   if separator:
    stop=next(i for i in range(start+1,len(rows)) if rows[i][2]!=rows[start][2])
   else:
    stop,= [i for i,(body,who,*_) in enumerate(rows) if start<i and body==endquote and '心の声' not in who]
   assert not '心の声' in rows[stop][1],no
   inside=[i for i in range(start,stop) if '心の声' in rows[i][1]]
   assert (len(inside)==1 and no=='04') or (not inside and no!='04'),(no,inside)
   name=f'illust-{no}.webp'
   out.append(dict(no=no,episode=ep,begin=start,endExclusive=stop,beginText=rows[start][0],lastText=rows[stop-1][0],endText=rows[stop][0],separator=separator,scene=rows[start][2],thoughtRows=inside,file='images/xmas-special-2026/ichika/'+name,sha256=digest,bytes=len(data)))
   binary[name]=data
 if a.copy_to:
  a.copy_to.mkdir(parents=True,exist_ok=True)
  for n,b in binary.items():
   dst=a.copy_to/n
   if dst.exists() and dst.read_bytes()!=b:raise FileExistsError(dst)
  for n,b in binary.items():
   dst=a.copy_to/n
   if not dst.exists():dst.write_bytes(b)
   assert dst.read_bytes()==b
 a.out.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
 print('matched 12 original images /',sum(len(b) for b in binary.values()),'bytes')
if __name__=='__main__':main()
