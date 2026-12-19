// 未公開：ビークエ専用、終戦の勝利候補だけを記録する。報酬ではない。
// 既存のセーブ・周回帯・集計を変更しない。正規の全報酬を一括確定できるまで既定 OFF。
// 1勝=1周は試験値。日時ではなく戦闘開始前に確保したIDで重複を防ぐ。
function makeMHBqQuickReceiptV1({ enabled = false, indexedDb, database = 'mh_bq_quick_claim_v1' } = {}) {
  const store = 'claims';
  const validId = v => typeof v === 'string' && /^[A-Za-z0-9_:-]{1,128}$/.test(v);
  const validParams = p => p && validId(p.battleId) && validId(p.quickRunId) && p.battleId !== p.quickRunId && (p.kind === 'story' || p.kind === 'training');
  const reply = (p, status, reason) => ({status, paid:false, battleId:validId(p?.battleId) ? p.battleId : null, ...(reason ? {reason} : {})});
  function open(factory) {
    return new Promise((resolve,reject) => {
      const r = factory.open(database, 1); let gaveUp = false;
      r.onupgradeneeded = () => { r.result.createObjectStore(store, {keyPath:'battleId'}); };
      r.onblocked = () => { gaveUp=true; reject(new Error('db-blocked')); };
      r.onerror = () => reject(r.error || new Error('db-error'));
      r.onsuccess = () => {
        const db=r.result;
        db.onversionchange = () => db.close();
        if(gaveUp) db.close(); else resolve(db);
      };
    });
  }
  async function run(op, input) {
    // イベントの引数を await をまたいで保持しない（呼び元でオブジェクトを使い回しても変わらない）。
    const p=input && {battleId:input.battleId, quickRunId:input.quickRunId, kind:input.kind, won:input.won, loops:input.loops};
    if(enabled !== true) return reply(p,'blocked','disabled');
    if(!validParams(p) || (op==='settle' && (p.won !== true || p.loops !== 1))) return reply(p,'blocked','ineligible');
    let db;
    try {
      const factory = indexedDb || globalThis.indexedDB;
      if(!factory) return reply(p,'blocked','storage-unavailable');
      db = await open(factory);
      return await new Promise((resolve,reject) => {
        const tx = op==='read' ? db.transaction(store,'readonly') : db.transaction(store,'readwrite',{durability:'strict'});
        if(op!=='read' && tx.durability!=='strict'){tx.abort();reject(new Error('durability'));return;}
        const rows = tx.objectStore(store); let outcome;
        tx.onerror = () => {};  // abort で一度だけ決着。request の成功は commit 成功ではない。
        tx.onabort = () => reject(tx.error || new Error('aborted'));
        tx.oncomplete = () => resolve(outcome || reply(p,'blocked','empty-transaction'));
        const read = rows.get(p.battleId);
        read.onsuccess = () => {
          const row=read.result;
          if(row!==undefined && (row?.v!==1 || row.battleId!==p.battleId || row.quickRunId!==p.quickRunId || row.kind!==p.kind || !['armed','pending','void'].includes(row.state) || (row.state==='pending' ? row.loops!==1 : row.loops!==0))){
            outcome=reply(p,'blocked','mismatch-or-damaged'); return;
          }
          if(!row) {
            if(op!=='begin') {outcome=reply(p,'blocked','not-armed'); return;}
            rows.add({v:1,battleId:p.battleId,quickRunId:p.quickRunId,kind:p.kind,state:'armed',loops:0});
            outcome=reply(p,'armed'); return;
          }
          if(op==='read') {outcome=reply(p,row.state);return;}
          if(row.state==='pending') {outcome=reply(p,'duplicate');return;}
          if(row.state==='void') {outcome=reply(p,'blocked','void');return;}
          if(op==='begin') {outcome=reply(p,'armed');return;}
          if(op==='abandon') {rows.put({...row,state:'void'});outcome=reply(p,'void');return;}
          rows.put({...row,state:'pending',loops:p.loops});outcome=reply(p,'pending');
        };
      });
    } catch (_) {return reply(p,'blocked','storage-error');} finally {if(db) db.close();}
  }
  return Object.freeze({begin:p=>run('begin',p),settle:p=>run('settle',p),read:p=>run('read',p),abandon:p=>run('abandon',p)});
}
// 既存版に出る振る舞いは変えない。試験時だけ factory で別DBを注入する。
const MHBqQuickReceiptV1 = makeMHBqQuickReceiptV1();
