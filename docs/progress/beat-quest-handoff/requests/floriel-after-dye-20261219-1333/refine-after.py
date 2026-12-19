from pathlib import Path
import json, hashlib
from collections import Counter
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import label,binary_dilation,find_objects
p=Path(__file__).parent
source=np.asarray(Image.open(p/'floriel.png').convert('RGBA'))
old=np.asarray(Image.open(p/'floriel-dye-mask.PNG').convert('RGBA'))
palette=np.array([[255,0,0,255],[0,255,0,255],[0,0,255,255],[255,255,0,255],[255,0,255,255],[0,255,255,255],[255,128,0,255],[0,0,0,0]],'uint8')
M=np.full((1024,1024),-1,'int8')
for i,key in enumerate(palette): M[np.all(old==key,axis=-1)]=i
assert np.all(M>=0)
n=M.copy()
hr=np.asarray(Image.fromarray(source[:,:,:3]).convert('HSV')).astype(float)
h=hr[:,:,0]*(360/255); s=hr[:,:,1]/255.; v=hr[:,:,2]/255.; aa=source[:,:,3]
Y,X=np.indices(M.shape)
stats={}
def select(poly):
 im=Image.new('1',(1024,1024));ImageDraw.Draw(im).polygon(poly,fill=1)
 return np.asarray(im)
def rel(nm,target,canvas,allowed,cond=True):
 take=canvas&np.isin(M,allowed)&(n!=target)&(aa>=20)&cond
 d=Counter(map(int,M[take])); stats[nm]={str(i+1 if i<7 else 0):c for i,c in sorted(d.items())};n[take]=target

# 花と光の輪の下の星の先端が、ごく小さい別色の髪に入り込んでいた。
rel('halo-tip',2,select([(484,126),(536,126),(538,160),(481,160)]),[0],((h>=33)&(h<=69)&(s>.30)))
# 花束の紙は花と一緒に染める。外縁を花びら・葉・包み紙の線でたどり、袖/手袋に回さない。
# ピンクと白の花の輪郭とはずれた楕円ではなく、花びらの先と濃い縁を採る。
flora=select([(458,543),(462,535),(470,534),(471,530),(478,528),(484,523),(492,518),(500,517),(507,520),(515,519),(522,520),(526,517),(533,520),(536,525),(547,526),(554,531),(558,534),(559,540),(564,543),(567,551),(565,557),(560,562),(556,568),(547,571),(535,577),(518,581),(495,581),(478,575),(467,568),(460,563),(456,553)])
paper=select([(458,555),(467,561),(488,574),(501,579),(514,580),(529,575),(544,570),(558,562),(567,551),(565,558),(561,568),(550,579),(539,587),(530,590),(518,597),(505,603),(491,608),(486,605),(477,595),(470,583),(465,574),(460,565)])
rel('bouquet-petals',4,flora,[3], (v>.28))
# The lower cut uses the paper's gold/white tone and stops at the grey-blue fold under the packet.
rel('bouquet-paper',4,paper,[3], ((h<83)|(s<.25)) & (v>.46) | ((h>=190)&(h<=260)&(s<.23)&(v>.73)))
# Trace the original diagonal gold strip through the folded wrapper; only saturated gold.
rel('wrapper-gold-trim',4,select([(493,605),(510,599),(526,591),(543,580),(553,572),(550,581),(538,589),(525,598),(503,610),(492,612)]),[3],(h>=36)&(h<=62)&(s>.33)&(v>.51))
# The mauve wing panels between the loose curls and elbows shouldn't follow the white sleeves.
rel('inside-wing',1,select([(388,570),(398,554),(402,537),(415,526),(425,531),(426,549),(423,567),(418,582),(410,594),(399,600),(394,607),(389,608)])|select([(608,527),(618,538),(624,553),(636,571),(632,592),(624,603),(617,603),(606,585),(600,559),(601,542)]),[3],(h>=268)&(h<=322)&(s>.085)&(s<.4)&(v>.58))
# 金のスカート縁と刺繍が髪タブで染まる所を、元絵で特定した細い装飾の線だけ⑥へ。
gold=(h>=29)&(h<=69)&(s>=.28)&(v>=.42)
leftGold=select([(378,677),(399,670),(428,653),(465,638),(480,638),(486,645),(478,657),(459,664),(430,684),(390,690)])
rightGold=select([(590,653),(602,651),(624,663),(651,669),(654,679),(620,685),(602,678),(586,666)])
skirtGold=select([(347,706),(368,694),(417,699),(442,704),(473,714),(499,718),(521,712),(557,712),(588,720),(620,704),(648,702),(657,712),(663,731),(638,743),(617,746),(567,748),(535,745),(504,747),(471,745),(443,744),(407,742),(369,735),(346,724)])
leftCurlGuard=select([(349,711),(367,686),(379,687),(372,704),(364,716),(352,722)])
rightCurlGuard=select([(621,658),(643,655),(660,677),(665,687),(652,684),(634,677),(623,665)])
rel('skirt-gold',5,(leftGold|rightGold|skirtGold)&~(leftCurlGuard|rightCurlGuard),[0,1,3],gold)
rel('skirt-right-shadow',5,select([(623,691),(642,693),(651,707),(643,711),(631,709),(621,700)]),[1],(h>=201)&(h<=249)&(s<.30)&(v>.57))


