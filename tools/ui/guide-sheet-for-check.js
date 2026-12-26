// 窓の部品の本物(42-refresh-windows.jsx の AssistantGuideSheet・AssistantIntroSheet)を、画面の切れ端だけを描く検査から使う。
//   外側の ModalSheet は、題・中身・足をそのまま出す入れ物に替える(出し先が body なので、サーバー描画では描けない)。
//   使い方: const { AssistantGuideSheet } = guideSheets(React, { AssistantFace, assistantById, ASSISTANT_LIST })
'use strict';
const fs = require('fs'), path = require('path');
const babel = require('@babel/core');
const FILE = path.join(__dirname, '../../monster-hero/src/parts/42-refresh-windows.jsx');
module.exports.guideSheets = (React, scope) => {
  const h = React.createElement;
  const base = {
    React, bubbleWrap: (t) => t, bubbleWrapStyle: () => undefined, AssistantFace: () => null, assistantById: () => null, ASSISTANT_LIST: [], RF_H: '', RF_NM: '', RF_GOLD: '', RF_POLISH: '', RF_CARVE: '', rfStone: () => '',
    ModalSheet: ({ title, label, onClose, footer, dataProps, children }) => h('div', { role: 'dialog', 'aria-label': label, 'data-sheet-outside': onClose ? '' : undefined, ...dataProps }, title, children, footer),
    ModalSheetButton: ({ kind, back, className, children, ...rest }) => h('button', { type: 'button', ...rest }, children), ...scope,
  };
  const { code } = babel.transformSync(fs.readFileSync(FILE, 'utf8'), { presets: [[require.resolve('@babel/preset-react'), { runtime: 'classic' }]], filename: 'guide-sheets.jsx' });
  const names = Object.keys(base);
  return new Function(...names, `${code}\nreturn { AssistantGuideSheet, AssistantIntroSheet, assistantGuideText };`)(...names.map((n) => base[n]));
};
