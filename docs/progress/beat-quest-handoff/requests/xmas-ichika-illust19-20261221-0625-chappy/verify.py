import argparse, csv, hashlib, io, json, re, zipfile
from pathlib import Path
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('archive',type=Path);p.add_argument('book',type=Path);p.add_argument('--out',type=Path,default=Path('matches.json'));p.add_argument('--copy-to',type=Path);a=p.parse_args()
book=json.loads(a.book.read_text()); allrows=[]
with zipfile.ZipFile(a.archive) as z:
 index,=[p for p in z.namelist() if p.endswith('/追加挿絵_対応表.csv')]
 root=index.rsplit('/',1)[0]
 table=list(csv.DictReader(io.StringIO(z.read(index).decode('utf-8-sig'))))
 master,=[p for p in z.namelist() if '全14編' in p]
 epzero,=[p for p in z.namelist() if p.endswith('/14_エピソードゼロ_あしたも.md')]
 assert hashlib.sha256(z.read(master)).hexdigest()=='926bc657c53b12c12c9b65f9795a3ea6eb2b870018a86785f848f89b5e77f205'
 assert hashlib.sha256(z.read(epzero)).hexdigest()=='947d67c92f53fe48afce82bb5cbb5109e75a037cd18c1374f22a49af7f9bba04'
 lines=z.read(master).decode('utf-8-sig').splitlines()
 assert [int(r['No']) for r in table]==list(range(13,32))
 for r in table:
  n=int(r['No']); ep=14 if n==31 else int(re.fullmatch(r'第(\d+)話',r['話数'])[1])
  rows=book[ep-1][1]
  beginquote=r['表示開始の行（引用）']; endquote=r['表示終了の行（引用）']
  norm=lambda s:s.strip().strip('「」')
  begin,=[i for i,row in enumerate(rows) if norm(row[0])==norm(beginquote) and '心の声' not in row[1]]
  m,=[i for i,line in enumerate(lines) if norm(line)==norm(beginquote)]
  stopLine=m+int(r['終了行'])-int(r['開始行'])
  separator=endquote.startswith('---')
  if separator:
   assert lines[stopLine].strip()=='---',(n,stopLine,lines[stopLine])
   after=next(s for s in lines[stopLine+1:] if s.strip() and not s.startswith(('【','**','#','---')))
   endquote=after
  else:
   assert norm(lines[stopLine])==norm(endquote),(n,stopLine,lines[stopLine])
  ends=[i for i,row in enumerate(rows) if i>begin and norm(row[0])==norm(endquote) and '心の声' not in row[1]]
  if len(ends)>1 and n==29: ends=[i for i in ends if rows[i+1][0] == 'ディノたちが雪の上に落ちた。' and 'ディノたちが雪の上に落ちた。' in lines[stopLine+1:stopLine+8]]
  end,=ends
  data=z.read(root+'/'+r['実装素材パス'])
  sha=hashlib.sha256(data).hexdigest(); assert sha==r['実装SHA-256'] and len(data)==int(r['実装容量(bytes)'])
  with Image.open(io.BytesIO(data)) as im:
   assert im.format=='WEBP' and im.size==(1670 if n==19 else 1672,941)
   im.load()
  inside=[i for i in range(begin,end) if '心の声' in rows[i][1]]
  assert bool(inside)==(n in [14,16,26,30]),(n,inside)
  assert all(not(e['episode']==ep and max(begin,e['begin'])<min(end,e['endExclusive'])) for e in allrows)
  name=f'illust-{n:02}.webp'
  if a.copy_to:
   a.copy_to.mkdir(parents=True,exist_ok=True)
   dest=a.copy_to/name
   assert not dest.exists() or dest.read_bytes()==data
   dest.write_bytes(data)
  allrows.append(dict(no=f'{n:02}',episode=ep,begin=begin,endExclusive=end,beginText=rows[begin][0],lastText=rows[end-1][0],endText=rows[end][0],sourceEndLine=stopLine+1,separator=separator,thoughtRows=inside,file='images/xmas-special-2026/ichika/'+name,sha256=sha,bytes=len(data)))
by={int(r['no']):r for r in allrows}
for n in [20,21,22,28]: assert by[n]['endExclusive']==by[n+1]['begin']
a.out.write_text(json.dumps(allrows,ensure_ascii=False,indent=2)+'\n')
print('19 images; original hashes verified')
