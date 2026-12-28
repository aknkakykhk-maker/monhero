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
      {fresh && <span className="shrink-0 rounded-lg bg-[#fde047] px-2 text-[11px] font-black leading-5 text-[#3b2f00]">進んでいる</span>}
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

// 連携の説明(社長 2026-12-11「連携とか復元の説明もいれてほしい」)。できること・復元の手順・ファイルやコードとの違いを短く
const CloudLinkGuide = () => (
  <div data-cloud-link-guide className="rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3">
    <div className="text-[11px] font-bold text-[var(--mh-muted)]">連携するとできること</div>
    <ul className="mt-1 flex flex-col gap-1 text-[13px] font-bold leading-relaxed">
      <li style={JA_LABEL_STYLE}>・遊びの区切りごとに、セーブを自動で保存</li>
      <li style={JA_LABEL_STYLE}>・機種変更のときは、新しい端末で同じ Google と連携 →「クラウドから復元」</li>
    </ul>
    <div style={JA_LABEL_STYLE} className="mt-2 text-[11px] font-bold leading-relaxed text-[var(--mh-muted)]">「バックアップ」「復元」のタブは、ファイルやコードで自分で控えるやり方です。どちらも使えます。</div>
  </div>
);

// 控え(総点検8番・2026-12-22 社長「復元のボタンを足す」)。クラウドには最新のほかに控えが2つある。
//   戻すときは、いまのデータをもう一方の控えへ入れる。そこにあった控えは入れ替わって消えるので、押す前に必ず出す
const CLOUD_KEPT_SLOTS = Object.freeze([
  Object.freeze({ slot: 'not_chosen', other: 'before_restore', name: '選ばなかったデータ' }),
  Object.freeze({ slot: 'before_restore', other: 'not_chosen', name: '復元する前のデータ' }),
]);
const cloudKeptName = (slot) => (CLOUD_KEPT_SLOTS.find((k) => k.slot === slot) || {}).name || '';
const CloudReplaceWarning = ({ slot, row }) => (row ? (
  <div data-cloud-kept-replace={slot} className="rounded-2xl border-2 border-[#f87171] bg-[#3b1215] p-3">
    <div style={JA_WRAP_STYLE} className="text-[13px] font-black leading-snug">{jaWrap(`いま「${cloudKeptName(slot)}」に入っている控えは消えます`)}</div>
    <div className="mt-1 text-[11px] font-bold leading-relaxed text-[#fecaca]">{cloudFmtTime(row.saved_at)} · ブリーダーLv {cloudFmtNum(row.summary && row.summary.lv)} · マスモン {cloudFmtNum(row.summary && row.summary.mons)}体</div>
  </div>
) : null);

