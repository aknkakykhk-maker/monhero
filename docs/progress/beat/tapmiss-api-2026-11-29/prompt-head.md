# 依頼

ブラウザの音ゲー「モンヒロビート」で、**iPhone だけ**「両手で速く交互にタップすると、ときどき1打が抜ける(MISS になる)」という報告があります。
- 長く続いている。片手の高速連打では起きない。Android では起きない
- 追加の手がかり: 同じ速さで両手を**滑らせて**(スライドで)適当に触るぶんには抜けない。**叩く**(指を離して押し直す)と抜ける
- 判定の窓・スコア・譜面は変えない方針。原因をつきとめたい

下の記録(1行=1回のプレイ。2026-11-24 以降・iPhone 5台35回 / Android 2台54回)を読んで、次を出してください。

1. **抜けたプレイの共通点**: 曲・難易度・Lv.・密度(nps)・速い交互の多さ(fastAltN・fastAltGapMed)・同時に押していた指(maxTouches・multiAll・multiLate)・端(edgeAll/edgeLate)・遅れて届いた合図(lateStart・lsBy・lateHist・maxDelayMs)・取り戻し(recovered・pointerOnly・routes)・コマ落ち(fr・t.stalls)・端末 のどれと関係が強いか。iPhone と Android の違いも
2. **見立て**: 抜けは ①合図(touchstart/pointerdown)がそもそも来ていない ②来ているが遅れて来ている(時刻の補正が足りない/多すぎる) ③来ているが別の理由で当たらない(位置・同時押しの扱いなど) のどれに近いか。それぞれの確からしさ(%)と根拠の数字
3. **「叩くと抜けるが滑らせると抜けない」** を説明できる仕組みの候補(iOS の touch の合図のまとめ方・touchend と touchstart の重なり・pointer と touch の順番など)と、この記録でそれを支持/否定する数字
4. **次に数えるべきもの**(判定を変えずに記録だけ足す案)を、切り分けの力が強い順に3つまで
5. この記録の**限界**(言えないこと)

# 記録の読み方(1行の項目)

- dev: 端末の記号(iPhone は A〜E、Android は a1・a2)。plat: ios / android。pwa: ホーム画面から開いているか。day: 月-日
- song / diff / notes: 曲・難易度・ノーツ数
- chart: 譜面の特徴。lv=表示Lv. / durS=秒 / tapN=タップの数 / nps=毎秒ノーツ / fastAltN=前のタップから150ms以内で**別の位置**のタップの数(速い交互) / fastAltGapMed=その間隔の中央値(ms) / fastSameN=150ms以内で**同じ位置**(片手連打) / chordTap=同時押しのタップ
- misses: MISS の数(全種類)
- **tapMiss: タップの MISS の内訳 [alt, other, empty, none]**。alt=**交互の抜け候補**(そのノーツの位置に近い入力がまったく無く、直前直後に別の位置のタップは取れている) / other=近くに入力はあったが当たらなかった等 / empty=空打ちが近くにあった / none=前後に入力が何も無い(見送り)
- endOnly: [ほかの指なし, ほかの指あり] 押した合図が無いまま離した合図だけ来た指の数
- routes: 押した合図がどの道で届いたか [own=自分の touchstart, rev=別の指の合図の中で見つかった, rec=pointer から取り戻した, syn=作った合図]
- inputs / gestures / touchStarts / pointerDowns: 入力の数・指の動きの数・touchstart の数・pointerdown の数
- pointerOnly / touchOnly: pointer だけ・touch だけで来た数。recovered: pointer から取り戻した数。newAfterRecovered: 取り戻したあとに同じ指の touchstart が新しい指として来た数
- lateStart: touchstart が遅れて(ほかの合図の中で)見つかった数。lsBy: その見つかり方 [別の指の touchstart, touchmove, touchend]。lsFollow: 遅れて見つかった指にあとから本物の touchstart が来た数。lsBack: 時刻が逆戻りした数
- lateDelivery: 合図の時刻より 50ms 以上遅れて届いた数。lateHist: その遅れの分布 [50-80ms, 80-150ms, 150-300ms, 300ms以上]。maxDelayMs: 最大の遅れ
- maxTouches: 同時に触れていた指の最大数。multiAll: ほかの指が触れている間に来た入力の数。multiLate: そのうち遅れて届いた数
- edgeAll / edgeLate: 画面の横位置ごとの入力の数 [左端, 左, 中, 右端 など4区分] と、そのうち遅れた数
- noInputMisses / cancelledTouches / ignored / outside: 入力なしの MISS・touchcancel・無視した入力・判定の帯の外
- t: 時刻の補正。lateN=遅れた入力で判定に使った数 / lateActMs=補正後の判定のずれの平均(負=早い) / lateFullMs=補正なしならのずれ / lateExMs=補正で戻した量 / midN・midActMs=50〜80ms 遅れの入力 / midMultiN・midSingleN=そのうち複数指・1本指 / revN・revActMs=別の指の合図で見つかった入力 / biasMs=全体の判定のずれの平均 / ageHist=入力の遅れの分布 [0-8,8-16,16-33,33-50,50-80,80ms以上] / stalls=曲の時計の止まり / maxStepMs=最大のコマ間隔 / hidden=裏に回った回数
- fr: 描画。fps 設定・avg/p95/max=コマ間隔(ms)・over34/over50=34ms/50ms 超のコマ数・n=コマ数・cores・draw
- trim / retry: 記録が大きすぎて一部を外した印(分析には影響しない)

注意: これは**1プレイごとの合計**で、1打ごとの記録(抜けた瞬間の左右の間隔・直前に離した指との時間差)は入っていません。それは今日(11/29)から数え始めたところです。

# 記録(JSON Lines・89行)

