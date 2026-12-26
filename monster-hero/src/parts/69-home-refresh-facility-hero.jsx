// M/B管理と神殿のトップ専用。中の画面が使う MbBand/TempleBand は変えない。
const HOME_REFRESH_FACILITY_ART_CSS = `
.mhp-hero.mh-refresh-facility-art{isolation:isolate}
.mh-refresh-facility-art>.mh-refresh-facility-front{position:absolute;inset:0;overflow:hidden;isolation:isolate;pointer-events:none}
.mh-refresh-facility-front::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#152b24ec 0%,#192e2775 38%,transparent 70%)}
.mh-refresh-facility-front img{position:absolute;object-fit:contain;object-position:center bottom}
/* 剣士モッチーは本物の絵(r1223-153)。あつの絵(705×560)は右側に別の剣士モッチーが描いてあるので、右の46%は見せない */
.mh-refresh-workroom-pair{position:absolute;right:3%;bottom:16%;width:55%;height:80%;container-type:size}
.mh-refresh-workroom-pair>i{position:absolute;left:50%;bottom:0;width:min(100cqw,125.9cqh);aspect-ratio:705/560;transform:translateX(-50%)}
.mh-refresh-workroom-pair .atsu{left:0;bottom:0;width:100%;height:100%;clip-path:inset(0 46.4% 0 0)}
.mh-refresh-workroom-pair .kenshi{right:-5%;bottom:0;width:62%;height:auto;aspect-ratio:1;filter:drop-shadow(0 3px 2px #0009)}
.mh-refresh-workroom-pair>i::after{content:"";position:absolute;z-index:-1;right:3%;bottom:0;width:46%;height:9%;border-radius:50%;background:#0008}
/* 編成の5体目は剣士モッチーの手前に立つので、その時だけ右上へよける */
.mh-refresh-workroom-pair:has(~.mhrc-party>:nth-child(5)) .kenshi{right:-8%;bottom:17%}
.mh-refresh-workroom-pair:has(~.mhrc-party>:nth-child(5))>i::after{right:0;bottom:17%}
.mh-refresh-facility-front>.mh-refresh-temple-erubin{right:12%;bottom:5%;width:51%;height:84%}
.mh-refresh-facility-front>.mh-refresh-temple-ark{right:2%;bottom:0;width:38%;height:66%}
.mh-refresh-facility-front>p{position:absolute;left:8px;top:50%;max-width:49%;margin:0;padding:4px 8px;color:#fff0ca;background:#233628ef;border-radius:8px;transform:translateY(-50%);display:grid;gap:2px}
.mh-refresh-facility-front>p small{font-size:11px;font-weight:800}.mh-refresh-facility-front>p b{font-family:serif;font-size:16px;font-weight:900;line-height:1.2}
@media(max-width:355px){.mh-refresh-facility-front>p{padding-inline:6px}.mh-refresh-facility-front>p b{font-size:13px}}
`;
const HomeRefreshFacilityHero = ({ temple = false, party = null }) => (
  <PlaceHero src={temple ? 'images/home-refresh/scenes/temple.webp' : 'images/home-refresh/scenes/management.webp'} pos={temple ? '56% 57%' : '50% 55%'}
    className="mh-refresh-facility-art short w-full max-w-md mx-auto" {...(temple ? { 'data-temple-hero': '' } : { 'data-mb-hero': '' })}>
    <style>{HOME_REFRESH_FACILITY_ART_CSS}</style>
    <span className="mh-refresh-facility-front">
      {temple ? <>
        <img className="mh-refresh-temple-erubin" src="images/home-refresh/characters/erubin-temple.webp" alt="祭壇に祈るえるびん" draggable={false}/>
        <img className="mh-refresh-temple-ark" src="images/monsters/ark.png" alt="アーク" draggable={false}/>
      </> : <span className="mh-refresh-workroom-pair"><i><img className="atsu" src="images/home-refresh/characters/atsu-kenshi-management.webp" alt="あつ" draggable={false}/><img className="kenshi" src="images/monsters/kenshi-mocchi.png" alt="剣士モッチー" draggable={false}/></i></span>}
      {party}
      <p><small>{temple ? '神殿の奥' : '村の牧場'}</small><b>{temple ? '祈りの祭壇' : 'ブリーダー工房'}</b></p>
    </span>
  </PlaceHero>
);
