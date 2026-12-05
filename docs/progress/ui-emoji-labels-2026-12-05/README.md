# ボタン・タブに入っている絵文字の一覧(2026-12-05)

社長 2026-12-05「下のタブの表示が絵文字も文字数に含めてるから見た目が悪い。そういうのをちゃんとするスキル作ってんじゃないの？」

見張り `node tools/ui/ui-emoji-label-check.js` が、ここに載っている物を見送り、**新しく足された物だけ止める**。
「AIっぽさをなくす 広げ」A〜I の会話は、この表で自分の画面の行を見て直す(絵があれば絵・無ければ字だけ。ui-rules スキル §0b・§3-5)。
直したら `node tools/ui/ui-emoji-label-check.js --write` で一覧とこの表を作り直す(手で書き換えない)。

いま **877 か所 / 103 画面**(決まった記号 ❤️🏋️📖🎯👣🛡️・▶◀ などは数えない)。

## 画面ごとの数(多い順)

| 画面(部品) | 数 |
| --- | --- |
| 60-app.jsx | 134 |
| 56-assistant-life-house.jsx | 51 |
| 77-screen-rhythm-multi.jsx | 45 |
| 22-enemy-and-bond-entries.jsx | 36 |
| 10-core.jsx | 31 |
| 71-screen-battle.jsx | 28 |
| 29-rhythm-screens.jsx | 27 |
| 56-monhero-success-main.jsx | 27 |
| 84-screen-card-battle.jsx | 23 |
| 56-assistant-masmon-battle-beta.jsx | 21 |
| 56-assistant-life-house-typed.jsx | 19 |
| 20-market-notices-help.jsx | 17 |
| 56-assistant-life-gifts.jsx | 16 |
| 58-screen-rhythm.jsx | 15 |
| 12-training.jsx | 12 |
| 17-release-changelog-login-missions.jsx | 12 |
| 56-assistant-life-map.jsx | 12 |
| 56-assistant-life-masmon.jsx | 12 |
| 39-multi-stamp.jsx | 11 |
| 55-screen-breeder-market.jsx | 11 |
| 56-assistant-life-friend.jsx | 11 |
| 56-assistant-life-ux.jsx | 11 |
| 99-card-cup-prize.jsx | 11 |
| 56-assistant-life-masmon-plan.jsx | 10 |
| 56-monhero-success-start.jsx | 10 |
| 56-screen-profile.jsx | 10 |
| 64-screen-masu-transcend-enhance.jsx | 10 |
| 56-assistant-life-friend-bond.jsx | 9 |
| 56-assistant-life-ui.jsx | 9 |
| 56-assistant-peer.jsx | 9 |
| 56-assistant-life-body.jsx | 8 |
| 56-assistant-life-plan.jsx | 8 |
| 56-monhero-success-manual.jsx | 7 |
| 69-screen-home.jsx | 7 |
| 44-growth-fx.jsx | 6 |
| 44-time-of-day.jsx | 6 |
| 56-monhero-success-r3-quest.jsx | 6 |
| 32-tactics-units.jsx | 5 |
| 33-rhythm-buddy.jsx | 5 |
| 34-tactics-ex-effects.jsx | 5 |
| 56-assistant-life-guide.jsx | 5 |
| 56-assistant-life-masmon-ranch.jsx | 5 |
| 56-assistant-life-masmon-sleep.jsx | 5 |
| 56-monhero-success-r3-cup.jsx | 5 |
| 56-monsuc-aidx.jsx | 5 |
| 73-screen-rhythm-history.jsx | 5 |
| 25-asset-cache.jsx | 4 |
| 56-assistant-life-partner.jsx | 4 |
| 56-assistant-life-profile.jsx | 4 |
| 56-monhero-success-cup.jsx | 4 |
| 56-monhero-success-mm.jsx | 4 |
| 56-monsuc-actfx.jsx | 4 |
| 56-monsuc-dex.jsx | 4 |
| 56-monsuc-issa.jsx | 4 |
| 79-screen-raid-jack.jsx | 4 |
| 79-screen-xmas-novel.jsx | 4 |
| 90-card-rank.jsx | 4 |
| 91-card-battle-multi.jsx | 4 |
| 98-card-deck-register.jsx | 4 |
| 30-rhythm-play.jsx | 3 |
| 56-assistant-life-friend-sent.jsx | 3 |
| 56-monhero-success-r3-retire.jsx | 3 |
| 56-monsuc-tevent.jsx | 3 |
| 11-masu-progression.jsx | 2 |
| 16-ranking-detail-and-widgets.jsx | 2 |
| 24-battle-fx.jsx | 2 |
| 39-rhythm-song-owned.jsx | 2 |
| 43-player-rank-ui.jsx | 2 |
| 56-assistant-life-friend-masmon-view.jsx | 2 |
| 56-assistant-life-masmon-bond.jsx | 2 |
| 56-assistant-life-masmon-cheer.jsx | 2 |
| 56-assistant-life-rel.jsx | 2 |
| 56-assistant-life-taste-gift.jsx | 2 |
| 56-assistant-life.jsx | 2 |
| 56-monhero-success-store.jsx | 2 |
| 56-monsuc-aidlook.jsx | 2 |
| 56-monsuc-disciple.jsx | 2 |
| 56-monsuc-teampick.jsx | 2 |
| 62-screen-masu-temple.jsx | 2 |
| 67-screen-pick.jsx | 2 |
| 80-screen-rhythm-assistant-session.jsx | 2 |
| 95-card-deck-share.jsx | 2 |
| 97-card-tactics-screen.jsx | 2 |
| 19-difficulties-and-rules.jsx | 1 |
| 21-assistant.jsx | 1 |
| 28-rhythm-shared.jsx | 1 |
| 51-home-install-guide.jsx | 1 |
| 56-assistant-life-masmon-grow.jsx | 1 |
| 56-assistant-life-roomedit.jsx | 1 |
| 56-assistant-life-success.jsx | 1 |
| 56-monhero-success-arena.jsx | 1 |
| 56-monster-lab.jsx | 1 |
| 56-monsuc-fuse.jsx | 1 |
| 56-monsuc-itemfx.jsx | 1 |
| 56-monsuc-omakase.jsx | 1 |
| 61-screen-masu-regen-donation.jsx | 1 |
| 65-screen-masu-enhance.jsx | 1 |
| 66-screen-masu-fusion.jsx | 1 |
| 75-screen-friends.jsx | 1 |
| 80-screen-rhythm-buddy.jsx | 1 |
| 87-card-deck-edit.jsx | 1 |
| 93-card-replay.jsx | 1 |
| 99-card-tournament.jsx | 1 |

## 多い絵文字(上位20)

| 絵文字 | 数 |
| --- | --- |
| 🏆 | 44 |
| ⚔ | 34 |
| 🔒 | 34 |
| 💬 | 32 |
| 🎵 | 31 |
| 💗 | 27 |
| 🤝 | 26 |
| 🃏 | 21 |
| ✨ | 20 |
| 🎁 | 20 |
| 👀 | 15 |
| ⚡ | 14 |
| 🛒 | 13 |
| 🔥 | 12 |
| 🌈 | 12 |
| ✅ | 12 |
| 🌱 | 10 |
| 🎓 | 10 |
| 💤 | 10 |
| ♥ | 10 |

## 画面・ボタン・絵文字(画面は多い順・中は行の順)

