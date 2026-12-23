// 保存データ・ランキングなどを守る検査を、名前で見分ける。run-checks.js(手元と夜の分け方)と wide-checks-merge.js(不安定な赤の扱い)が使う。
// まとめの仕事は少しのファイルしか取り寄せないので、ここは何も読み込まない。
'use strict';
const PROTECT_NAME_RE = /(save|storage|ranking|(?<!un)lock|backup|migrat|restore|mhsave|released|supabase|pending-resend|first-timer)/i;
const PROTECT_LOOK_RE = /(landscape|-fit|layout|shot|wrap|scroll|-ui-)/i;
const PROTECT_RE = { test: c => PROTECT_NAME_RE.test(c) && !PROTECT_LOOK_RE.test(c) };
module.exports = { PROTECT_RE };
