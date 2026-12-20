// モンサクβ4。DBへ接続せず、予行・本番・確認と、旧版の仕様との一致を調べる。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { findTrio, forbiddenIn, stripComments, isReadOnly } = require('../supabase-apply');
const read = file => fs.readFileSync(file, 'utf8');
const migration = name => read(path.resolve(__dirname, '../../supabase/migrations', name));
const trio = findTrio('monsuc-rank/MONSUC_RANK_BETA4');
assert.ok(trio, 'β4の予行・本番・確認のSQLがそろっている');
const [rehearse, apply, verify] = trio.files.map(read);
assert.equal(apply, migration('202612200001_monsuc_rank_beta4.sql'));
for (const sql of [rehearse, apply, verify]) assert.equal(forbiddenIn(sql), null);
assert.ok(isReadOnly(verify));
assert.match(stripComments(rehearse), /rollback;\s*$/i);
assert.doesNotMatch(stripComments(rehearse), /\bcommit\b/i);
assert.match(apply, /commit;\s*$/i);
assert.ok(rehearse.includes(apply.slice(0, apply.lastIndexOf('commit;'))), '予行と適用が同じ');
const clean = stripComments(apply).replace(/\s+/g, ' ');
assert.match(clean, /check \(rank_beta in \(1, 2, 3, 4\)\)/);
assert.doesNotMatch(clean.replace(/\$\$.*?\$\$/g, ''), /\b(update|insert|delete|truncate|drop (?!constraint monsuc_finishes_rank_beta_check))\b/i);

// 見せる列・非表示・順位を付ける範囲はβ3と同じ。β1〜3のビューを定義し直さない。
const views = sql => sql.match(/create or replace view [^;]+;/gi);
const previous = migration('202612040002_monsuc_rank_beta3.sql');
assert.deepEqual(views(apply), views(previous).map(v => v.replace('_beta3', '_beta4').replace('rank_beta = 3', 'rank_beta = 4')));
for (const suffix of ['', '_beta2', '_beta3', '_beta4']) {
  assert.ok(clean.includes('select place into all_place from public.monsuc_rank_all' + suffix + ' where run_id = id;'));
  assert.ok(clean.includes('select place into lineage_place from public.monsuc_rank_lineage' + suffix + ' where run_id = id;'));
}

// 版の照合 → 既存の採点・鍵の検査 → 重複のときは版・助手を更新しない。
assert.match(clean, /monsuc_rank_submit_beta4\([^;]*select public\.monsuc_rank_submit_for_beta\(p_owner, p_key, p_row, 4\)/);
assert.match(clean, /'beta_mismatch'[^;]*; end if; result := public\.monsuc_rank_submit_v6\(p_owner, p_key, p_row\);/);
assert.match(clean, /if result->>'reason' = 'dup' then (?:(?!update).)*?else if p_beta in \(2, 3, 4\) then update/);
assert.equal((clean.match(/update public\.monsuc_finishes [^;]*where run_id = id and owner_id = p_owner/g) || []).length, 2);
assert.match(clean, /revoke all on function public\.monsuc_rank_submit_for_beta\([^)]*\) from public, anon, authenticated, service_role;/);
console.log('OK: モンサクβ4のSQLの同期、旧版との分離、登録先と採点手順（静的検査）');
