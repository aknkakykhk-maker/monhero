"""第20話の見本用。Python 3 + Playwright + Chromium + FFmpeg、通信なし。"""
from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import run
from playwright.sync_api import sync_playwright
from shutil import which
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
ORIGIN = 'http://127.0.0.1:3031/'
URL = ORIGIN + (HERE/'scene20.html').relative_to(ROOT).as_posix()

def local(route):
    url = route.request.url.split('#')[0]
    if url.startswith(ORIGIN):
        path = (ROOT/url[len(ORIGIN):]).resolve()
        if path.is_file() and path.is_relative_to(ROOT):
            return route.fulfill(path=path)
    route.abort()

def check(page):
    page.goto(URL)
    page.evaluate('window.ready')
    page.locator('#mode').tap()
    assert page.locator('#target').is_hidden()
    page.wait_for_function("!target.hidden")
    page.touchscreen.tap(10, 10)
    page.wait_for_timeout(1900)
    assert page.locator('h1').inner_text()=='ひと休み'
    box = page.locator('#target').bounding_box()
    assert box['width'] >= 48 and box['height'] >= 48
    page.touchscreen.tap(box['x'] + box['width']/2, box['y'] + box['height']/2)
    page.wait_for_function("title.textContent==='結び目に命中'")
    assert page.locator('#target').is_hidden()
    page.wait_for_function("mode.textContent==='もう一度'")
    assert page.locator('h1').inner_text()=='封じ糸を解除'
    page.locator('#mode').tap()
    assert page.locator('h1').inner_text()=='息つぎの合図'
    page.locator('#mode').tap()
    page.wait_for_function("mode.textContent==='もう一度'")
    assert page.locator('h1').inner_text()=='封じ糸を解除'

def record(page,w,h,tmp):
    page.goto(URL+'#capture')
    page.evaluate('window.ready')
    pg = tmp/'%03d.png'
    label = f'{w}x{h}'
    rows = []
    for n in range(216):
        point = page.evaluate('t=>scene(t)',n/30)
        assert 48<=point['tx']<=w-48 and 48<=point['ty']<=h-48
        rows.append(point)
        page.screenshot(path=str(pg)%n)
    assert list(dict.fromkeys(p['heading'] for p in rows))==[
        '息つぎの合図','天まで潮吹き','ひと休み','結び目に命中','封じ糸を解除']
    def ff(*args):
        run(['ffmpeg','-loglevel','error','-y',*args], check=True)
    ff('-framerate','30','-i',str(pg),'-c:v','libx264','-crf','16','-pix_fmt',
       'yuv420p','-movflags','+faststart',str(HERE/f'{label}.mp4'))
    # 同じ画面座標で原寸112×112を切り出し、各画素を5倍表示。
    for i,frames in enumerate([(35,36,56),(73,74,91),(123,124,128),(139,147,166)]):
        if i==0:
            x,y=(528,66) if w==844 else (173,175)
        else:
            x,y=map(round,(rows[frames[1]]['tx'],rows[frames[1]]['ty']))
        inputs = [arg for frame in frames for arg in ('-i',str(pg)%frame)]
        ff(*inputs,'-filter_complex',
           ''.join(f'[{j}:v]crop=112:112:{x-56}:{y-56}[p{j}];' for j in range(3))+
           '[p0][p1][p2]hstack=inputs=3,scale=iw*5:ih*5:flags=neighbor',
           '-frames:v','1',str(tmp/f'row{i}.png'))
    ff(*[arg for i in range(4) for arg in ('-i',str(tmp/f'row{i}.png'))],
       '-filter_complex','vstack=inputs=4','-frames:v','1',str(HERE/f'{label}-5x.png'))

if __name__=='__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium'))
        for w,h in [(844,390),(390,844),(320,568)]:
            page=browser.new_page(viewport={'width':w,'height':h},has_touch=True)
            errors=[]
            page.on('pageerror',lambda e: errors.append(str(e)))
            page.route('**/*',local)
            if '--record' in sys.argv:
                if w!=320:
                    with TemporaryDirectory() as tmp:
                        record(page,w,h,Path(tmp))
            else:
                check(page)
            assert not errors,errors
            page.close()
            print(w,h,'OK',flush=True)
        browser.close()