# Fix only the proven inner gold edge rather than widening the previous guard into hair.
rel('skirt-inner-right-trim',5,select([(598,672),(607,674),(617,674),(626,675),(631,677),(632,680),(626,684),(617,685),(608,683),(599,679)]),[0],gold|((h>=44)&(h<=69)&(s>=.09)&(v>=.90)))
# The former wing labels below both curls sit in the cool-colored fabric fold, not the feathers.
rel('skirt-left-shadow-inner',5,select([(367,707),(375,698),(384,694),(396,689),(400,696),(396,705),(389,718),(375,722),(367,717)]),[1],(h>=195)&(h<=255)&(s<.46)&(v>.44))
rel('skirt-right-shadow-top',5,select([(618,689),(624,686),(636,689),(640,696),(631,699),(621,697)]),[1],(h>=195)&(h<=255)&(s<.44)&(v>.44))
# In the white-gold skirt interior, isolated red flecks must never dye with hair.
# Constrain to connected components surrounded by skirt, not legitimate strands at its sides.
bad=np.zeros(M.shape,bool)
cc,no=label(M==0)
for j,sl in enumerate(find_objects(cc),1):
 if sl is None:continue
 sy,sx=sl
 if not (650<=sy.start<sy.stop<=750 and 360<=sx.start<sx.stop<=657):continue
 sl=(slice(sy.start-1,sy.stop+1),slice(sx.start-1,sx.stop+1))
 comp=cc[sl]==j
 rim=(binary_dilation(comp)&~comp)
 if comp.sum()<=1400 and (M[sl][rim]==5).mean()>=.78: bad[sl]|=comp