| 画面(部品) | 行 | ボタン・タブの字 | 絵文字 | 種類 |
| --- | --- | --- | --- | --- |
| 60-app.jsx | 6673 | 🎵 | 🎵 | button |
| 60-app.jsx | 6681 | 🃏 | 🃏 | button |
| 60-app.jsx | 6724 | ⚔ バトルへ | ⚔ | button |
| 60-app.jsx | 11077 | 🌟 超越強化！ | 🌟 | icon+label |
| 60-app.jsx | 13615 | 🔁 裏クイック | 🔁 | div |
| 60-app.jsx | 13624 | ⚔ バトルを見る | ⚔ | button |
| 60-app.jsx | 19823 | ✨ オリジナル強化 | ✨ | button |
| 60-app.jsx | 20363 | 🔊 音量設定 | 🔊 | button |
| 60-app.jsx | 20363 | 🎼 BGMアレンジ | 🎼 | button |
| 60-app.jsx | 20363 | 🖼️ タイトル画像アレンジ | 🖼 | button |
| 60-app.jsx | 20363 | 🏡 ホーム画面アレンジ | 🏡 | button |
| 60-app.jsx | 20363 | 🎃 画面テーマ | 🎃 | button |
| 60-app.jsx | 20371 | 🔇 音がオフです | 🔇 | button |
| 60-app.jsx | 20371 | 🔊 音はオンです | 🔊 | button |
| 60-app.jsx | 20371 | 🔧 音が出ないとき | 🔧 | button |
| 60-app.jsx | 20708 | 🔕 SE 0 超省エネ中はOFF固定 | 🔕 | div |
| 60-app.jsx | 20847 | 🎲 | 🎲 | div |
| 60-app.jsx | 20851 | 🎲 | 🎲 | button |
| 60-app.jsx | 20855 | 💗 仮XP | 💗 | div |
| 60-app.jsx | 20855 | 💎 仮ダイヤ | 💎 | div |
| 60-app.jsx | 20855 | 🎁 仮アイテム | 🎁 | div |
| 60-app.jsx | 20855 | 🚩 START | 🚩 | div |
| 60-app.jsx | 20855 | 📍 現在地 | 📍 | div |
| 60-app.jsx | 20855 | ⚡ 安全ルート | ⚡ | div |
| 60-app.jsx | 20855 | 🎁 報酬ルート | 🎁 | div |
| 60-app.jsx | 20855 | 🏁 GOAL | 🏁 | div |
| 60-app.jsx | 20855 | 🗺️ 全体 | 🗺 | button |
| 60-app.jsx | 20855 | 📍 現在地 | 📍 | button |
| 60-app.jsx | 20855 | 🎲 出目 | 🎲 | div |
| 60-app.jsx | 20855 | 🎲 サイコロを振る | 🎲 | button |
| 60-app.jsx | 20857 | 🏁 | 🏁 | div |
| 60-app.jsx | 20857 | 🌧️ | 🌧 | div |
| 60-app.jsx | 21407 | 🏆 ランキングを見る（チャレンジモード） | 🏆 | button |
| 60-app.jsx | 21514 | 🏆 | 🏆 | button |
| 60-app.jsx | 21574 | 🏆 | 🏆 | button |
| 60-app.jsx | 21620 | 🏆 | 🏆 | button |
| 60-app.jsx | 21640 | 🔒 | 🔒 | div |
| 60-app.jsx | 21642 | 🔒 未解放 | 🔒 | div |
| 60-app.jsx | 21642 | 🔒 未解放 | 🔒 | div |
| 60-app.jsx | 21642 | 🧪 DEBUG・一般公開前 | 🧪 | div |
| 60-app.jsx | 21652 | 🏆 ランキング | 🏆 | button |
| 60-app.jsx | 21653 | 🏆 記録 | 🏆 | button |
| 60-app.jsx | 21654 | 🏆 ランキング | 🏆 | button |
| 60-app.jsx | 21717 | 🔒 | 🔒 | button |
| 60-app.jsx | 21736 | 🏅勇者の証 | 🏅 | div |
| 60-app.jsx | 21740 | ⚠ | ⚠ | div |
| 60-app.jsx | 21751 | 🏆 | 🏆 | button |
| 60-app.jsx | 21868 | 🔒 | 🔒 | button |
| 60-app.jsx | 21875 | 🔒 極限は | 🔒 | div |
| 60-app.jsx | 21883 | 🔒 前の難易度クリアで解放 | 🔒 | div |
| 60-app.jsx | 21884 | 🔒 前の難易度クリアで解放 | 🔒 | div |
| 60-app.jsx | 21884 | 🔒 | 🔒 | div |
| 60-app.jsx | 21885 | 🔒 同じ難易度クリアで解放 | 🔒 | div |
| 60-app.jsx | 21890 | ✅ | ✅ | div |
| 60-app.jsx | 21905 | ✅ 受取済み（初回のみ） | ✅ | div |
| 60-app.jsx | 21905 | 🌈 | 🌈 | div |
| 60-app.jsx | 21905 | 💎 ダイヤ： | 💎 | div |
| 60-app.jsx | 21905 | 🏅勇者の証： | 🏅 | div |
| 60-app.jsx | 21905 | 🎖️ 勇者の証片： | 🎖 | div |
| 60-app.jsx | 21908 | 📋 全WAVE詳細 | 📋 | button |
| 60-app.jsx | 21917 | 🏆 ランキング | 🏆 | button |
| 60-app.jsx | 21920 | 🏆 種族の記録 | 🏆 | button |
| 60-app.jsx | 22020 | ♨ | ♨ | div |
| 60-app.jsx | 22020 | ♥ | ♥ | div |
| 60-app.jsx | 22020 | 🐾 | 🐾 | div |
| 60-app.jsx | 22020 | ♥ | ♥ | div |
| 60-app.jsx | 22020 | 🐾 | 🐾 | div |
| 60-app.jsx | 22020 | ♨ | ♨ | div |
| 60-app.jsx | 22020 | ☀ | ☀ | div |
| 60-app.jsx | 22020 | ✡ | ✡ | div |
| 60-app.jsx | 22020 | ☠ | ☠ | div |
| 60-app.jsx | 22369 | ✖ | ✖ | button |
| 60-app.jsx | 22406 | ✖ | ✖ | button |
| 60-app.jsx | 22870 | ⚙️ オプション | ⚙ | button |
| 60-app.jsx | 22871 | 🎼 譜面制作 | 🎼 | div |
| 60-app.jsx | 22871 | ⚙️ 設定・記録 | ⚙ | div |
| 60-app.jsx | 22912 | 🎵 全解放の曲選びを開く | 🎵 | button |
| 60-app.jsx | 22984 | 🛠 デバッグ最強モン | 🛠 | button |
| 60-app.jsx | 23026 | 🆕 新モンスター確認 | 🆕 | button |
| 60-app.jsx | 23027 | 🖌️ 染色マスク編集 | 🖌 | button |
| 60-app.jsx | 23034 | 🎵 モンヒロビート デバッグ | 🎵 | button |
| 60-app.jsx | 23037 | 🧰 データを用意する | 🧰 | button |
| 60-app.jsx | 23049 | ⭐ 育成マークの見た目 | ⭐ | button |
| 60-app.jsx | 23050 | 🎨 マスモン模様カスタムテスト | 🎨 | button |
| 60-app.jsx | 23051 | 🙂 プロフィールの見た目 | 🙂 | button |
| 60-app.jsx | 23055 | 🎼 モンヒロビート 体験版（正式導線） | 🎼 | button |
| 60-app.jsx | 23062 | 🏆 イベント開催を再生（会話→告知） | 🏆 | button |
| 60-app.jsx | 23073 | ⚔️ バトルモード | ⚔ | button |
| 60-app.jsx | 23076 | 🔓 全て解放してバトル | 🔓 | button |
| 60-app.jsx | 23077 | 🧬 種族チャレンジ進行確認 | 🧬 | button |
| 60-app.jsx | 23080 | ⚔️ ダンジョンRPG戦闘テスト | ⚔ | button |
| 60-app.jsx | 23101 | 💬 助手とおしゃべり(試す) | 💬 | button |
| 60-app.jsx | 23105 | 🗨️ ふだんの吹き出しを作る(試す) | 🗨 | button |
| 60-app.jsx | 23132 | 🎲 修行テスト | 🎲 | button |
| 60-app.jsx | 23136 | 📥 事前ダウンロード： | 📥 | button |
| 60-app.jsx | 23148 | 📈 バトルの性能計測： | 📈 | button |
| 60-app.jsx | 23151 | 🃏 行動カードの絵(試作): | 🃏 | button |
| 60-app.jsx | 23153 | ⚠️ 画面エラーの受け止めを試す | ⚠ | button |
| 60-app.jsx | 23258 | ⚔️ 実戦フロー確認 | ⚔ | button |
| 60-app.jsx | 23269 | ⚡ ガッツ回復：実行対象 | ⚡ | div |
| 60-app.jsx | 23362 | ✅ 受取済み | ✅ | div |
| 60-app.jsx | 24017 | 🎓 | 🎓 | div |
| 60-app.jsx | 24188 | 🎓 | 🎓 | button |
| 60-app.jsx | 24189 | 🎨 | 🎨 | button |
| 60-app.jsx | 24436 | 🎨 カスタムカラー | 🎨 | div |
| 60-app.jsx | 24531 | 🔒 | 🔒 | div |
| 60-app.jsx | 24710 | 🔒 | 🔒 | div |
| 60-app.jsx | 24755 | 🔒 | 🔒 | div |
| 60-app.jsx | 24879 | ❓ | ❓ | button |
| 60-app.jsx | 25077 | 🔒 | 🔒 | div |
| 60-app.jsx | 25151 | 👗 | 👗 | button |
| 60-app.jsx | 26155 | 🔑 全 | 🔑 | div |
| 60-app.jsx | 26157 | 🌱 モンヒロサクセスへ | 🌱 | button |
| 60-app.jsx | 26159 | 🎵 イベントの曲を遊ぶ | 🎵 | button |
| 60-app.jsx | 26160 | 🏆 ランキングを見る | 🏆 | button |
| 60-app.jsx | 26219 | 💖 | 💖 | div |
| 60-app.jsx | 26580 | 📚 | 📚 | div |
| 60-app.jsx | 26587 | 🆕 | 🆕 | div |
| 60-app.jsx | 26664 | 🎓 クイックの案内をもう1度見る | 🎓 | div |
| 60-app.jsx | 26664 | 🎓 AUTO設定の案内をもう1度見る | 🎓 | div |
| 60-app.jsx | 26664 | 🎓 裏周回の案内をもう1度見る | 🎓 | div |
| 60-app.jsx | 26671 | 🎓 初めの1戦(カードを出して勝つまで) | 🎓 | button |
| 60-app.jsx | 26673 | 🎓 れんしゅうを最初から全部通す | 🎓 | button |
| 60-app.jsx | 26687 | 💊 | 💊 | button |
| 60-app.jsx | 26752 | ❓ | ❓ | div |
| 60-app.jsx | 26856 | ✨ オリジナル強化に使った固有技P | ✨ | div |
| 60-app.jsx | 26979 | 🔒未解放 | 🔒 | button |
| 60-app.jsx | 27177 | ⚔ クイック周回ぶん | ⚔ | div |
| 60-app.jsx | 27275 | 🔁 裏クイックの報酬を受け取っています… | 🔁 | div |
| 60-app.jsx | 27285 | ⚡ | ⚡ | div |
| 60-app.jsx | 27298 | ✨ | ✨ | div |
| 60-app.jsx | 27317 | 🌟 | 🌟 | div |
| 60-app.jsx | 27320 | ✨ | ✨ | div |
| 60-app.jsx | 27343 | 🔒 | 🔒 | div |
| 56-assistant-life-house.jsx | 523 | 💤 おやすみ中 | 💤 | button |
| 56-assistant-life-house.jsx | 523 | 💤 | 💤 | button |
| 56-assistant-life-house.jsx | 524 | 🎵Lv | 🎵 | button |
| 56-assistant-life-house.jsx | 534 | 💭 さみしいな… | 💭 | button |
| 56-assistant-life-house.jsx | 566 | ❗ | ❗ | button |
| 56-assistant-life-house.jsx | 608 | 📌 今日あったこと | 📌 | button |
| 56-assistant-life-house.jsx | 735 | 💬 おしゃべりする | 💬 | button |
| 56-assistant-life-house.jsx | 814 | 🃏 MFバトルカードで対戦する | 🃏 | icon+label |
| 56-assistant-life-house.jsx | 822 | 👀 ようすを見る | 👀 | icon+label |
| 56-assistant-life-house.jsx | 825 | 📅 次の行き先を決める | 📅 | icon+label |
| 56-assistant-life-house.jsx | 826 | 🪑 部屋の家具 | 🪑 | icon+label |
| 56-assistant-life-house.jsx | 920 | 👀 見守る | 👀 | button |
| 56-assistant-life-house.jsx | 920 | 👀 見守りに行く | 👀 | button |
| 56-assistant-life-house.jsx | 921 | 👀 ようすを見る | 👀 | button |
| 56-assistant-life-house.jsx | 923 | 💤 そっと声をかける | 💤 | button |
| 56-assistant-life-house.jsx | 923 | 💬 声をかける | 💬 | button |
| 56-assistant-life-house.jsx | 924 | 🎁 2人に贈る | 🎁 | button |
| 56-assistant-life-house.jsx | 924 | 🎁 贈る | 🎁 | button |
| 56-assistant-life-house.jsx | 926 | 🎁 | 🎁 | button |
| 56-assistant-life-house.jsx | 926 | 🎁 | 🎁 | button |
| 56-assistant-life-house.jsx | 929 | 💤 | 💤 | button |
| 56-assistant-life-house.jsx | 929 | 💤 起こしておしゃべり | 💤 | button |
| 56-assistant-life-house.jsx | 929 | 💬 | 💬 | button |
| 56-assistant-life-house.jsx | 929 | 💬 おしゃべりする | 💬 | button |
| 56-assistant-life-house.jsx | 931 | 🎵 起こしてモンヒロビートに誘う | 🎵 | button |
| 56-assistant-life-house.jsx | 931 | 🎵 会いに行く | 🎵 | button |
| 56-assistant-life-house.jsx | 931 | 🎵 | 🎵 | button |
| 56-assistant-life-house.jsx | 931 | 🎵 一緒にモンヒロビート | 🎵 | button |
| 56-assistant-life-house.jsx | 934 | 🪑 部屋の家具 | 🪑 | button |
| 56-assistant-life-house.jsx | 938 | 🃏 ごほうびアップは使い切りました | 🃏 | button |
| 56-assistant-life-house.jsx | 939 | 🃏 MFバトルカードで対戦する | 🃏 | button |
| 56-assistant-life-house.jsx | 1218 | 🎁 贈る | 🎁 | button |
| 56-assistant-life-house.jsx | 1570 | 👀 | 👀 | button |
| 56-assistant-life-house.jsx | 1570 | 👆 まずはここ | 👆 | button |
| 56-assistant-life-house.jsx | 1570 | 🤝💗 アップ | 🤝 💗 | button |
| 56-assistant-life-house.jsx | 1572 | 💬 | 💬 | button |
| 56-assistant-life-house.jsx | 1572 | 💭 | 💭 | button |
| 56-assistant-life-house.jsx | 1574 | 🎁 | 🎁 | button |
| 56-assistant-life-house.jsx | 1574 | 🤝💗アップ | 🤝 💗 | button |
| 56-assistant-life-house.jsx | 1576 | 🎵 | 🎵 | button |
| 56-assistant-life-house.jsx | 1601 | 🎉 | 🎉 | button |
| 56-assistant-life-house.jsx | 1606 | 📋 みんなの居場所 › | 📋 | button |
| 56-assistant-life-house.jsx | 1611 | 🏡 みんなの今 | 🏡 | button |
| 56-assistant-life-house.jsx | 1658 | 🛒 | 🛒 | button |
| 56-assistant-life-house.jsx | 1659 | 🛒 | 🛒 | label |
| 56-assistant-life-house.jsx | 1666 | 🛒 | 🛒 | button |
| 56-assistant-life-house.jsx | 1667 | 🛒 | 🛒 | label |
| 56-assistant-life-house.jsx | 1751 | 💭 さみしそう・声をかけよう( | 💭 | button |
| 56-assistant-life-house.jsx | 1751 | 🤝 友情Lv | 🤝 | button |
| 56-assistant-life-house.jsx | 1760 | 📦 道具の一覧 | 📦 | button |
| 56-assistant-life-house.jsx | 1779 | 👀 いまいる組を見守る(🤝💗 アップ) | 👀 🤝 💗 | button |
| 77-screen-rhythm-multi.jsx | 1850 | 💬 ひとこと | 💬 | button |
| 77-screen-rhythm-multi.jsx | 1852 | 😊 スタンプ | 😊 | button |
| 77-screen-rhythm-multi.jsx | 1858 | 💬 ひとことへ | 💬 | button |
| 77-screen-rhythm-multi.jsx | 1866 | 😊 スタンプ | 😊 | button |
| 77-screen-rhythm-multi.jsx | 1871 | 🎵 | 🎵 | button |
| 77-screen-rhythm-multi.jsx | 1911 | ⏳ 少し待って | ⏳ | button |
| 77-screen-rhythm-multi.jsx | 2046 | 🎤 | 🎤 | button |
| 77-screen-rhythm-multi.jsx | 2049 | 🎤 呼べる | 🎤 | button |
| 77-screen-rhythm-multi.jsx | 2068 | 🙂 | 🙂 | button |
| 77-screen-rhythm-multi.jsx | 2112 | 🙂 | 🙂 | button |
| 77-screen-rhythm-multi.jsx | 2230 | 🏠 部屋を作る | 🏠 | button |
| 77-screen-rhythm-multi.jsx | 2491 | 🤝 フレンド申請 | 🤝 | button |
| 77-screen-rhythm-multi.jsx | 3594 | 💬 | 💬 | button |
| 77-screen-rhythm-multi.jsx | 3594 | 😊 | 😊 | button |
| 77-screen-rhythm-multi.jsx | 3594 | 😊 定型・スタンプ | 😊 | button |
| 77-screen-rhythm-multi.jsx | 3594 | 💬 定型 | 💬 | button |
| 77-screen-rhythm-multi.jsx | 3594 | 😊 スタンプ | 😊 | button |
| 77-screen-rhythm-multi.jsx | 3963 | 🎵 マスモン・助手を呼ぶ | 🎵 | button |
| 77-screen-rhythm-multi.jsx | 3963 | 🎵 マスモンを呼ぶ | 🎵 | button |
| 77-screen-rhythm-multi.jsx | 4349 | 🎵 | 🎵 | button |
| 77-screen-rhythm-multi.jsx | 4403 | 📊 | 📊 | button |
| 77-screen-rhythm-multi.jsx | 4408 | ⚙ | ⚙ | button |
| 77-screen-rhythm-multi.jsx | 4413 | 💬 | 💬 | button |
| 77-screen-rhythm-multi.jsx | 4439 | 🏆 | 🏆 | button |
| 77-screen-rhythm-multi.jsx | 4444 | 🏆 | 🏆 | button |
| 77-screen-rhythm-multi.jsx | 4459 | 💬 | 💬 | button |
| 77-screen-rhythm-multi.jsx | 4514 | 💌 | 💌 | button |
| 77-screen-rhythm-multi.jsx | 4638 | 🎵 | 🎵 | button |
| 77-screen-rhythm-multi.jsx | 4650 | 🎮 | 🎮 | button |
| 77-screen-rhythm-multi.jsx | 4659 | 🔑 | 🔑 | button |
| 77-screen-rhythm-multi.jsx | 4666 | 🏆 | 🏆 | button |
| 77-screen-rhythm-multi.jsx | 4699 | 👾 | 👾 | button |
| 77-screen-rhythm-multi.jsx | 4706 | 📜 | 📜 | button |
| 77-screen-rhythm-multi.jsx | 4709 | 📈 | 📈 | button |
| 77-screen-rhythm-multi.jsx | 4712 | ⚙️ | ⚙ | button |
| 77-screen-rhythm-multi.jsx | 4767 | 🏠 | 🏠 | button |
| 77-screen-rhythm-multi.jsx | 4769 | 🚪 | 🚪 | button |
| 77-screen-rhythm-multi.jsx | 4774 | 🟢 | 🟢 | button |
| 77-screen-rhythm-multi.jsx | 4777 | ⚡ | ⚡ | button |
| 77-screen-rhythm-multi.jsx | 4888 | 👁 観戦を許さない | 👁 | button |
| 77-screen-rhythm-multi.jsx | 4919 | 💌 フレンド一覧から呼ぶ | 💌 | button |
| 77-screen-rhythm-multi.jsx | 5019 | 👑 MVP | 👑 | li |
| 77-screen-rhythm-multi.jsx | 5082 | 📋 メンバーの成績 | 📋 | button |
| 77-screen-rhythm-multi.jsx | 5240 | 🔒 | 🔒 | button |
| 77-screen-rhythm-multi.jsx | 5298 | 🔀 おまかせ | 🔀 | button |
| 22-enemy-and-bond-entries.jsx | 470 | 🍪 クッキー | 🍪 | icon+label |
| 22-enemy-and-bond-entries.jsx | 471 | 🎵 黒音符 | 🎵 | icon+label |
| 22-enemy-and-bond-entries.jsx | 487 | 🍪 クッキー | 🍪 | icon+label |
| 22-enemy-and-bond-entries.jsx | 488 | 🎵 黒音符 | 🎵 | icon+label |
| 22-enemy-and-bond-entries.jsx | 489 | 🎀 旋律 | 🎀 | icon+label |
| 22-enemy-and-bond-entries.jsx | 490 | 💥 連撃パワー | 💥 | icon+label |
| 22-enemy-and-bond-entries.jsx | 491 | 💪 トリック(ちから) | 💪 | icon+label |
| 22-enemy-and-bond-entries.jsx | 493 | 💚 トリック(回復) | 💚 | icon+label |
| 22-enemy-and-bond-entries.jsx | 494 | 🎲 運命(連撃) | 🎲 | icon+label |
| 22-enemy-and-bond-entries.jsx | 495 | 🪙 運命(ちから) | 🪙 | icon+label |
| 22-enemy-and-bond-entries.jsx | 497 | ⏳ EXの残りターン | ⏳ | icon+label |
| 22-enemy-and-bond-entries.jsx | 498 | 👻 完全回避の残り | 👻 | icon+label |
| 22-enemy-and-bond-entries.jsx | 499 | 🔥 根性の残り | 🔥 | icon+label |
| 22-enemy-and-bond-entries.jsx | 500 | 💧 水牢 | 💧 | icon+label |
| 22-enemy-and-bond-entries.jsx | 501 | ❄️ 氷結 | ❄ | icon+label |
| 22-enemy-and-bond-entries.jsx | 502 | 📢 咆哮 | 📢 | icon+label |
| 22-enemy-and-bond-entries.jsx | 503 | 🔻 楔 | 🔻 | icon+label |
| 22-enemy-and-bond-entries.jsx | 504 | 💤 ドリームペイン | 💤 | icon+label |
| 22-enemy-and-bond-entries.jsx | 506 | ♨️ 煉獄 | ♨ | icon+label |
| 22-enemy-and-bond-entries.jsx | 507 | 🌫️ 陽炎の完全回避 | 🌫 | icon+label |
| 22-enemy-and-bond-entries.jsx | 508 | 🦊 狐火 | 🦊 | icon+label |
| 22-enemy-and-bond-entries.jsx | 509 | 🎐 逢瀬 | 🎐 | icon+label |
| 22-enemy-and-bond-entries.jsx | 510 | 🌌 星合の刻 | 🌌 | icon+label |
| 22-enemy-and-bond-entries.jsx | 511 | 🕯️ 霊魂 | 🕯 | icon+label |
| 22-enemy-and-bond-entries.jsx | 1156 | 🌸 闘気上昇! | 🌸 | icon+label |
| 22-enemy-and-bond-entries.jsx | 1157 | 🐉 鉄壁化! | 🐉 | icon+label |
| 22-enemy-and-bond-entries.jsx | 1158 | 🧪 計算完了! | 🧪 | icon+label |
| 22-enemy-and-bond-entries.jsx | 1159 | 💖 祝福! | 💖 | icon+label |
| 22-enemy-and-bond-entries.jsx | 1160 | 🔥 挑発! | 🔥 | icon+label |
| 22-enemy-and-bond-entries.jsx | 1161 | 🐈 怪薬投与! | 🐈 | icon+label |
| 22-enemy-and-bond-entries.jsx | 1162 | 📣 全力応援! | 📣 | icon+label |
| 22-enemy-and-bond-entries.jsx | 1163 | 🍑 ひとりじめ! | 🍑 | icon+label |
| 22-enemy-and-bond-entries.jsx | 1164 | 🎼 譜面どおり! | 🎼 | icon+label |
| 22-enemy-and-bond-entries.jsx | 1165 | 🍱 弁当を構える! | 🍱 | icon+label |
| 22-enemy-and-bond-entries.jsx | 1167 | 🔍 解析完了! | 🔍 | icon+label |
| 22-enemy-and-bond-entries.jsx | 1169 | 🤖 自動化! | 🤖 | icon+label |
| 10-core.jsx | 561 | 🌸 花の女3人の新曲 | 🌸 | icon+label |
| 10-core.jsx | 562 | 🗝️ 鍵の向こう側へ | 🗝 | icon+label |
| 10-core.jsx | 564 | 🌱 モンヒロサクセス | 🌱 | icon+label |
| 10-core.jsx | 567 | 🌌 あつとみゅあの歌 | 🌌 | icon+label |
| 10-core.jsx | 569 | 🏜️ えるびんの歌 | 🏜 | icon+label |
| 10-core.jsx | 570 | 🎹 ききの初めての曲 | 🎹 | icon+label |
| 10-core.jsx | 572 | 🎄 聖夜の名探偵 | 🎄 | icon+label |
| 10-core.jsx | 573 | 🎃 ハロウィン・ナイト | 🎃 | icon+label |
| 10-core.jsx | 574 | ✨ 新しい遊びのお話 | ✨ | icon+label |
| 10-core.jsx | 575 | 🎵 ビートP | 🎵 | icon+label |
| 10-core.jsx | 576 | 🎼 異世界交響祭 | 🎼 | icon+label |
| 10-core.jsx | 577 | 🏆 週末ゲリラ杯 | 🏆 | icon+label |
| 10-core.jsx | 579 | 💬 助手のお話 | 💬 | icon+label |
| 10-core.jsx | 599 | 📅 期間イベント | 📅 | icon+label |
| 10-core.jsx | 600 | 💬 助手のお話 | 💬 | icon+label |
| 10-core.jsx | 601 | 🎵 曲のお話 | 🎵 | icon+label |
| 10-core.jsx | 602 | 🆕 遊びの案内 | 🆕 | icon+label |
| 10-core.jsx | 618 | 🎵 モンヒロビート | 🎵 | label |
| 10-core.jsx | 619 | ⚔️ タクティクスバトル | ⚔ | label |
| 10-core.jsx | 620 | 🃏 MFバトルカード | 🃏 | label |
| 10-core.jsx | 621 | 🌱 モンヒロサクセス | 🌱 | label |
| 10-core.jsx | 622 | 🤝 助手と遊ぶ | 🤝 | label |
| 10-core.jsx | 623 | ✨ そのほか | ✨ | label |
| 10-core.jsx | 668 | 🧬 種族チャレンジ | 🧬 | icon+label |
| 10-core.jsx | 727 | 🧬 タクティクス種族チャレンジ | 🧬 | icon+label |
| 10-core.jsx | 752 | 🎓 タクティクスプロ | 🎓 | icon+label |
| 10-core.jsx | 1042 | 🏆 チャレンジモード | 🏆 | icon+label |
| 10-core.jsx | 1062 | ⚡ クイックモード | ⚡ | icon+label |
| 10-core.jsx | 1082 | 🎓 プロモード | 🎓 | icon+label |
| 10-core.jsx | 1157 | ⚔️ クラシックバトル | ⚔ | icon+label |
| 10-core.jsx | 1202 | ⚡ クイックモード | ⚡ | icon+label |
| 71-screen-battle.jsx | 2663 | 🎵 | 🎵 | button |
| 71-screen-battle.jsx | 2725 | ⬆ 強化 | ⬆ | button |
| 71-screen-battle.jsx | 3052 | ✋ | ✋ | div |
| 71-screen-battle.jsx | 3052 | ✋ | ✋ | div |
| 71-screen-battle.jsx | 3077 | 💨 | 💨 | div |
| 71-screen-battle.jsx | 3078 | 🏃 | 🏃 | div |
| 71-screen-battle.jsx | 3084 | ❗ | ❗ | div |
| 71-screen-battle.jsx | 3096 | ⚡ | ⚡ | div |
| 71-screen-battle.jsx | 3098 | 🔥 | 🔥 | div |
| 71-screen-battle.jsx | 3106 | ❗ | ❗ | div |
| 71-screen-battle.jsx | 3124 | ✨ | ✨ | div |
| 71-screen-battle.jsx | 3149 | ⚡ | ⚡ | div |
| 71-screen-battle.jsx | 3160 | ⚡ | ⚡ | div |
| 71-screen-battle.jsx | 3162 | ❗ | ❗ | div |
| 71-screen-battle.jsx | 3706 | 🤖 | 🤖 | div |
| 71-screen-battle.jsx | 3709 | 🤖 | 🤖 | div |
| 71-screen-battle.jsx | 3709 | ♥ | ♥ | div |
| 71-screen-battle.jsx | 3832 | 💚 + | 💚 | button |
| 71-screen-battle.jsx | 3833 | ⚡ + | ⚡ | button |
| 71-screen-battle.jsx | 3834 | 💤 + | 💤 | button |
| 71-screen-battle.jsx | 3862 | ⚠ | ⚠ | button |
| 71-screen-battle.jsx | 3862 | ☠ | ☠ | button |
| 71-screen-battle.jsx | 3863 | ⚠ | ⚠ | button |
| 71-screen-battle.jsx | 3971 | ⚡ | ⚡ | button |
| 71-screen-battle.jsx | 4194 | 🔥 | 🔥 | button |
| 71-screen-battle.jsx | 4312 | 🔥 | 🔥 | div |
| 71-screen-battle.jsx | 4363 | 🎵 | 🎵 | button |
| 71-screen-battle.jsx | 4481 | ⚠ | ⚠ | div |
| 29-rhythm-screens.jsx | 472 | 🌌 背景 | 🌌 | button |
| 29-rhythm-screens.jsx | 486 | 🛣 道 | 🛣 | button |
| 29-rhythm-screens.jsx | 498 | 🎵 ノーツ | 🎵 | button |
| 29-rhythm-screens.jsx | 525 | ✨ 判定 | ✨ | button |
| 29-rhythm-screens.jsx | 539 | 🔥 コンボ | 🔥 | button |
| 29-rhythm-screens.jsx | 1406 | 🏆 | 🏆 | button |
| 29-rhythm-screens.jsx | 1474 | 🔒 | 🔒 | button |
| 29-rhythm-screens.jsx | 1474 | 🏆 | 🏆 | button |
| 29-rhythm-screens.jsx | 1529 | ♥ | ♥ | button |
| 29-rhythm-screens.jsx | 1531 | 🔰 | 🔰 | button |
| 29-rhythm-screens.jsx | 1533 | 🔒 | 🔒 | button |
| 29-rhythm-screens.jsx | 1535 | 🏆 | 🏆 | button |
| 29-rhythm-screens.jsx | 1564 | ♥ | ♥ | button |
| 29-rhythm-screens.jsx | 1582 | 💬 | 💬 | button |
| 29-rhythm-screens.jsx | 1651 | ♥ | ♥ | button |
| 29-rhythm-screens.jsx | 1710 | 🔒 | 🔒 | button |
| 29-rhythm-screens.jsx | 1737 | 🎲 | 🎲 | button |
| 29-rhythm-screens.jsx | 1743 | 🔒 | 🔒 | button |
| 29-rhythm-screens.jsx | 1818 | 🔍 大きく見る | 🔍 | button |
| 29-rhythm-screens.jsx | 1864 | 🎬 MVを見る | 🎬 | button |
| 29-rhythm-screens.jsx | 1873 | 🎧 曲を鑑賞する(ノーツが自動で叩かれます) | 🎧 | div |
| 29-rhythm-screens.jsx | 1884 | 🎧 通常鑑賞 | 🎧 | button |
| 29-rhythm-screens.jsx | 1887 | 🎬 MV鑑賞 | 🎬 | button |
| 29-rhythm-screens.jsx | 1890 | 🎧 この譜面を鑑賞する | 🎧 | button |
| 29-rhythm-screens.jsx | 1918 | ♥ | ♥ | button |
| 29-rhythm-screens.jsx | 2102 | 🔇 音を消す | 🔇 | button |
| 29-rhythm-screens.jsx | 2102 | 🔊 音ありで見る | 🔊 | button |
| 56-monhero-success-main.jsx | 647 | 🌱 新しく育成を始める | 🌱 | button |
| 56-monhero-success-main.jsx | 676 | ✅ | ✅ | button |
| 56-monhero-success-main.jsx | 676 | ⬜ | ⬜ | button |
| 56-monhero-success-main.jsx | 686 | ✅ | ✅ | button |
| 56-monhero-success-main.jsx | 686 | ⬜ | ⬜ | button |
| 56-monhero-success-main.jsx | 696 | ✅ | ✅ | button |
| 56-monhero-success-main.jsx | 696 | ⬜ | ⬜ | button |
| 56-monhero-success-main.jsx | 706 | ✅ | ✅ | button |
| 56-monhero-success-main.jsx | 706 | ⬜ | ⬜ | button |
| 56-monhero-success-main.jsx | 716 | ✅ | ✅ | button |
| 56-monhero-success-main.jsx | 716 | ⬜ | ⬜ | button |
| 56-monhero-success-main.jsx | 1114 | 🤝 | 🤝 | button |
| 56-monhero-success-main.jsx | 1204 | 🎒 | 🎒 | button |
| 56-monhero-success-main.jsx | 1205 | 🔍 | 🔍 | button |
| 56-monhero-success-main.jsx | 1211 | 📊 | 📊 | button |
| 56-monhero-success-main.jsx | 1212 | 🏆 大会 | 🏆 | button |
| 56-monhero-success-main.jsx | 1215 | 🏆 デビュー戦に再挑戦 | 🏆 | button |
| 56-monhero-success-main.jsx | 1217 | 🛌 休む | 🛌 | button |
| 56-monhero-success-main.jsx | 1222 | 🛌 | 🛌 | button |
| 56-monhero-success-main.jsx | 1223 | 💪 トレーニング | 💪 | button |
| 56-monhero-success-main.jsx | 1223 | ⚠ 体力が少ない・失敗しやすい | ⚠ | button |
| 56-monhero-success-main.jsx | 1223 | 🤝 友情タッグのチャンスあり | 🤝 | button |
| 56-monhero-success-main.jsx | 1224 | 📊 | 📊 | button |
| 56-monhero-success-main.jsx | 1227 | 🏥 | 🏥 | button |
| 56-monhero-success-main.jsx | 1228 | 🎈 | 🎈 | button |
| 56-monhero-success-main.jsx | 1230 | ⚔ | ⚔ | button |
| 56-monhero-success-main.jsx | 1231 | 🏆 | 🏆 | button |
| 84-screen-card-battle.jsx | 952 | 📜 | 📜 | div |
| 84-screen-card-battle.jsx | 1223 | 🖐 自分で | 🖐 | button |
| 84-screen-card-battle.jsx | 1223 | 🤖 オート | 🤖 | button |
| 84-screen-card-battle.jsx | 1233 | 🖐自分で | 🖐 | button |
| 84-screen-card-battle.jsx | 1233 | 🤖オート | 🤖 | button |
| 84-screen-card-battle.jsx | 3136 | 🔀 ランダムにする(選べる曲全部から) | 🔀 | button |
| 84-screen-card-battle.jsx | 3165 | ⚔ | ⚔ | div |
| 84-screen-card-battle.jsx | 3234 | 🎫 セッション券で | 🎫 | button |
| 84-screen-card-battle.jsx | 4234 | ⚔️ | ⚔ | button |
| 84-screen-card-battle.jsx | 4241 | 🎮 | 🎮 | button |
| 84-screen-card-battle.jsx | 4248 | 🗂️ | 🗂 | button |
| 84-screen-card-battle.jsx | 4257 | 🏆 | 🏆 | button |
| 84-screen-card-battle.jsx | 4265 | 🎌 | 🎌 | button |
| 84-screen-card-battle.jsx | 4500 | 🃏済 | 🃏 | button |
| 84-screen-card-battle.jsx | 4501 | 🃏UP | 🃏 | button |
| 84-screen-card-battle.jsx | 4522 | 🔒 | 🔒 | button |
| 84-screen-card-battle.jsx | 4937 | ⚔️ 対戦 | ⚔ | icon+label |
| 84-screen-card-battle.jsx | 4938 | 🃏 デッキ編成 | 🃏 | icon+label |
| 84-screen-card-battle.jsx | 4939 | 🛒 マーケット | 🛒 | icon+label |
| 84-screen-card-battle.jsx | 4940 | 🏆 ランキング | 🏆 | icon+label |
| 84-screen-card-battle.jsx | 4945 | 📘 ルール | 📘 | icon+label |
| 84-screen-card-battle.jsx | 4946 | 📊 記録 | 📊 | icon+label |
| 84-screen-card-battle.jsx | 4947 | ⚙️ オプション | ⚙ | icon+label |
| 56-assistant-masmon-battle-beta.jsx | 67 | 🥉 ブロンズ | 🥉 | icon+label |
| 56-assistant-masmon-battle-beta.jsx | 68 | 🥈 シルバー | 🥈 | icon+label |
| 56-assistant-masmon-battle-beta.jsx | 69 | 🥇 ゴールド | 🥇 | icon+label |
| 56-assistant-masmon-battle-beta.jsx | 70 | 💠 プラチナ | 💠 | icon+label |
| 56-assistant-masmon-battle-beta.jsx | 71 | 💎 ダイヤ | 💎 | icon+label |
| 56-assistant-masmon-battle-beta.jsx | 211 | ⚔ マスモンで対戦(β) | ⚔ | label |
| 56-assistant-masmon-battle-beta.jsx | 719 | 🏠 この端末の助手 | 🏠 | button |
| 56-assistant-masmon-battle-beta.jsx | 720 | 👥 フレンドの助手 | 👥 | button |
| 56-assistant-masmon-battle-beta.jsx | 738 | 🤝 おまかせ | 🤝 | button |
| 56-assistant-masmon-battle-beta.jsx | 739 | ✋ 自分で決める | ✋ | button |
| 56-assistant-masmon-battle-beta.jsx | 776 | 🃏 技のカードを決める | 🃏 | button |
| 56-assistant-masmon-battle-beta.jsx | 783 | ⚔ 対戦する | ⚔ | button |
| 56-assistant-masmon-battle-beta.jsx | 784 | 🏆 ランキング | 🏆 | button |
| 56-assistant-masmon-battle-beta.jsx | 851 | ✖ | ✖ | button |
| 56-assistant-masmon-battle-beta.jsx | 917 | 💬 | 💬 | button |
| 56-assistant-masmon-battle-beta.jsx | 923 | ⚔ もう1度 | ⚔ | button |
| 56-assistant-masmon-battle-beta.jsx | 925 | 🏆 ランキング | 🏆 | button |
| 56-assistant-masmon-battle-beta.jsx | 1023 | 🃏 技のカードを決める | 🃏 | div |
| 56-assistant-masmon-battle-beta.jsx | 1026 | ⚔ | ⚔ | button |
| 56-assistant-masmon-battle-beta.jsx | 1204 | ⚔ 挑む | ⚔ | button |
| 56-assistant-masmon-battle-beta.jsx | 1205 | 📮 この編成を登録 | 📮 | button |
| 56-assistant-life-house-typed.jsx | 68 | 💗 仲良し度 | 💗 | icon+label |
| 56-assistant-life-house-typed.jsx | 68 | 🤝 友情 | 🤝 | icon+label |
| 56-assistant-life-house-typed.jsx | 73 | 🏡 家に戻る | 🏡 | label |
| 56-assistant-life-house-typed.jsx | 88 | 👀 見てみる — | 👀 | AluGo |
| 56-assistant-life-house-typed.jsx | 95 | 🏡 家に戻る | 🏡 | AluBtn |
| 56-assistant-life-house-typed.jsx | 100 | 👀 見る — | 👀 | AluGo |
| 56-assistant-life-house-typed.jsx | 100 | 👀 見る話は、次の時間に | 👀 | AluGo |
| 56-assistant-life-house-typed.jsx | 114 | 🧺 7日のごほうび | 🧺 | AluBtn |
| 56-assistant-life-house-typed.jsx | 127 | 🏡 みんなの今( | 🏡 | AluBtn |
| 56-assistant-life-house-typed.jsx | 197 | 💗 仲良し度 | 💗 | icon+label |
| 56-assistant-life-house-typed.jsx | 197 | 🤝 友情 | 🤝 | icon+label |
| 56-assistant-life-house-typed.jsx | 352 | 💗 仲良し度 | 💗 | icon+label |
| 56-assistant-life-house-typed.jsx | 352 | 🤝 友情 | 🤝 | icon+label |
| 56-assistant-life-house-typed.jsx | 356 | 🤝 友情に戻る | 🤝 | label |
| 56-assistant-life-house-typed.jsx | 455 | 💗 仲良し度 | 💗 | icon+label |
| 56-assistant-life-house-typed.jsx | 456 | 👀 修行を見る | 👀 | label |
| 56-assistant-life-house-typed.jsx | 456 | 🐾 マスモンに戻る | 🐾 | label |
| 56-assistant-life-house-typed.jsx | 491 | 📣 | 📣 | AluGo |
| 56-assistant-life-house-typed.jsx | 491 | 👀 | 👀 | AluGo |
| 20-market-notices-help.jsx | 375 | 🃏 | 🃏 | button |
| 20-market-notices-help.jsx | 375 | 🎟️ | 🎟 | button |
| 20-market-notices-help.jsx | 375 | 🎖️ | 🎖 | button |
| 20-market-notices-help.jsx | 375 | 🏅 | 🏅 | button |
| 20-market-notices-help.jsx | 375 | 🌈 | 🌈 | button |
| 20-market-notices-help.jsx | 396 | 🃏 | 🃏 | button |
| 20-market-notices-help.jsx | 396 | 🎟️ | 🎟 | button |
| 20-market-notices-help.jsx | 396 | 🎖️ | 🎖 | button |
| 20-market-notices-help.jsx | 396 | 🏅 | 🏅 | button |
| 20-market-notices-help.jsx | 396 | 🌈 | 🌈 | button |
| 20-market-notices-help.jsx | 412 | 💎 ダイヤ | 💎 | icon+label |
| 20-market-notices-help.jsx | 413 | 🪙 ブリーダーP | 🪙 | icon+label |
| 20-market-notices-help.jsx | 414 | 🌈 虹のプシュケー | 🌈 | icon+label |
| 20-market-notices-help.jsx | 415 | 🎖️ 勇者の証片 | 🎖 | icon+label |
| 20-market-notices-help.jsx | 416 | 🏅 勇者の証 | 🏅 | icon+label |
| 20-market-notices-help.jsx | 417 | 🎟️ ビートP | 🎟 | icon+label |
| 20-market-notices-help.jsx | 420 | 🎟️ ビートP | 🎟 | icon+label |
| 56-assistant-life-gifts.jsx | 379 | 🎁 贈り物の好み | 🎁 | button |
| 56-assistant-life-gifts.jsx | 386 | 💡 | 💡 | button |
| 56-assistant-life-gifts.jsx | 457 | 🛒 交換所で手に入れる | 🛒 | label |
| 56-assistant-life-gifts.jsx | 527 | 🛒 買って贈る | 🛒 | div |
| 56-assistant-life-gifts.jsx | 542 | 🛒 買って贈る | 🛒 | button |
| 56-assistant-life-gifts.jsx | 660 | 🎁 | 🎁 | div |
| 56-assistant-life-gifts.jsx | 665 | 🤝 2人に | 🤝 | div |
| 56-assistant-life-gifts.jsx | 666 | 💗 1人に | 💗 | div |
| 56-assistant-life-gifts.jsx | 677 | 🤝 | 🤝 | button |
| 56-assistant-life-gifts.jsx | 680 | 💗 | 💗 | button |
| 56-assistant-life-gifts.jsx | 691 | 💗 | 💗 | div |
| 56-assistant-life-gifts.jsx | 691 | 💧 | 💧 | div |
| 56-assistant-life-gifts.jsx | 697 | 🛒 | 🛒 | button |
| 56-assistant-life-gifts.jsx | 715 | 💗 あなたとの仲良し度 | 💗 | div |
| 56-assistant-life-gifts.jsx | 722 | 🤝 2人の友情Lv | 🤝 | div |
| 56-assistant-life-gifts.jsx | 1137 | 🛒 交換所の家具の棚へ | 🛒 | label |
| 58-screen-rhythm.jsx | 151 | ⚔ | ⚔ | button |
| 58-screen-rhythm.jsx | 163 | ⚔ 裏でクイックの∞周回を始める | ⚔ | button |
| 58-screen-rhythm.jsx | 251 | ⚙️ | ⚙ | button |
| 58-screen-rhythm.jsx | 316 | ⚔ 1周目から新しく始める | ⚔ | button |
| 58-screen-rhythm.jsx | 319 | ⚔ バトルへ戻って結果を見る | ⚔ | button |
| 58-screen-rhythm.jsx | 319 | ⚔ バトルへ戻る | ⚔ | button |
| 58-screen-rhythm.jsx | 345 | 🏆 | 🏆 | button |
| 58-screen-rhythm.jsx | 363 | 🏆 | 🏆 | button |
| 58-screen-rhythm.jsx | 465 | 🏆 | 🏆 | button |
| 58-screen-rhythm.jsx | 489 | 🏆 | 🏆 | button |
| 58-screen-rhythm.jsx | 568 | 🥁 叩いて練習する | 🥁 | button |
| 58-screen-rhythm.jsx | 572 | 📒 ノーツ図鑑 | 📒 | button |
| 58-screen-rhythm.jsx | 576 | 🎓 もう1度チュートリアルを見る | 🎓 | button |
| 58-screen-rhythm.jsx | 675 | 🎁 ギフトで受け取る | 🎁 | button |
| 58-screen-rhythm.jsx | 1024 | 🎁 | 🎁 | button |
| 12-training.jsx | 12 | 🚩 スタート | 🚩 | icon+label |
| 12-training.jsx | 12 | 💗 絆EXP | 💗 | icon+label |
| 12-training.jsx | 12 | 💖 大EXP | 💖 | icon+label |
| 12-training.jsx | 12 | 💎 ダイヤ | 💎 | icon+label |
| 12-training.jsx | 12 | 💠 大ダイヤ | 💠 | icon+label |
| 12-training.jsx | 12 | 🎁 アイテム | 🎁 | icon+label |
| 12-training.jsx | 12 | 🎒 修行道具 | 🎒 | icon+label |
| 12-training.jsx | 12 | ⏱️ ターン＋ | ⏱ | icon+label |
| 12-training.jsx | 12 | ⚡ ターン－ | ⚡ | icon+label |
| 12-training.jsx | 12 | ✨ 強化 | ✨ | icon+label |
| 12-training.jsx | 12 | 🔁 もう1度 | 🔁 | icon+label |
| 12-training.jsx | 12 | 🏁 ゴール | 🏁 | icon+label |
| 17-release-changelog-login-missions.jsx | 329 | 🌱 モンヒロサクセス | 🌱 | icon+label |
| 17-release-changelog-login-missions.jsx | 335 | 🐣 新モンスター | 🐣 | icon+label |
| 17-release-changelog-login-missions.jsx | 338 | 🃏 MFバトルカード | 🃏 | icon+label |
| 17-release-changelog-login-missions.jsx | 341 | 🕯 モンヒロ事件簿 | 🕯 | icon+label |
| 17-release-changelog-login-missions.jsx | 342 | 🎵 モンヒロビート | 🎵 | icon+label |
| 17-release-changelog-login-missions.jsx | 343 | 💜 マスモンの育成 | 💜 | icon+label |
| 17-release-changelog-login-missions.jsx | 344 | ⚔ バトル | ⚔ | icon+label |
| 17-release-changelog-login-missions.jsx | 345 | 🎁 アイテム・マーケット | 🎁 | icon+label |
| 17-release-changelog-login-missions.jsx | 346 | 🏆 ランキング | 🏆 | icon+label |
| 17-release-changelog-login-missions.jsx | 347 | 🎀 助手 | 🎀 | icon+label |
| 17-release-changelog-login-missions.jsx | 348 | 🖥 画面・操作 | 🖥 | icon+label |
| 17-release-changelog-login-missions.jsx | 351 | 🎉 イベント | 🎉 | icon+label |
| 56-assistant-life-map.jsx | 144 | ⚔ マスモンで対戦(β) | ⚔ | button |
| 56-assistant-life-map.jsx | 163 | 🔒 町の人 › | 🔒 | button |
| 56-assistant-life-map.jsx | 166 | 🎵 一緒に遊ぶ | 🎵 | button |
| 56-assistant-life-map.jsx | 167 | 🃏 対戦する | 🃏 | button |
| 56-assistant-life-map.jsx | 171 | 🎫 チケットを使う | 🎫 | button |
| 56-assistant-life-map.jsx | 174 | 🏡 部屋へ › | 🏡 | button |
| 56-assistant-life-map.jsx | 178 | 👀 修行を見る | 👀 | button |
| 56-assistant-life-map.jsx | 179 | 📣 応援する | 📣 | button |
| 56-assistant-life-map.jsx | 418 | 🃏 MFバトルカード | 🃏 | button |
| 56-assistant-life-map.jsx | 428 | 🏡 家へ | 🏡 | button |
| 56-assistant-life-map.jsx | 433 | 📃 一覧 ↓ | 📃 | button |
| 56-assistant-life-map.jsx | 454 | 📍 次の移動( | 📍 | button |
| 56-assistant-life-masmon.jsx | 1389 | ⚔ 勇者モン | ⚔ | button |
| 56-assistant-life-masmon.jsx | 1392 | 💬 | 💬 | button |
| 56-assistant-life-masmon.jsx | 1432 | 💡 勇者モンについて提案する | 💡 | button |
| 56-assistant-life-masmon.jsx | 1449 | 💡 デッキに提案する | 💡 | button |
| 56-assistant-life-masmon.jsx | 1512 | 💡 次に迎えてほしいマスモンを伝える | 💡 | button |
| 56-assistant-life-masmon.jsx | 1556 | 📈 | 📈 | button |
| 56-assistant-life-masmon.jsx | 1638 | ⚔ | ⚔ | button |
| 56-assistant-life-masmon.jsx | 1720 | 💗 | 💗 | button |
| 56-assistant-life-masmon.jsx | 1854 | 💡 | 💡 | button |
| 56-assistant-life-masmon.jsx | 1855 | 🎨 前の色に戻してもらう | 🎨 | button |
| 56-assistant-life-masmon.jsx | 1897 | 🐾 マスモン | 🐾 | button |
| 56-assistant-life-masmon.jsx | 1899 | 🐾 いま: | 🐾 | button |
| 39-multi-stamp.jsx | 299 | ✏️ | ✏ | button |
| 39-multi-stamp.jsx | 335 | 😊 マイスタンプ | 😊 | div |
| 39-multi-stamp.jsx | 336 | 🛒 買い足す | 🛒 | button |
| 39-multi-stamp.jsx | 342 | ⭐ よく使う | ⭐ | div |
| 39-multi-stamp.jsx | 365 | ⭐ | ⭐ | button |
| 39-multi-stamp.jsx | 366 | 🔒 | 🔒 | div |
| 39-multi-stamp.jsx | 375 | ✏️ | ✏ | div |
| 39-multi-stamp.jsx | 399 | 🔒 | 🔒 | button |
| 39-multi-stamp.jsx | 405 | ✏️ 自分で文字を打つ | ✏ | div |
| 39-multi-stamp.jsx | 417 | 🔒 | 🔒 | button |
| 39-multi-stamp.jsx | 435 | 😊 マイスタンプを開く(並べる・作る) | 😊 | button |
| 55-screen-breeder-market.jsx | 209 | 💎 ダイヤショップ | 💎 | icon+label |
| 55-screen-breeder-market.jsx | 210 | 🪙 ブリーダーP交換所 | 🪙 | icon+label |
| 55-screen-breeder-market.jsx | 211 | 🔄 アイテム交換所 | 🔄 | icon+label |
| 55-screen-breeder-market.jsx | 212 | 🎟️ ビートP交換所 | 🎟 | icon+label |
| 55-screen-breeder-market.jsx | 213 | 🃏 MFバトルカード | 🃏 | icon+label |
| 55-screen-breeder-market.jsx | 320 | 💎 ダイヤショップ | 💎 | icon+label |
| 55-screen-breeder-market.jsx | 321 | 🪙 ブリーダーP交換所 | 🪙 | icon+label |
| 55-screen-breeder-market.jsx | 322 | 🔄 アイテム交換所 | 🔄 | icon+label |
| 55-screen-breeder-market.jsx | 323 | 🎟️ ビートP交換所 | 🎟 | icon+label |
| 55-screen-breeder-market.jsx | 324 | 🃏 MFバトルカード | 🃏 | icon+label |
| 55-screen-breeder-market.jsx | 463 | 🎫 優待パスの手紙を読む | 🎫 | button |
| 56-assistant-life-friend.jsx | 1199 | 💬 | 💬 | button |
| 56-assistant-life-friend.jsx | 1200 | 👀 | 👀 | button |
| 56-assistant-life-friend.jsx | 1201 | ✉️ | ✉ | button |
| 56-assistant-life-friend.jsx | 1281 | 💬 | 💬 | button |
| 56-assistant-life-friend.jsx | 1286 | ✉️ | ✉ | button |
| 56-assistant-life-friend.jsx | 1304 | ✉️ この言葉で送る | ✉ | button |
| 56-assistant-life-friend.jsx | 1369 | 🏘 家へ遊びに行く | 🏘 | button |
| 56-assistant-life-friend.jsx | 1452 | 🚪 訪ねる | 🚪 | button |
| 56-assistant-life-friend.jsx | 1566 | 🚪 訪ねる | 🚪 | AluBtn |
| 56-assistant-life-friend.jsx | 1607 | 🚪 | 🚪 | AluGo |
| 56-assistant-life-friend.jsx | 1607 | 🚪 訪ねる | 🚪 | AluGo |
| 56-assistant-life-ux.jsx | 274 | 🎁 | 🎁 | button |
| 56-assistant-life-ux.jsx | 274 | 🤝💗 上がる | 🤝 💗 | button |
| 56-assistant-life-ux.jsx | 281 | 💗＋ | 💗 | button |
| 56-assistant-life-ux.jsx | 625 | 🤝 ふれあい1回 | 🤝 | button |
| 56-assistant-life-ux.jsx | 625 | 💗 | 💗 | button |
| 56-assistant-life-ux.jsx | 625 | 💗 今日の仲良し度はここまで | 💗 | button |
| 56-assistant-life-ux.jsx | 625 | ✨ 思い出アルバムに1枚 | ✨ | button |
| 56-assistant-life-ux.jsx | 625 | 🧺 おやつバスケットを1個もらいました！ | 🧺 | button |
| 56-assistant-life-ux.jsx | 627 | 🏡 家へ戻る | 🏡 | button |
| 56-assistant-life-ux.jsx | 654 | 🚶 | 🚶 | button |
| 56-assistant-life-ux.jsx | 654 | ❗ | ❗ | button |
| 99-card-cup-prize.jsx | 19 | 💎 ダイヤ | 💎 | icon+label |
| 99-card-cup-prize.jsx | 20 | 🎵 ビートP | 🎵 | icon+label |
| 99-card-cup-prize.jsx | 21 | 🌈 虹のプシュケー | 🌈 | icon+label |
| 99-card-cup-prize.jsx | 22 | 🍑 虹の超越の実 | 🍑 | icon+label |
| 99-card-cup-prize.jsx | 23 | 🏅 勇者の証 | 🏅 | icon+label |
| 99-card-cup-prize.jsx | 24 | 🔸 勇者の証片 | 🔸 | icon+label |
| 99-card-cup-prize.jsx | 25 | 🎫 セッション券 | 🎫 | icon+label |
| 99-card-cup-prize.jsx | 30 | 🎨 染色もどき | 🎨 | icon+label |
| 99-card-cup-prize.jsx | 31 | 🧩 戦術カードのかけら | 🧩 | icon+label |
| 99-card-cup-prize.jsx | 32 | 🎟️ カードパック券 | 🎟 | icon+label |
| 99-card-cup-prize.jsx | 33 | 📘 バトルカードカタログ | 📘 | icon+label |
| 56-assistant-life-masmon-plan.jsx | 314 | 📒 | 📒 | button |
| 56-assistant-life-masmon-plan.jsx | 323 | 📒 育成ノート | 📒 | button |
| 56-assistant-life-masmon-plan.jsx | 435 | ⚠ | ⚠ | button |
| 56-assistant-life-masmon-plan.jsx | 526 | 🗓 予定を組む | 🗓 | button |
| 56-assistant-life-masmon-plan.jsx | 528 | 📌 計画して育てる | 📌 | button |
| 56-assistant-life-masmon-plan.jsx | 530 | 🩹 今日は看病した | 🩹 | button |
| 56-assistant-life-masmon-plan.jsx | 530 | 🩹 | 🩹 | button |
| 56-assistant-life-masmon-plan.jsx | 531 | 🔎 | 🔎 | button |
| 56-assistant-life-masmon-plan.jsx | 567 | 🎫 | 🎫 | button |
| 56-assistant-life-masmon-plan.jsx | 653 | 👑 | 👑 | button |
| 56-monhero-success-start.jsx | 370 | ✅ 選択中 | ✅ | button |
| 56-monhero-success-start.jsx | 399 | ✅ この枠 | ✅ | button |
| 56-monhero-success-start.jsx | 407 | ✅ この枠 | ✅ | button |
| 56-monhero-success-start.jsx | 506 | 💡 | 💡 | button |
| 56-monhero-success-start.jsx | 732 | 🌱 ベースモン | 🌱 | button |
| 56-monhero-success-start.jsx | 733 | 🧬 合体 | 🧬 | button |
| 56-monhero-success-start.jsx | 756 | 🔍 詳しく | 🔍 | button |
| 56-monhero-success-start.jsx | 868 | 🛒 ビートP交換所で手に入れる | 🛒 | button |
| 56-monhero-success-start.jsx | 872 | ✔ | ✔ | button |
| 56-monhero-success-start.jsx | 948 | 🌱 育成を始める | 🌱 | button |
| 56-screen-profile.jsx | 174 | 🏆 記録 | 🏆 | icon+label |
| 56-screen-profile.jsx | 175 | 💬 助手 | 💬 | icon+label |
| 56-screen-profile.jsx | 177 | 🎨 見た目 | 🎨 | icon+label |
| 56-screen-profile.jsx | 178 | 👥 フレンド | 👥 | icon+label |
| 56-screen-profile.jsx | 179 | 📦 アイテム | 📦 | icon+label |
| 56-screen-profile.jsx | 303 | 💬 | 💬 | button |
| 56-screen-profile.jsx | 325 | 💗 | 💗 | button |
| 56-screen-profile.jsx | 382 | 🖼️ | 🖼 | button |
| 56-screen-profile.jsx | 398 | 👗 | 👗 | button |
| 56-screen-profile.jsx | 506 | 🏡 助手ライフを開く ▸ | 🏡 | button |
| 64-screen-masu-transcend-enhance.jsx | 137 | 🌈 | 🌈 | button |
| 64-screen-masu-transcend-enhance.jsx | 138 | 所持 🌈 | 🌈 | button |
| 64-screen-masu-transcend-enhance.jsx | 141 | 🍎 | 🍎 | button |
| 64-screen-masu-transcend-enhance.jsx | 146 | 🌠 | 🌠 | button |
| 64-screen-masu-transcend-enhance.jsx | 204 | 🌠 | 🌠 | div |
| 64-screen-masu-transcend-enhance.jsx | 227 | 🌈 | 🌈 | div |
| 64-screen-masu-transcend-enhance.jsx | 232 | 🌈 | 🌈 | div |
| 64-screen-masu-transcend-enhance.jsx | 248 | 使う🌈 | 🌈 | div |
| 64-screen-masu-transcend-enhance.jsx | 249 | 交換後の🌈 | 🌈 | div |
| 64-screen-masu-transcend-enhance.jsx | 265 | 🍎 超越の実を使う | 🍎 | div |
| 56-assistant-life-friend-bond.jsx | 267 | ・ 今日 ✔ | ✔ | button |
| 56-assistant-life-friend-bond.jsx | 267 | ・ ✨ | ✨ | button |
| 56-assistant-life-friend-bond.jsx | 267 | 🏠 おなじみ度 Lv | 🏠 | button |
| 56-assistant-life-friend-bond.jsx | 267 | 🏠 おなじみ度 Lv | 🏠 | button |
| 56-assistant-life-friend-bond.jsx | 268 | 今日のスタンプ ✔ もらった | ✔ | button |
| 56-assistant-life-friend-bond.jsx | 268 | ・ ✨ 見どころ | ✨ | button |
| 56-assistant-life-friend-bond.jsx | 302 | 💗 送った | 💗 | button |
| 56-assistant-life-friend-bond.jsx | 302 | 💗 すてき | 💗 | button |
| 56-assistant-life-friend-bond.jsx | 382 | 🚶 返しに行く | 🚶 | button |
| 56-assistant-life-ui.jsx | 73 | 🏡 家 | 🏡 | icon+label |
| 56-assistant-life-ui.jsx | 74 | 🗺 町 | 🗺 | icon+label |
| 56-assistant-life-ui.jsx | 75 | 🤝 友情 | 🤝 | icon+label |
| 56-assistant-life-ui.jsx | 76 | 🏠 フレンド | 🏠 | icon+label |
| 56-assistant-life-ui.jsx | 77 | 🐾 マスモン | 🐾 | icon+label |
| 56-assistant-life-ui.jsx | 271 | 💗 仲良し度 | 💗 | icon+label |
| 56-assistant-life-ui.jsx | 271 | 🤝 友情 | 🤝 | icon+label |
| 56-assistant-life-ui.jsx | 272 | 💬 | 💬 | label |
| 56-assistant-life-ui.jsx | 284 | 😊 元気 | 😊 | icon+label |
| 56-assistant-peer.jsx | 1017 | 🧺 | 🧺 | div |
| 56-assistant-peer.jsx | 1017 | 🤝 | 🤝 | div |
| 56-assistant-peer.jsx | 1030 | 🛒 | 🛒 | button |
| 56-assistant-peer.jsx | 1040 | 🎁 この2人に贈る | 🎁 | button |
| 56-assistant-peer.jsx | 1048 | 🎮 遊びに連れていく | 🎮 | button |
| 56-assistant-peer.jsx | 1060 | 🎪 | 🎪 | button |
| 56-assistant-peer.jsx | 1060 | 👥 | 👥 | button |
| 56-assistant-peer.jsx | 1060 | 🤝 | 🤝 | button |
| 56-assistant-peer.jsx | 1060 | 💬 | 💬 | button |
| 56-assistant-life-body.jsx | 331 | 🏥 特別な治療を使う( | 🏥 | button |
| 56-assistant-life-body.jsx | 407 | 😮‍💨 疲れ | 😮 💨 | label |
| 56-assistant-life-body.jsx | 408 | 💢 ストレス | 💢 | label |
| 56-assistant-life-body.jsx | 427 | 😊 元気 | 😊 | icon+label |
| 56-assistant-life-body.jsx | 428 | 🙂 ふつう | 🙂 | icon+label |
| 56-assistant-life-body.jsx | 429 | 😓 おつかれ | 😓 | icon+label |
| 56-assistant-life-body.jsx | 430 | 😵 へとへと | 😵 | icon+label |
| 56-assistant-life-body.jsx | 431 | 😪 ねむい | 😪 | icon+label |
| 56-assistant-life-plan.jsx | 271 | ♥ 好きな場所 | ♥ | button |
| 56-assistant-life-plan.jsx | 271 | ♥ | ♥ | button |
| 56-assistant-life-plan.jsx | 298 | 📍 決める | 📍 | button |
| 56-assistant-life-plan.jsx | 321 | 📍 | 📍 | button |
| 56-assistant-life-plan.jsx | 342 | 📍 お願いした(もう1度押すと取り消し) | 📍 | button |
| 56-assistant-life-plan.jsx | 342 | 📍 来てもらう | 📍 | button |
| 56-assistant-life-plan.jsx | 362 | 📅 今日の予定表 | 📅 | div |
| 56-assistant-life-plan.jsx | 398 | 📅 今日の予定表 | 📅 | button |
| 56-monhero-success-manual.jsx | 263 | 💨 | 💨 | button |
| 56-monhero-success-manual.jsx | 278 | 💨 | 💨 | button |
| 56-monhero-success-manual.jsx | 411 | 📜 全部の技( | 📜 | button |
| 56-monhero-success-manual.jsx | 431 | 💨 吹き飛ばし | 💨 | button |
| 56-monhero-success-manual.jsx | 436 | 💪 ためる | 💪 | button |
| 56-monhero-success-manual.jsx | 445 | 💪 ためる | 💪 | button |
| 56-monhero-success-manual.jsx | 459 | 💨 吹き飛ばし | 💨 | button |
| 69-screen-home.jsx | 694 | 🏆 | 🏆 | button |
| 69-screen-home.jsx | 740 | ✨開催中✨ | ✨ | button |
| 69-screen-home.jsx | 778 | 💬 おしゃべりする | 💬 | label |
| 69-screen-home.jsx | 1012 | 🏆 | 🏆 | button |
| 69-screen-home.jsx | 1089 | 💬 おしゃべりする | 💬 | label |
| 69-screen-home.jsx | 1116 | 💬 | 💬 | button |
| 69-screen-home.jsx | 1138 | 💬 | 💬 | button |
| 44-growth-fx.jsx | 14 | 💗 仲良し度 | 💗 | icon+label |
| 44-growth-fx.jsx | 15 | 🤝 友情Lv | 🤝 | icon+label |
| 44-growth-fx.jsx | 17 | 🎤 セッションLv | 🎤 | icon+label |
| 44-growth-fx.jsx | 18 | 🎵 ビートLv | 🎵 | icon+label |
| 44-growth-fx.jsx | 21 | ⚡ 裏クイック | ⚡ | icon+label |
| 44-growth-fx.jsx | 585 | ✨ | ✨ | div |
| 44-time-of-day.jsx | 17 | 🌙 深夜 | 🌙 | icon+label |
| 44-time-of-day.jsx | 18 | 🌅 朝 | 🌅 | icon+label |
| 44-time-of-day.jsx | 19 | ☀️ 昼 | ☀ | icon+label |
| 44-time-of-day.jsx | 20 | 🌇 夕方 | 🌇 | icon+label |
| 44-time-of-day.jsx | 21 | 🌙 夜 | 🌙 | icon+label |
| 44-time-of-day.jsx | 172 | 🕐 時刻表示 | 🕐 | div |
| 56-monhero-success-r3-quest.jsx | 211 | 📈 上がる見込み | 📈 | button |
| 56-monhero-success-r3-quest.jsx | 211 | （🔥超修行・2回分） | 🔥 | button |
| 56-monhero-success-r3-quest.jsx | 238 | 🔒 | 🔒 | button |
| 56-monhero-success-r3-quest.jsx | 271 | 🔥 超修行する | 🔥 | button |
| 56-monhero-success-r3-quest.jsx | 271 | ⚔ 修行する | ⚔ | button |
| 56-monhero-success-r3-quest.jsx | 271 | (🎫 | 🎫 | button |
| 32-tactics-units.jsx | 670 | ⚔️ アタッカー | ⚔ | icon+label |
| 32-tactics-units.jsx | 672 | ✨ サポーター | ✨ | icon+label |
| 32-tactics-units.jsx | 673 | 💚 ヒーラー | 💚 | icon+label |
| 32-tactics-units.jsx | 674 | 🌙 シャドウ | 🌙 | icon+label |
| 32-tactics-units.jsx | 2751 | ❓ 意味不明 | ❓ | icon+label |
| 33-rhythm-buddy.jsx | 77 | 😆 超ご機嫌 | 😆 | icon+label |
| 33-rhythm-buddy.jsx | 78 | 😊 ご機嫌 | 😊 | icon+label |
| 33-rhythm-buddy.jsx | 79 | 🙂 普通 | 🙂 | icon+label |
| 33-rhythm-buddy.jsx | 80 | 😒 不機嫌 | 😒 | icon+label |
| 33-rhythm-buddy.jsx | 81 | 😠 超不機嫌 | 😠 | icon+label |
| 34-tactics-ex-effects.jsx | 113 | 😈 中二病の固有技の重ね | 😈 | icon+label |
| 34-tactics-ex-effects.jsx | 115 | 🥊 カウンター | 🥊 | icon+label |
| 34-tactics-ex-effects.jsx | 116 | 🩸 回避した数 | 🩸 | icon+label |
| 34-tactics-ex-effects.jsx | 117 | ⚡ 雷 | ⚡ | icon+label |
| 34-tactics-ex-effects.jsx | 118 | 🎤 ボルテージ | 🎤 | icon+label |
| 56-assistant-life-guide.jsx | 111 | ❓ 見かた | ❓ | button |
| 56-assistant-life-guide.jsx | 119 | ⏰ いま | ⏰ | button |
| 56-assistant-life-guide.jsx | 127 | 📅 今日 ・ 🌱 次のごほうび | 📅 🌱 | button |
| 56-assistant-life-guide.jsx | 133 | の 💗 仲良し度 Lv | 💗 | AssistantLifeBenefitLine |
| 56-assistant-life-guide.jsx | 201 | 👀 見守ってみる | 👀 | button |
| 56-assistant-life-masmon-ranch.jsx | 245 | 🥚 | 🥚 | div |
| 56-assistant-life-masmon-ranch.jsx | 253 | 🎫 | 🎫 | div |
| 56-assistant-life-masmon-ranch.jsx | 266 | 🎟️ 重トレーニング | 🎟 | button |
| 56-assistant-life-masmon-ranch.jsx | 266 | 🎫 トレーニング | 🎫 | button |
| 56-assistant-life-masmon-ranch.jsx | 298 | 🎫 助手マスモンにチケットを使う(あと | 🎫 | button |
| 56-assistant-life-masmon-sleep.jsx | 225 | 💤 冬眠中 | 💤 | button |
| 56-assistant-life-masmon-sleep.jsx | 228 | 🧬 合体する | 🧬 | button |
| 56-assistant-life-masmon-sleep.jsx | 258 | ☀ 起こす | ☀ | button |
| 56-assistant-life-masmon-sleep.jsx | 281 | 💤 眠らせる | 💤 | button |
| 56-assistant-life-masmon-sleep.jsx | 340 | 🧬 合体する | 🧬 | button |
| 56-monhero-success-r3-cup.jsx | 202 | 🏆 | 🏆 | button |
| 56-monhero-success-r3-cup.jsx | 207 | ✖ | ✖ | button |
| 56-monhero-success-r3-cup.jsx | 221 | 🏆 | 🏆 | div |
| 56-monhero-success-r3-cup.jsx | 293 | ⚔ 試合へ ▶ | ⚔ | button |
| 56-monhero-success-r3-cup.jsx | 298 | ⚔ 試合へ ▶ | ⚔ | button |
| 56-monsuc-aidx.jsx | 329 | 🔥 一撃入魂 | 🔥 | div |
| 56-monsuc-aidx.jsx | 343 | ✨ キラキラ声援! | ✨ | div |
| 56-monsuc-aidx.jsx | 346 | 🧿 | 🧿 | div |
| 56-monsuc-aidx.jsx | 346 | 📣 | 📣 | div |
| 56-monsuc-aidx.jsx | 378 | 🔀 あつ流アレンジ! | 🔀 | div |
| 73-screen-rhythm-history.jsx | 32 | 🔍 大きく見る | 🔍 | button |
| 73-screen-rhythm-history.jsx | 114 | 📊 週間ランキング（ | 📊 | label |
| 73-screen-rhythm-history.jsx | 115 | 🏆 イベント（ | 🏆 | label |
| 73-screen-rhythm-history.jsx | 128 | 🏆 | 🏆 | button |
| 73-screen-rhythm-history.jsx | 128 | 📊 | 📊 | button |
| 25-asset-cache.jsx | 25 | 🎵 モンヒロビート | 🎵 | icon+label |
| 25-asset-cache.jsx | 26 | ⚔️ バトル | ⚔ | icon+label |
| 25-asset-cache.jsx | 29 | 🃏 バトルカード | 🃏 | icon+label |
| 25-asset-cache.jsx | 30 | 📦 全部 | 📦 | icon+label |
| 56-assistant-life-partner.jsx | 54 | 🔒 | 🔒 | button |
| 56-assistant-life-partner.jsx | 73 | 💬 話す | 💬 | div |
| 56-assistant-life-partner.jsx | 73 | 🎁 贈る | 🎁 | div |
| 56-assistant-life-partner.jsx | 73 | 🏠 部屋 | 🏠 | div |
| 56-assistant-life-profile.jsx | 322 | 💗 Lv | 💗 | button |
| 56-assistant-life-profile.jsx | 323 | 💗 | 💗 | button |
| 56-assistant-life-profile.jsx | 382 | 👆 タップで表情 | 👆 | button |
| 56-assistant-life-profile.jsx | 425 | 🐾 マスモンをくわしく見る › | 🐾 | button |
| 56-monhero-success-cup.jsx | 473 | ・👑王者 | 👑 | div |
| 56-monhero-success-cup.jsx | 572 | 👑王者 | 👑 | div |
| 56-monhero-success-cup.jsx | 593 | ⚔ 試合へ ▶ | ⚔ | button |
| 56-monhero-success-cup.jsx | 696 | ⚔ 試合へ ▶ | ⚔ | button |
| 56-monhero-success-mm.jsx | 298 | 🐾 | 🐾 | button |
| 56-monhero-success-mm.jsx | 300 | 🧬 | 🧬 | button |
| 56-monhero-success-mm.jsx | 303 | 💠 | 💠 | button |
| 56-monhero-success-mm.jsx | 401 | ✏ | ✏ | button |
| 56-monsuc-actfx.jsx | 86 | 💦 | 💦 | div |
| 56-monsuc-actfx.jsx | 163 | ✨ | ✨ | div |
| 56-monsuc-actfx.jsx | 170 | 👥 編成のおかげ | 👥 | div |
| 56-monsuc-actfx.jsx | 175 | ✨ 技を覚える | ✨ | div |
| 56-monsuc-dex.jsx | 181 | 📄 | 📄 | button |
| 56-monsuc-dex.jsx | 184 | 🔒 | 🔒 | button |
| 56-monsuc-dex.jsx | 203 | 📄 | 📄 | button |
| 56-monsuc-dex.jsx | 203 | 🔒 | 🔒 | button |
| 56-monsuc-issa.jsx | 26 | 🔎 ようす | 🔎 | label |
| 56-monsuc-issa.jsx | 137 | ⭕ | ⭕ | button |
| 56-monsuc-issa.jsx | 137 | ❌ | ❌ | button |
| 56-monsuc-issa.jsx | 138 | 🙅 何もしない | 🙅 | button |
| 79-screen-raid-jack.jsx | 454 | 🏆 | 🏆 | button |
| 79-screen-raid-jack.jsx | 456 | 🎁 | 🎁 | button |
| 79-screen-raid-jack.jsx | 471 | 🏆 ランキング | 🏆 | button |
| 79-screen-raid-jack.jsx | 473 | 🎁 報酬一覧 | 🎁 | button |
| 79-screen-xmas-novel.jsx | 2945 | 🎵 曲 | 🎵 | icon+label |
| 79-screen-xmas-novel.jsx | 2946 | 🔔 効果音 | 🔔 | icon+label |
| 79-screen-xmas-novel.jsx | 2947 | 🌬️ 環境音 | 🌬 | icon+label |
| 79-screen-xmas-novel.jsx | 2948 | 🕰️ 時計 | 🕰 | icon+label |
| 90-card-rank.jsx | 393 | 🏆 勝ち数 | 🏆 | icon+label |
| 90-card-rank.jsx | 393 | 🔥 連勝 | 🔥 | icon+label |
| 90-card-rank.jsx | 394 | 🎮 マルチ | 🎮 | icon+label |
| 90-card-rank.jsx | 396 | 🃏 ランク | 🃏 | icon+label |
| 91-card-battle-multi.jsx | 1591 | 📜 マルチの履歴 | 📜 | button |
| 91-card-battle-multi.jsx | 1942 | 💬 コメント | 💬 | div |
| 91-card-battle-multi.jsx | 1954 | 🔇 | 🔇 | button |
| 91-card-battle-multi.jsx | 1991 | 💬 | 💬 | button |
| 98-card-deck-register.jsx | 340 | 🎲 おまかせ(4つの型を試しに | 🎲 | button |
| 98-card-deck-register.jsx | 517 | ✏️ | ✏ | button |
| 98-card-deck-register.jsx | 538 | 🔒 | 🔒 | button |
| 98-card-deck-register.jsx | 574 | 📋 おすすめの組み方・おまかせ | 📋 | button |
| 30-rhythm-play.jsx | 1047 | 👍 | 👍 | button |
| 30-rhythm-play.jsx | 1047 | 👎 | 👎 | button |
| 30-rhythm-play.jsx | 3860 | 👆 押したのに反応しないことがあった | 👆 | button |
| 56-assistant-life-friend-sent.jsx | 100 | 🚪 この家へ遊びに行く › | 🚪 | button |
| 56-assistant-life-friend-sent.jsx | 139 | ✏️ 直す | ✏ | button |
| 56-assistant-life-friend-sent.jsx | 140 | ✉️ 送る | ✉ | button |
| 56-monhero-success-r3-retire.jsx | 241 | ✨ アシスト効果を取る( | ✨ | button |
| 56-monhero-success-r3-retire.jsx | 360 | 🐾 マスモンボックスを見る | 🐾 | button |
| 56-monhero-success-r3-retire.jsx | 363 | 🎲 おまかせ | 🎲 | button |
| 56-monsuc-tevent.jsx | 201 | 🔥 ピーク中 | 🔥 | div |
| 56-monsuc-tevent.jsx | 206 | ♥ | ♥ | div |
| 56-monsuc-tevent.jsx | 218 | 💗 | 💗 | div |
| 11-masu-progression.jsx | 3437 | 🔒 お気に入り | 🔒 | icon+label |
| 11-masu-progression.jsx | 3438 | 🔁 転生ロック | 🔁 | icon+label |
| 16-ranking-detail-and-widgets.jsx | 590 | 🔔 テスト音 | 🔔 | button |
| 16-ranking-detail-and-widgets.jsx | 591 | 🔧 音を鳴らし直す | 🔧 | button |
| 24-battle-fx.jsx | 1074 | 🥊 | 🥊 | div |
| 24-battle-fx.jsx | 1078 | 🐹 | 🐹 | div |
| 39-rhythm-song-owned.jsx | 248 | 🔍 | 🔍 | button |
| 39-rhythm-song-owned.jsx | 295 | 🎟️ | 🎟 | button |
| 43-player-rank-ui.jsx | 6 | 🎵 ビートランク | 🎵 | icon+label |
| 43-player-rank-ui.jsx | 7 | 🃏 カードランク | 🃏 | icon+label |
| 56-assistant-life-friend-masmon-view.jsx | 15 | 🐾 | 🐾 | button |
| 56-assistant-life-friend-masmon-view.jsx | 29 | ⚔ | ⚔ | button |
| 56-assistant-life-masmon-bond.jsx | 339 | 📣 叱る | 📣 | button |
| 56-assistant-life-masmon-bond.jsx | 340 | 👏 褒める | 👏 | button |
| 56-assistant-life-masmon-cheer.jsx | 305 | 🏟️ | 🏟 | button |
| 56-assistant-life-masmon-cheer.jsx | 305 | 🏛️ | 🏛 | button |
| 56-assistant-life-rel.jsx | 414 | 💢 喧嘩の様子を見る | 💢 | button |
| 56-assistant-life-rel.jsx | 415 | 🤝 取り持つ(無料) | 🤝 | button |
| 56-assistant-life-taste-gift.jsx | 122 | 🧸 | 🧸 | button |
| 56-assistant-life-taste-gift.jsx | 130 | 🧸 | 🧸 | button |
| 56-assistant-life.jsx | 1206 | 👀 見守る | 👀 | button |
| 56-assistant-life.jsx | 1210 | 🎁 | 🎁 | button |
| 56-monhero-success-store.jsx | 789 | 🍙 | 🍙 | button |
| 56-monhero-success-store.jsx | 808 | 🌱 モンヒロサクセス β(試す) | 🌱 | button |
| 56-monsuc-aidlook.jsx | 157 | ✅ | ✅ | button |
| 56-monsuc-aidlook.jsx | 157 | ⬜ | ⬜ | button |
| 56-monsuc-disciple.jsx | 208 | ⭐ | ⭐ | button |
| 56-monsuc-disciple.jsx | 237 | ⭐ | ⭐ | button |
| 56-monsuc-teampick.jsx | 201 | 🤝 フレンド | 🤝 | button |
| 56-monsuc-teampick.jsx | 276 | 🤝 フレンド | 🤝 | button |
| 62-screen-masu-temple.jsx | 30 | 🌈 | 🌈 | button |
| 62-screen-masu-temple.jsx | 84 | 🔁 転生ロック | 🔁 | button |
| 67-screen-pick.jsx | 331 | 👑勇者 | 👑 | button |
| 67-screen-pick.jsx | 802 | 🎐 | 🎐 | button |
| 80-screen-rhythm-assistant-session.jsx | 219 | 💤 寝ている | 💤 | button |
| 80-screen-rhythm-assistant-session.jsx | 220 | 🎵 いま | 🎵 | button |
| 95-card-deck-share.jsx | 803 | 🏆 | 🏆 | button |
| 95-card-deck-share.jsx | 804 | 🙂 | 🙂 | button |
| 97-card-tactics-screen.jsx | 519 | ⭐ 基本 | ⭐ | icon+label |
| 97-card-tactics-screen.jsx | 519 | 🧑 ブリーダー | 🧑 | icon+label |
| 19-difficulties-and-rules.jsx | 1241 | 🔥 極限チャレンジ | 🔥 | icon+label |
| 21-assistant.jsx | 479 | 💬 | 💬 | button |
| 28-rhythm-shared.jsx | 442 | 🔄 | 🔄 | button |
| 51-home-install-guide.jsx | 105 | 💾 データ引き継ぎを開く | 💾 | button |
| 56-assistant-life-masmon-grow.jsx | 414 | 📒 育成ノートを開く | 📒 | button |
| 56-assistant-life-roomedit.jsx | 330 | 🎀 | 🎀 | button |
| 56-assistant-life-success.jsx | 22 | 🌱 モンヒロサクセス(β) | 🌱 | label |
| 56-monhero-success-arena.jsx | 77 | 🤖 | 🤖 | button |
| 56-monster-lab.jsx | 211 | 🔬 モンスター(試す) | 🔬 | button |
| 56-monsuc-fuse.jsx | 252 | 🧬 合体する | 🧬 | button |
| 56-monsuc-itemfx.jsx | 116 | ✨ | ✨ | div |
| 56-monsuc-omakase.jsx | 183 | 🤖 おまかせ育成 | 🤖 | button |
| 61-screen-masu-regen-donation.jsx | 60 | 🔒 お気に入り | 🔒 | button |
| 65-screen-masu-enhance.jsx | 93 | 💪 まとめて強化！ | 💪 | icon+label |
| 66-screen-masu-fusion.jsx | 170 | 🔒 お気に入り | 🔒 | button |
| 75-screen-friends.jsx | 369 | 📝 | 📝 | button |
| 80-screen-rhythm-buddy.jsx | 1182 | 👤 | 👤 | button |
| 87-card-deck-edit.jsx | 234 | 💬 | 💬 | button |
| 93-card-replay.jsx | 532 | 🙂 | 🙂 | button |
| 99-card-tournament.jsx | 577 | 🏆 | 🏆 | button |
