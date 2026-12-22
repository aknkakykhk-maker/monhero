# pack.sh <章> : 地図と戦いを撮って、一覧をまとめる
S=/tmp/claude-0/s/734829422156/scratchpad; cd /home/user/monhero; c=$1; B=$S/bx$c; mkdir -p $B $S/mx$c; D=docs/progress/beat-quest-ch7-12-art-2026-12-22; mkdir -p $D
node tools/mode/beat-quest-road-map-shoot.js --out $S/mx$c --strip --ch $c --done $((c*10-5)) --sizes 390x844 2>&1 | tail -1 | cut -c1-90
seq $((c*10-9)) $((c*10)) | xargs -P 2 -I{} sh -c "node tools/mode/beat-quest-polish-battle-shoot.js --out $B/{} --ep {} --hour 12 --mode new --sizes 390x844 2>&1 | tail -1" | grep -vc "エラー0"
python3 - $c <<'P'
import sys; from PIL import Image
S='/tmp/claude-0/s/734829422156/scratchpad/'; c=int(sys.argv[1]); D='docs/progress/beat-quest-ch7-12-art-2026-12-22/'; O=lambda f:Image.open(f).convert('RGB')
def sheet(L,cols,w,out,crop=None):
    I=[O(f) for f in L]; I=[i.crop(crop) if crop else i for i in I]; I=[i.resize((w,int(i.height*w/i.width)),Image.LANCZOS) for i in I]; h=I[0].height; m=Image.new('RGB',(cols*(w+6),-(-len(I)//cols)*(h+6)),'#1b1420'); [m.paste(i,(k%cols*(w+6),k//cols*(h+6))) for k,i in enumerate(I)]; m.save(out,quality=84); print(out,m.size)
sheet([S+f'mx{c}/s{c}-{e:02d}-390x844.png' for e in range(1,11)],5,300,D+f'ch{c}-map.jpg'); sheet([S+f'bx{c}/{e}/1-pick-390x844-new.png' for e in range(c*10-9,c*10+1)],5,390,D+f'ch{c}-battle.jpg',(0,40,390,530))
P
