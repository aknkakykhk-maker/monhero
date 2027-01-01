// ===== お正月イベント 2027: おみくじの画面とホームの帯(2026-12-28。計算と保存は 17-newyear-omikuji-core.jsx・台詞は data/assistants.js の NEWYEAR_2027_*) =====
// 流れ: 選び方を2回(飾り)→ 箱を振る → 棒 → 紙が開く → バフの表 → 助手の一言と締め。mode:'view' はバフの表だけ(HOME の帯から見返す)
// ★結果は箱を振り始めた時に保存し終えてから見せる。閉じても開き直しても同じ結果
// 運勢の筆の字: 「Yuji Syuku」(Copyright 2021 The Yuji Project Authors・SIL Open Font License 1.1)から6文字の線だけを取り出した物。端末の書体に左右されない
const NEWYEAR_GLYPHS = Object.freeze({
  大: 'M950 36Q960 23 954 10Q947 -4 939 -16Q936 -19 935 -21Q892 -41 842 -36Q793 -32 748 -10Q703 12 674 43Q634 133 588 217Q542 301 494 383Q487 380 484 374Q480 369 475 365Q455 284 425 218Q395 153 354 100Q317 53 270 16Q223 -20 165 -48Q161 -43 156 -44Q150 -44 143 -46Q138 -47 133 -48Q128 -49 121 -49Q120 -42 125 -40Q130 -39 136 -38Q137 -38 138 -38Q126 -36 118 -37Q111 -38 106 -40Q98 -42 92 -41Q85 -40 72 -26Q81 -25 86 -22Q91 -19 97 -17Q132 6 170 32Q207 57 241 88Q275 118 298 155Q300 157 298 164Q297 170 298 172Q302 181 312 188Q323 194 327 201Q331 208 330 216Q329 224 333 230Q341 244 356 256Q371 269 372 291Q372 292 369 293Q364 294 365 298Q368 310 378 320Q387 331 391 342Q402 367 403 392Q404 416 412 438Q367 434 318 428Q269 422 228 405Q179 419 155 450Q131 481 114 526Q134 538 154 530Q175 521 191 511Q196 508 198 507Q233 503 272 506Q310 509 348 513Q368 515 387 517Q406 519 424 520Q423 534 424 547Q424 560 424 572Q425 591 424 608Q424 626 421 644Q421 647 422 651Q422 655 422 659Q423 667 423 669Q420 684 413 697Q406 710 398 722Q387 739 378 757Q370 775 373 799Q410 800 439 780Q468 759 494 737Q499 733 504 729Q508 725 513 721Q513 710 514 699Q514 688 515 677Q517 644 518 608Q518 573 511 533Q541 530 570 532Q598 535 626 538Q640 540 654 542Q668 543 682 544Q685 552 691 556Q697 559 698 569Q728 566 760 558Q791 551 818 536Q844 521 858 495Q863 487 861 482Q859 478 856 475Q853 472 852 470Q789 473 722 468Q655 462 588 454Q574 453 559 451Q544 449 530 448Q567 389 617 330Q667 271 728 221Q790 171 860 137L861 126Q884 114 906 86Q928 58 950 36Z',
  中: 'M944 476Q941 459 932 454Q922 449 910 449Q906 449 901 450Q896 450 892 450Q878 452 865 451Q852 450 845 438Q834 420 829 388Q824 357 820 324Q815 291 805 268Q799 261 792 255Q786 249 785 238Q732 248 668 246Q605 245 536 240Q532 209 531 178Q530 148 530 117Q530 63 526 8Q522 -46 499 -100Q494 -107 488 -104Q482 -102 478 -97Q453 -34 448 28Q444 91 444 156Q444 174 444 194Q444 213 443 232Q416 233 387 231Q358 229 330 226Q308 224 287 222Q266 221 247 221Q240 211 240 204Q240 196 235 185Q195 186 178 206Q162 225 154 253Q154 264 154 276Q155 289 155 303Q157 341 156 379Q155 417 141 439Q137 445 131 444Q125 444 120 449Q118 452 118 456Q118 459 116 462Q108 473 98 481Q88 489 80 498Q80 504 83 508Q86 511 89 513Q93 516 95 520Q97 524 92 535Q155 529 224 534Q294 538 374 545Q389 547 404 548Q419 550 434 551Q433 571 432 600Q430 628 428 656Q427 684 425 700Q412 720 406 744Q400 768 397 799Q402 798 402 804Q403 810 407 809Q437 802 458 786Q480 769 500 752Q520 734 545 722Q549 705 546 683Q544 661 541 638Q538 616 536 595Q534 574 538 559Q567 553 594 554Q620 554 649 556Q667 557 687 558Q707 560 730 559Q732 567 739 570Q746 572 747 579Q793 578 826 564Q859 549 887 526Q915 503 944 476ZM442 298Q437 355 438 400Q439 444 431 494Q384 487 330 486Q277 485 233 474Q222 452 224 424Q226 396 231 363Q234 346 236 328Q239 310 240 291Q287 287 343 289Q399 291 442 298ZM731 506Q694 508 638 507Q583 506 534 496Q534 491 534 484Q534 477 534 469Q533 446 533 416Q533 385 534 354Q535 324 539 300Q558 299 578 302Q599 304 620 307Q644 310 666 312Q689 315 708 312Q718 337 726 372Q735 407 738 443Q740 479 731 506Z',
  小: 'M582 115Q584 68 572 32Q561 -4 532 -30Q484 -18 440 2Q395 21 342 34Q342 48 324 59Q307 70 292 76Q293 83 288 86Q284 89 278 91Q276 92 275 92Q273 99 270 104Q267 108 264 112Q258 121 259 125Q265 123 272 121Q279 119 285 117Q322 105 366 95Q410 85 467 89Q483 114 488 148Q493 183 492 224Q491 271 488 324Q484 376 484 428Q484 471 482 518Q479 564 474 606Q469 649 461 680Q460 685 455 684Q450 682 448 686Q447 693 442 700Q436 707 430 714Q422 722 416 730Q410 739 413 748Q420 756 433 754Q446 751 455 746Q461 748 468 750Q475 751 480 754Q499 749 522 740Q545 732 562 720Q579 707 581 691Q584 666 583 639Q582 612 579 582Q578 574 578 564Q577 555 576 546Q575 533 571 521Q567 509 566 496Q565 480 565 466Q565 451 565 435Q566 427 566 418Q566 410 566 401Q566 357 568 316Q571 276 574 235Q576 207 578 177Q581 147 582 115ZM262 326Q248 306 238 282Q229 257 219 233Q209 209 194 190Q178 171 153 162Q131 182 112 206Q94 229 82 260Q110 270 126 291Q143 312 156 337Q170 363 184 388Q198 414 223 429Q241 422 249 404Q257 386 260 365Q262 344 262 326ZM952 249Q953 238 945 220Q937 203 928 199Q926 198 916 199Q906 200 902 201Q868 213 843 252Q818 292 796 335Q779 370 762 401Q744 432 721 446Q750 452 779 441Q808 430 836 410Q863 390 888 370Q896 364 904 358Q912 351 919 346Q920 332 928 316Q936 299 944 282Q951 265 952 249Z',
  末: 'M931 79Q928 60 910 54Q892 47 870 46Q848 44 831 40Q809 45 789 52Q769 58 751 68Q721 111 680 152Q639 192 598 233Q557 274 527 317Q527 317 527 302Q527 287 527 268Q527 250 528 237Q534 178 538 118Q541 57 536 -5Q529 -13 530 -26Q531 -38 520 -49Q511 -56 498 -58Q485 -60 474 -63Q457 -38 433 -20Q409 -3 384 14Q358 30 336 50Q315 71 303 101Q303 101 326 93Q349 85 383 77Q417 69 451 68Q462 93 465 135Q468 177 466 222Q465 268 463 302V304Q425 260 376 218Q328 177 277 136Q226 96 180 54Q161 54 140 42Q119 30 93 28Q94 36 91 40Q88 43 84 45Q81 47 79 49Q77 51 80 56Q86 65 102 76Q117 86 134 96Q150 107 158 114Q177 130 202 154Q226 178 251 203Q284 235 311 260Q338 284 353 318Q365 326 378 336Q392 345 395 355Q368 356 344 352Q320 347 295 341Q292 340 291 340Q265 358 240 383Q215 408 210 439Q248 424 295 424Q342 424 390 428Q407 429 424 430Q442 431 458 431Q457 447 458 469Q458 491 458 513Q458 524 458 534Q458 545 458 554Q402 552 348 548Q293 544 255 524Q226 548 202 574Q179 600 170 639Q179 637 196 634Q212 630 230 625Q247 620 257 611Q302 617 352 621Q403 625 457 628Q457 673 450 702Q443 732 433 758Q423 783 413 817Q460 810 493 788Q526 767 539 732Q554 692 541 635Q568 632 593 633Q618 634 642 636Q670 639 698 640Q726 640 755 633Q778 627 797 620Q816 612 832 598Q839 586 834 580Q830 575 823 571Q820 568 817 566Q814 564 812 561Q774 564 727 566Q680 567 631 565Q582 563 538 555Q534 536 532 504Q530 473 527 441Q561 437 604 441Q647 445 674 455Q706 444 735 438Q764 433 789 417Q794 412 795 404Q796 397 789 390Q770 375 742 374Q713 372 680 373Q649 375 616 374Q583 374 552 365Q591 340 628 311Q665 282 705 259Q745 236 792 229Q803 220 815 212Q827 204 843 200Q853 181 877 158Q901 136 920 125Q918 118 920 112Q922 107 925 101Q928 96 930 91Q932 86 931 79Z',
  吉: 'M823 227Q809 223 794 218Q778 213 765 211Q760 204 752 176Q744 149 736 115Q728 81 722 53Q717 25 717 16Q729 7 735 -6Q741 -18 733 -24Q691 -33 646 -34Q600 -36 552 -36Q511 -36 468 -37Q425 -38 381 -44Q369 -62 354 -63Q340 -64 324 -54Q309 -44 296 -30Q284 -15 277 -4Q283 6 283 30Q283 53 280 84Q278 116 275 149Q274 156 274 164Q273 171 272 178Q255 197 236 218Q217 239 203 258Q194 267 206 286Q211 285 216 286Q222 286 229 286Q240 287 253 287Q266 287 279 284Q309 286 340 288Q370 291 400 294Q461 299 518 304Q576 308 625 307Q644 324 666 325Q687 326 708 319Q729 312 746 305Q754 301 758 300Q791 287 808 270Q826 252 823 227ZM943 576Q926 553 901 552Q876 551 845 554Q833 556 819 557Q805 558 791 558Q729 557 666 556Q603 554 532 547Q530 532 529 510Q528 488 527 468Q526 447 523 435Q555 433 582 435Q608 437 631 439Q662 443 689 443Q716 443 740 434Q765 424 791 398Q780 373 755 371Q730 369 701 371Q692 371 684 372Q675 372 666 372Q598 371 516 365Q433 359 361 351Q351 347 338 342Q324 338 315 325Q278 331 242 352Q207 372 190 410Q224 410 272 414Q319 417 369 422Q419 426 457 428Q457 439 457 454Q457 470 456 486Q456 502 456 516Q456 531 456 541Q406 538 346 533Q286 528 228 514Q219 512 210 509Q200 506 192 502Q166 493 146 491Q126 489 115 515Q109 529 94 543Q79 557 66 572Q54 588 53 605Q72 608 100 604Q127 600 143 590Q191 598 250 602Q308 607 363 610Q418 613 454 616Q453 637 452 669Q451 701 447 723Q435 744 426 758Q418 773 412 790Q405 806 398 832Q448 819 492 797Q536 775 561 733Q559 723 556 713Q552 703 549 693Q542 674 538 657Q533 640 534 625Q566 627 592 627Q618 627 641 626Q682 625 716 627Q749 629 789 646Q817 638 844 632Q872 627 898 616Q923 604 943 576ZM640 252Q601 256 547 254Q493 252 440 244Q387 237 349 223Q351 197 354 157Q357 117 361 78Q365 40 370 16Q412 17 458 18Q503 19 544 22Q586 25 615 30Q628 61 633 100Q638 139 639 179Q640 219 640 252Z',
  凶: 'M920 548Q920 539 916 531Q912 523 907 515Q903 510 900 504Q897 499 895 494Q888 470 888 426Q887 383 884 339Q881 279 878 210Q876 140 870 74Q863 8 846 -42Q836 -43 827 -42Q818 -41 809 -40Q804 -39 800 -38Q795 -38 791 -38Q781 -24 774 -7Q767 10 765 33Q717 39 654 37Q592 35 530 30Q473 26 414 24Q356 21 304 11Q252 1 212 -28Q166 -23 137 10Q108 44 100 84Q112 83 122 80Q133 78 144 76Q139 165 139 262Q139 360 134 447Q134 452 134 458Q134 463 135 469Q135 477 136 485Q136 493 134 501Q130 522 118 538Q105 554 94 570Q82 586 80 606Q100 609 126 604Q152 598 176 586Q201 574 216 555Q232 536 232 512Q225 452 222 376Q219 301 218 224Q217 146 215 80Q340 88 484 96Q629 105 777 108Q785 177 790 252Q796 327 796 400Q795 473 784 536Q773 600 749 645Q750 645 756 647Q762 649 770 652Q777 654 781 652Q796 644 818 633Q841 622 864 608Q887 595 903 580Q919 565 920 548ZM680 141Q647 155 622 179Q598 203 578 233Q559 263 540 294Q521 324 499 350Q482 320 462 288Q443 256 426 224Q419 225 408 213Q398 201 390 186Q382 171 381 162Q367 163 362 154Q357 146 353 137Q352 134 352 133Q338 130 330 122Q321 113 311 105Q296 110 280 110Q264 111 251 112Q260 122 269 126Q278 131 286 139Q294 147 298 166Q309 164 314 170Q318 177 321 185Q324 194 328 200Q333 207 346 205Q360 234 380 256Q399 279 406 310Q400 309 392 296Q384 284 375 268Q366 253 355 242Q364 269 383 300Q402 331 420 359Q439 387 444 404Q430 428 406 449Q382 470 355 492Q328 514 303 540Q278 565 263 598Q303 597 341 578Q379 558 414 532Q449 506 480 483Q490 488 492 497Q494 506 495 518Q495 524 496 530Q496 537 498 544Q502 559 509 576Q516 592 523 608Q534 632 542 654Q551 676 549 692Q548 708 538 718Q528 727 516 736Q504 745 495 757Q504 770 517 770Q530 770 545 768Q555 766 565 765Q575 764 584 767Q592 755 599 752Q606 748 614 744Q621 741 630 732Q639 722 651 699Q645 662 625 615Q605 568 583 520Q561 472 549 429Q570 407 587 378Q604 350 629 332Q633 314 640 297Q647 280 655 264Q668 236 678 206Q688 176 680 141Z',
});
// 絵は images/newyear/(箱・棒・紙・結んだおみくじ。原本は tools/art-sources/promo/newyear-2027/event/・作り方は tools/assistant/newyear-costume-make.py)
const NEWYEAR_CSS = `
.nyo{position:fixed;inset:0;z-index:10040;overflow:hidden;background:#1d0f0b;color:#fff;font-weight:700;display:flex;flex-direction:column;--wood:url("images/newyear/wood.webp");--woodd:url("images/newyear/wood-dark.webp");--washi:url("images/newyear/washi.webp");--gold:linear-gradient(180deg,#fff0bd,#d9a441 45%,#8a5a17 55%,#e9c268)}
html[data-nyo-cover] .mh-home-scene,html[data-nyo-cover] .mh-home-scene *,html[data-nyo-cover] [data-assistant-life-home-faces],html[data-nyo-cover] [data-assistant-life-home-faces] *{visibility:hidden!important;animation-play-state:paused!important}
.nyo *{box-sizing:border-box}
.nyo-bg{position:absolute;inset:0;background:var(--bg) center 38%/cover}
.nyo-bg::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(24,10,6,.28),rgba(24,10,6,.04) 30%,rgba(24,10,6,.62))}
.nyo.dim .nyo-bg::after{background:rgba(22,9,6,.66)}
.nyo.tall .nyo-bg{background-image:var(--bgt)}
.nyo-main{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
.nyo-top{position:absolute;z-index:4;top:calc(env(safe-area-inset-top) + 8px);right:calc(env(safe-area-inset-right) + 10px)}
.nyo-small{min-height:44px;padding:0 16px;border:1px solid #d9a441;border-radius:12px;background:var(--woodd) center/320px;color:#ffeec2;font-size:13px;font-weight:900;box-shadow:0 2px 0 #1b0b06}
.nyo-small:active{transform:translateY(2px);box-shadow:none}
/* 木の板のボタン(金の縁・下の厚み) */
.nyo-plank{position:relative;min-height:50px;padding:6px 14px;border:2px solid;border-image:var(--gold) 1;background:var(--wood) center/480px;color:#2b1206;font-size:16px;font-weight:900;line-height:1.25;text-shadow:0 1px 0 rgba(255,232,190,.55);box-shadow:0 4px 0 #54290f,0 6px 10px rgba(0,0,0,.4),inset 0 0 14px rgba(84,36,10,.45)}
.nyo-plank:active{transform:translateY(4px);box-shadow:0 0 0 #54290f,inset 0 0 14px rgba(84,36,10,.55)}
.nyo-plank::before,.nyo-plank::after{content:'';position:absolute;top:50%;width:7px;height:7px;margin-top:-4px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3c9,#c98f2f 55%,#6b4210)}
.nyo-plank::before{left:5px}.nyo-plank::after{right:5px}
.nyo-plank.red{background:linear-gradient(rgba(176,30,24,.82),rgba(140,18,16,.86)),var(--wood) center/480px;color:#fff6df;text-shadow:0 1px 2px #4b0705;box-shadow:0 4px 0 #4b0a08,0 6px 10px rgba(0,0,0,.4)}
.nyo-plank.red:active{box-shadow:none}
.nyo-go{display:block;width:100%;max-width:420px;margin:0 auto}
/* 台詞の板 */
.nyo-say{position:relative;z-index:3;flex:none;width:100%;max-width:760px;margin:0 auto;padding:0 10px calc(env(safe-area-inset-bottom) + 10px)}
.nyo-board{border:2px solid;border-image:var(--gold) 1;background:var(--woodd) center/640px;box-shadow:0 6px 16px rgba(0,0,0,.5),inset 0 0 22px rgba(0,0,0,.5)}
.nyo-line{position:relative;display:flex;align-items:center;gap:12px;width:100%;min-height:84px;padding:8px 14px;text-align:left;color:#fff}
/* 縦は、台詞の行数で板の高さ(と、上の立ち絵)が動かないように */
.nyo.tall .nyo-line{min-height:112px}.nyo.narrow .nyo-line{min-height:136px}
.nyo-line b{display:block;font-size:13px;font-weight:900}
.nyo-line p{margin:2px 0 0;font-size:16px;font-weight:800;line-height:1.5;text-shadow:0 1px 2px #000}
.nyo-line.mid{justify-content:center;text-align:center}.nyo-line.mid i{position:absolute;right:14px;bottom:8px}
.nyo-line i{align-self:flex-end;margin-left:auto;color:#f3cf7a;font-style:normal;font-size:13px;animation:nyoNext 1s ease-in-out infinite}
.nyo-opts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:0 0 12px}
.nyo.thin .nyo-opts{grid-template-columns:1fr;gap:9px}
/* 箱と棒 */
.nyo-box{position:relative;height:min(100%,330px);aspect-ratio:612/1077;border:0;padding:0;background:url("images/newyear/omikuji-box.webp") center/100% 100%;transform-origin:50% 55%;filter:drop-shadow(0 12px 12px rgba(0,0,0,.5))}
.nyo-main:has(.nyo-box){padding:10px 0}
.nyo-box.shake{animation:nyoShake .34s linear infinite}
.nyo-box.out{transform:translateY(-14%) scale(.72) rotate(-150deg);transition:transform .45s cubic-bezier(.3,.1,.3,1)}
.nyo-stick{position:absolute;left:47.7%;bottom:85.6%;width:9.2%;height:62%;margin-left:-4.6%;overflow:hidden}
.nyo-stick>*{display:block;width:100%;height:auto;animation:nyoStick .55s cubic-bezier(.2,.9,.3,1) .4s both}
/* 立ち絵は、出る時も話していない時も透かさない(後ろの柱や、入れ替わる相手が透けて見えるため)。出る時は少し下から、話していない時は暗く。
   暗くする時に色を薄めると、白い所が後ろの景色に溶けて透けたように見えるので、色と濃淡は残す */
.nyo-stand{position:absolute;left:50%;bottom:-2px;width:min(100%,860px);height:min(100%,560px);transform:translateX(-50%);overflow:hidden;pointer-events:none}
.nyo-stand img{position:absolute;max-width:none;width:auto;transform:translateX(-50%);animation:nyoIn .2s ease-out;filter:brightness(.72) contrast(1.12) saturate(1.1);transition:filter .22s}
.nyo-stand img.on{z-index:2;filter:none}
.nyo-prop{height:min(74%,260px);filter:drop-shadow(0 10px 12px rgba(0,0,0,.5))}
.nyo-count{position:absolute;right:12px;top:6px;color:#d9bd8a;font-size:11px;font-weight:800;font-variant-numeric:tabular-nums}
@keyframes nyoIn{from{translate:0 10px}}
.nyo-hint{position:absolute;left:0;right:0;bottom:6px;text-align:center;font-size:16px;font-weight:900;text-shadow:0 1px 3px #000,0 0 8px #000}
@keyframes nyoShake{0%{transform:rotate(-9deg) translate(-7px,2px)}25%{transform:rotate(4deg) translate(5px,-7px)}50%{transform:rotate(10deg) translate(8px,2px)}75%{transform:rotate(-3deg) translate(-4px,-6px)}100%{transform:rotate(-9deg) translate(-7px,2px)}}
@keyframes nyoStick{from{transform:translateY(100%)}to{transform:none}}
@keyframes nyoNext{50%{transform:translateY(3px)}}
/* おみくじの紙 */
.nyo-paper{position:relative;color:#2a1712;border:0 solid transparent;border-image:url("images/newyear/omikuji-paper.webp") 230 fill/58px stretch;filter:drop-shadow(0 8px 12px rgba(0,0,0,.5));display:flex;flex-direction:column;align-items:center}
.nyo-fortune{display:block;flex:none}
.nyo-word{margin:0;font-size:16px;font-weight:900;line-height:1.5;text-align:center}
/* プレイヤーが引いた紙(縦書き・右から左)。折った紙が開く → 番号と運勢 → 歌 → 意味 → 項目の順に浮かぶ。.all で全部出る */
.nyo-slip{position:relative;width:min(376px,calc(100% - 12px));height:min(100%,690px);color:#2a1712;filter:drop-shadow(0 8px 12px rgba(0,0,0,.5));perspective:1200px;font-family:"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","Noto Serif CJK JP",serif}
.nyo-slip-paper{position:absolute;inset:0;border:0 solid transparent;border-image:url("images/newyear/omikuji-paper.webp") 230 fill/58px stretch;animation:nyoSlip 1s both}
.nyo-flap{position:absolute;left:0;right:0;top:33.33%;height:33.34%;background:url("images/newyear/omikuji-paper.webp") center/100% 300%;box-shadow:inset 0 0 26px rgba(150,100,40,.28);animation:nyoFlapT .42s ease-in .1s both}
.nyo-flap.a{transform-origin:50% 0}.nyo-flap.b{transform-origin:50% 100%;animation:nyoFlapB .42s ease-in .5s both}
@keyframes nyoSlip{0%,51%{clip-path:inset(33.3% 0 33.3% 0)}52%,91%{clip-path:inset(0 0 33.3% 0)}92%,100%{clip-path:inset(0)}}
@keyframes nyoFlapT{0%{transform:none;opacity:1}99%{opacity:1}100%{transform:rotateX(180deg);opacity:0}}
@keyframes nyoFlapB{0%{transform:none;opacity:1}99%{opacity:1}100%{transform:rotateX(-180deg);opacity:0}}
.nyo-slip-in{position:absolute;inset:34px 26px 36px;overflow:auto;overscroll-behavior:contain;scrollbar-width:none;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);grid-template-rows:auto auto auto;align-content:space-between;justify-items:center;row-gap:10px}
.nyo-slip-in::-webkit-scrollbar{display:none}
.nyo-v{writing-mode:vertical-rl;text-orientation:mixed;font-weight:700}
.nyo-ink{opacity:0;animation:nyoInk .5s ease-out var(--d) both}
@keyframes nyoInk{from{opacity:0}to{opacity:1}}
.nyo-ink.stamp{animation-name:nyoStamp;animation-duration:.32s}
@keyframes nyoStamp{0%{opacity:0;transform:scale(1.35)}60%{opacity:1;transform:scale(.97)}100%{opacity:1;transform:none}}
/* 押して全部出した時は、紙も開き終えた形にする(字だけが、開いていない紙の外に浮かないように) */
.nyo-slip.all .nyo-ink,.nyo-slip.all .nyo-slip-paper{animation:none;opacity:1}.nyo-slip.all .nyo-flap{display:none}
.nyo-no{grid-area:1/3;align-self:center;font-size:20px;letter-spacing:.12em}
.nyo-luck{grid-area:1/2;align-self:center}
.nyo-no,.nyo-shrine{white-space:nowrap}
.nyo-shrine{grid-area:1/1;align-self:center;display:flex;align-items:center;gap:8px;font-size:16px;letter-spacing:.1em}
.nyo-seal{width:30px;height:30px;flex:none}
.nyo-poem{grid-area:2/1/3/4;display:flex;align-items:flex-start;gap:12px;max-width:100%;padding-block:8px;border-inline:0;border-top:1px solid #c79a4b;border-bottom:1px solid #c79a4b;width:100%;justify-content:center;flex-direction:row-reverse}
.nyo-poem ol,.nyo-lots{list-style:none;margin:0;padding:0}
.nyo-poem ol{font-size:18px;line-height:1.75;white-space:nowrap}
.nyo-poem li:nth-child(2),.nyo-poem li:nth-child(4){padding-inline-start:.9em}.nyo-poem li:nth-child(3),.nyo-poem li:nth-child(5){padding-inline-start:1.8em}
.nyo-poem rt{font-size:10px;font-weight:700;letter-spacing:0}
.nyo-poem p{word-break:auto-phrase;margin:0;height:14em;font-size:13px;line-height:1.6;font-weight:700;color:#5b3a26}
.nyo-lots{grid-area:3/1/4/4;display:block;font-size:13px;line-height:28px;white-space:nowrap}
.nyo-lots li{border-inline-start:0;box-shadow:inset 1px 0 0 rgba(199,154,75,.45)}
.nyo-lots li:last-child{box-shadow:none}
.nyo-lots b{display:inline-block;inline-size:3.8em;color:#a32a21;font-weight:900}
.nyo-lots i{font-style:normal}
.nyo-wait{visibility:hidden}
/* 縦で背の低い画面(320×568・375×553・390×664 など)でも、項目まで送らずに見えるように詰める */
.nyo.short .nyo-slip-in{inset:12px 20px 14px;row-gap:2px}.nyo.short .nyo-poem{gap:8px;padding-block:3px}.nyo.short .nyo-shrine{flex-direction:column;font-size:13px;letter-spacing:0;gap:5px}.nyo.short .nyo-no{font-size:18px;letter-spacing:.06em}.nyo.short .nyo-seal{width:24px;height:24px}
.nyo.short .nyo-poem li:nth-child(2),.nyo.short .nyo-poem li:nth-child(4){padding-inline-start:.5em}.nyo.short .nyo-poem li:nth-child(3),.nyo.short .nyo-poem li:nth-child(5){padding-inline-start:1em}.nyo.short .nyo-lots b{inline-size:3.3em}.nyo.short .nyo-poem ol{font-size:16px;line-height:1.6}.nyo.short .nyo-poem p{height:10.4em;line-height:1.45}.nyo.narrow .nyo-lots{line-height:25px}
.nyo.low .nyo-slip{width:min(810px,calc(100% - 20px));height:min(100% - 8px,326px)}
.nyo.low .nyo-slip-paper{border-image:url("images/newyear/omikuji-paper-wide.webp") 230 fill/50px stretch;animation-name:nyoSlipW}
.nyo.low .nyo-flap{left:33.33%;right:auto;width:33.34%;top:0;height:100%;background:url("images/newyear/omikuji-paper-wide.webp") center/300% 100%;animation-name:nyoFlapR}
.nyo.low .nyo-flap.a{transform-origin:100% 50%}
.nyo.low .nyo-flap.b{transform-origin:0 50%;animation-name:nyoFlapL}
@keyframes nyoSlipW{0%,51%{clip-path:inset(0 33.3% 0 33.3%)}52%,91%{clip-path:inset(0 0 0 33.3%)}92%,100%{clip-path:inset(0)}}
@keyframes nyoFlapR{0%{transform:none;opacity:1}99%{opacity:1}100%{transform:rotateY(180deg);opacity:0}}
@keyframes nyoFlapL{0%{transform:none;opacity:1}99%{opacity:1}100%{transform:rotateY(-180deg);opacity:0}}
.nyo.low .nyo-slip-in{inset:28px 30px;display:flex;flex-direction:row-reverse;align-items:center;justify-content:space-between;gap:8px}
.nyo.low .nyo-no,.nyo.low .nyo-shrine{align-self:center;flex:none;font-size:16px;line-height:1.3}
.nyo.low .nyo-poem{width:auto;height:100%;align-items:center;gap:8px;border:0;border-left:1px solid #c79a4b;border-right:1px solid #c79a4b;padding:0 8px;flex:none}
.nyo.low .nyo-poem ol{line-height:1.6}
.nyo.low .nyo-poem p{height:16em}
.nyo.low .nyo-lots{line-height:27px}
.nyo.low.slim .nyo-slip-in{inset:24px 22px;gap:4px}
.nyo.low.slim .nyo-poem{padding:0 4px;gap:4px}
.nyo.low.slim .nyo-poem ol{font-size:16px;line-height:1.5}
.nyo.low.slim .nyo-lots{line-height:23px}
.nyo.low.slim .nyo-seal{width:26px;height:26px}
/* 高さ640〜770 は、余裕の分だけ字を大きくする */
.nyo.short.mid .nyo-shrine{font-size:15px}.nyo.short.mid .nyo-no{font-size:20px}.nyo.short.mid .nyo-seal{width:28px;height:28px}.nyo.short.mid .nyo-poem ol{font-size:18px;line-height:1.7}.nyo.short.mid .nyo-poem p{height:12em;line-height:1.5}.nyo.short.mid .nyo-lots{font-size:14px}
/* 横で背の低い画面(844×340 など) */
.nyo.low.flat .nyo-slip-in{inset:14px 28px}.nyo.low.flat .nyo-main:has(.nyo-slip){padding:0}
/* 一番小さい横(568×320 など) */
.nyo.low.tiny .nyo-plank.nyo-go{min-height:44px}.nyo.low.tiny .nyo-say{padding-bottom:calc(env(safe-area-inset-bottom) + 6px)}
.nyo.low.tiny .nyo-slip-in{inset:12px 16px;gap:2px}.nyo.low.tiny .nyo-poem{gap:2px;padding:0 3px}.nyo.low.tiny .nyo-poem ol{line-height:1.36}.nyo.low.tiny .nyo-poem p{line-height:1.45}.nyo.low.tiny .nyo-lots{line-height:20px}
.nyo.narrow .nyo-two .nyo-plank{padding:6px 10px;font-size:13px;white-space:nowrap}.nyo.narrow .nyo-head .nyo-word{font-size:13px}.nyo.low.tiny .nyo-head .nyo-word{font-size:11px}
.nyo-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
/* バフの表 */
.nyo-sheet{position:relative;z-index:2;width:100%;height:100%;max-width:900px;margin:0 auto;padding:calc(env(safe-area-inset-top) + 10px) calc(env(safe-area-inset-right) + 12px) calc(env(safe-area-inset-bottom) + 10px) calc(env(safe-area-inset-left) + 12px);display:grid;grid-template-rows:auto minmax(0,auto) auto;align-content:center;gap:10px}
.nyo-head{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;column-gap:16px;padding:16px 46px;border-image-width:40px}
.nyo-head .nyo-word{text-align:left}

.nyo-head small{display:block;color:#a32a21;font-size:11px;font-weight:900}
.nyo-buffs{min-height:0;overflow-y:auto;padding:6px 12px}
.nyo-buffs h2{margin:4px 0 2px;color:#ffe7ad;font-size:16px;font-weight:900}
.nyo-buff{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:10px;min-height:44px;padding:4px 0;border-top:1px solid rgba(217,164,65,.38)}
.nyo-buff strong{display:block;font-size:13px;font-weight:900}
.nyo-buff span{display:block;color:#e6cfae;font-size:11px;line-height:1.35}
.nyo-buff em{color:#ffd970;font-size:20px;font-weight:900;font-style:normal;white-space:nowrap;text-align:right;text-shadow:0 1px 2px #000}
.nyo-buff em small{display:block;font-size:13px}
.nyo-note{margin:4px 0 6px;color:#e6cfae;font-size:11px;line-height:1.5}
.nyo.low .nyo-sheet{grid-template-columns:minmax(180px,3fr) minmax(0,7fr);grid-template-rows:minmax(0,1fr) auto;align-content:stretch;column-gap:12px}
.nyo.low .nyo-head{grid-row:1/3;grid-template-columns:1fr;grid-template-rows:auto auto;align-content:center;justify-items:center;row-gap:10px;padding:18px 20px;border-image-width:52px}
.nyo.low .nyo-head .nyo-word{text-align:center;font-size:13px}
.nyo.low .nyo-head small{text-align:center}
/* 行は min-content(中身の高さ)より縮めない。auto だと、min-height の44px までしか広がらず、背の高い書体で字がはみ出す */
.nyo.low .nyo-buffs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:18px;grid-template-rows:auto repeat(3,minmax(min-content,1fr)) auto}
.nyo.low .nyo-buffs h2,.nyo.low .nyo-note{grid-column:1/3}
/* 背の低い画面でも、6行が送らずに見えるように */
.nyo.low.flat .nyo-buffs{padding:2px 12px}.nyo.low.flat .nyo-note{margin:2px 0 3px}
.nyo.short .nyo-head{padding:8px 46px}.nyo.short .nyo-head .nyo-fortune{height:78px!important;width:auto!important}
.nyo.low.tiny .nyo-sheet{grid-template-columns:112px minmax(0,1fr);column-gap:8px;row-gap:8px;padding:8px 10px}
.nyo.low.tiny .nyo-head{padding:14px 10px}.nyo.low.tiny .nyo-head .nyo-fortune{max-height:104px;width:auto}
.nyo.low.tiny .nyo-buffs{column-gap:12px;padding:4px 10px}.nyo.low.tiny .nyo-buff{column-gap:6px}.nyo.low.tiny .nyo-buff em{font-size:16px}.nyo.low.tiny .nyo-buff em small{font-size:11px}
/* ミッションの札の印。幅600までの横では、かたまりごとに行が分かれるので「・」は出さない */
@media(orientation:landscape) and (max-width:600px){.nym-dot{display:none}}
/* フレンドの画面 */
.nyf-tag{display:inline-flex;align-items:center;height:18px;margin-right:6px;padding:0 4px;vertical-align:-3px;background:url("images/newyear/washi.webp") center/200px;box-shadow:0 1px 2px rgba(0,0,0,.6)}
@media(max-width:359px){.fn-row .nyf-tag{position:absolute;z-index:3;left:12px;bottom:6px;margin:0}.fn-row .fn-go .nyf-tag{left:-54px;bottom:-4px}}
.nyf-paper.nyf-paper{flex-direction:row;gap:12px;width:100%;max-width:300px;margin:4px auto;padding:14px 30px;border-image-width:30px;text-align:left}
.nyf-paper small{display:block;color:#a32a21;font-size:11px;font-weight:900}.nyf-paper b{display:block;font-size:13px;font-weight:900;line-height:1.4}
/* ホームの帯 */
.mh-home-newyear{position:relative;display:flex;align-items:center;gap:8px;overflow:hidden;width:100%;height:100%;padding:3px 12px 3px 8px;border:2px solid;border-image:linear-gradient(180deg,#fff0bd,#d9a441 45%,#8a5a17 55%,#e9c268) 1;background:linear-gradient(90deg,rgba(74,18,12,.96) 0 62%,rgba(74,18,12,.5) 82%,rgba(74,18,12,.1)),url("images/story-bg/newyear_approach.webp") 50% 34%/cover;color:#fff;text-align:left}
.mh-home-newyear:active{transform:translateY(1px)}
.mh-home-newyear .f{display:flex;flex:none;align-items:center;justify-content:center;height:88%;min-height:30px;padding:2px 5px;background:url("images/newyear/washi.webp") center/260px;box-shadow:0 1px 4px rgba(0,0,0,.6)}
.mh-home-newyear .f svg{height:100%;max-height:52px;width:auto}
.mh-home-newyear b{display:block;font-size:13px;font-weight:900;line-height:1.25;white-space:nowrap;text-shadow:0 1px 3px #000,0 0 6px #3a100a}
.mh-home-newyear small{display:block;font-size:11px;font-weight:800;line-height:1.25;color:#ffe7ad;white-space:nowrap;text-shadow:0 1px 3px #000,0 0 6px #3a100a}
@media(prefers-reduced-motion:reduce){.nyo *{animation-duration:.01s!important;animation-iteration-count:1!important;transition:none!important}}
`;
const ensureNewyearCss = () => {
  if (typeof document === 'undefined' || document.getElementById('mh-newyear-css')) return;
  const tag = document.createElement('style'); tag.id = 'mh-newyear-css'; tag.textContent = NEWYEAR_CSS; document.head.appendChild(tag);
};
// 見えている画面の大きさと向き。モンヒロビートの「🔄 横」(端末は縦のまま絵を回す)でも、回した後の大きさで決める
//   tall … 縦 / low … 横の低い画面(slim … 幅760まで・tiny … 幅660まで)/ thin … 幅520より狭い / narrow … 幅360より狭い / flat … 横で高さ372より低い / short … 縦で高さ770より低い(おみくじの紙を詰める。mid … そのうち高さ640から)
const newyearView = () => {
  const turned = typeof RHYTHM_VIEW_ROTATION === 'object' && !!RHYTHM_VIEW_ROTATION && RHYTHM_VIEW_ROTATION.active();
  const w = turned ? window.innerHeight : window.innerWidth, h = turned ? window.innerWidth : window.innerHeight, tall = h > w, low = !tall && h <= 520;
  return { tall, low, slim: low && w <= 760, tiny: low && w <= 660, flat: low && w > 660 && h < 372, thin: w < 520, narrow: w < 360, short: tall && h < 770, mid: tall && w >= 360 && h >= 640 && h < 770 };
};
// 画面の根に付ける class。向きや大きさが変わったら描き直す
let newyearCovers = 0;
const useNewyearViewClass = () => {
  const [, tick] = React.useState(0);
  React.useEffect(() => {
    const on = () => tick(n => n + 1), off = typeof RHYTHM_VIEW_ROTATION === 'object' && !!RHYTHM_VIEW_ROTATION ? RHYTHM_VIEW_ROTATION.subscribe(on) : null;
    window.addEventListener('resize', on); return () => { window.removeEventListener('resize', on); if (off) off(); };
  }, []);
  // 開いている間は、うしろのホームを描かない。iPhone では、動いているホームの部品だけがお話の前へ飛び出す事がある(2027-01-01 社長)
  React.useLayoutEffect(() => {
    const root = document.documentElement; newyearCovers++; root.setAttribute('data-nyo-cover', '');
    return () => { newyearCovers--; if (newyearCovers <= 0) { newyearCovers = 0; root.removeAttribute('data-nyo-cover'); } };
  }, []);
  const v = newyearView(); return ['nyo', ...Object.keys(v).filter(k => v[k])].join(' ');
};
// 運勢の字。row … 横に並べる(帯)。ふつうは縦
const NewyearFortuneMark = ({ fortune, height, row = false, className = '' }) => {
  const chars = [...fortune.name], n = chars.length, W = row ? 960 * n + 40 : 1000, H = row ? 960 : 940 * n + 30;
  const good = ['shokichi', 'chukichi', 'kichi', 'daikichi'].includes(fortune.id);
  return <svg className={`nyo-fortune ${className}`} viewBox={`0 0 ${W} ${H}`} style={height ? { height, width: height * W / H } : undefined} role="img" aria-label={fortune.name}>
    {chars.map((c, i) => <path key={i} fill={good ? '#b1251c' : '#231613'} transform={row ? `translate(${i * 960} 862) scale(1 -1)` : `translate(0 ${862 + i * 940}) scale(1 -1)`} d={NEWYEAR_GLYPHS[c]}/>)}
  </svg>;
};
const NewyearPaper = ({ className = '', children, ...rest }) => <div {...rest} className={`nyo-paper ${className}`}>{children}</div>;
// バフの表(運勢の画面・見返し)
const NewyearBuffSheet = ({ fortune, button, onNext, onPaper = null }) => {
  const r = NEWYEAR_2027_RESULTS[fortune.id];
  return <div className="nyo-sheet" data-newyear-buffs={fortune.id}>
    <NewyearPaper className="nyo-head"><NewyearFortuneMark fortune={fortune} height={fortune.name.length > 1 ? 132 : 88}/>
      <div><small>あなたの運勢</small><p className="nyo-word" style={JA_LABEL_STYLE}>{jaWrap(r.word)}</p></div></NewyearPaper>
    <section className="nyo-board nyo-buffs"><h2>お正月のバフ</h2>
      {newyearBuffRows(fortune).map(([name, power, note], i) => <div className="nyo-buff" key={name} data-newyear-buff={name}><div><strong>{name}</strong><span style={JA_WRAP_STYLE}>{jaWrap(note)}</span></div><em>{i === 5 ? <small>{power}</small> : power}</em></div>)}
      <p className="nyo-note" style={JA_WRAP_STYLE}>{NEWYEAR_2027.endLabel} まで<br/>{jaWrap('1/4 の週のウィークリーミッションは')} <span style={{ whiteSpace: 'nowrap' }}>1/11(月) 3:59 まで</span></p>
    </section>
    <div className={onPaper ? 'nyo-two' : 'grid'}>{onPaper && <button type="button" className="nyo-plank" data-newyear-paper-again onClick={onPaper}>おみくじを見る</button>}
      <button type="button" className="nyo-plank red" data-newyear-next onClick={onNext}>{button}</button></div>
  </div>;
};
// ---- プレイヤーが引いた紙(社長 r1226-391「実際のみたいに凝った作りに」)。文は data/assistants.js の NEWYEAR_2027_PAPERS ----
const newyearKanji = (n) => { const k = '〇一二三四五六七八九', t = Math.floor(n / 10), o = n % 10; return `${t > 1 ? k[t] : ''}${t ? '十' : ''}${o ? k[o] : ''}`; };
// 歌の行の {漢字|ふりがな}
const newyearRuby = (text) => text.split(/(\{[^}]+\})/).filter(Boolean).map((t, i) => { const m = /^\{(.+)\|(.+)\}$/.exec(t); return m ? <ruby key={i}>{m[1]}<rt>{m[2]}</rt></ruby> : t; });
// 朱の印(梅の花・字は無し)
const NewyearSeal = ({ d }) => <svg className="nyo-seal nyo-ink stamp" style={{ '--d': d }} viewBox="0 0 40 40" aria-hidden="true"><rect x="1.5" y="1.5" width="37" height="37" rx="5" fill="#b1251c"/><g fill="#fbeed6">{[0, 1, 2, 3, 4].map(i => <circle key={i} cx="20" cy="11.4" r="5.6" transform={`rotate(${i * 72} 20 20)`}/>)}</g><circle cx="20" cy="20" r="3.6" fill="#b1251c"/><circle cx="20" cy="20" r="1.5" fill="#fbeed6"/></svg>;
const NEWYEAR_SLIP_MS = 6300; // 全部浮かび終わるまで(押すとすぐ全部出る)
// 紙と、下のボタン(全部出てから見せる)。quick … 見返しなので、開いたらすぐ全部
function NewyearSlipPage({ fortune, no, label, onNext, quick = false }) {
  const [all, setAll] = React.useState(() => quick || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches));
  React.useEffect(() => { if (all) return undefined; const id = setTimeout(() => setAll(true), NEWYEAR_SLIP_MS); return () => clearTimeout(id); }, [all]);
  const at = newyearPaperNoOf(fortune.id, no), p = NEWYEAR_2027_PAPERS[at], view = newyearView(), two = fortune.name.length > 1;
  return <>
    <div className="nyo-main" onClick={() => setAll(true)}>
      <div className={`nyo-slip${all ? ' all' : ''}`} data-newyear-paper={fortune.id} data-newyear-paper-no={at} data-newyear-paper-all={all ? '' : undefined}>
        <div className="nyo-slip-paper" aria-hidden="true"/>
        <div className="nyo-slip-in">
          <div className="nyo-v nyo-no nyo-ink" style={{ '--d': '1s' }}>第{newyearKanji(at)}番</div>
          <div className="nyo-luck nyo-ink stamp" style={{ '--d': '1.25s' }}><NewyearFortuneMark fortune={fortune} height={view.low ? (view.tiny ? (two ? 116 : 60) : view.slim ? (two ? 150 : 86) : (two ? 176 : 104)) : view.mid ? (two ? 118 : 84) : view.short ? (two ? 84 : 60) : (two ? 136 : 100)}/></div>
          <div className="nyo-v nyo-shrine nyo-ink" style={{ '--d': '1s' }}><span>{NEWYEAR_2027_SHRINE}</span><NewyearSeal d="5.9s"/></div>
          <div className="nyo-poem nyo-ink" style={{ '--d': '1.7s' }}><ol className="nyo-v">{p.poem.map((l, i) => <li key={i} className="nyo-ink" style={{ '--d': `${2 + i * .28}s` }}>{newyearRuby(l)}</li>)}</ol>
            <p className="nyo-v nyo-ink" style={{ '--d': '3.6s' }}>{p.mean}</p></div>
          <ol className="nyo-v nyo-lots">{p.items.map((t, i) => <li key={i} className="nyo-ink" style={{ '--d': `${4.1 + i * .16}s` }}><b>{NEWYEAR_2027_PAPER_ITEMS[i]}</b><i>{t}</i></li>)}</ol>
        </div>
        <div className="nyo-flap b" aria-hidden="true"/><div className="nyo-flap a" aria-hidden="true"/>
      </div>
    </div>
    <div className="nyo-say"><button type="button" className={`nyo-plank red nyo-go${all ? '' : ' nyo-wait'}`} data-newyear-next onClick={onNext}>{label}</button></div>
  </>;
}
// お話の読み直し: 自分が引いた紙と、その運勢の助手の一言を差し込む(社長 r1226-383)。期間の後も出る。引いていない・運勢が読めない人は、台本の1行のまま
const newyearReplayScript = (script) => {
  const i = script.findIndex(l => l.replayOnly);
  if (i < 0 || !newyearSaved || !newyearSaved.known) return script;
  return [...script.slice(0, i), { ...script[i], fxText: 'からから……ころん。' }, { band: true, paper: true, fxText: 'おみくじの紙' }, ...NEWYEAR_2027_RESULTS[newyearSaved.fortune].lines, ...script.slice(i + 1)];
};
// 話している助手を大きく、直前に話した助手をとなりに立たせる(場面が変わるまで、立つ場所は替えない)。横は3人・縦は2人まで
const newyearStandSlots = (lines, at, size) => {
  let from = 0; for (let i = 0; i <= at; i++) if (lines[i].bg) from = i;
  const slots = Array(size).fill(null), order = size === 3 ? [1, 0, 2] : [0, 1];
  for (let i = from; i <= at; i++) {
    const l = lines[i]; if (!l.who) continue;
    let k = slots.findIndex(s => s && s.who === l.who);
    if (k < 0) k = order.find(o => !slots[o]);
    if (k === undefined) k = order.reduce((a, b) => (slots[b].i < slots[a].i ? b : a)); // いちばん前に話した人と入れ替わる
    slots[k] = { who: l.who, e: l.e, i };
  }
  return slots.map(s => (s ? { ...s, on: s.i === at } : null));
};
// 立ち絵は身長どおりに並べ、足もとは全員同じ高さ(data/assistants.js の assistantFigureBox)。画面の下の端が足もとから ground、上の端がそこから tall 上
//   横の低い画面は、顔が小さくならないよう少し寄る(wide)
//   solo … 1人だけの場面は、その人の身長に合わせて寄る。ドラは顔だけなので、決まった大きさで浮かべる
const NEWYEAR_STAGE = Object.freeze({ tate: Object.freeze({ ground: 330, tall: 715 }), wide: Object.freeze({ ground: 410, tall: 635 }), dra: Object.freeze({ height: .64, bottom: .12 }) });
const newyearFigureStyle = (who, e, solo) => {
  if (storyBaseWho(who) === 'dra') return { height: `${NEWYEAR_STAGE.dra.height * 100}%`, bottom: `${NEWYEAR_STAGE.dra.bottom * 100}%` };
  const view = newyearView().tall ? NEWYEAR_STAGE.tate : NEWYEAR_STAGE.wide;
  const drawn = (NEWYEAR_COSTUME_EXPRESSIONS[who] || []).includes(e) ? e : 'normal'; // 無い表情は normal の絵で出るので、測りも normal
  const box = assistantFigureBox(who, assistantWornOutfitName(assistantById(who)), drawn);
  if (!box) return { height: '92%', bottom: 0 };
  const near = solo ? ASSISTANT_STATURE[who] / ASSISTANT_STATURE.erubin : 1;
  return { height: `${box.height / (view.tall * near) * 100}%`, transform: `translateX(${-box.cx * 100}%)`, bottom: `${-(view.ground * near + box.below) / (view.tall * near) * 100}%` };
};
const NEWYEAR_PROP_ART = Object.freeze({ tied: 'images/newyear/omikuji-tied.webp' }); // 台本の prop の名前 → 小物の絵
const NewyearStage = ({ lines, at, solo = false }) => {
  const tall = newyearView().tall, slots = newyearStandSlots(lines, at, tall ? 2 : 3), n = slots.filter(Boolean).length;
  const left = tall ? (n === 1 ? [50, 50] : [28, 72]) : (n === 1 ? [50, 50, 50] : n === 2 ? [34, 66, 66] : [20, 50, 80]);
  // 次の行の絵を先に読んでおく(人が替わった瞬間に絵が遅れて出ないように)
  React.useEffect(() => { lines.slice(at + 1, at + 5).forEach(l => { if (l.who) { const im = new Image(); im.src = assistantFullImage(assistantById(l.who), l.e); } }); }, [lines, at]);
  if (lines[at].prop) return <img className="nyo-prop" src={NEWYEAR_PROP_ART[lines[at].prop]} alt="" draggable={false}/>;
  return <div className="nyo-stand" aria-hidden="true">{slots.map((s, k) => s && <img key={s.who} className={s.on ? 'on' : ''} data-newyear-stand={s.who} style={{ ...newyearFigureStyle(s.who, s.e, solo), left: `${left[k]}%` }} src={assistantFullImage(assistantById(s.who), s.e)} alt="" draggable={false}/>)}</div>;
};
// お話の場面の背景(台本の bg の名前 → 絵。data/breeder.js の STORY_SCENE_IMAGES と同じ表)
const newyearSceneStyle = (name) => ({ '--bg': `url("${STORY_SCENE_IMAGES[name]}")`, '--bgt': `url("${STORY_SCENE_IMAGES[`${name}_tate`]}")` });
const newyearSe = (name, arg) => { try { const f = Audio_.fgSe[name]; if (f) void f(arg); } catch (_) {} };
// お正月のお話(60-app.jsx のお話の再生から、見た目だけ受け持つ。送り・飛ばす・見た印は向こう)
function NewyearStory({ script, step, speak, onNext, onSkip, skipLabel }) {
  ensureNewyearCss();
  const viewClass = useNewyearViewClass(), line = script[step], scene = script.slice(0, step + 1).reduce((v, l) => l.bg || v, 'newyear_plaza');
  React.useEffect(() => { if (line.se) newyearSe(line.se); }, [step]);
  const go = () => { newyearSe('tap'); onNext(); };
  const mine = line.paper && newyearSaved ? newyearFortuneOf(newyearSaved.fortune) : null;
  return windowOnTop(<div className={`${viewClass}${mine ? ' dim' : ''}`} data-event-story={NEWYEAR_STORY_ID} style={newyearSceneStyle(scene)}>
    <div className="nyo-bg" key={scene} aria-hidden="true"/>
    <div className="nyo-top"><button type="button" className="nyo-small" data-newyear-close onClick={onSkip}>{skipLabel}</button></div>
    {mine ? <NewyearSlipPage fortune={mine} no={newyearSaved.no} label="次へ ▶" onNext={go}/> : <>
      <div className="nyo-main" onClick={go}><NewyearStage lines={script} at={step}/></div>
      <div className="nyo-say"><NewyearLine line={line} text={line.who ? speak(line, assistantById(line.who)) : ''} count={`${step + 1} / ${script.length}`} onNext={go}/></div></>}
  </div>);
}
// 台詞の1行。band の行は真ん中に
const NewyearLine = ({ line, callOf, text: ready, onNext, face = false, count = '' }) => {
  if (line.band) return <button type="button" className="nyo-board nyo-line mid" data-newyear-line onClick={onNext}><p style={JA_LABEL_STYLE}>{jaWrap(line.fxText)}</p>{count && <span className="nyo-count">{count}</span>}<i aria-hidden="true">▼</i></button>;
  const who = assistantById(line.who), text = ready !== undefined ? ready : line.t.split('{name}').join(callOf(line.who));
  return <button type="button" className="nyo-board nyo-line" data-newyear-line disabled={!onNext} onClick={onNext || undefined}>
    {face && <AssistantFace key={`${line.who}:${line.e}`} who={who} size={64} accent={who.accent} expression={line.e}/>}
    <span className="min-w-0 flex-1"><b style={{ color: who.accent }}>{who.name}</b><p style={JA_WRAP_STYLE}>{jaWrap(text)}</p></span>{count && <span className="nyo-count">{count}</span>}{onNext && <i aria-hidden="true">▼</i>}</button>;
};
// mode … 'draw'(引く)/ 'view'(見返す)/ 'preview'(見本)。callOf(助手id) … その助手のプレイヤーの呼び方。sentMissions() … 受け取り終えたミッションの印。onDrawn() … 引いて保存できた時
function NewyearOmikujiScreen({ mode, callOf, sentMissions, onDrawn, onClose }) {
  ensureNewyearCss();
  const viewClass = useNewyearViewClass();
  // 見本(デバッグの「全ストーリーを確認」から)は、保存も倍も変えない。運勢はこの画面の中だけ
  const preview = mode === 'preview', [trial, setTrial] = React.useState(null), kept = useNewyear().save, save = preview ? trial : kept;
  const [phase, setPhase] = React.useState(mode === 'view' && save ? 'view' : 'ask');
  const over = !newyearOpenAt() && !preview; // 箱まで来てから期間が終わった時は、もう引けないので「閉じる」だけ
  const [ask, setAsk] = React.useState(0), [picked, setPicked] = React.useState(null), [talk, setTalk] = React.useState(0), [ng, setNg] = React.useState('');
  const alive = React.useRef(true);
  React.useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const se = newyearSe;
  const wait = (ms) => new Promise(done => setTimeout(done, ms));
  const fortune = save ? newyearFortuneOf(save.fortune) : null;
  const shake = async () => {
    if (phase !== 'box') return;
    setNg(''); setPhase('shake'); se('trainingDice');
    const rattle = setInterval(() => se('trainingDice'), 420);
    const pick = preview ? { ok: true, already: true, save: (f => ({ fortune: f, no: newyearRollNo(f) }))(newyearRoll()) } : null;
    const [r] = await Promise.all([pick || drawNewyearFortune({ sent: sentMissions() }), wait(1500)]);
    if (pick) setTrial(pick.save);
    clearInterval(rattle);
    if (r.ok && !r.already) onDrawn();
    if (!alive.current) return;
    if (!r.ok) { setNg(newyearOpenAt() ? '保存できませんでした。もう一度振ってください' : 'おみくじの期間は終わりました'); setPhase('box'); return; }
    setPhase('stick'); se('nvTick', true);
    await wait(1500); if (!alive.current) return;
    setPhase('paper'); se('nvRustle');
    await wait(1250); if (alive.current) se(['kichi', 'daikichi'].includes(r.save.fortune) ? 'levelUp' : 'trainingGood');
  };
  const lines = fortune ? [...NEWYEAR_2027_RESULTS[fortune.id].lines, ...NEWYEAR_2027_CLOSING] : [];
  const line = lines[Math.min(talk, lines.length - 1)];
  const next = () => { se('tap'); if (talk < lines.length - 1) setTalk(talk + 1); else onClose(); };
  const way = phase === 'talk' && talk >= lines.length - NEWYEAR_2027_CLOSING.length;
  const q = NEWYEAR_2027_CHOICES[ask];
  const sheet = phase === 'view' || phase === 'buffs';
  return windowOnTop(
    <div className={`${viewClass}${sheet || phase === 'paper' || phase === 'again' ? ' dim' : ''}`} data-newyear-omikuji={phase} style={newyearSceneStyle(way ? 'newyear_approach' : 'newyear_omikuji')}>
      <div className="nyo-bg" aria-hidden="true"/>
      {(phase === 'ask' || phase === 'box' || phase === 'talk') && <div className="nyo-top"><button type="button" className="nyo-small" data-newyear-close onClick={() => { se('tap'); onClose(); }}>{phase === 'talk' ? 'スキップ' : over ? '閉じる' : 'あとで引く'}</button></div>}
      {sheet && fortune ? <NewyearBuffSheet fortune={fortune} button={phase === 'view' ? '閉じる' : '次へ ▶'} onPaper={phase === 'view' ? () => { se('nvRustle'); setPhase('again'); } : null} onNext={() => { se('tap'); if (phase === 'view') onClose(); else setPhase('talk'); }}/> : (phase === 'paper' || phase === 'again') && fortune ? <NewyearSlipPage key={phase} fortune={fortune} no={save.no} quick={phase === 'again'} label="バフを見る" onNext={() => { se('tap'); setPhase(phase === 'again' ? 'view' : 'buffs'); }}/> : <>
        <div className="nyo-main">
          {['ask', 'box', 'shake', 'stick'].includes(phase) && <><button type="button" data-newyear-box disabled={phase !== 'box'} aria-label="おみくじの箱を振る" className={`nyo-box${phase === 'shake' ? ' shake' : phase === 'stick' ? ' out' : ''}`} onClick={shake}>{phase === 'stick' && <span className="nyo-stick"><img src="images/newyear/omikuji-stick.webp" alt="" draggable={false}/></span>}</button>
            </>}
          {phase === 'react' && picked && <NewyearStage lines={[picked]} at={0} solo/>}{phase === 'talk' && line && <NewyearStage lines={lines} at={Math.min(talk, lines.length - 1)}/>}
        </div>
        <div className="nyo-say">
          {phase === 'ask' && <><div className="nyo-opts">{q.options.map((o, i) => <button type="button" className="nyo-plank" key={o.label} data-newyear-option={i} onClick={() => { se('trainingDecide'); setPicked(o); setPhase('react'); }}>{o.label}</button>)}</div><NewyearLine line={q} callOf={callOf} face/></>}
          {phase === 'react' && picked && <NewyearLine line={picked} callOf={callOf} onNext={() => { se('tap'); if (ask < NEWYEAR_2027_CHOICES.length - 1) { setAsk(ask + 1); setPhase('ask'); } else setPhase('box'); }}/>}
          {phase === 'box' && (ng && over ? <button type="button" className="nyo-plank red nyo-go" data-newyear-over onClick={() => { se('tap'); onClose(); }}>閉じる</button>
            : <button type="button" className="nyo-plank red nyo-go" data-newyear-shake onClick={shake}>{ng ? 'もう一度振る' : 'おみくじを引く'}</button>)}
          {phase === 'box' && ng && <p role="alert" className="mt-2 text-center text-[13px]">{ng}</p>}
          {phase === 'talk' && line && <NewyearLine line={line} callOf={callOf} onNext={next}/>}
        </div></>}
    </div>);
}
// HOME の催しの帯に出す1枚。期間中だけ(引く前は「おみくじを引く」、引いたあとは運勢)
const newyearHomeOn = () => newyearLoaded && newyearOpenAt() && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.newyearOmikuji === true;
function NewyearHomeBand({ onOpen, tabIndex }) {
  ensureNewyearCss();
  const { save } = useNewyear(), f = save ? newyearFortuneOf(save.fortune) : null;
  return <button type="button" className="mh-home-newyear" data-home-newyear={f ? f.id : 'ready'} tabIndex={tabIndex} onClick={onOpen} aria-label={f ? `お正月のバフを見る 運勢は${f.name}` : 'お正月のおみくじを引く'}>
    {f && <span className="f"><NewyearFortuneMark fortune={f} row/></span>}
    <span className="min-w-0"><b>{f ? 'お正月のバフ' : 'おみくじを引く'}</b><small>{NEWYEAR_2027.endLabel} まで</small></span></button>;
}
// ミッションの札の印(52-screen-missions.jsx)。折るのは「お正月:」の後ろと「・」の所。横の低い画面で札がもっと細い時だけ、「目標」「ごほうび」と数の間でも折る
const NewyearMissionNote = ({ mission, left }) => ensureNewyearCss() || newyearMissionNote(mission, left).replace(': ', ':\n').split(/\n|(?<=・)/).filter(Boolean).map((c, i) => { const dot = c.endsWith('・'), t = dot ? c.slice(0, -1) : c, m = /^(ごほうび|目標)(.+)$/.exec(t);
  return <span key={i} style={{ display: 'inline-block', maxWidth: '100%', wordBreak: 'keep-all', marginRight: t.endsWith(':') ? '.3em' : 0 }}>{m ? <>{m[1]}<wbr/>{m[2]}</> : t}{dot && <span className="nym-dot">・</span>}</span>; });
// フレンドの一覧の名前の横の小さな運勢・プロフィールのおみくじの紙(75-screen-friends.jsx)。期間中だけ・運勢が届いている人だけ
function NewyearFriendTag({ records, now }) {
  const f = newyearFriendFortune(records, now);
  if (!f) return null;
  ensureNewyearCss();
  return <span className="nyf-tag" data-friend-newyear={f.id}><NewyearFortuneMark fortune={f} height={13} row/></span>;
}
function NewyearFriendPaper({ records, now }) {
  const f = newyearFriendFortune(records, now);
  if (!f) return null;
  ensureNewyearCss();
  return <div className="nyo-paper nyf-paper" data-friend-newyear-paper={f.id}><NewyearFortuneMark fortune={f} height={34} row/>
    <span><small>お正月のおみくじ</small><b style={JA_LABEL_STYLE}>{jaWrap(NEWYEAR_2027_RESULTS[f.id].word)}</b></span></div>;
}
// ===== お正月イベントの画面ここまで =====
