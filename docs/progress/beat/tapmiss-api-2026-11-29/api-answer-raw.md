# 見立て:iPhone 両手交互タップの抜け

## 1. 抜けたプレイの共通点

**alt(交互の抜け候補)の数え直し**

| 群 | プレイ数 | fastAltN 合計 | alt 合計 | alt ÷ fastAlt |
|---|---|---|---|---|
| iPhone A・B | 16 | 約4140 | 24 | **約0.58%** |
| iPhone C・D・E | 19 | 約1070 | 0 | 0% |
| Android a1・a2 | 54 | 約6500 | 6 | 約0.09% |

**関係が強いもの**
- **端末(A・B)**: alt はすべて A と B で出ている。ただし弾く人と端末を分けられない。
- **速い交互の間隔**: alt が出たのは zenbu HELL(fastAltGapMed 78)、walkure MASTER(70)、winter MASTER(90)だけ。walkure HARD(139・290回)と brand HELL(103)は 0。
- **遅れが複数指に限られること(iOS)**: multiLate は lateDelivery とほぼ同じ。midSingleN はほぼ 0。遅れは「ほかの指が触れているとき」だけ起きている。

**関係が弱い・ないもの**
- **端(edge)**: A は中央、B と E は右端に偏っていて、まとまりがない。
- **maxTouches**: A は常に 2、E は 3〜4 なのに E は alt 0。
- **コマ落ち**: B walkure は max 57ms でも alt 7、A walkure は max 552ms で alt 4。必須条件ではない。stalls は 11/28 から数え方が変わったようで使えない。
- **lateStart の率**: E のほうが高い(約3〜4.6%。A zenbu は約1.7〜2.9%)のに、E は alt 0。単純に「遅れて見つかった=抜け」とは言えない。

**iPhone と Android の違い**
- Android は lateStart・recovered・gestures・遅延がすべてほぼ 0。
- Android の MISS は「other」(タイミング)が中心。

## 2. 見立て

| 型 | 確からしさ | 根拠 |
|---|---|---|
| ① 合図が来ていない | **45%** | alt は「近くに入力がまったく無い」と定義されている。endOnly は全行 0 で、離した合図だけが残る指も無い。つまり1打が丸ごと見えていない。touchstart が来ず pointer で取り戻した例(recovered 最大10/回)があり、iOS の touch 側が押した合図を落とすことは実際にある。iOS の率は Android の約6倍。 |
| ② 遅れて来ている | **35%** | 遅れは 50ms〜最大 984ms。lateHist の 300ms 以上は alt が出たプレイに多い(walkure 10・winter 11)。探す時間の窓を越えて届けば alt に見える。ただし平均の補正は lateFull 約-100 → lateAct 約-10〜-55ms で、おおむね効いている。 |
| ③ 来ているが当たらない | **20%** | 定義上、この型は alt より other に入りやすい。iPhone の other は Android より多くない。lsBack 0・newAfterRecovered 0 で、指の取り違えの形跡も無い。 |

## 3. 「叩くと抜ける・滑らせると抜けない」の仕組み候補

- **候補a: iOS が「片手の touchend」と「反対の手の touchstart」をまとめて届ける**
  - 支持: lateStart の見つかり方(lsBy)は、ほぼ全部が touchend の中。touchmove の中で見つかった数は**全行 0**。滑らせる動きには touchend が無いので、この重なりが起きない。
  - 支持: lsFollow = lateStart + recovered が全行で成り立つ。本物の touchstart は後から来ている(順番が入れ替わっている)。
- **候補b: 2本指のときに iOS がタップ判定(ジェスチャー認識)のために合図を一時ためる**
  - 支持: gestures 数が iOS だけで多い。遅れは複数指のときだけ。
  - 未確認: gestures 数と alt の関係は弱い(E は 6506回で alt 0)。
- **候補c: pointer と touch の順番のずれ**
  - recovered や pointerOnly は最大10程度と少なく、主な原因とは言いにくい。

## 4. 次に数えるもの(判定は変えず、記録だけ足す)

1. **alt の前後 ±500ms の生の合図の列**
   - 種類、identifier、event.timeStamp、受け取った時刻、pointerId。
   - 「何も来ていない」(①)か「窓の外に遅れて来た」(②)かを直接見分けられる。
2. **各タップの「直前に反対の指が離れた時刻」との差と、同じイベントにまとめられていたか**
   - 当たった打と alt の打で分布を比べる。候補a の検証になる。
3. **alt のあと 1 秒以内に、同じ位置へ届いた遅い入力の有無と遅れの量**
   - あわせて、その瞬間の gesturestart/gesturechange の有無も記録する。②と候補b の検証になる。

## 5. この記録の限界(言えないこと)

- 1プレイごとの合計なので、抜けた打と遅れの合図を1打ずつ結びつけられない。
- iPhone の alt は合計 24 件しかない。A・B と E の差が端末によるのか、弾く人によるのか分けられない。
- E の入力位置がほぼ右端に偏っていて、画面の向きや配置が違う可能性がある。
- Android にも alt が 6 件ある。alt の一部は、ただの弾き損ねの可能性がある。
- alt が「近い」とみなす時間の窓の幅が分からないので、②の大きさを見積もりきれない。
- stalls は日によって数え方が違うようで、比べられない。