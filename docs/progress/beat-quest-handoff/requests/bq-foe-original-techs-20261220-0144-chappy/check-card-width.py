from pathlib import Path
import csv, os, re, sys
from playwright.sync_api import sync_playwright
source = Path(sys.argv[1]).read_text()
css = '\n'.join(re.search(r'const BEAT_QUEST_'+name+'_CSS = `(.*?)`;',source,re.S)[1] for name in ('VIEW','CAMP'))
with Path(sys.argv[2]).open(encoding='utf-8', newline='') as tsv:
    cases = [(r['敵'], r['新しい技']) for r in csv.DictReader(tsv, delimiter='\t')]
assert len(cases) == 1530 and len({n for _, n in cases}) == len(cases)
failed = False
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    for w,h in ((320,568),(390,844),(568,320),(844,390)):
        page=b.new_page(viewport=dict(width=w,height=h))
        wide=' bqv-wide' if w>h else ''
        page.set_content(f"""<!doctype html><html lang=ja><meta charset=utf-8><style>*{{box-sizing:border-box}}body{{margin:0}}{css}</style>
        <div class="mhbq bqv-camp"><div class="bqv-main{wide}" style="min-height:100%"><section class="bqv-R"><div class="bqv-foe"><div class="info">敵</div><div class="artbox"></div>
        <div class="bqv-low"><div class="bqv-pbox off">ダメージ予測</div><div class="bqv-next"><small>敵のターン</small><b id="forecast"><i class="bqv-dan">{'<span class=on></span>'*5}</i></b></div></div></div></section>
        <div class="bqv-panel"><div class="head bqv-noted-head"><div class="bqv-original-foe-head"><h3 id="header"><span class="bqv-original-actor"></span><span class="bqv-original-move"></span></h3></div><button class="bqv-notes-btn">戦いの記録</button></div></div></div></div>""")
        page.evaluate('document.fonts.ready')
        result=page.evaluate("""cases=>cases.map(([enemy,tech])=>{
            const name=document.createTextNode(tech), f=document.querySelector('#forecast'), h=document.querySelector('#header');
            f.firstChild.nodeType===3&&f.firstChild.remove();f.prepend(name);h.firstElementChild.textContent=enemy+'の'; const move=h.lastElementChild; move.textContent='「'+tech+'」';
            const r=document.createRange();r.selectNodeContents(name); const rect=r.getBoundingClientRect();
            const card=f.getBoundingClientRect(), dan=f.querySelector('i').getBoundingClientRect();
            const g=document.createRange();g.selectNodeContents(move);const hr=g.getBoundingClientRect();
            return {enemy,tech,forecast:r.getClientRects().length===1&&rect.right<=Math.min(card.right,dan.left)+.1&&dan.right<=card.right+.1,
            heading:g.getClientRects().length===1&&hr.right<=h.getBoundingClientRect().right+.1,cardWidth:Math.round(card.width)};
        })""",cases)
        bad=[x for x in result if not x['forecast']]
        print(f'{w}x{h}: forecast {len(result)-len(bad)}/{len(result)}, heading {sum(x["heading"] for x in result)}/{len(result)}, card {result[0]["cardWidth"]}px; failed forecast: {bad[:6]}')
        failed |= bool(bad) or not all(x["heading"] for x in result)
        page.close()
sys.exit(int(failed))
