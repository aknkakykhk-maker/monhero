// 贈った時にまとめて保存する部品(本物)を、vm の入れ物へ入れる。助手まわりの検査が 56-assistant-peer.jsx を読む時に使う。
//   saveStoredValuesOrRollback(11-masu-progression.jsx)と msxSetOrThrow(56-monhero-success-store.jsx)は、本体から切り出した本物。
//   storage: true なら 25-storage.jsx も本物を入れる(ctx.window に localStorage が要る)。偽なら ctx の storeGet / storeSet のまま
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const PARTS = path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts');
const read = (f) => fs.readFileSync(path.join(PARTS, f), 'utf8');
const cut = (file, from, to) => {
  const src = read(file), a = src.indexOf(from), b = src.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error(`${file} から切り出せない: ${from}`);
  return src.slice(a, b);
};
const installGiftSave = (ctx, { storage = false } = {}) => {
  if (storage) vm.runInContext(cut('25-storage.jsx', 'const _memStore', '// ===== 数の入れ物'), ctx);
  else vm.runInContext('var checkOtherTab = () => {}; var isOtherTabAhead = () => false; var probeStorageWritable = () => true;', ctx);
  vm.runInContext(cut('11-masu-progression.jsx', 'const saveStoredValuesOrRollback', 'const saveTranscendFruitPair'), ctx);
  vm.runInContext(cut('56-monhero-success-store.jsx', 'const msxSetOrThrow', 'const msxSaveRunNow'), ctx);
  vm.runInContext('var __asked = 0; var __askText = "", msxStorageAsk = (ng, text) => { if (ng === true) { __asked += 1; __askText = text; } };', ctx);
};
module.exports = { installGiftSave };