function CloudBackupSheet({ onClose, initialView = 'main', zIndex }) {
  const [session, setSession] = useState(() => cloudReadSession());
  const [slots, setCloudSlots] = useState(null);
  const [view, setView] = useState('main'); // main / conflict / restore / kept / keptConfirm / forget
  const [keptSlot, setKeptSlot] = useState('');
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
    window.addEventListener('mh-cloud-auth', onAuto);
    return () => { window.removeEventListener('mh-cloud-auto', onAuto); window.removeEventListener('mh-cloud-auth', onAuto); };
  }, [reload]);
  // 食い違いで自動が止まっているとき、選ぶ窓を開く
  const openConflict = () => run('読んでいます…', async () => {
    const s = await mhCloudGetSession();
    const sl = s ? await mhCloudReadSlots(s) : null;
    // 自分の書いた版だと分かったら、選ぶことは無い(次の区切りで続きを保存する)
    if (sl && cloudSettlePending(s, sl.latest)) { setView('main'); await reload(); return; }
    setConflict({ cloud: sl && sl.latest }); setView('conflict');
  });
  // 窓の外の知らせから開いたときは、すぐ選ぶ窓へ
  useEffect(() => { if (initialView === 'conflict') openConflict(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (label, fn) => {
    setBusy(label); setNote('');
    try { return await fn(); } finally { setBusy(''); }
  };
  const backupNow = () => run('保存しています…', async () => {
    const r = await mhCloudBackupNow();
    if (r.ok) { setNote(`保存しました(${cloudFmtTime(r.at)})`); await reload(); return; }
    if (r.reason === 'conflict') { setConflict(r); setView('conflict'); return; }
    setNote(cloudSaveReasonText(r.reason));
  });
  const restore = (fromSlot, backupSlot) => run('復元しています…', async () => {
    const r = await mhCloudRestore(fromSlot, backupSlot);
    if (r.ok && r.reload) { setView('done'); setTimeout(() => window.location.reload(), 900); return; }
    // 失敗したときは、端末のデータは変わっていない。控えは入れ替わっていることがあるので、一覧を読み直す
    setNote(r.reason === 'device_full' ? cloudSaveReasonText(r.reason) : `${cloudSaveReasonText(r.reason)}。この端末のデータはそのままです`); setView('main'); await reload();
  });
  const keepLocal = () => run('保存しています…', async () => {
    const r = await mhCloudKeepLocal();
    setNote(r.ok ? 'この端末のデータを保存しました' : cloudSaveReasonText(r.reason));
    setView('main'); await reload();
  });
  const forget = () => run('消しています…', async () => {
    const r = await mhCloudForget();
    setNote(r.ok ? 'クラウドのデータを消しました' : cloudSaveReasonText(r.reason));
    setView('main'); await reload();
  });
  const signOut = () => run('解除しています…', async () => {
    await mhCloudSignOut(); setSession(null); setCloudSlots(null); setNote('連携を解除しました');
  });
  const signIn = () => run('開いています…', async () => {
    const r = await mhCloudSignIn('google');
    if (!r.ok) setNote(cloudAuthReasonText(r.reason));
  });

  const latest = slots && slots.latest;
  const local = cloudSummaryOf(cloudCollectLocal());
  const disabled = !!busy;
  const msg = (busy || note) && <p data-cloud-note className="text-[11px] font-bold text-amber-200">{busy || note}</p>;

  let title = 'アカウント連携';
  let body; let footer;
  if (!session) {
    body = (
      <>
        <PlateButton wide data-cloud-signin="google" disabled={disabled} onClick={signIn}>Google で連携する</PlateButton>
        <CloudLinkGuide/>
        <div className="rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3">
          <div className="text-[11px] font-bold text-[var(--mh-muted)]">保存するもの</div>
          <div className="mt-1 text-[13px] font-black">この端末のセーブデータだけ</div>
          <div style={JA_LABEL_STYLE} className="mt-1 text-[11px] font-bold leading-relaxed text-[var(--mh-muted)]">メールアドレスや名前はゲームに出しません。連携はいつでも解除できます。</div>
        </div>
        {msg}
      </>
    );
  } else if (view === 'conflict') {
    title = 'どちらのデータで遊びますか';
    const cloud = conflict && conflict.cloud;
    // この端末の名前で保存された版なら「別の端末」と言わない。印と主のボタンは、保存した時刻でなく進み具合で決める(同じ・分からないなら、どちらにも付けない)
    const sameDevice = !!(cloud && cloud.device_id && cloud.device_id === cloudDeviceId());
    const ahead = cloudAheadSide(cloud && cloud.summary, local);
    body = (
      <>
        <p style={JA_LABEL_STYLE} className="text-[13px] font-bold leading-relaxed">{sameDevice ? '前に保存したデータと、いまのデータがちがいます。' : '別の端末で保存したデータが、クラウドにあります。'}</p>
        <CloudSummaryCard data={{ 'data-cloud-conflict-card': 'cloud' }} title="クラウド" sub={`最後に保存 ${cloudFmtTime(cloud && cloud.saved_at)}`} summary={cloud && cloud.summary} fresh={ahead === 'cloud'}/>
        <CloudSummaryCard data={{ 'data-cloud-conflict-card': 'local' }} title="この端末" sub="いま遊んでいるデータ" summary={local} fresh={ahead === 'local'}/>
        <p style={JA_LABEL_STYLE} className="text-[11px] font-bold leading-relaxed text-[var(--mh-muted)]">選んだ方で続きを遊びます。選ばなかった方は控えに残ります。</p>
        <CloudReplaceWarning slot="not_chosen" row={slots && slots.not_chosen}/>
        {msg}
      </>
    );
    footer = (
      <PlateRow className="w-full">
        <PlateButton thin={ahead !== 'local'} wide data-cloud-keep="local" disabled={disabled} onClick={keepLocal}>この端末 ▶</PlateButton>
        <PlateButton thin={ahead !== 'cloud'} wide data-cloud-keep="cloud" disabled={disabled} onClick={() => restore('latest', 'not_chosen')}>クラウド ▶</PlateButton>
      </PlateRow>
    );
  } else if (view === 'restore') {
    title = 'クラウドから復元します';
    body = (
      <>
        <CloudReplaceWarning slot="before_restore" row={slots && slots.before_restore}/>
        <div className="rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3">
          <div className="text-[11px] font-bold text-[var(--mh-muted)]">復元するデータ</div>
          <div className="text-[20px] font-black tabular-nums">{cloudFmtTime(latest && latest.saved_at)}</div>
          <div className="text-[11px] font-bold text-[var(--mh-muted)]">ブリーダーLv {cloudFmtNum(latest && latest.summary && latest.summary.lv)} · マスモン {cloudFmtNum(latest && latest.summary && latest.summary.mons)}体</div>
        </div>
        <div className="rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3">
          <div className="text-[11px] font-bold text-[var(--mh-muted)]">いまの端末のデータ</div>
          <div className="mt-1 text-[13px] font-black">復元する前に控えを取ります</div>
          <div style={JA_LABEL_STYLE} className="mt-1 text-[11px] font-bold leading-relaxed text-[var(--mh-muted)]">控えはクラウドと端末の両方に残ります。</div>
        </div>
        <p style={JA_LABEL_STYLE} className="text-[11px] font-bold text-[var(--mh-muted)]">復元したあと、ゲームを開き直します。</p>
        {msg}
      </>
    );
    footer = (
      <PlateRow className="w-full">
        <PlateButton thin wide disabled={disabled} onClick={() => setView('main')}>キャンセル</PlateButton>
        <PlateButton wide data-cloud-restore-go disabled={disabled} onClick={() => restore('latest', 'before_restore')}>復元する</PlateButton>
      </PlateRow>
    );
  } else if (view === 'done') {
    title = '復元しました';
    body = <p data-cloud-restored style={JA_WRAP_STYLE} className="py-4 text-center text-[16px] font-black leading-relaxed">{jaWrap('ゲームを開き直しています…')}</p>;
    footer = <PlateButton wide data-cloud-restored-reload onClick={() => window.location.reload()}>開き直す</PlateButton>;
  } else if (view === 'kept') {
    title = '控えから復元';
    body = (
      <>
        <p style={JA_WRAP_STYLE} className="text-[13px] font-bold leading-relaxed">{jaWrap('戻したいデータを選んでください。次の画面で確かめてから復元します。')}</p>
        {CLOUD_KEPT_SLOTS.map((k) => { const row = slots && slots[k.slot]; return row ? (
          <TapCard key={k.slot} data-cloud-kept={k.slot} onClick={() => { if (disabled) return; setNote(''); setKeptSlot(k.slot); setView('keptConfirm'); }} className="block w-full bg-transparent p-0 text-left">
            <CloudSummaryCard title={k.name} sub={`控えた日時 ${cloudFmtTime(row.saved_at)}${row.summary && row.summary.name ? ` · ${row.summary.name}` : ''}`} summary={row.summary}/>
          </TapCard>
        ) : null; })}
        {msg}
      </>
    );
    footer = <PlateButton thin wide data-mh-back disabled={disabled} onClick={() => setView('main')}>戻る</PlateButton>;
  } else if (view === 'keptConfirm') {
    const kept = CLOUD_KEPT_SLOTS.find((k) => k.slot === keptSlot) || CLOUD_KEPT_SLOTS[0];
    const row = slots && slots[kept.slot];
    title = 'この控えに戻しますか';
    body = (
      <>
        <CloudReplaceWarning slot={kept.other} row={slots && slots[kept.other]}/>
        <CloudSummaryCard data={{ 'data-cloud-kept-card': 'from' }} title={kept.name} sub={`戻すデータ · ${cloudFmtTime(row && row.saved_at)}`} summary={row && row.summary} fresh={false}/>
        <CloudSummaryCard data={{ 'data-cloud-kept-card': 'now' }} title="いまのデータ" sub={`「${cloudKeptName(kept.other)}」の控えに入れます`} summary={local}/>
        <p style={JA_WRAP_STYLE} className="text-[11px] font-bold text-[var(--mh-muted)]">{jaWrap('復元したあと、ゲームを開き直します。')}</p>
        {msg}
      </>
    );
    footer = (
      <PlateRow className="w-full">
        <PlateButton thin wide disabled={disabled} onClick={() => setView('kept')}>キャンセル</PlateButton>
        <PlateButton wide data-cloud-kept-go disabled={disabled || !row} onClick={() => restore(kept.slot, kept.other)}>復元する</PlateButton>
      </PlateRow>
    );
  } else if (view === 'forget') {
    title = 'クラウドのデータを消します';
    body = (
      <>
        <p style={JA_LABEL_STYLE} className="text-[13px] font-bold leading-relaxed">保存したデータと控えを、クラウドから全部消します。この端末のデータは消えません。</p>
        {msg}
      </>
    );
    footer = (
      <PlateRow className="w-full">
        <PlateButton thin wide disabled={disabled} onClick={() => setView('main')}>キャンセル</PlateButton>
        <PlateButton tone="danger" wide data-cloud-forget-go disabled={disabled} onClick={forget}>消す</PlateButton>
      </PlateRow>
    );
  } else {
    body = (
      <>
        <div data-cloud-status className="rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3">
          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-[#34d399] bg-[#064e3b] px-2 text-[11px] font-black leading-5 text-[#a7f3d0]">Google と連携中</span>
            
          </div>
          <div className="mt-2 text-[11px] font-bold text-[var(--mh-muted)]">最後に保存した日時</div>
          <div className="text-[20px] font-black tabular-nums">{latest ? cloudFmtTime(latest.saved_at) : 'まだ保存していません'}</div>
          {latest && <div className="text-[11px] font-bold text-[var(--mh-muted)]">{latest.device_id === cloudDeviceId() ? 'この端末から' : '別の端末から'} · {cloudFmtSize(latest.size_bytes)}</div>}
        </div>
        {cstate.conflictRev ? (
          <TapCard data-cloud-conflict-wait onClick={openConflict} className="rounded-2xl border-2 border-[#fde047] bg-[#2a2610] p-3 text-left">
            <div className="text-[13px] font-black">どちらのデータで遊びますか</div>
            <div style={JA_LABEL_STYLE} className="text-[11px] font-bold text-[var(--mh-muted)]">自動の保存は停止中</div>
          </TapCard>
        ) : null}
        <LampToggle data-cloud-auto on={cstate.auto} label="自動で保存" sub="遊びの区切りごと"
          onChange={(on) => { mhCloudSetAuto(on); setCstate(cloudReadState()); }}/>
        <PlateButton wide data-cloud-backup-now disabled={disabled} onClick={backupNow}>いま保存する</PlateButton>
        <div className="grid grid-cols-2 gap-2">
          <PlateButton thin data-cloud-restore disabled={disabled || !latest} onClick={() => setView('restore')}>クラウドから復元</PlateButton>
          <PlateButton thin data-cloud-signout disabled={disabled} onClick={signOut}>連携を解除</PlateButton>
        </div>
        {slots && (slots.not_chosen || slots.before_restore) ? <PlateButton thin wide data-cloud-kept-open disabled={disabled} onClick={() => { setNote(''); setView('kept'); }}>控えから復元</PlateButton> : null}
        <div data-cloud-restore-howto className="rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] p-3">
          <div className="text-[11px] font-bold text-[var(--mh-muted)]">機種変更のとき</div>
          <div style={JA_LABEL_STYLE} className="mt-1 text-[13px] font-bold leading-relaxed">新しい端末で同じ Google と連携し、「クラウドから復元」を押します。</div>
        </div>
        <button type="button" data-cloud-forget disabled={disabled || !slots || !(slots.latest || slots.before_restore || slots.not_chosen)}
          onClick={() => setView('forget')} className="min-h-[44px] text-[11px] font-bold text-[var(--mh-muted)] underline disabled:opacity-40">クラウドのデータを消す</button>
        {msg}
      </>
    );
  }

  return (
    <ModalSheet title={title} label="アカウント連携" onClose={busy || view === 'done' ? null : onClose} dataProps={{ 'data-cloud-backup-sheet': view }} {...(zIndex ? { zIndex } : {})}
      footer={footer || <ModalSheetButton back onClick={busy ? undefined : onClose}>閉じる</ModalSheetButton>}>
      <div className="flex flex-col gap-2">{body}</div>
    </ModalSheet>
  );
}

// ===== 窓の外の知らせ(ミハリの指摘3・2026-12-11) =====
// 自動で預けようとして別の端末のデータと食い違い、自動が止まったとき、どの画面にいても上に帯を出す。
// 押すと「どちらのデータで遊びますか」の窓を開く。✕ で閉じても、この起動の間だけ出さない(止まりは残る)
function CloudConflictNotice() {
  const [rev, setRev] = useState(() => (cloudReadSession() ? cloudReadState().conflictRev : null));
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const read = () => setRev(cloudReadSession() ? cloudReadState().conflictRev : null);
    window.addEventListener('mh-cloud-state', read);
    window.addEventListener('mh-cloud-auto', read);
    return () => { window.removeEventListener('mh-cloud-state', read); window.removeEventListener('mh-cloud-auto', read); };
  }, []);
  // 帯はお知らせの窓より手前に出るので、選ぶ窓も同じ手前に出す(下に隠れると、押しても何も起きないように見える)
  if (open) return <CloudBackupSheet initialView="conflict" zIndex={2147483646} onClose={() => { setOpen(false); setRev(cloudReadState().conflictRev); }}/>;
  if (!rev || hidden) return null;
  const node = (
    <div role="alert" data-cloud-conflict-notice
      className="fixed left-3 right-3 flex items-center gap-2 rounded-2xl border-2 border-[#fde047] bg-[#2a2610] p-2 text-white"
      style={{ top: 'calc(8px + env(safe-area-inset-top))', zIndex: 2147483646 }}>
      <button type="button" onClick={() => setOpen(true)} className="min-w-0 flex-1 min-h-[44px] p-1 text-left">
        <div style={JA_WRAP_STYLE} className="text-[13px] font-black leading-snug">{jaWrap('どちらのデータで遊びますか')}</div>
        <div className="text-[11px] font-bold text-[var(--mh-muted)]">自動の保存は停止中</div>
      </button>
      <PlateButton thin data-cloud-conflict-open className="shrink-0" onClick={() => setOpen(true)}>選ぶ ▶</PlateButton>
      <button type="button" aria-label="この知らせを閉じる" onClick={() => setHidden(true)}
        className="shrink-0 w-11 min-h-[44px] rounded-xl text-[16px] font-black text-[var(--mh-muted)]">✕</button>
    </div>
  );
  const target = typeof rotationAwarePortalTarget === 'function' ? rotationAwarePortalTarget() : null;
  return target && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(node, target) : node;
}

// 同じ端末でゲームを2つ開き、もう1つの画面が先に進んだとき(25-storage.jsx の markOtherTabAhead)。この画面は保存を止めてあるので、開き直してもらう
function OtherTabNotice() {
  const [show, setShow] = useState(() => isOtherTabAhead());
  useEffect(() => { const on = () => setShow(true); window.addEventListener(OTHER_TAB_EVENT, on); return () => window.removeEventListener(OTHER_TAB_EVENT, on); }, []);
  if (!show) return null;
  return (
    <ModalSheet title="ほかの画面でゲームが進んでいます" label="ほかの画面で進んでいるお知らせ" onClose={null} zIndex={2147483647} dataProps={{ 'data-other-tab-notice': 'true' }}
      footer={<PlateButton wide data-other-tab-reload onClick={() => { try { window.location.reload(); } catch (_) {} }}>開き直す</PlateButton>}>
      <p style={JA_WRAP_STYLE} className="text-[13px] font-bold leading-relaxed">{jaWrap('同じ端末で、ゲームが2つ開いています。この画面は古いままなので、保存を止めました。')}</p>
      <p style={JA_WRAP_STYLE} className="mt-2 text-[13px] font-bold leading-relaxed">{jaWrap('開き直すと、進んだ所から続けて遊べます。使わない方の画面は閉じてください。')}</p>
    </ModalSheet>
  );
}

// 大事な保存が読めなかったとき(25-storage.jsx の holdUnreadableSave)。保存は止めてある。「このまま始める」は、もう1度確かめてから
function SaveUnreadableNotice() {
  const [names, setNames] = useState(() => unreadableSaveNames());
  const [ask, setAsk] = useState(false);
  const [kept, setKept] = useState(''); // 読めなかった元のデータの控え('kept'・'lost'・'shut'。25-storage.jsx の keepUnreadableSave)
  useEffect(() => {
    const read = () => setNames(unreadableSaveNames());
    read();
    window.addEventListener(SAVE_UNREADABLE_EVENT, read);
    return () => window.removeEventListener(SAVE_UNREADABLE_EVENT, read);
  }, []);
  if (!names.length) return null;
  const reload = () => { try { window.location.reload(); } catch (_) {} };
  const start = async () => { if (await startWithoutUnreadableSave()) { setAsk(false); setNames([]); } else reload(); };
  const list = names.join('・');
  return (
    <ModalSheet title={ask ? 'このまま始めますか？' : 'データの一部を読めませんでした'} label="データを読めなかったお知らせ" onClose={null} zIndex={2147483647} dataProps={{ 'data-save-unreadable': ask ? 'ask' : 'main' }}
      footer={(
        <PlateRow className="w-full">
          <PlateButton thin wide data-save-unreadable-start onClick={ask ? start : async () => { setKept(await keepUnreadableSave()); setAsk(true); }}>このまま始める</PlateButton>
          {ask ? <PlateButton wide data-save-unreadable-back onClick={() => setAsk(false)}>戻る</PlateButton>
            : <PlateButton wide data-save-unreadable-reload onClick={reload}>開き直す</PlateButton>}
        </PlateRow>
      )}>
      {ask ? <>
        <p style={JA_WRAP_STYLE} className="text-[13px] font-bold leading-relaxed">{jaWrap(`${list}は、持っていない状態で始まります。${kept === 'shut' ? 'いまは端末に保存できないので、そのあとの進みは残らないことがあります。' : 'そのあとの進みは、この端末に保存されます。'}`)}</p>
        <p style={JA_WRAP_STYLE} className="mt-2 text-[13px] font-bold leading-relaxed">{jaWrap(cloudReadSession() ? 'クラウドのデータは変わりません。始めたあとに、画面の上の「どちらのデータで遊びますか」から戻せます。' : 'ほかのデータは、そのまま残ります。')}</p>
        {kept !== 'shut' && <p data-save-unreadable-kept={kept} style={JA_WRAP_STYLE} className="mt-2 text-[13px] font-bold leading-relaxed">{jaWrap(kept === 'kept' ? '読めなかった元のデータは、消さずにこの端末に残します。' : '読めなかった元のデータの控えを、残せませんでした。このまま始めると、この端末の元のデータは消えます。')}</p>}
      </> : <>
        <p style={JA_WRAP_STYLE} className="text-[13px] font-bold leading-relaxed">{jaWrap(`読めなかった物: ${list}`)}</p>
        <p style={JA_WRAP_STYLE} className="mt-2 text-[13px] font-bold leading-relaxed">{jaWrap('元のデータを消さないように、保存を止めました。「開き直す」を押すと、もう1度読みます。')}</p>
      </>}
    </ModalSheet>
  );
}

// 連携が知らないうちに外れたとき(サーバーが鍵の取り直しを断った)、HOME で1回だけ知らせる(2026-12-22 総点検72番)。
// 何も出ないと、自動の保存が止まったことに、設定を開くまで気づけない。押すと連携の窓を開く。どちらを押しても印は消す
function CloudLostNotice() {
  const lost = () => !!cloudLsGet(CLOUD_LOST_KEY) && !cloudReadSession();
  const [show, setShow] = useState(lost);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const read = () => setShow(lost());
    window.addEventListener('mh-cloud-auth', read);
    return () => window.removeEventListener('mh-cloud-auth', read);
  }, []);
  const done = () => { cloudLsDel(CLOUD_LOST_KEY); setShow(false); };
  if (open) return <CloudBackupSheet onClose={() => setOpen(false)}/>;
  if (!show) return null;
  return (
    <ModalSheet title="アカウント連携が切れました" label="アカウント連携のお知らせ" onClose={done} dataProps={{ 'data-cloud-lost-notice': 'true' }}
      footer={(
        <PlateRow className="w-full">
          <PlateButton thin wide data-cloud-lost-close onClick={done}>閉じる</PlateButton>
          <PlateButton wide data-cloud-lost-open onClick={() => { done(); setOpen(true); }}>連携し直す</PlateButton>
        </PlateRow>
      )}>
      <p style={JA_WRAP_STYLE} className="text-[13px] font-bold leading-relaxed">{jaWrap('クラウドへの自動の保存が止まっています。連携し直すと、続きから保存します。')}</p>
      <p style={JA_WRAP_STYLE} className="mt-2 text-[11px] font-bold leading-relaxed text-[var(--mh-muted)]">{jaWrap('この端末のデータと、保存ずみのデータは消えていません。')}</p>
    </ModalSheet>
  );
}

