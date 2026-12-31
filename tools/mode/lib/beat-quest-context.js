'use strict';
const vm = require('node:vm');

// 譜面を何万枚も作る時などに、Math などを引くたびに外側のオブジェクトとの仲介を通さない。
// 毎回新しい VM に、検査で指定した道具だけを渡す。乱数・時計・保存の状態を次の例に持ち越さない。
module.exports = function questContext(globals) {
  if (!vm.constants?.DONT_CONTEXTIFY) return vm.createContext(globals);
  return Object.assign(vm.createContext(vm.constants.DONT_CONTEXTIFY), globals);
};
