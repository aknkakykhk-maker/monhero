// ビートクエストの強い炎・当たり・雷の絵の場所の表。★手で直さない(作り直し: node tools/mode/beat-quest-power-bake.js)
//   組の名前: { src 画像, size [幅, 高さ], sprites { 絵の名前: [x, y, 幅, 高さ] } }。端末で焼かずに画像を読むので、どの端末でも同じ見た目になる
const BEAT_QUEST_POWER_SHEETS = {
  "hit":{"src":"images/fx/battle/bq-power-hit.webp?v=418c54ac5776","size":[1352,1570],"sprites":{"pwShock":[0,0,520,520],"pwStar":[524,0,520,520],"pwDust0":[0,524,560,230],"pwDust1":[564,524,560,230],"pwDust2":[0,758,560,230],"pwDust3":[564,758,560,230],"pwDust4":[0,992,560,230],"pwDust5":[564,992,560,230],"pwDust6":[0,1226,560,230],"pwDust7":[564,1226,560,230],"pwRock0":[1128,1226,110,110],"pwRock1":[1242,1226,110,110],"pwRock2":[0,1460,110,110],"pwRock3":[114,1460,110,110]}}
};
