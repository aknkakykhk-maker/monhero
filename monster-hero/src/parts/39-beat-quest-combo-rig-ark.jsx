// ── 合体技の場面: アークの切り分け ──
// 奥から: しっぽ・羽・足・腕・胴・頭・輪・冠。羽は、腕の後ろに隠れた所を羽の色で補う(大きく広げても欠けない)
// 羽(左)の全体の形。右は x を裏返す
const BEAT_QUEST_ARK_BOX = Object.freeze([55, 212, 915, 601]);
const BEAT_QUEST_ARK_PARTS = (() => {
  const MX = 1029, flip = (x, fn) => { x.translate(MX, 0); x.scale(-1, 1); fn(); };
  const WING = 'M366 474C330 466 300 474 274 498C238 530 204 570 162 597C126 616 70 626 54 641C58 662 84 674 103 673C100 698 150 708 186 705C194 724 238 722 254 714C262 730 300 732 312 716C322 730 352 730 362 712C376 722 398 712 402 690C414 670 424 620 420 560C410 510 392 480 366 474Z';
  const under = (x, c, m) => { const px = (a) => (m ? MX - a : a), draw = () => { const w = new Path2D(WING), f = x.createLinearGradient(330, 480, 240, 715); f.addColorStop(0, c.t(px(290), 505, '#ffffff')); f.addColorStop(0.42, c.t(px(262), 570, '#e8fbff')); f.addColorStop(0.62, c.t(px(230), 615, '#58c4f8')); f.addColorStop(1, c.t(px(215), 690, '#2f8df0')); x.fillStyle = f; x.fill(w); x.save(); x.clip(w); x.strokeStyle = c.t(px(140), 660, '#2f8df0', 0.9, 0.55); x.lineWidth = 3; for (const [a, b, e, d] of [[400, 600, 402, 690], [372, 604, 362, 712], [336, 610, 312, 716], [300, 620, 256, 716]]) { x.beginPath(); x.moveTo(a, b + 30); x.quadraticCurveTo(a - 2, b + 70, e, d); x.stroke(); } x.restore(); x.strokeStyle = c.t(px(140), 660, '#2f8df0', 0.72, 0.8); x.lineWidth = 2.5; x.stroke(w); }; if (m) flip(x, draw); else draw(); };
  // 見えている羽(腕・頭にかかる所を除く)
  const seen = 'M326 484L318 480L306 472C284 482 238 530 204 566C190 580 176 590 162 597C126 612 60 626 50 641C56 664 84 680 100 676C98 700 150 716 186 708C194 728 240 726 254 716L262 716L268 690L262 664L270 636L290 612L318 590L324 575L354 510Z';
  const mir = (d) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${MX - Number(x)} ${y}`);
  const ARM = 'M432 540C400 545 340 575 312 592C284 612 266 640 262 664C262 696 288 722 322 722C350 722 372 704 378 678C382 652 384 636 392 618C402 596 420 574 432 556Z';
  const armUnder = (x, c, m) => { const px = (a) => (m ? MX - a : a); const go = () => { x.fillStyle = c.t(px(372), 588, '#46b4ff'); x.beginPath(); x.ellipse(408, 592, 50, 46, 0.4, 0, 7); x.fill(); x.fillStyle = c.t(px(330), 640, '#1f70ff'); x.beginPath(); x.ellipse(366, 660, 40, 52, 0.2, 0, 7); x.fill(); }; if (m) flip(x, go); else go(); };
  const leg = (x, c, m) => { const go = () => { x.fillStyle = c.t(m ? MX - 440 : 440, 782, '#1c62f0'); x.beginPath(); x.ellipse(452, 746, 42, 34, 0, 0, 7); x.fill(); }; if (m) flip(x, go); else go(); };
  const LEG = 'M398 736L420 752L468 770L506 772C504 796 486 816 456 816C424 814 400 790 398 736Z';
  return [
    { n: 'tail', at: [700, 690], box: [600, 396, 310, 360], d: 'M728 406L760 396H830L910 470V610L884 606C850 596 800 560 762 520L716 480L728 440ZM634 746L642 700L660 712L700 722L760 712L780 716C750 740 690 756 634 750Z', under: (x, c) => { const f = x.createLinearGradient(760, 410, 760, 745); f.addColorStop(0, c.t(790, 430, '#3a8cff')); f.addColorStop(0.5, c.t(840, 560, '#2f80f8')); f.addColorStop(1, c.t(690, 734, '#3f8ff0')); x.fillStyle = f; x.fill(new Path2D('M706 424C738 402 800 396 840 426C880 462 896 510 892 560C890 622 860 690 800 722C740 746 680 748 636 745C650 690 690 560 706 424Z')); } },
    { n: 'wl', at: [372, 540], box: [40, 456, 400, 280], d: seen, under: (x, c) => under(x, c, 0) },
    { n: 'wr', at: [MX - 372, 540], box: [MX - 440, 456, 400, 280], d: mir(seen), under: (x, c) => under(x, c, 1) },
    { n: 'll', at: [452, 748], box: [390, 700, 130, 120], d: LEG, under: (x, c) => leg(x, c, 0) }, { n: 'lr', at: [MX - 452, 748], box: [MX - 520, 700, 130, 120], d: mir(LEG), under: (x, c) => leg(x, c, 1) },
    { n: 'al', at: [404, 588], box: [250, 530, 220, 200], d: ARM, under: (x, c) => armUnder(x, c, 0) }, { n: 'ar', at: [MX - 404, 588], box: [MX - 470, 530, 220, 200], d: mir(ARM), under: (x, c) => armUnder(x, c, 1) },
    { n: 'body', at: [515, 770], box: [366, 500, 298, 280], d: 'M432 552C416 572 402 594 392 616C380 640 374 668 376 694C378 716 388 734 402 746C430 766 470 775 515 775C560 775 600 766 628 746C642 734 652 716 654 694C656 668 650 640 638 616C628 594 614 572 598 548L560 540H470Z', under: (x, c) => { x.fillStyle = c.t(470, 556, '#2a80f0'); x.beginPath(); x.ellipse(515, 560, 96, 54, 0, 0, 7); x.fill(); } },
    { n: 'head', at: [515, 545], up: 'body', box: [290, 292, 450, 270], d: 'M372 434C346 400 350 320 380 304C410 290 450 320 468 344L462 352L500 334H530L566 352L560 344C580 320 620 290 650 304C680 320 684 400 658 434L728 394L734 420L722 452L728 470L712 484L710 502C690 512 666 512 652 511C630 536 580 554 515 554C450 554 400 536 378 511C364 512 340 512 320 502L318 484L302 470L298 452L296 394L304 394Z' },
    { n: 'halo', at: [515, 308], up: 'head', box: [444, 274, 142, 64], d: 'M448 308C448 290 478 279 515 279C552 279 582 290 582 308C582 324 552 334 515 334C478 334 448 324 448 308Z' },
    { n: 'crown', at: [513, 262], up: 'head', box: [456, 206, 114, 76], d: 'M456 206H570V268L548 278H478L456 268Z' }];
})();
