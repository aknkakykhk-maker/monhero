#!/usr/bin/env node
// deployed-check.js(本番の版の確かめ)の見分け方を見張る(2026-12-24 #10728)。通信はしない。
//   検査の途中でほかの PR が公開されただけなら緑。main のどの版とも合わない・公開が30分以上遅れている・見届けで前の版のままなら赤。
'use strict';
const clock = require('../site-time');
const { decide, commitsAt, LIMIT_MIN } = require('./deployed-check');
let ng = 0;
const check = (name, ok, why = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || !why ? '' : ` — ${why}`}`); if (!ok) ng++; };
const base = { found: 'abc', includesRef: true, newest: true, minutes: 5, waiting: false };
const is = (over) => decide({ ...base, ...over }).ok;

check('本番が、手元の main より新しい、いまの main の版なら緑', is({}));
check('公開から時間がたっていても、いまの main の版なら緑', is({ minutes: 600 }));
check('main のどの版とも合わなければ赤', !is({ found: undefined, includesRef: false }) && !is({ found: undefined, waiting: true }));
check('新しい main を公開している最中(30分以内)なら緑', is({ newest: false, minutes: LIMIT_MIN - 1 }) && is({ newest: false, includesRef: false, minutes: 0 }));
check('新しい main が入って30分たっても前の版なら赤', !is({ newest: false, minutes: LIMIT_MIN }) && !is({ newest: false, includesRef: false, minutes: 90 }));
check('公開の見届け(--wait)では、比べる相手を含む版が出るまで赤', !is({ waiting: true, includesRef: false, newest: false, minutes: 1 }));
check('公開の見届けの間に次の main が公開されても、比べる相手を含むなら緑', is({ waiting: true }));
// 版の日時から main のコミットを名指しできる(手元の履歴で確かめる)
const tip = clock.commit('HEAD'), at = clock.asJst(clock.at(tip)), hit = commitsAt(tip, at);
check('いまの版の日時から、その版のコミットが見つかる', hit.length > 0 && hit.every((c) => clock.asJst(clock.at(c)) === at), `${at} → ${hit.join(' ')}`);
check('main に無い日時なら、何も見つからない', commitsAt(tip, '2020-01-01 00:00').length === 0);
console.log(ng ? `${ng}件のNGがあります` : 'すべてOK');
process.exit(ng ? 1 : 0);
