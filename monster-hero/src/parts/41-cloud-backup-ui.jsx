// ===== クラウドに預ける 段2: 窓(2026-12-11 開発部クラフト・r1211-013/014/015) =====
// 止め絵: docs/progress/google-backup-plan-2026-12-11/shot-2〜5-*.png(ログイン前・ログイン後・食い違い・戻す前の確認)
// 中身の処理は 26-cloud-auth.jsx・26-cloud-save.jsx。公開の印 CLOUD_BACKUP_PUBLIC_RELEASE が false のあいだは、
// デバッグ設定「データを用意する」の⑤からだけ開く。X ログインはあと回し(r1211-015)なので Google の入口だけ
const cloudFmtTime = (value) => {
  const t = typeof value === 'number' ? value : Date.parse(value);
  if (!Number.isFinite(t) || t <= 0) return '—';
  const d = new Date(t);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const cloudFmtNum = (n) => (Number.isFinite(Number(n)) && n !== null ? Math.floor(Number(n)).toLocaleString() : '—');
const cloudFmtSize = (n) => (Number.isFinite(Number(n)) && n > 0 ? `${(Number(n) / 1048576).toFixed(2)} MB` : '—');

const CloudSummaryCard = ({ title, sub, summary, fresh = false, data }) => (
  <div {...(data || {})} className={`rounded-2xl p-3 ${fresh ? 'border-2 border-[#fde047] bg-[#2a2610]' : 'border border-[var(--mh-border)] bg-[var(--mh-surface-low)]'}`}>
    <div className="flex items-center gap-2 min-w-0">
      <div className="min-w-0 flex-1">
        <div className="text-[16px] font-black leading-tight truncate">{title}</div>
        <div className="text-[11px] font-bold text-[var(--mh-muted)] truncate">{sub}</div>
      </div>
      {fresh && <span className="shrink-0 rounded-lg bg-[#fde047] px-2 text-[11px] font-black leading-5 text-[#3b2f00]">新しい</span>}
    </div>
    <div className="mt-2 grid grid-cols-3 gap-1.5">
      {[['ブリーダーLv', cloudFmtNum(summary && summary.lv)], ['マスモン', summary && summary.mons !== null && summary.mons !== undefined ? `${cloudFmtNum(summary.mons)}体` : '—'], ['ダイヤ', cloudFmtNum(summary && summary.gold)]].map(([k, v]) => (
        <div key={k} className="min-w-0 rounded-xl border border-[var(--mh-border)] bg-black/20 px-1 py-1.5 text-center">
          <div className="text-[10px] font-bold text-[var(--mh-muted)] truncate">{k}</div>
          <div className="text-[13px] font-black tabular-nums truncate">{v}</div>
        </div>
      ))}
    </div>
  </div>
);

function CloudBackupSheet({ onClose }) {
  const [session, setSession] = useState(() => cloudReadSession());
  const [slots, setCloudSlots] = useState(null);
  const [view, setView] = useState('main'); // main / conflict / restore / forget
  const [conflict, setConflict] = useState(null);
  const [busy, setBusy] = useState('');
  const [cstate, setCstate] = useState(() => cloudReadState());
  const [note, setNote] = useState('');

  const reload = useCallback(async () => {
    const s = await mhCloudGetSession();
    setSession(s);
    setCloudSlots(s ? await mhCloudReadSlots(s) : null);
    setCstate(cloudReadState());
  }, []);
  useEffect(() => { reload(); }, [reload]);
  useEffect(() => {
    const onAuto = () => reload();
    window.addEventListener('mh-cloud-auto', onAuto);
    return () => window.removeEventListener('mh-cloud-auto', onAuto);
  }, [reload]);
  // 食い違いで自動が止まっているとき、選ぶ窓を開く
  const openConflict = () => run('読んでいます…', async () => {
    const s = await mhCloudGetSession();
    const sl = s ? await mhCloudReadSlots(s) : null;
    setConflict({ cloud: sl && sl.latest }); setView('conflict');
  });

  const run = async (label, fn) => {
    setBusy(label); setNote('');
    try { return await fn(); } finally { setBusy(''); }
  };
  const backupNow = () => run('預けています…', async () => {
    const r = await mhCloudBackupNow();
    if (r.ok) { setNote(`預けました(${cloudFmtTime(r.at)})`); await reload(); return; }
    if (r.reason === 'conflict') { setConflict(r); setView('conflict'); return; }
    setNote(cloudSaveReasonText(r.reason));
  });
  const restore = (fromSlot, backupSlot) => run('戻しています…', async () => {
    const r = await mhCloudRestore(fromSlot, backupSlot);
    if (r.ok && r.reload) { setNote('戻しました。ゲームを開き直します'); setTimeout(() => window.location.reload(), 900); return; }
    setNote(cloudSaveReasonText(r.reason)); setView('main');
  });
  const keepLocal = () => run('預けています…', async () => {
    const r = await mhCloudKeepLocal();
    setNote(r.ok ? 'この端末のデータを預けました' : cloudSaveReasonText(r.reason));
    setView('main'); await reload();
  });
  const forget = () => run('消しています…', async () => {
    const r = await mhCloudForget();
    setNote(r.ok ? 'クラウドのデータを消しました' : cloudSaveReasonText(r.reason));
    setView('main'); await reload();
  });
  const signOut = () => run('外しています…', async () => {
    await mhCloudSignOut(); setSession(null); setCloudSlots(null); setNote('つなぎを外しました');
  });
  const signIn = () => run('開いています…', async () => {
    const r = await mhCloudSignIn('google');
    if (!r.ok) setNote(cloudAuthReasonText(r.reason));
  });

  const latest = slots && slots.latest;
  const local = cloudSummaryOf(cloudCollectLocal());
  const disabled = !!busy;
  const msg = (busy || note) && <p data-cloud-note className="text-[11px] font-bold text-amber-200">{busy || note}</p>;

  let title = 'クラウドに預ける';
  let body; let footer;
  if (!session) {
    body = (
      <>
        <PlateButton wide data-cloud-signin="google" disabled={disabled} onClick={signIn}>Google でつなぐ</PlateButton>
        <div className="rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3">
          <div className="text-[11px] font-bold text-[var(--mh-muted)]">預けるもの</div>
          <div className="mt-1 text-[13px] font-black">この端末のセーブデータだけ</div>
          <div style={JA_LABEL_STYLE} className="mt-1 text-[11px] font-bold leading-relaxed text-[var(--mh-muted)]">メールアドレスや名前はゲームに出しません。いつでも外せます。</div>
        </div>
        {msg}
      </>
    );
  } else if (view === 'conflict') {
    title = 'どちらのデータで遊びますか';
    const cloud = conflict && conflict.cloud;
    body = (
      <>
        <p style={JA_LABEL_STYLE} className="text-[13px] font-bold leading-relaxed">別の端末で預けたデータが、クラウドにあります。</p>
        <CloudSummaryCard data={{ 'data-cloud-conflict-card': 'cloud' }} title="クラウド" sub={`最後に預けた ${cloudFmtTime(cloud && cloud.saved_at)}`} summary={cloud && cloud.summary} fresh/>
        <CloudSummaryCard data={{ 'data-cloud-conflict-card': 'local' }} title="この端末" sub="いま遊んでいるデータ" summary={local}/>
        <p style={JA_LABEL_STYLE} className="text-[11px] font-bold leading-relaxed text-[var(--mh-muted)]">選ばなかった方も控えに残るので、あとから戻せます。</p>
        {msg}
      </>
    );
    footer = (
      <div className="flex gap-2 w-full">
        <PlateButton thin className="flex-1" data-cloud-keep="local" disabled={disabled} onClick={keepLocal}>この端末</PlateButton>
        <PlateButton className="flex-1" data-cloud-keep="cloud" disabled={disabled} onClick={() => restore('latest', 'not_chosen')}>クラウド ▶</PlateButton>
      </div>
    );
  } else if (view === 'restore') {
    title = 'クラウドのデータで戻します';
    body = (
      <>
        <div className="rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3">
          <div className="text-[11px] font-bold text-[var(--mh-muted)]">戻すデータ</div>
          <div className="text-[20px] font-black tabular-nums">{cloudFmtTime(latest && latest.saved_at)}</div>
          <div className="text-[11px] font-bold text-[var(--mh-muted)]">ブリーダーLv {cloudFmtNum(latest && latest.summary && latest.summary.lv)} · マスモン {cloudFmtNum(latest && latest.summary && latest.summary.mons)}体</div>
        </div>
        <div className="rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3">
          <div className="text-[11px] font-bold text-[var(--mh-muted)]">いまの端末のデータ</div>
          <div className="mt-1 text-[13px] font-black">戻す前に控えを取ります</div>
          <div style={JA_LABEL_STYLE} className="mt-1 text-[11px] font-bold leading-relaxed text-[var(--mh-muted)]">控えはクラウドと端末の両方に残ります。</div>
        </div>
        <p style={JA_LABEL_STYLE} className="text-[11px] font-bold text-[var(--mh-muted)]">戻したあと、ゲームを開き直します。</p>
        {msg}
      </>
    );
    footer = (
      <div className="flex gap-2 w-full">
        <PlateButton thin className="flex-1" disabled={disabled} onClick={() => setView('main')}>キャンセル</PlateButton>
        <PlateButton className="flex-1" data-cloud-restore-go disabled={disabled} onClick={() => restore('latest', 'before_restore')}>戻す</PlateButton>
      </div>
    );
  } else if (view === 'forget') {
    title = 'クラウドのデータを消します';
    body = (
      <>
        <p style={JA_LABEL_STYLE} className="text-[13px] font-bold leading-relaxed">預けたデータと控えを、クラウドから全部消します。この端末のデータは消えません。</p>
        {msg}
      </>
    );
    footer = (
      <div className="flex gap-2 w-full">
        <PlateButton thin className="flex-1" disabled={disabled} onClick={() => setView('main')}>キャンセル</PlateButton>
        <PlateButton tone="danger" className="flex-1" data-cloud-forget-go disabled={disabled} onClick={forget}>消す</PlateButton>
      </div>
    );
  } else {
    body = (
      <>
        <div data-cloud-status className="rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3">
          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-[#34d399] bg-[#064e3b] px-2 text-[11px] font-black leading-5 text-[#a7f3d0]">つないでいます</span>
            <span className="ml-auto text-[11px] font-bold text-[var(--mh-muted)]">Google</span>
          </div>
          <div className="mt-2 text-[11px] font-bold text-[var(--mh-muted)]">最後に預けた日時</div>
          <div className="text-[20px] font-black tabular-nums">{latest ? cloudFmtTime(latest.saved_at) : 'まだ預けていません'}</div>
          {latest && <div className="text-[11px] font-bold text-[var(--mh-muted)]">{latest.device_id === cloudReadState().deviceId ? 'この端末から' : '別の端末から'} · {cloudFmtSize(latest.size_bytes)}</div>}
        </div>
        {cstate.conflictRev ? (
          <TapCard data-cloud-conflict-wait onClick={openConflict} className="rounded-2xl border-2 border-[#fde047] bg-[#2a2610] p-3 text-left">
            <div className="text-[13px] font-black">別の端末のデータがあります</div>
            <div className="text-[11px] font-bold text-[var(--mh-muted)]">どちらで遊ぶか選ぶまで、自動では預けません</div>
          </TapCard>
        ) : null}
        <LampToggle data-cloud-auto on={cstate.auto} label="自動で預ける" sub="遊びの区切りごと"
          onChange={(on) => { mhCloudSetAuto(on); setCstate(cloudReadState()); }}/>
        <PlateButton wide data-cloud-backup-now disabled={disabled} onClick={backupNow}>いま預ける</PlateButton>
        <div className="grid grid-cols-2 gap-2">
          <PlateButton thin data-cloud-restore disabled={disabled || !latest} onClick={() => setView('restore')}>クラウドから戻す</PlateButton>
          <PlateButton thin data-cloud-signout disabled={disabled} onClick={signOut}>つなぎを外す</PlateButton>
        </div>
        <button type="button" data-cloud-forget disabled={disabled || !slots || !(slots.latest || slots.before_restore || slots.not_chosen)}
          onClick={() => setView('forget')} className="min-h-[44px] text-[11px] font-bold text-[var(--mh-muted)] underline disabled:opacity-40">クラウドのデータを消す</button>
        {msg}
      </>
    );
  }

  return (
    <ModalSheet title={title} label="クラウドに預ける" onClose={busy ? null : onClose} dataProps={{ 'data-cloud-backup-sheet': view }}
      footer={footer || <ModalSheetButton back onClick={busy ? undefined : onClose}>閉じる</ModalSheetButton>}>
      <div className="flex flex-col gap-2">{body}</div>
    </ModalSheet>
  );
}
