// 武器の技の系統(案・社長 r1226-304)。同じ種類の武器でも、品に付いた系統(1〜3)で技が変わる。1つめの系統は techs.js と、今の数字(カゲンくんの枝の BEAT_QUEST_ARM_ROLES・BEAT_QUEST_ARM_SP)のまま
//   系統の役割は武器の種類で同じ(どの子が持っても同じ働き)。名前・動き・数字の大きさだけが子で違う
//   行 = Ⅰ〜Ⅱの名前|Ⅲ〜の名前|Ⅰの動き|Ⅲの動き|威力|ガッツ|効果(印:大きさ… t=続くラウンド)。* は今ある名前。動きの +は、ウゴキくんが作っている味方を助ける動き
//   威力 0 = 味方だけを助ける技(敵へのダメージなし)
const KIND={sword:['強化を延ばす','かばう','クリティカル'],spear:['1手目に強い','防御を無視','攻撃を下げる'],chakram:['弱体を延ばす','弱体に強い','狙われにくい'],
hammer:['ひるませる','防御を下げる'],axe:['防御を下げる','クリティカル'],greatsword:['防御ダウンに強い','ひるませる'],katana:['強化を使い切る','クリティカル'],scythe:['弱体を使い切る','吸収'],
claw:['クリティカル','弱体に強い'],staff:['属性の弱み','防御を下げる'],whip:['攻撃を下げる','ひるませる'],dagger:['弱体に強い','クリティカル'],stick:['ガッツ','与えるダメージ'],
bell:['毎ラウンド回復','すぐ回復'],gauntlet:['かばう','全員を守る'],flute:['回復と復活','回復とガッツ'],fan:['全員を守る','ひるませる'],baton:['与えるダメージ','ガッツと攻め'],tome:['次の攻撃を防ぐ','防いで回復']};
const L={Mocchi:{
greatsword:['どすこいモッチ|よこづなモッチ|超ガッチョ|超ガッチョ|27|42|stagger:.4'],
axe:['のしもち割り|かがみもち割り|ガッチャー|もっさま|25|46|crit:20'],
sword:['もちもち受け太刀|どっしり受け太刀|もちき|もちき|18|20|cover:.25 t:3','きりもち一閃|ひしもち十文字|もんた|超ガッチョ|22|22|crit:15'],
spear:['くしだんご突き|三色だんご突き|ガッチョ|ガッチャー|19|26|pierce:.25','もちすべり払い|もちぐるま払い|さくら吹雪|さくら吹雪|16|24|atkDown:.12 t:3'],
hammer:['もちこね打ち|ほかほかもちこね|超ガッチョ|超ガッチョ|20|24|defDown:.08 t:3'],
chakram:['おはぎころがし|おはぎなだれ|もっちゃん|もっさまん|19|20|perWeak:.15','花びら輪なげ|桜の輪おどり|さくら吹雪|枝垂ざくら|20|20|calm:25'],
flute:['春風のしらべ|花かごのしらべ|+桜もちの宴|+桜もちの宴|0|26|regen:.05 teamGuts:10 t:4'],
stick:['もち太鼓のかけ声|みこしのかけ声|もちつき応援と同じ|もちつき応援と同じ|12|14|atkUp:.08 t:3'],
bell:['よもぎもちの差し入れ|あんころもちの差し入れ|+桜もちの宴|+桜もちの宴|0|20|heal:.16'],
gauntlet:['花びらの生けがき|満開の生けがき|+桜の花守り|+桜の花守り|0|14|defUp:.14 t:3']},
Tiger:{
greatsword:['ブリザード*|白銀の吹雪牙|ブリザード|ブリザード|29|42|stagger:.3'],
axe:['突進*|地割れ突進|体当たり|体当たり|27|46|crit:20'],
katana:['すれちがい斬り|風切りの一太刀|ひっかき|ひっかき|31|40|crit:20'],
scythe:['いのち刈り|根こそぎ刈り|影撃|終狼咆哮|27|36|drain:.4'],
claw:['追い打ちの爪|のがさぬ爪|ひっかき|コンビネーション|24|24|perWeak:.18'],
sword:['立ちはだかる剣|群れ守りの剣|体当たり|体当たり|20|20|cover:.35 t:1','かけぬけ斬り|十文字かけぬけ|ひっかき|雷撃コンボ|24|22|crit:15'],
spear:['いなずま突き|雷鳴つらぬき|ライジングブースト|ライジングブースト|21|26|pierce:.25','こごえ突き|かがやきいき*|冷気弾|ブリザード|18|24|atkDown:.2 t:1'],
chakram:['いかずち車|らいじん車|雷撃|雷撃コンボ|21|20|perWeak:.15','霧まぎれの輪|夜霧の輪|影撃|影撃|22|20|calm:25'],
dagger:['すきま突き|急所ねらい|ひっかき|影撃|15|13|crit:20'],
gauntlet:['逆立つたてがみ|たてがみの砦|+たてがみの守り|+たてがみの守り|0|14|defUp:.25 t:1'],
bell:['はげます咆哮|朝焼けの咆哮|+奮い立つ咆哮|+奮い立つ咆哮|0|20|heal:.18']},
Suezo:{
staff:['じろじろ見る|すみずみまで見る|テレパシー|テレパシー|17|32|defDown:.12 t:2'],
sword:['べろんとガード|二枚じたガード|+大べろガード|+大べろガード|18|20|cover:.3 t:2','ぺろり斬り|ぺろり真っ二つ|なめる|しっぽアタック|22|22|crit:15'],
hammer:['どすんとしっぽ|ひねりしっぽ落とし|+大しっぽ割り|+大しっぽ割り|20|24|defDown:.1 t:2'],
chakram:['目玉ブーメラン|ぐるぐる目玉|しっぽアタック|しっぽアタック|19|20|perWeak:.15','キッス*|なめキッス*|キッス|キッス|20|20|calm:25'],
spear:['とんがり舌突き|のびのび舌突き|なめる|なめる|19|26|pierce:.25','よだれのわな|よだれの沼|ツバはき|ツバはき|16|24|atkDown:.15 t:2'],
whip:['にらみつける|金しばりにらみ|テレパシー|クロノキネシス|15|20|stagger:.4'],
baton:['手拍子のあいず|足ぶみのあいず|歌う|歌う|8|24|atkUp:.08 teamGuts:12 t:3'],
flute:['歌う*|いやしの鼻歌|+目覚めの歌|+目覚めの歌|0|26|regen:.06 teamGuts:12 t:3'],
dagger:['まばたきひと突き|ウインクひと突き|しっぽアタック|しっぽアタック|13|13|crit:20'],
tome:['ねんりきバリア|ねんりきドーム|+見切りの目|+見切りの目|0|18|wall:.45 heal:.08'],
bell:['うれし涙|もらい泣き|+癒しのまなざし|+癒しのまなざし|0|20|heal:.14 teamGuts:4'],
fan:['砂ぼこりの風|目かくしの風|サイコキネシス|サイコキネシス|10|18|stagger:.45']}};
// お話でもらう武器は、だれでも持てる(39-beat-quest-arm-can.jsx の BEAT_QUEST_ARM_ANYONE)。得意でない子が持った時の技。ふつう・Ⅰだけなので名前は1つ。[名前, 動き]
const GIFT={Mocchi:{fan:['桜の花守り*','+桜の花守り'],whip:['桜吹雪*','さくら吹雪'],katana:['葉桜斬り','ガッチャー'],scythe:['夜桜刈り','宵闇ざくら']},
Tiger:{fan:['たてがみの守り*','+たてがみの守り'],flute:['奮い立つ咆哮*','+奮い立つ咆哮'],hammer:['たいあたり*','体当たり'],whip:['冷気弾*','冷気弾']},
Suezo:{axe:['大しっぽ割り*','+大しっぽ割り'],gauntlet:['大べろガード*','+大べろガード'],greatsword:['ぎらぎら熱線','超熱視線'],katana:['時とめ斬り','クロノキネシス'],scythe:['ばっくり刈り','食う']}};
const pc=(v)=>`${Math.round(v*100)}%`,SAY={stagger:(v)=>`敵の次の技 −${pc(v)}`,crit:(v)=>`クリティカル率 +${v}`,cover:(v,t)=>`仲間のダメージを${pc(v)}かばう・${t}ラウンド`,pierce:(v)=>`敵の防御を${pc(v)}無視`,atkDown:(v,t)=>`敵の攻撃 −${pc(v)}・${t}ラウンド`,
defDown:(v,t)=>`敵が受けるダメージ +${pc(v)}・${t}ラウンド`,perWeak:(v)=>`敵の弱体1つにつき +${pc(v)}`,calm:()=>'敵に狙われにくくなる',regen:(v,t)=>`毎ラウンド ライフ${pc(v)}回復・${t}ラウンド`,teamGuts:(v)=>`全員のガッツ +${v}`,
atkUp:(v,t)=>`全員の与えるダメージ +${pc(v)}・${t}ラウンド`,heal:(v)=>`全員のライフ ${pc(v)}回復`,defUp:(v,t)=>`全員が受けるダメージ −${pc(v)}・${t}ラウンド`,drain:(v)=>`与えたダメージの${pc(v)}を回復`,wall:(v)=>`次に受ける攻撃 −${pc(v)}`};
const parse=(s)=>{const [a,b,ma,mb,p,g,x]=s.split('|'),fx=Object.fromEntries(x.split(' ').map((q)=>{const [k,v]=q.split(':');return [k,Number(v)]})),t=fx.t;delete fx.t;return {a,b,ma,mb,power:+p,guts:+g,fx,t,say:Object.entries(fx).map(([k,v])=>SAY[k](v,t)).join(' / ')}};
module.exports={KIND,L,GIFT,parse,SAY};
// 確かめ: 1体の中で名前が重ならない(元の技・1つめの系統の先の名前も入れる)/ 長さ / 名前が「大・超」を付けただけでない / 今ある動きか
if(require.main===module){const T=require('./techs.js').T,OWN={Mocchi:['もんた','もちき'],Tiger:['かみつき','ひっかき'],Suezo:['しっぽアタック','ツバはき']};
const src=require('fs').readFileSync(__dirname+'/../../../monster-hero/src/parts/39-beat-quest-bout.jsx','utf8'),mv=(sp)=>new Set(new RegExp(`\\n  ${sp}: \\['beat-quest-[a-z]+', '([^']+)'`).exec(src)[1].split(' '));let n=0,nw=0,bad=[];
for(const sp in L){const G=GIFT[sp],all=[...OWN[sp],...Object.values(G).map((x)=>x[0].replace('*','')),...Object.values(T[sp]).flatMap((s)=>s.split('|').map((x)=>x.replace('*','')))],M=mv(sp);
for(const f in L[sp]){if(!T[sp][f])bad.push(`${sp} ${f} 持てない`);if(L[sp][f].length+1!==KIND[f].length)bad.push(`${sp} ${f} 数`);for(const s of L[sp][f]){n++;const r=parse(s);for(const x of [r.a,r.b]){const y=x.replace('*','');if(!x.endsWith('*'))nw++;if(all.includes(y))bad.push(`${sp} ${y} 重なり`);all.push(y);if([...y].length>11)bad.push(`${sp} ${y} 長い`)}if(/^[大超]/.test(r.b)&&r.b.slice(1)===r.a)bad.push(r.b);for(const m of [r.ma,r.mb])if(!m.startsWith('+')&&!m.includes('と同じ')&&!M.has(m))bad.push(`${sp} 動き ${m}`)}}
for(const f in T[sp])if(!L[sp][f])bad.push(`${sp} ${f} 抜け`)}
for(const sp in T){const a=[...OWN[sp],...Object.values(GIFT[sp]).map((x)=>x[0].replace('*','')),...Object.values(T[sp]).flatMap((s)=>s.split('|').map((x)=>x.replace('*','')))];a.forEach((x,i)=>{if(a.indexOf(x)!==i)bad.push(`${sp} ${x} 1つめの系統と重なり`)})}
console.log('足す系統',n,'新しい名前',nw,'問題',bad)}
