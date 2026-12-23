// デバッグ設定の「公開する時の状態で見る」。ここは入り口だけ。
// 開き直しの間だけ残る合図(sessionStorage)を置いて開き直すと、index.html の先頭の mh-release-preview が受け取ってすぐ消し、
// その1回の読み込みの間だけ、保存と送信を外側から包んで、公開の印を入れる。
const RELEASE_PREVIEW_FLAG = 'mh_release_preview_once';
const BACKUP_PREVIEW_TEXT = '確認用の間は使えません'; // バックアップの書き出しと復元(60-app.jsx)。data/mhsave-backup.js も同じ文
function ReleasePreviewSwitch() {
  const now = RELEASE_PREVIEW;
  const [bout, setBout] = useState(() => !!(now && now.bout));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const start = () => {
    if (busy) return;
    try { window.sessionStorage.setItem(RELEASE_PREVIEW_FLAG, JSON.stringify({ at: Date.now() + 900, bout })); } catch (_) { setFailed(true); return; }
    setBusy(true); setTimeout(() => window.location.reload(), 900); // 書きかけの保存が終わるのを待つ(復元の後の開き直しと同じ長さ)
  };
  const button = 'mt-2 min-h-[44px] w-full rounded-xl text-[13px] font-black';
  return <section data-debug-release-preview className="mb-3 rounded-2xl border border-yellow-300/50 bg-yellow-950/25 p-3">
    <h3 className="text-[13px] font-black text-yellow-100">公開する時の状態で見る</h3>
    <p className="mt-1 text-[11px] font-bold text-yellow-100/90">大型アップデートを公開した時の画面を、いまのデータで見ます。見ている間に進めたことは保存されず、外へも送りません。画面の右の「確認用」を押すか、開き直すと終わります。</p>
    <p className="mt-1 text-[11px] font-bold text-yellow-100/90">見ている間は、ランキングへの登録、助手とのおしゃべり、マルチ、ログイン、あつ～る、バックアップの書き出しと復元は使えません。イベントの順位などは「読めない」と出ることがあります。初めて開く画面は、絵が出るまで少し時間がかかります。</p>
    {now ? <button type="button" data-release-preview-stop onClick={now.end} className={`${button} bg-yellow-300 text-slate-900`}>確認用を終わる</button> : <>
      <label className="mt-2 flex min-h-[44px] items-center gap-2 text-[12px] font-bold text-yellow-100">
        <input type="checkbox" data-release-preview-bout checked={bout} onChange={(e) => setBout(e.target.checked)} className="h-5 w-5"/>モンサクの新しい試合も入れる</label>
      <button type="button" data-release-preview-start disabled={busy} onClick={start} className={`${button} bg-yellow-300 text-slate-900`}>{busy ? '開き直しています' : '公開する時の状態で開き直す'}</button></>}
    {failed && <p role="alert" className="mt-2 text-[11px] font-bold text-rose-200">この端末では開けませんでした。データは変わっていません。</p>}
  </section>;
}
