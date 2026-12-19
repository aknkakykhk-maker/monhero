"""Report img boxes intersecting the viewport, including duplicate elements."""
import csv,json,sys
from pathlib import Path
d=Path(__file__).resolve().parent
out=csv.writer(sys.stdout,lineterminator='\n')
out.writerow(['viewport','build','image','native_w','native_h','css_w','css_h','dpr','ratio_cover','bytes'])
for f in sorted(d.glob('*-*.json')):
    run=json.loads(f.read_text())
    width,height,dpr=run['viewport']
    sizes={v['url'].split('?')[0]:v['bytes'] for v in run['images']}
    for v in run['shown']:
        w,h=v['css']
        nw,nh=v['native']
        src=v['src'].split('?')[0]
        out.writerow([f'{width}x{height}',run['variant'],src,nw,nh,w,h,dpr,round(min(nw/w,nh/h)/dpr,2),sizes.get(src,'')])
