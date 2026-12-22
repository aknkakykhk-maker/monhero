# マージ係8 → 次の係 の引き継ぎ(2026-12-23 01:40 ごろ)

会話: session_0113GBaEJHhorge9CCBntJPN(元サキミくん2)。道具は隣の merge8-tools/。
(queue_row.py・push_handoff.py・pages.sh・waitci.sh・rerun-wait.sh・stack.sh・cl.py・build_batch.py・fix.py・lost.py)
道具の中のパスは私の scratchpad を指している。置き場所を書き換えて使う。

## いまの状態
- main = f1594b2f(#10575 = 14組。新曲 Beyond the Falling Sky ほか)。公開の確認は pages.sh で行い、窓口へ版の時刻を1通
- 順番表の処理中: bundle-14-1223(本番を確かめたら「マージ済み」にする)
- #10391・#10543 は中身が #10575 に入ったので閉じた

## 次の順番(窓口の指示)
1. **#10576** 助手ライフが固まる直し(ヘヤくん・session_0113GBaEbRaaBK1BfmcKbdD7)。ミハリ2 OK(9e9df275)・CI 緑。★先頭。main が進んだので取り込み直しが要る。#10575 が入ったことはヘヤくんへ知らせる
2. 小物の組(緑): #10565(引き継ぎメモ)・#10569(台帳)・#10568(刃・印切)・#10566(軽量化)・#10570(鑑賞の残り時間)・#10562(ビークエ磨き 41518565・scale を直した)
   - #10566 のすぐ後ろに枝 claude/beat-sky-line-front-1222(4091209a・PR なし・ミトオシくん session_0113GBaCMjX2HBMwKTDcdRwQ)。組の PR の本文に、下の「線の直し」の文を貼る
   - #10570 は枝 claude/listen-toggles-merge-10570-1223(18a392ad)の解き方を使う(tools/mode/rhythm-listen-toggles-check.js と changelog.js。印を消すだけだと項目が1つ消える)
   - **#10494** ビークエの第100話から先の記録(古い・CI 2件赤)。最新 main を取り込み、gate の表示に合わせてミハリ2へ
   - #10568 と 30-rhythm-play.jsx の eclipseMove は「空中ノーツのある譜面だけ」(skyChart)の側を残し、hudLook の行を足す
   - #10566 の更新履歴: 「モンヒロビートの演奏中の描き方と…」(22:00)を残し、古い題の 18:02 の項目を消す
   - 「月蝕」の空中の面の3行は、公開日が 12/23 にずれた分を次の組で直せばよい(窓口)
3. 道具の PR: #10573(check-pick-gaps・緑・シクミくん2)。このあとシクミくん2の claude/compare-fix-bubble-1222 が「#10575 が入った知らせ」で送られる。夜の検査を手で始めるのも、次の組が入った知らせ待ち
4. #10574(500 COMBO の重なり・リッタイくん2 session_0113GBaCC8KZ7uL9Kapnj5FY): 小物の組が入ったら知らせ、取り込み直してもらう
5. **#10495** 絵の軽量化(0dd31fc0・緑・単独で。カルイくん session_0113GBaDsKXYX5B9Yae2VfDQ。公開後にカルイくんが大きさを測る)
6. **#10577** 結果の声(オンガクくん session_0113GBaBRp4MhLGSjtfyfdRd)。社長ができしだい公開。CI 赤あり。「準備済み」の知らせを待つ
7. イッシンくん(session_0113GBaBU6UUfxCv66N66MXd)の全画面の一新(claude/all-screens-refresh-20261222・b8a575dd・約570ファイル・ミハリ2確認中): #10575 が入ったら知らせる。向こうで main を取り込んでから渡される
8. スミズミくん(session_0113GBaEqXQXZKvewnMPNinY)の4本は claude/sumizumi-skip-ticket(3d7da0b6)に全部入っている。1本で入れてよい。#10553 は大型アップデートまで保留
9. 保存・単独(前の引き継ぎから): クラシくんの助手ライフ・ミガキくん success-polish・#10523 染色・#10476 音源・#10545(HOMEの下準備。#10555 の窓 CloudLostNotice を HOME_WINDOWS に1行足す必要。検査係7 session_0113GBaAtkXPAJc5s5acDHNv に「#10575 が入った」と知らせる)

## 知らせる相手(#10575 が入ったら)
シアゲくん(Ajbr9KGLufXajjz9x)・ヘヤくん・検査係7・シクミくん2(CchvJJyuZpxvvxKPs)・カルイくん・イッシンくん・スミズミくん・テンケンくん経由の窓口(#10571 の配り直し=analysis-gateway)・ジンくん(DH12mN1AhA69y7fw5: #10518 が入った。続き battle-fx-boost-6-apoc 1本か2本かを決める)・ギシキくん(masu-register-once は未対応。枝 claude/masu-register-once-20261222・55884003・CI 緑と PR が要る)

## 今日はまった所(次の組で同じことが起きる)
- 単独では緑でも、束ねると落ちる: ある PR の変更を、別の PR の検査が見ている(#10545×#10530、#10545×#10555、#10562×judgment-line-height、#10564×listen-toggles)。手元の --changed には選ばれないことがある。落ちたら bisect(重ね順を二分)が速い
- monsuc-act-fit-check は CI で長い(小分け済み)。GitHub の通信切れ(HTTP2 framing layer)は落ちた区分だけ回し直す(ci-turn rerun)
- 更新履歴の解き直し(cl.py)は「消される項目を重ねた側も書き換えている」で止まる。手で解いたあと lost.py で文の抜けを必ず確かめる
- build.js をしないまま検査を回すと、前の枝の生成物を読む

## 「線の直し」の PR 本文(そのまま貼る)
- 線の直し(枝 claude/beat-sky-line-front-1222): 月蝕で、地上のノーツが空中の判定線を隠していたのを直す(地上のノーツは線の下を通る。社長が写真で OK)。
  - 検査 `tools/mode/rhythm-canvas-render-check.js` の「板が空中の線を横切る瞬間」の条件を書き直した。前の条件は #10435 で入った「板の色を半分残す」で、地上の板が線より前に見えることを正しいとする物だったため、今回の決めと逆になる。新しい条件は「線の芯は板の上でも線の色のまま・線の上下には板の色が残る・板の無い所には何も足さない」。検査は減らしていない。
