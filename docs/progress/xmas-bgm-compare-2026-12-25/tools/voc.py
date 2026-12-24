import sys;ks=sys.argv[1:];sys.argv=['x']
src=open('feat.py').read().split('for k in dict')[0];exec(src)
for k in ks:
    x=load(k);print(k,'使う所(頭から45秒)の声の割合',[round(voc(x[:,int(t*SR):][:,:L]),3) for t in (3,12,21,30,39)],flush=True)
