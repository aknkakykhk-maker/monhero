import sys;Q=sys.argv[1];sys.argv=['film5.py',Q]
exec(open('/tmp/claude-0/s/044287892989/scratchpad/film5.py').read().split("if __name__")[0].replace("for w in '12'","for w in '123'"))
D='/home/user/monhero/docs/progress/beat/stage3d-2026-12-22/'
for n,(w,ms,nm) in enumerate([('2',67500,'sky'),('3',41000,'flick-hold'),('1',19500,'sky-slide')]):
    LAG.update(dict(off=0,p80=0,p65=0,p50=0) if w=='3' else dict(off=0,p80=15.7,p65=19.3,p50=19.1))
    make(w,ms).save(D+'still-%d-thin-%s-%s.jpg'%((9 if P else 6)+n,'portrait' if P else 'landscape',nm),quality=88)
