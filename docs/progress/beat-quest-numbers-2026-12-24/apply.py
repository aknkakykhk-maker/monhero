# 変える数を、本体の編集元へ当てる: python3 apply.py <monster-hero/src/parts の場所>。1か所だけに当たらない時は止める
import sys,os
P=sys.argv[1]
CH={
'39-beat-quest-arm.jsx':[
 ("hp: 1215, atk: 1.8","hp: 1080, atk: 1.45"),("hp: 1270, atk: 1.98","hp: 1100, atk: 1.2"),("hp: 1255, atk: 1.1","hp: 1240, atk: 0.95"),("hp: 2180, atk: 1.6","hp: 1960, atk: 1.2"),("hp: 2270, atk: 1.45","hp: 2050, atk: 0.95"),
 ("hp: 2395, atk: 0.75","hp: 2340, atk: 0.64"),("hp: 3130, atk: 0.95","hp: 3130, atk: 0.8"),("hp: 3355, atk: 1.6","hp: 3355, atk: 1.2"),("hp: 3985, atk: 1.15","hp: 3800, atk: 0.78"),("hp: 2780, atk: 0.95","hp: 3200, atk: 0.75"),
 ("name: '固い守り', taken: 0.6","name: '固い守り', taken: 0.75"),
 ("rarity: Object.freeze({ N: 0, U: 0.06, R: 0.12, L: 0.2 })","rarity: Object.freeze({ N: 0, U: 0.08, R: 0.16, L: 0.28 })"),
 ("power: 48, rank: 4, guts: 62","power: 54, rank: 4, guts: 60"),("claw: Object.freeze({ power: 22","claw: Object.freeze({ power: 25"),("scythe: Object.freeze({ power: 24","scythe: Object.freeze({ power: 27"),
],
'39-beat-quest-turn.jsx':[("const power = adventure ? 1.5 * (st.armed ? 1 : m.adventurePower || 1) : 1;","const power = adventure ? 1.5 * (st.armed ? (t && t.from !== 'arm' ? BEAT_QUEST_ARM_RULE.ownPower : 1) : m.adventurePower || 1) : 1;"),("const ratio = Math.min(0.5, Math.max(0, 1 - dmg / ideal))","const ratio = Math.min(st.armed ? BEAT_QUEST_ARM_RULE.ownLift : 0.5, Math.max(0, 1 - dmg / ideal))")],
'39-beat-quest-arm.jsx+':[("gutsStart: 60, gutsRound: 25,","gutsStart: 60, gutsRound: 25,\n  ownPower: 0.6, ownLift: 0.1, // 空いた枠を埋める自分の技: 威力に掛ける数と、小さい一撃を補う分の上限(前は 1 と 0.5。武器を持たない方が早かった・r1223-404)")],
'39-beat-quest.jsx':[("BEAT_QUEST_EXP_EASY = Object.freeze({ to: 10, join: 10 })","BEAT_QUEST_EXP_EASY = Object.freeze({ to: 20, join: 10 })")],
}
for f,l in CH.items():
    p=os.path.join(P,f.rstrip('+')); s=open(p,encoding='utf8').read()
    for a,b in l:
        if s.count(a)!=1: sys.exit(f'{f}: 当たりが {s.count(a)} か所: {a}')
        s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
print('当てた')