rel('skirt-interior-islands',5,bad,[0])
# A wing-colored fringe on the two golden curls around the shoulders:
# only light warm pigments along each existing curl are taken; blue/pink wing pixels are not touched.
curlLeft=select([(407,426),(418,424),(428,433),(439,443),(447,455),(475,472),(478,479),(459,482),(442,474),(428,465),(420,477),(403,492),(399,485),(409,464),(409,442)])
curlRight=select([(599,425),(610,428),(617,443),(621,465),(630,485),(626,492),(610,475),(599,465),(585,473),(570,479),(553,480),(550,475),(560,468),(575,451),(587,441)])
rel('shoulder-curls',0,curlLeft|curlRight,[1],(h>=26)&(h<=66)&(s>=.095)&(v>=.42))
# 左右の裾の手前にある髪の先端：元絵の薄金まで追い、翼とスカート・長い裾の色に巻き込まれるのを防ぐ。
hairLeft=select([(378,617),(395,623),(383,642),(369,665),(352,690),(335,720),(330,740),(332,750),(340,763),(350,769),(343,776),(332,769),(322,755),(319,733),(324,704),(341,671),(356,646)])
hairRight=select([(631,624),(648,627),(666,657),(681,687),(695,713),(704,734),(702,755),(696,769),(682,777),(676,772),(687,758),(692,743),(687,722),(679,702),(664,680),(649,657)])
hairGold=(h>=26)&(h<=70)&(s>=.085)&(v>=.38)
rel('hair-tips',0,hairLeft|hairRight,[1,3,5,6],hairGold)
# ガーターの輪と金具は一つの部位。既存の肌の穴を保持し、金縁の点状の滲みだけ取り直す。
garter=select([(447,788),(455,784),(464,785),(465,779),(489,777),(495,783),(505,781),(515,781),(515,814),(501,821),(465,822),(448,816),(444,807)])
rel('garter',5,garter,[0,3,6,7],gold)
# White fabric seen through the shoe openings is still the stocking.
sockGap=select([(467,953),(476,951),(483,950),(489,952),(494,964),(493,970),(484,976),(474,975),(468,971)])|select([(529,951),(537,950),(544,951),(550,957),(553,969),(548,974),(538,976),(531,972),(528,964)])
rel('shoe-openings',5,sockGap,[6],(s<.115)&(v>.73))
# スカート下段の水色フリルの下端が、長い裾(⑦)と細かく混ざった帯のみを戻す。
# 口幅と暗い側を残し、スカートのフリルの明るい面・縁だけをスカートに戻す。
frill=select([(348,747),(371,754),(390,760),(418,761),(446,762),(478,767),(498,766),(521,769),(540,770),(560,772),(586,766),(616,766),(641,760),(663,751),(681,748),(680,755),(667,763),(642,770),(624,772),(594,778),(572,775),(545,779),(516,778),(494,777),(471,777),(444,772),(416,772),(390,767),(366,769),(350,759)])
rel('skirt-frill',5,frill,[1,6],(h>=173)&(h<=222)&(s>.14)&(v>.60))
# 目と顔の肌、両ももの肌の指定範囲、別部位(翼の中央など)の座標が断裁なく残ること。
guard = select([(443,362),(490,347),(534,350),(583,365),(587,418),(570,444),(536,458),(482,458),(448,433)])|select([(522,772),(567,764),(574,776),(567,792),(526,797),(520,787)])
assert np.array_equal(M[guard],n[guard])
assert not np.any((M!=n)&(aa<20))
assert np.count_nonzero((M==7)&(n!=7)) == sum(v.get('0',0) for v in stats.values()) # no clearing or general expansion
assert set(np.unique(n))==set(range(8))
im=Image.fromarray(palette[n],'RGBA')
out=p/'candidate-floriel-dye-mask.PNG';im.save(out,optimize=True)
sha=lambda a:hashlib.sha256(a.read_bytes()).hexdigest()
git=lambda a:hashlib.sha1(b'blob '+str(a.stat().st_size).encode()+b'\0'+a.read_bytes()).hexdigest()
meta={'partCount':7,'dimension':[1024,1024],'changed':int(np.count_nonzero(M!=n)),'regionCountsBefore':[int(np.count_nonzero(M==i)) for i in range(8)],'regionCountsAfter':[int(np.count_nonzero(n==i)) for i in range(8)],'protectedPixels':int(guard.sum()),'operations':stats,'objects':{a.name:{'sha256':sha(a),'git':git(a),'bytes':a.stat().st_size} for a in [p/'floriel.png',p/'floriel-base.png',p/'floriel-base-dye-mask.PNG',p/'floriel-dye-mask.PNG',out]}}
(p/'metrics.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(meta,ensure_ascii=False))
