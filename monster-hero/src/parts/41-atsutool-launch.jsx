// ===== ツール「あつ～る」の入口と重ね表示(2026-12-11 開発部クラフト・社長の依頼) =====
// あつ～る本体は monster-hero/atsutool/index.html(独立した1ページの静的HTML。ゲームの parts とは混ぜない)。
// - 入口: タイトル画面の右下に小さく薄く(ひっそり)。タイトル画面は全面が「始める」なので、押しても始まらないよう知らせを止める
// - 重ね表示: 全画面に iframe で開く。上に細い帯「あつ～る」「閉じる」。開いている間は下の画面を送らせない
// - 音: 開いている間は Audio_.setToolHold(true) で全部止め、閉じたら開く前の状態に戻す(もともとミュートなら鳴らないまま)
// - 更新履歴・ヘルプ・助手の告知には載せない(社長の決め)
// 版を付けて、公開のたびに新しい本体を読む(GitHub Pages のふつうのキャッシュで古いまま開かないように。sw.js は atsutool/ に手を出さない)
const ATSUTOOL_URL = 'atsutool/index.html';
const atsutoolSrc = () => { try { return `${ATSUTOOL_URL}?v=${encodeURIComponent(String(typeof BUILD_DATE !== 'undefined' ? BUILD_DATE : ''))}`; } catch (_) { return ATSUTOOL_URL; } };

const atsutoolHoldSound = (on) => {
  try { if (typeof Audio_ !== 'undefined' && Audio_ && typeof Audio_.setToolHold === 'function') Audio_.setToolHold(on); } catch (_) {}
};

function AtsutoolOverlay({ onClose }) {
  useEffect(() => {
    atsutoolHoldSound(true);
    const html = document.documentElement;
    const body = document.body;
    const prev = { html: html.style.overflow, body: body.style.overflow };
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      html.style.overflow = prev.html;
      body.style.overflow = prev.body;
      atsutoolHoldSound(false);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const stop = (e) => e.stopPropagation();
  const node = (
    <div data-atsutool-overlay role="dialog" aria-modal="true" aria-label="あつ～る"
      onPointerDown={stop} onClick={stop}
      style={{ position: 'fixed', inset: 0, zIndex: 2147483000, display: 'flex', flexDirection: 'column', background: '#0b1224' }}>
      <div style={{ flex: '0 0 auto', paddingTop: 'env(safe-area-inset-top)', paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)', background: '#15213a', borderBottom: '1px solid #354660' }}>
        <div style={{ height: 44, display: 'flex', alignItems: 'center', gap: 8, padding: '0 8px 0 16px' }}>
          <b style={{ flex: '1 1 auto', minWidth: 0, fontSize: 16, fontWeight: 900, color: '#edf2fa', whiteSpace: 'nowrap' }}>あつ～る</b>
          <button type="button" data-atsutool-close onClick={onClose}
            style={{ flex: '0 0 auto', minHeight: 44, minWidth: 72, padding: '0 12px', borderRadius: 12, border: '1px solid #55618a', background: '#2a3350', color: '#eef2ff', fontSize: 13, fontWeight: 900 }}>閉じる</button>
        </div>
      </div>
      <iframe data-atsutool-frame title="あつ～る" src={atsutoolSrc()}
        style={{ flex: '1 1 auto', width: '100%', minHeight: 0, border: 0, background: '#ffffff' }}/>
    </div>
  );
  const target = typeof rotationAwarePortalTarget === 'function' ? rotationAwarePortalTarget() : null;
  return target && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(node, target) : node;
}

function AtsutoolEntry() {
  const [open, setOpen] = useState(false);
  const stop = (e) => e.stopPropagation();
  return (
    <>
      <button type="button" data-atsutool-entry aria-label="あつ～るを開く"
        onPointerDown={stop} onClick={(e) => { e.stopPropagation(); setOpen(true); }}
        style={{
          position: 'absolute', zIndex: 40,
          right: 'calc(8px + env(safe-area-inset-right))', bottom: 'calc(8px + env(safe-area-inset-bottom))',
          minWidth: 44, minHeight: 44, padding: '0 10px', borderRadius: 12,
          border: '1px solid rgba(255,255,255,0.16)', background: 'rgba(11,18,36,0.38)',
          color: 'rgba(237,242,250,0.6)', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap',
        }}>あつ～る</button>
      {open && <AtsutoolOverlay onClose={() => setOpen(false)}/>}
    </>
  );
}
