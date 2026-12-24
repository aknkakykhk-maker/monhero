# 左=いま(1秒60回) 右=後(1秒15回)。同じ写真を、右は 4枚に1枚だけ進める(steps(240) と同じ動き)
from PIL import Image,ImageDraw,ImageFont
import subprocess,glob
S='/tmp/claude-0/s/895607119046/scratchpad/disc/'
F=['/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf']
ft=ImageFont.truetype(F[0],46); fs=ImageFont.truetype(F[0],34)
fr=[Image.open(f'{S}f/{i:03d}.png').convert('RGB') for i in range(300)]
w,h=fr[0].size; W=w*2+24; H=h+190
def frame(i):
    im=Image.new('RGB',(W,H),(13,17,32)); d=ImageDraw.Draw(im)
    d.rounded_rectangle((12,16,w-12,96),14,fill=(71,80,105)); d.text((w/2,54),'いま 1秒60回',font=ft,fill='white',anchor='mm')
    d.rounded_rectangle((w+36,16,W-12,96),14,fill=(15,143,99)); d.text((w+24+w/2,54),'後 1秒15回',font=ft,fill='white',anchor='mm')
    im.paste(fr[i],(0,112)); im.paste(fr[i//4*4],(w+24,112))
    d.text((W/2,H-38),'回る速さは同じ(16秒で1周)。スマホの幅いっぱいで見ると本物の大きさ',font=fs,fill=(195,203,230),anchor='mm'); return im
out=S+'disc-60-15.mp4'
W2=W-W%2; H2=H-H%2
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W2}x{H2}','-r','60','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-preset','slow','-movflags','+faststart',out],stdin=subprocess.PIPE)
for k in range(2):
    for i in range(300): p.stdin.write(frame(i).crop((0,0,W2,H2)).tobytes())
p.stdin.close(); p.wait(); frame(37).save(S+'mid.png'); print(W2,H2)
