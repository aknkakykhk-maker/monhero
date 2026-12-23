// 枝 claude/beat-look-fixes-1222 の「金具の板」の作りを、そのまま取り出して CSS にする(見本を並べる時だけに使う)
const src = require('child_process').execFileSync('git', ['show', `${process.env.GEAR_REV || 'origin/claude/beat-look-fixes-1222'}:monster-hero/src/parts/41-game-buttons.jsx`], { cwd: __dirname, encoding: 'utf8', maxBuffer: 1 << 26 });
const from = src.indexOf('const gearPlateSvg'), to = src.indexOf('const ensureGearPlateCss');
module.exports = new Function(src.slice(from, to) + '\nreturn { gearPlateSvg, GEAR_PLATE_TONES, GEAR_PLATE_MARKS, gearPlateMark, gearPlateCss };')();