// ===== 段5: 設定の「データ引き継ぎ」の窓の入口(2026-12-11) =====
// 公開の印 CLOUD_BACKUP_PUBLIC_RELEASE が true なら全員に出す(2026-12-11 サイレント公開)。false に戻すと、デバッグ設定を開いたことのある端末(mh_debug_entry_v1)にだけ出る。
// 今までの引き継ぎ(コード・.mhsave)はそのまま。この札はその上に足すだけ
const cloudBackupEntryVisible = () => {
  if (CLOUD_BACKUP_PUBLIC_RELEASE) return true;
  try { return window.localStorage.getItem('mh_debug_entry_v1') === '1'; } catch (_) { return false; }
};
function CloudBackupEntry() {
  const [open, setOpen] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick(n => n + 1);
    window.addEventListener('mh-cloud-state', bump);
    window.addEventListener('mh-cloud-auth', bump);
    return () => { window.removeEventListener('mh-cloud-state', bump); window.removeEventListener('mh-cloud-auth', bump); };
  }, []);
  if (!cloudBackupEntryVisible()) return null;
  const session = cloudReadSession();
  const state = cloudReadState();
  const line = !session ? '未連携 · Google と連携すると自動で保存'
    : state.conflictRev ? 'どちらのデータで遊ぶか選んでください'
    : state.lastAt ? `Google と連携中 · 最後に保存 ${cloudFmtTime(state.lastAt)}`
    : 'Google と連携中';
  return (
    <div data-cloud-backup-entry={session ? 'on' : 'off'} data-tick={tick} className="mb-3 flex items-center gap-2 rounded-2xl border border-[var(--mh-border)] bg-[var(--mh-surface-low)] px-3 py-2 text-left">
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-black leading-tight text-white">アカウント連携</div>
        <div style={JA_LABEL_STYLE} className="text-[11px] font-bold leading-snug text-[var(--mh-muted)]">{line}</div>
      </div>
      <PlateButton thin className="shrink-0" data-cloud-entry-open onClick={() => setOpen(true)}>開く ▶</PlateButton>
      {open && <CloudBackupSheet zIndex={90010} onClose={() => { setOpen(false); setTick(n => n + 1); }}/>}
    </div>
  );
}

