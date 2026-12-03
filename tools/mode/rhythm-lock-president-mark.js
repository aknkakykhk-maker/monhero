// 公開中の曲の錠(譜面・演奏のノーツ・音源の控え)を書き換えるとき、社長の決めごとの印を求める(2026-12-03)。
// 社長「既存曲は俺が指示したとき以外は絶対に譜面変えない仕組みはできてるよね？」→「ふさぐ」(台帳 2026-12-03「既存曲の譜面」の行)。
//
// ・控えにある曲(既存曲)の指紋が変わる・消えるときだけ、--reason に台帳の印が要る。新曲を控えに足すだけなら要らない
// ・印は --reason の中の 台帳「<台帳のその行の文字列(8文字以上)>」。台帳(docs/rules/PRESIDENT_DECISIONS.md)に、
//   その文字列を含み「社長」の名がある決めごとの行(- 20xx-… で始まる)が実在しなければ断る
//   例: --reason "Glass Crown の MASTER を直す 台帳「2026-12-05 r1205-003 ビート部(Glass Crown」"
'use strict';
const fs=require('fs'),path=require('path');
const LEDGER=path.resolve(__dirname,'../../docs/rules/PRESIDENT_DECISIONS.md');
// 台帳の行のうち、印に使える行(社長の決めごと)
const ledgerLines=(file=LEDGER)=>fs.existsSync(file)?fs.readFileSync(file,'utf8').split('\n').filter(l=>/^- 20\d\d-\d\d-\d\d/.test(l)&&l.includes('社長')):[];
// --reason の中の印を台帳で探す。見つかればその行、無ければ null
const findMark=(reason,lines=ledgerLines())=>{
  for(const m of String(reason||'').matchAll(/台帳「([^」]{8,})」/g)){const line=lines.find(l=>l.includes(m[1]));if(line)return {mark:m[1],line};}
  return null;};
// 既存曲で変わる・消える控えの名前
const touchedExisting=(old,current,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b))=>
  Object.keys(old||{}).filter(k=>!Object.prototype.hasOwnProperty.call(current||{},k)||!same(old[k],current[k]));
// 既存曲が変わるのに印が無ければ例外で止める
const requireMark=(reason,old,current,{tool,same}={})=>{
  const touched=touchedExisting(old,current,same);
  if(!touched.length)return {touched,mark:null};
  const found=findMark(reason);
  if(!found)throw new Error(`既存曲の控え(${touched.length}件: ${touched.slice(0,6).join(' ')}${touched.length>6?' …':''})が変わる。`
    +`既存曲の譜面は社長が指示したときだけ変える(台帳 2026-12-03「既存曲の譜面」)。--reason に 台帳「<台帳のその指示の行の文字列 8文字以上>」を入れる`
    +`(例: 台帳「2026-12-05 r1205-003 ビート部(…」)。台帳に社長の決めごとが無いなら、変えずに元へ戻す${tool?`(${tool})`:''}`);
  return {touched,mark:found.mark};};
module.exports={LEDGER,ledgerLines,findMark,touchedExisting,requireMark};
