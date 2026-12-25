// ビートクエストの強い炎・当たり・雷の絵の場所の表。★手で直さない(作り直し: node tools/mode/beat-quest-power-bake.js)
//   組の名前: { src 画像, size [幅, 高さ], sprites { 絵の名前: [x, y, 幅, 高さ] } }。端末で焼かずに画像を読むので、どの端末でも同じ見た目になる
const BEAT_QUEST_POWER_SHEETS = {
  "fire":{"src":"images/fx/battle/bq-power-fire.webp?v=05d64039946a","size":[1372,1468],"sprites":{"pwFire0":[0,0,340,400],"pwFire1":[344,0,340,400],"pwFire10":[688,0,340,400],"pwFire11":[1032,0,340,400],"pwFire2":[0,404,340,400],"pwFire3":[344,404,340,400],"pwFire4":[688,404,340,400],"pwFire5":[1032,404,340,400],"pwFire6":[0,808,340,400],"pwFire7":[344,808,340,400],"pwFire8":[688,808,340,400],"pwFire9":[1032,808,340,400],"pwHeat":[0,1212,256,256],"pwSmoke0":[260,1212,220,220],"pwSmoke1":[484,1212,220,220],"pwSpark":[708,1212,120,24]}}};
