const fs=require('fs'),path=require('path'),{chromium}=require("playwright")
const root=process.cwd();
const file=path.resolve(root,'tools/mode/'+(process.argv[2]||"beat-quest-opening-check.js"))
const old=chromium.launch.bind(chromium)
chromium.launch=(opts)=>old({...opts,executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
let src=fs.readFileSync(file,'utf8')
{
src=src.slice(0,src.indexOf('    // 閉じて開き直す'))+fs.readFileSync(path.join(__dirname,process.env.AUDIO?'sound.txt':'sweep.txt'),'utf8')+src.slice(src.indexOf('  } finally { await browser.close()'))
src=src.replace('const PORT = 8973;', 'const PORT = Number(process.env.AUDIO?10100:9100)+Number(process.env.SHOT_W||390);')
}
if(process.env.AUDIO)src=src.replace('    await page.goto(',fs.readFileSync(path.join(__dirname,'meter.txt'),'utf8')+'    await page.goto(');
const m=new (require('module'))(file)
m.filename=file;m.paths=require('module')._nodeModulePaths(path.dirname(file))
m._compile(src,file)