// ===== HOME で1回だけ出す「アカウント連携のおすすめ」(2026-12-11 社長の決め r1211-029) =====
// 社長「連携推奨として1度ホームでも注意書きみたいに出したい」。まだ連携していない人にだけ、HOME で1回だけ出す。
// 「連携する」で連携の窓(CloudBackupSheet)を開き、「あとで」で閉じる。出したら新しいキー mh_cloud_link_tip_seen_v1 を書き、二度と出さない。
// はじめての人の案内の途中(mh_onboarded が true でない)・お知らせの印が切れているとき・ほかの窓が開いているときは出さない
const CLOUD_LINK_TIP_KEY = 'mh_cloud_link_tip_seen_v1';
// この起動で上のおすすめを出したか(保存しない)。出した起動では、下の助手の知らせを重ねない
let cloudLinkTipShownThisRun = false;
const cloudLinkTipSeen = () => {
  try { return !!cloudParse(window.localStorage.getItem(CLOUD_LINK_TIP_KEY)); } catch (_) { return true; }
};
const cloudLinkTipShouldShow = () => {
  try {
    if (!CLOUD_BACKUP_PUBLIC_RELEASE || !CLOUD_BACKUP_NOTICE_RELEASE) return false;
    if (cloudLinkTipSeen() || cloudReadSession()) return false;
    if (cloudParse(window.localStorage.getItem('mh_onboarded')) !== true) return false;
    return true;
  } catch (_) { return false; }
};
function CloudLinkTip() {
  const [show, setShow] = useState(false);
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    if (!cloudLinkTipShouldShow()) return undefined;
    // HOME の始まりのお知らせ(ログイン報酬・お話)と重ならないよう、少し待ってから、ほかの窓が無いときだけ出す
    const t = setTimeout(() => {
      if (!cloudLinkTipShouldShow()) return;
      if (document.querySelector('.mh-msheet, [role="dialog"][aria-modal="true"]')) return;
      cloudLsSet(CLOUD_LINK_TIP_KEY, JSON.stringify({ v: 1, at: Date.now() }));
      cloudLinkTipShownThisRun = true;
      setShow(true);
    }, 2500);
    return () => clearTimeout(t);
  }, []);
  if (sheet) return <CloudBackupSheet onClose={() => setSheet(false)}/>;
  if (!show) return null;
  return (
    <ModalSheet title="アカウント連携のおすすめ" label="アカウント連携のおすすめ" onClose={() => setShow(false)} dataProps={{ 'data-cloud-link-tip': '1' }}
      footer={(
        <PlateRow className="w-full">
          <PlateButton thin wide data-cloud-link-tip-later onClick={() => setShow(false)}>あとで</PlateButton>
          <PlateButton wide data-cloud-link-tip-go onClick={() => { setShow(false); setSheet(true); }}>連携する</PlateButton>
        </PlateRow>
      )}>
      <div className="flex flex-col gap-2">
        <p style={JA_LABEL_STYLE} className="text-[13px] font-bold leading-relaxed">Google と連携しておくと、セーブを自動で保存できます。</p>
        <p style={JA_LABEL_STYLE} className="text-[13px] font-bold leading-relaxed">機種変更やアプリの入れ直しのときも、同じ Google と連携すれば続きから遊べます。</p>
        <p style={JA_LABEL_STYLE} className="text-[11px] font-bold leading-relaxed text-[var(--mh-muted)]">あとからでも、設定の「データ引き継ぎ」→「アカウント連携」で連携できます。</p>
      </div>
    </ModalSheet>
  );
}

