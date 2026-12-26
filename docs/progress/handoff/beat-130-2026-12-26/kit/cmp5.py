from PIL import Image,ImageDraw,ImageFont
import glob
D='/tmp/claude-0/s/153257022203/scratchpad/ph/'
F=[f for f in glob.glob('/usr/share/fonts/**/*',recursive=True) if 'CJK' in f or 'ipag' in f.lower() or 'noto' in f.lower() and 'jp' in f.lower()]
ft=ImageFont.truetype(F[0],30) if F else ImageFont.load_default()
def pair(name,cells,z,s,cols):  # cells: [(名, 見出し)] 前と後を上下(横画面は左右)
    w,h=[int(x) for x in z.split('x')]; w=int(w*2*s);h=int(h*2*s); wide=w>h
    cw=(w*2+10) if wide else w*2+10; ch=h+44; r=(len(cells)+cols-1)//cols
    o=Image.new('RGB',(cols*(cw+30),r*(ch+16)),'white'); d=ImageDraw.Draw(o)
    for i,(n,t) in enumerate(cells):
        x=(i%cols)*(cw+30); y=(i//cols)*(ch+16)
        d.text((x+4,y+2),f'前 {t}',fill='black',font=ft); d.text((x+w+14,y+2),f'後 {t}',fill='black',font=ft)
        for k,v in enumerate(('mae','ato')): o.paste(Image.open(f'{D}{v}-{n}-{z}.png').convert('RGB').resize((w,h)),(x+k*(w+10),y+42))
    o.save(f'{D}{name}.png')
A=[('1-fue','武器の効果'),('5-ex3','EX 3体'),('4-ex1','EX 1体'),('8-fue-mamori','回復の合計')]
pair('hikaku-390x844',A,'390x844',.62,2); pair('hikaku-844x390',A,'844x390',.6,1); pair('hikaku-320x568',A,'320x568',.75,2); pair('hikaku-568x320',A,'568x320',.8,1)
