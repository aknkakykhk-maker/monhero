from pathlib import Path
import re
u=Path(__file__).parent.parent
for n in ['live-board','spectate-start','spectate','select-keep','layout']:
 src=Path(f'tools/mode/rhythm-multi-{n}-check.js')
 s=src.read_text().replace('/opt/pw-browsers/chromium','/usr/bin/chromium').replace('server.listen(0, ()','server.listen(0, "127.0.0.1", ()').replace('http://localhost:', 'http://127.0.0.1:').replace('fs.createReadStream(file).pipe(res);',"""if(file.endsWith('/game-system.compiled.js'))return res.end(require('../../../serve.cjs')(fs.readFileSync(file,'utf8'),ROOT));
    fs.createReadStream(file).pipe(res);""")
 s=re.sub(r'const context = await browser.newContext\(\{ (.*)\}\);',r"""const context = await browser.newContext({ serviceWorkers:'block', \1});
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await context.routeWebSocket('**/*',ws=>ws.close());""",s)
 assert "await context.routeWebSocket" in s and '127.0.0.1' in s
 (u/'repo'/src.parent/f'local-multi-{n}.js').write_text(s)