// ===== 助手からのアカウント連携のおすすめ(HOME で1回だけ・2026-12-13 社長「してない人は、もう一回、助手が説明と告知を出そうか」) =====
// まだ連携していない人(cloudReadSession() が無い人)にだけ、選んでいる助手が自分の口調で、連携の良さと入口を話す。
// 「連携する ▶」で連携の窓(CloudBackupSheet)を開き、「あとで」で閉じる。出した時点で新しいキー mh_cloud_link_assistant_tip_seen_v1 を書き、二度と出さない。
// 上の「アカウント連携のおすすめ」(mh_cloud_link_tip_seen_v1)は触らない。それを出した起動では出さない(続けて2回出さない)。
// はじめての案内の途中・ほかの窓(ログイン報酬・お話・告知・フレンド申請など)が出ているときは出さない(blocked は 60-app.jsx が渡す)
const CLOUD_LINK_ASSISTANT_TIP_KEY = 'mh_cloud_link_assistant_tip_seen_v1';
const CLOUD_LINK_ASSISTANT_TIP_LINES = Object.freeze({
  mua: 'ねぇねぇ、アカウント連携ってもうした？ Google と連携しておくと自動で保存されて、機種変更しても、もし端末が壊れちゃっても続きから遊べるんだよ！ 設定の「データ引き継ぎ」→「アカウント連携」からできるからね♪',
  kiki: 'アカウント連携はお済みでつか？ Google と連携しておくと自動で保存されて、機種変更や端末が壊れたときも、続きから遊べまつ。設定の「データ引き継ぎ」→「アカウント連携」からできまつよ。',
  momosuke: 'ねぇ、アカウント連携ってした？ Google と連携しとくと自動で保存されて、機種変更しても端末が壊れちゃっても続きから遊べるんだよ♡ 設定の「データ引き継ぎ」→「アカウント連携」からできるからね！',
  dra: 'アカウント連携はもうしたか？ Google と連携しておくと自動で保存されて、機種変更しても端末が壊れても続きから遊べるんだぞ。設定の「データ引き継ぎ」→「アカウント連携」からできるからな。えへへ',
  atsu: 'アカウント連携ってもうした？ Google と連携しとくと自動で保存されるし、機種変更しても端末が壊れても続きから遊べるよ。設定の「データ引き継ぎ」→「アカウント連携」からできるからね笑',
  kyuko: 'ほい！ アカウント連携ってもうしたぁ？ Google と連携しとくと自動で保存されて、機種変更しても端末が壊れても続きから遊べるよぉ。設定の「データ引き継ぎ」→「アカウント連携」からできるよ笑',
  sorashido: 'アカウント連携はもうしましたか？ Google と連携しておくと自動で保存されて、機種変更しても端末が壊れても続きから遊べますよ！ 設定の「データ引き継ぎ」→「アカウント連携」からできます笑',
  erubin: 'アカウント連携はもうしてあるかな？ Google と連携しておくと自動で保存されて、機種変更しても端末が壊れても続きから遊べるよ。設定の「データ引き継ぎ」→「アカウント連携」からできるから、よかったらしておこうか',
});
const cloudLinkAssistantTipShouldShow = () => {
  try {
    if (!CLOUD_BACKUP_PUBLIC_RELEASE || !CLOUD_BACKUP_NOTICE_RELEASE) return false;
    if (cloudLinkTipShownThisRun || cloudReadSession()) return false;
    if (cloudParse(window.localStorage.getItem(CLOUD_LINK_ASSISTANT_TIP_KEY))) return false;
    if (cloudParse(window.localStorage.getItem('mh_onboarded')) !== true) return false;
    return true;
  } catch (_) { return false; }
};
function CloudLinkAssistantTip({ activeAssistant, blocked = false }) {
  const [show, setShow] = useState(false);
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    if (blocked || show || !cloudLinkAssistantTipShouldShow()) return undefined;
    // HOME の始まりの窓(ログイン報酬・お話・告知)が先。少し待って、ほかの窓が無いときだけ出す
    const t = setTimeout(() => {
      if (!cloudLinkAssistantTipShouldShow()) return;
      if (document.querySelector('.mh-msheet, [role="dialog"][aria-modal="true"]')) return;
      cloudLsSet(CLOUD_LINK_ASSISTANT_TIP_KEY, JSON.stringify({ v: 1, at: Date.now() }));
      setShow(true);
    }, 3000);
    return () => clearTimeout(t);
  }, [blocked, show]);
  if (sheet) return <CloudBackupSheet onClose={() => setSheet(false)}/>;
  if (!show) return null;
  const who = activeAssistant || (typeof assistantById === 'function' ? assistantById('mua') : null);
  const line = CLOUD_LINK_ASSISTANT_TIP_LINES[who && who.id] || CLOUD_LINK_ASSISTANT_TIP_LINES.mua;
  const accent = (who && who.accent) || '#f472b6';
  return (
    <ModalSheet title="アカウント連携のおすすめ" label="アカウント連携のおすすめ" onClose={() => setShow(false)} dataProps={{ 'data-cloud-link-assistant-tip': who ? who.id : '1' }}
      footer={(
        <PlateRow className="w-full">
          <PlateButton thin wide data-cloud-link-assistant-tip-later onClick={() => setShow(false)}>あとで</PlateButton>
          <PlateButton wide data-cloud-link-assistant-tip-go onClick={() => { setShow(false); setSheet(true); }}>連携する ▶</PlateButton>
        </PlateRow>
      )}>
      <div className="flex items-end gap-2">
        {who && <AssistantFace who={who} size={64} accent={accent} expression="happy"/>}
        <div className="min-w-0 flex-1 rounded-2xl border-2 bg-slate-900 p-3 text-[13px] font-bold leading-relaxed text-white" style={{ borderColor: accent, ...(typeof bubbleWrapStyle === 'function' ? bubbleWrapStyle() : {}) }}>
          {typeof bubbleWrap === 'function' ? bubbleWrap(line) : line}
        </div>
      </div>
    </ModalSheet>
  );
}
