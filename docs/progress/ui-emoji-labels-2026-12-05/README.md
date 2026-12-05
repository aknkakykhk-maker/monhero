# ボタン・タブに入っている絵文字の一覧(2026-12-05)

社長 2026-12-05「下のタブの表示が絵文字も文字数に含めてるから見た目が悪い。そういうのをちゃんとするスキル作ってんじゃないの？」

見張り `node tools/ui/ui-emoji-label-check.js` が、ここに載っている物を見送り、**新しく足された物だけ止める**。
「AIっぽさをなくす 広げ」A〜I の会話は、この表で自分の画面の行を見て直す(絵があれば絵・無ければ字だけ。ui-rules スキル §0b・§3-5)。
直したら `node tools/ui/ui-emoji-label-check.js --write` で一覧とこの表を作り直す(手で書き換えない)。

いま **831 か所 / 101 画面**(決まった記号 ❤️🏋️📖🎯👣🛡️・▶◀ などは数えない)。

## 画面ごとの数(多い順)

| 画面(部品) | 数 |
| --- | --- |
| 60-app.jsx | 121 |
| 56-assistant-life-house.jsx | 50 |
| 77-screen-rhythm-multi.jsx | 45 |
| 22-enemy-and-bond-entries.jsx | 36 |
| 10-core.jsx | 31 |
| 71-screen-battle.jsx | 28 |
| 56-monhero-success-main.jsx | 27 |
| 29-rhythm-screens.jsx | 24 |
| 84-screen-card-battle.jsx | 23 |
| 56-assistant-masmon-battle-beta.jsx | 21 |
| 20-market-notices-help.jsx | 17 |
| 56-assistant-life-gifts.jsx | 16 |
| 56-assistant-life-house-typed.jsx | 13 |
| 12-training.jsx | 12 |
| 17-release-changelog-login-missions.jsx | 12 |
| 56-assistant-life-masmon.jsx | 12 |
| 39-multi-stamp.jsx | 11 |
| 56-assistant-life-friend.jsx | 11 |
| 56-assistant-life-map.jsx | 11 |
| 56-assistant-life-ux.jsx | 11 |
| 99-card-cup-prize.jsx | 11 |
| 56-assistant-life-masmon-plan.jsx | 10 |
| 56-monhero-success-start.jsx | 10 |
| 58-screen-rhythm.jsx | 10 |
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
| 55-screen-breeder-market.jsx | 6 |
| 56-monhero-success-r3-quest.jsx | 6 |
| 32-tactics-units.jsx | 5 |
| 33-rhythm-buddy.jsx | 5 |
| 34-tactics-ex-effects.jsx | 5 |
| 56-assistant-life-guide.jsx | 5 |
| 56-assistant-life-masmon-ranch.jsx | 5 |
| 56-assistant-life-masmon-sleep.jsx | 5 |
| 56-monhero-success-r3-cup.jsx | 5 |
| 56-monsuc-aidx.jsx | 5 |
| 56-screen-profile.jsx | 5 |
| 73-screen-rhythm-history.jsx | 5 |
| 25-asset-cache.jsx | 4 |
| 56-assistant-life-partner.jsx | 4 |
| 56-assistant-life-profile.jsx | 4 |
| 56-monhero-success-cup.jsx | 4 |
| 56-monsuc-actfx.jsx | 4 |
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
| 56-monsuc-dex.jsx | 2 |
| 56-monsuc-disciple.jsx | 2 |
| 56-monsuc-teampick.jsx | 2 |
| 62-screen-masu-temple.jsx | 2 |
| 67-screen-pick.jsx | 2 |
| 80-screen-rhythm-assistant-session.jsx | 2 |
| 95-card-deck-share.jsx | 2 |
| 97-card-tactics-screen.jsx | 2 |
| 19-difficulties-and-rules.jsx | 1 |
| 51-home-install-guide.jsx | 1 |
| 56-assistant-life-masmon-grow.jsx | 1 |
| 56-assistant-life-roomedit.jsx | 1 |
| 56-assistant-life-success.jsx | 1 |
| 56-monhero-success-arena.jsx | 1 |
| 56-monhero-success-mm.jsx | 1 |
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
| ⚔ | 33 |
| 🔒 | 33 |
| 🏆 | 32 |
| 🎵 | 31 |
| 💬 | 29 |
| 💗 | 26 |
| 🤝 | 25 |
| ✨ | 20 |
| 🃏 | 20 |
| 🎁 | 19 |
| ⚡ | 14 |
| 🛒 | 13 |
| 🔥 | 12 |
| ✅ | 12 |
| 🌈 | 11 |
| 👀 | 11 |
| 🌱 | 10 |
| 🎓 | 10 |
| 💤 | 10 |
| ♥ | 10 |

## 画面・ボタン・絵文字(画面は多い順・中は行の順)

| 画面(部品) | 行 | ボタン・タブの字 | 絵文字 | 種類 |
| --- | --- | --- | --- | --- |
| 60-app.jsx | 6676 | 🎵 | 🎵 | button |
| 60-app.jsx | 6684 | 🃏 | 🃏 | button |
| 60-app.jsx | 6727 | ⚔ バトルへ | ⚔ | button |
| 60-app.jsx | 11083 | 🌟 超越強化！ | 🌟 | icon+label |
| 60-app.jsx | 13621 | 🔁 裏クイック | 🔁 | div |
| 60-app.jsx | 13630 | ⚔ バトルを見る | ⚔ | button |
| 60-app.jsx | 19829 | ✨ オリジナル強化 | ✨ | button |
| 60-app.jsx | 20369 | 🔊 音量設定 | 🔊 | button |
| 60-app.jsx | 20369 | 🎼 BGMアレンジ | 🎼 | button |
| 60-app.jsx | 20369 | 🖼️ タイトル画像アレンジ | 🖼 | button |
| 60-app.jsx | 20369 | 🏡 ホーム画面アレンジ | 🏡 | button |
| 60-app.jsx | 20369 | 🎃 画面テーマ | 🎃 | button |
| 60-app.jsx | 20377 | 🔇 音がオフです | 🔇 | button |
| 60-app.jsx | 20377 | 🔊 音はオンです | 🔊 | button |
| 60-app.jsx | 20377 | 🔧 音が出ないとき | 🔧 | button |
| 60-app.jsx | 20721 | 🔕 SE 0 超省エネ中はOFF固定 | 🔕 | div |
| 60-app.jsx | 20860 | 🎲 | 🎲 | div |
| 60-app.jsx | 20864 | 🎲 | 🎲 | button |
| 60-app.jsx | 20868 | 💗 仮XP | 💗 | div |
| 60-app.jsx | 20868 | 💎 仮ダイヤ | 💎 | div |
| 60-app.jsx | 20868 | 🎁 仮アイテム | 🎁 | div |
| 60-app.jsx | 20868 | 🚩 START | 🚩 | div |
| 60-app.jsx | 20868 | 📍 現在地 | 📍 | div |
| 60-app.jsx | 20868 | ⚡ 安全ルート | ⚡ | div |
| 60-app.jsx | 20868 | 🎁 報酬ルート | 🎁 | div |
| 60-app.jsx | 20868 | 🏁 GOAL | 🏁 | div |
| 60-app.jsx | 20868 | 🗺️ 全体 | 🗺 | button |
| 60-app.jsx | 20868 | 📍 現在地 | 📍 | button |
| 60-app.jsx | 20868 | 🎲 出目 | 🎲 | div |
| 60-app.jsx | 20868 | 🎲 サイコロを振る | 🎲 | button |
| 60-app.jsx | 20870 | 🏁 | 🏁 | div |
| 60-app.jsx | 20870 | 🌧️ | 🌧 | div |
| 60-app.jsx | 21420 | 🏆 ランキングを見る（チャレンジモード） | 🏆 | button |
| 60-app.jsx | 21645 | 🔒 | 🔒 | div |
| 60-app.jsx | 21647 | 🔒 未解放 | 🔒 | div |
| 60-app.jsx | 21647 | 🔒 未解放 | 🔒 | div |
| 60-app.jsx | 21647 | 🧪 DEBUG・一般公開前 | 🧪 | div |
| 60-app.jsx | 21722 | 🔒 | 🔒 | button |
| 60-app.jsx | 21738 | 🏅勇者の証 | 🏅 | div |
| 60-app.jsx | 21871 | 🔒 | 🔒 | button |
| 60-app.jsx | 21878 | 🔒 極限は | 🔒 | div |
| 60-app.jsx | 21886 | 🔒 前の難易度クリアで解放 | 🔒 | div |
| 60-app.jsx | 21887 | 🔒 前の難易度クリアで解放 | 🔒 | div |
| 60-app.jsx | 21887 | 🔒 | 🔒 | div |
| 60-app.jsx | 21888 | 🔒 同じ難易度クリアで解放 | 🔒 | div |
| 60-app.jsx | 21893 | ✅ | ✅ | div |
| 60-app.jsx | 21908 | ✅ 受取済み（初回のみ） | ✅ | div |
| 60-app.jsx | 21908 | 🏅勇者の証： | 🏅 | div |
| 60-app.jsx | 21908 | 🎖️ 勇者の証片： | 🎖 | div |
| 60-app.jsx | 22025 | ♨ | ♨ | div |
| 60-app.jsx | 22025 | ♥ | ♥ | div |
| 60-app.jsx | 22025 | 🐾 | 🐾 | div |
| 60-app.jsx | 22025 | ♥ | ♥ | div |
| 60-app.jsx | 22025 | 🐾 | 🐾 | div |
| 60-app.jsx | 22025 | ♨ | ♨ | div |
| 60-app.jsx | 22025 | ☀ | ☀ | div |
| 60-app.jsx | 22025 | ✡ | ✡ | div |
| 60-app.jsx | 22025 | ☠ | ☠ | div |
| 60-app.jsx | 22374 | ✖ | ✖ | button |
| 60-app.jsx | 22411 | ✖ | ✖ | button |
| 60-app.jsx | 22875 | ⚙️ オプション | ⚙ | button |
| 60-app.jsx | 22876 | 🎼 譜面制作 | 🎼 | div |
| 60-app.jsx | 22876 | ⚙️ 設定・記録 | ⚙ | div |
| 60-app.jsx | 22917 | 🎵 全解放の曲選びを開く | 🎵 | button |
| 60-app.jsx | 22989 | 🛠 デバッグ最強モン | 🛠 | button |
| 60-app.jsx | 23031 | 🆕 新モンスター確認 | 🆕 | button |
| 60-app.jsx | 23032 | 🖌️ 染色マスク編集 | 🖌 | button |
| 60-app.jsx | 23039 | 🎵 モンヒロビート デバッグ | 🎵 | button |
| 60-app.jsx | 23042 | 🧰 データを用意する | 🧰 | button |
| 60-app.jsx | 23054 | ⭐ 育成マークの見た目 | ⭐ | button |
| 60-app.jsx | 23055 | 🎨 マスモン模様カスタムテスト | 🎨 | button |
| 60-app.jsx | 23056 | 🙂 プロフィールの見た目 | 🙂 | button |
| 60-app.jsx | 23060 | 🎼 モンヒロビート 体験版（正式導線） | 🎼 | button |
| 60-app.jsx | 23067 | 🏆 イベント開催を再生（会話→告知） | 🏆 | button |
| 60-app.jsx | 23078 | ⚔️ バトルモード | ⚔ | button |
| 60-app.jsx | 23081 | 🔓 全て解放してバトル | 🔓 | button |
| 60-app.jsx | 23082 | 🧬 種族チャレンジ進行確認 | 🧬 | button |
| 60-app.jsx | 23085 | ⚔️ ダンジョンRPG戦闘テスト | ⚔ | button |
| 60-app.jsx | 23106 | 💬 助手とおしゃべり(試す) | 💬 | button |
| 60-app.jsx | 23110 | 🗨️ ふだんの吹き出しを作る(試す) | 🗨 | button |
| 60-app.jsx | 23137 | 🎲 修行テスト | 🎲 | button |
| 60-app.jsx | 23141 | 📥 事前ダウンロード： | 📥 | button |
| 60-app.jsx | 23153 | 📈 バトルの性能計測： | 📈 | button |
| 60-app.jsx | 23156 | 🃏 行動カードの絵(試作): | 🃏 | button |
| 60-app.jsx | 23158 | ⚠️ 画面エラーの受け止めを試す | ⚠ | button |
| 60-app.jsx | 23263 | ⚔️ 実戦フロー確認 | ⚔ | button |
| 60-app.jsx | 23274 | ⚡ ガッツ回復：実行対象 | ⚡ | div |
| 60-app.jsx | 23367 | ✅ 受取済み | ✅ | div |
| 60-app.jsx | 24022 | 🎓 | 🎓 | div |
| 60-app.jsx | 24193 | 🎓 | 🎓 | button |
| 60-app.jsx | 24194 | 🎨 | 🎨 | button |
| 60-app.jsx | 24441 | 🎨 カスタムカラー | 🎨 | div |
| 60-app.jsx | 24536 | 🔒 | 🔒 | div |
| 60-app.jsx | 24709 | 🔒 | 🔒 | div |
| 60-app.jsx | 24753 | 🔒 | 🔒 | div |
| 60-app.jsx | 24877 | ❓ | ❓ | button |
| 60-app.jsx | 25075 | 🔒 | 🔒 | div |
| 60-app.jsx | 25149 | 👗 | 👗 | button |
| 60-app.jsx | 26154 | 🔑 全 | 🔑 | div |
| 60-app.jsx | 26156 | 🌱 モンヒロサクセスへ | 🌱 | button |
| 60-app.jsx | 26158 | 🎵 イベントの曲を遊ぶ | 🎵 | button |
| 60-app.jsx | 26159 | 🏆 ランキングを見る | 🏆 | button |
| 60-app.jsx | 26218 | 💖 | 💖 | div |
| 60-app.jsx | 26579 | 📚 | 📚 | div |
| 60-app.jsx | 26586 | 🆕 | 🆕 | div |
| 60-app.jsx | 26663 | 🎓 クイックの案内をもう1度見る | 🎓 | div |
| 60-app.jsx | 26663 | 🎓 AUTO設定の案内をもう1度見る | 🎓 | div |
| 60-app.jsx | 26663 | 🎓 裏周回の案内をもう1度見る | 🎓 | div |
| 60-app.jsx | 26670 | 🎓 初めの1戦(カードを出して勝つまで) | 🎓 | button |
| 60-app.jsx | 26672 | 🎓 れんしゅうを最初から全部通す | 🎓 | button |
| 60-app.jsx | 26686 | 💊 | 💊 | button |
| 60-app.jsx | 26751 | ❓ | ❓ | div |
| 60-app.jsx | 26855 | ✨ オリジナル強化に使った固有技P | ✨ | div |
| 60-app.jsx | 26978 | 🔒未解放 | 🔒 | button |
| 60-app.jsx | 27176 | ⚔ クイック周回ぶん | ⚔ | div |
| 60-app.jsx | 27274 | 🔁 裏クイックの報酬を受け取っています… | 🔁 | div |
| 60-app.jsx | 27284 | ⚡ | ⚡ | div |
| 60-app.jsx | 27297 | ✨ | ✨ | div |
| 60-app.jsx | 27316 | 🌟 | 🌟 | div |
| 60-app.jsx | 27319 | ✨ | ✨ | div |
| 60-app.jsx | 27342 | 🔒 | 🔒 | div |
| 56-assistant-life-house.jsx | 523 | 💤 おやすみ中 | 💤 | button |
| 56-assistant-life-house.jsx | 523 | 💤 | 💤 | button |
| 56-assistant-life-house.jsx | 524 | 🎵Lv | 🎵 | button |
| 56-assistant-life-house.jsx | 534 | 💭 さみしいな… | 💭 | button |
| 56-assistant-life-house.jsx | 570 | ❗ | ❗ | button |
| 56-assistant-life-house.jsx | 612 | 📌 今日あったこと | 📌 | button |
| 56-assistant-life-house.jsx | 739 | 💬 おしゃべりする | 💬 | button |
| 56-assistant-life-house.jsx | 818 | 🃏 MFバトルカードで対戦する | 🃏 | icon+label |
| 56-assistant-life-house.jsx | 826 | 👀 ようすを見る | 👀 | icon+label |
| 56-assistant-life-house.jsx | 829 | 📅 次の行き先を決める | 📅 | icon+label |
| 56-assistant-life-house.jsx | 830 | 🪑 部屋の家具 | 🪑 | icon+label |
| 56-assistant-life-house.jsx | 924 | 👀 見守る | 👀 | button |
| 56-assistant-life-house.jsx | 924 | 👀 見守りに行く | 👀 | button |
| 56-assistant-life-house.jsx | 925 | 👀 ようすを見る | 👀 | button |
| 56-assistant-life-house.jsx | 927 | 💤 そっと声をかける | 💤 | button |
| 56-assistant-life-house.jsx | 927 | 💬 声をかける | 💬 | button |
| 56-assistant-life-house.jsx | 928 | 🎁 2人に贈る | 🎁 | button |
| 56-assistant-life-house.jsx | 928 | 🎁 贈る | 🎁 | button |
| 56-assistant-life-house.jsx | 930 | 🎁 | 🎁 | button |
| 56-assistant-life-house.jsx | 930 | 🎁 | 🎁 | button |
| 56-assistant-life-house.jsx | 933 | 💤 | 💤 | button |
| 56-assistant-life-house.jsx | 933 | 💤 起こしておしゃべり | 💤 | button |
| 56-assistant-life-house.jsx | 933 | 💬 | 💬 | button |
| 56-assistant-life-house.jsx | 933 | 💬 おしゃべりする | 💬 | button |
| 56-assistant-life-house.jsx | 935 | 🎵 起こしてモンヒロビートに誘う | 🎵 | button |
| 56-assistant-life-house.jsx | 935 | 🎵 会いに行く | 🎵 | button |
| 56-assistant-life-house.jsx | 935 | 🎵 | 🎵 | button |
| 56-assistant-life-house.jsx | 935 | 🎵 一緒にモンヒロビート | 🎵 | button |
| 56-assistant-life-house.jsx | 938 | 🪑 部屋の家具 | 🪑 | button |
| 56-assistant-life-house.jsx | 942 | 🃏 ごほうびアップは使い切りました | 🃏 | button |
| 56-assistant-life-house.jsx | 943 | 🃏 MFバトルカードで対戦する | 🃏 | button |
| 56-assistant-life-house.jsx | 1222 | 🎁 贈る | 🎁 | button |
| 56-assistant-life-house.jsx | 1574 | 👀 | 👀 | button |
| 56-assistant-life-house.jsx | 1574 | 👆 まずはここ | 👆 | button |
| 56-assistant-life-house.jsx | 1574 | 🤝💗 アップ | 🤝 💗 | button |
| 56-assistant-life-house.jsx | 1576 | 💬 | 💬 | button |
| 56-assistant-life-house.jsx | 1576 | 💭 | 💭 | button |
| 56-assistant-life-house.jsx | 1578 | 🎁 | 🎁 | button |
| 56-assistant-life-house.jsx | 1578 | 🤝💗アップ | 🤝 💗 | button |
| 56-assistant-life-house.jsx | 1580 | 🎵 | 🎵 | button |
| 56-assistant-life-house.jsx | 1605 | 🎉 | 🎉 | button |
| 56-assistant-life-house.jsx | 1610 | 📋 みんなの居場所 › | 📋 | button |
| 56-assistant-life-house.jsx | 1615 | 🏡 みんなの今 | 🏡 | button |
| 56-assistant-life-house.jsx | 1662 | 🛒 | 🛒 | button |
| 56-assistant-life-house.jsx | 1663 | 🛒 | 🛒 | label |
| 56-assistant-life-house.jsx | 1670 | 🛒 | 🛒 | button |
| 56-assistant-life-house.jsx | 1671 | 🛒 | 🛒 | label |
| 56-assistant-life-house.jsx | 1755 | 💭 さみしそう・声をかけよう( | 💭 | button |
| 56-assistant-life-house.jsx | 1755 | 🤝 友情Lv | 🤝 | button |
| 56-assistant-life-house.jsx | 1764 | 📦 道具の一覧 | 📦 | button |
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
| 77-screen-rhythm-multi.jsx | 3614 | 💬 | 💬 | button |
| 77-screen-rhythm-multi.jsx | 3614 | 😊 | 😊 | button |
| 77-screen-rhythm-multi.jsx | 3614 | 😊 定型・スタンプ | 😊 | button |
| 77-screen-rhythm-multi.jsx | 3614 | 💬 定型 | 💬 | button |
| 77-screen-rhythm-multi.jsx | 3614 | 😊 スタンプ | 😊 | button |
| 77-screen-rhythm-multi.jsx | 3983 | 🎵 マスモン・助手を呼ぶ | 🎵 | button |
| 77-screen-rhythm-multi.jsx | 3983 | 🎵 マスモンを呼ぶ | 🎵 | button |
| 77-screen-rhythm-multi.jsx | 4369 | 🎵 | 🎵 | button |
| 77-screen-rhythm-multi.jsx | 4423 | 📊 | 📊 | button |
| 77-screen-rhythm-multi.jsx | 4428 | ⚙ | ⚙ | button |
| 77-screen-rhythm-multi.jsx | 4433 | 💬 | 💬 | button |
| 77-screen-rhythm-multi.jsx | 4459 | 🏆 | 🏆 | button |
| 77-screen-rhythm-multi.jsx | 4464 | 🏆 | 🏆 | button |
| 77-screen-rhythm-multi.jsx | 4479 | 💬 | 💬 | button |
| 77-screen-rhythm-multi.jsx | 4534 | 💌 | 💌 | button |
| 77-screen-rhythm-multi.jsx | 4658 | 🎵 | 🎵 | button |
| 77-screen-rhythm-multi.jsx | 4670 | 🎮 | 🎮 | button |
| 77-screen-rhythm-multi.jsx | 4679 | 🔑 | 🔑 | button |
| 77-screen-rhythm-multi.jsx | 4686 | 🏆 | 🏆 | button |
| 77-screen-rhythm-multi.jsx | 4719 | 👾 | 👾 | button |
| 77-screen-rhythm-multi.jsx | 4726 | 📜 | 📜 | button |
| 77-screen-rhythm-multi.jsx | 4729 | 📈 | 📈 | button |
| 77-screen-rhythm-multi.jsx | 4732 | ⚙️ | ⚙ | button |
| 77-screen-rhythm-multi.jsx | 4787 | 🏠 | 🏠 | button |
| 77-screen-rhythm-multi.jsx | 4789 | 🚪 | 🚪 | button |
| 77-screen-rhythm-multi.jsx | 4794 | 🟢 | 🟢 | button |
| 77-screen-rhythm-multi.jsx | 4797 | ⚡ | ⚡ | button |
| 77-screen-rhythm-multi.jsx | 4911 | 👁 観戦を許さない | 👁 | button |
| 77-screen-rhythm-multi.jsx | 4942 | 💌 フレンド一覧から呼ぶ | 💌 | button |
| 77-screen-rhythm-multi.jsx | 5042 | 👑 MVP | 👑 | li |
| 77-screen-rhythm-multi.jsx | 5105 | 📋 メンバーの成績 | 📋 | button |
| 77-screen-rhythm-multi.jsx | 5263 | 🔒 | 🔒 | button |
| 77-screen-rhythm-multi.jsx | 5321 | 🔀 おまかせ | 🔀 | button |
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
| 71-screen-battle.jsx | 2665 | 🎵 | 🎵 | button |
| 71-screen-battle.jsx | 2727 | ⬆ 強化 | ⬆ | button |
| 71-screen-battle.jsx | 3054 | ✋ | ✋ | div |
| 71-screen-battle.jsx | 3054 | ✋ | ✋ | div |
| 71-screen-battle.jsx | 3079 | 💨 | 💨 | div |
| 71-screen-battle.jsx | 3080 | 🏃 | 🏃 | div |
| 71-screen-battle.jsx | 3086 | ❗ | ❗ | div |
| 71-screen-battle.jsx | 3098 | ⚡ | ⚡ | div |
| 71-screen-battle.jsx | 3100 | 🔥 | 🔥 | div |
| 71-screen-battle.jsx | 3108 | ❗ | ❗ | div |
| 71-screen-battle.jsx | 3126 | ✨ | ✨ | div |
| 71-screen-battle.jsx | 3151 | ⚡ | ⚡ | div |
| 71-screen-battle.jsx | 3162 | ⚡ | ⚡ | div |
| 71-screen-battle.jsx | 3164 | ❗ | ❗ | div |
| 71-screen-battle.jsx | 3708 | 🤖 | 🤖 | div |
| 71-screen-battle.jsx | 3711 | 🤖 | 🤖 | div |
| 71-screen-battle.jsx | 3711 | ♥ | ♥ | div |
| 71-screen-battle.jsx | 3834 | 💚 + | 💚 | button |
| 71-screen-battle.jsx | 3835 | ⚡ + | ⚡ | button |
| 71-screen-battle.jsx | 3836 | 💤 + | 💤 | button |
| 71-screen-battle.jsx | 3864 | ⚠ | ⚠ | button |
| 71-screen-battle.jsx | 3864 | ☠ | ☠ | button |
| 71-screen-battle.jsx | 3865 | ⚠ | ⚠ | button |
| 71-screen-battle.jsx | 3973 | ⚡ | ⚡ | button |
| 71-screen-battle.jsx | 4196 | 🔥 | 🔥 | button |
| 71-screen-battle.jsx | 4314 | 🔥 | 🔥 | div |
| 71-screen-battle.jsx | 4365 | 🎵 | 🎵 | button |
| 71-screen-battle.jsx | 4484 | ⚠ | ⚠ | div |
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
| 29-rhythm-screens.jsx | 472 | 🌌 背景 | 🌌 | button |
| 29-rhythm-screens.jsx | 486 | 🛣 道 | 🛣 | button |
| 29-rhythm-screens.jsx | 498 | 🎵 ノーツ | 🎵 | button |
| 29-rhythm-screens.jsx | 525 | ✨ 判定 | ✨ | button |
| 29-rhythm-screens.jsx | 539 | 🔥 コンボ | 🔥 | button |
| 29-rhythm-screens.jsx | 1413 | 🏆 | 🏆 | button |
| 29-rhythm-screens.jsx | 1481 | 🔒 | 🔒 | button |
| 29-rhythm-screens.jsx | 1481 | 🏆 | 🏆 | button |
| 29-rhythm-screens.jsx | 1536 | ♥ | ♥ | button |
| 29-rhythm-screens.jsx | 1538 | 🔰 | 🔰 | button |
| 29-rhythm-screens.jsx | 1540 | 🔒 | 🔒 | button |
| 29-rhythm-screens.jsx | 1542 | 🏆 | 🏆 | button |
| 29-rhythm-screens.jsx | 1571 | ♥ | ♥ | button |
| 29-rhythm-screens.jsx | 1658 | ♥ | ♥ | button |
| 29-rhythm-screens.jsx | 1717 | 🔒 | 🔒 | button |
| 29-rhythm-screens.jsx | 1824 | 🔍 大きく見る | 🔍 | button |
| 29-rhythm-screens.jsx | 1870 | 🎬 MVを見る | 🎬 | button |
| 29-rhythm-screens.jsx | 1879 | 🎧 曲を鑑賞する(ノーツが自動で叩かれます) | 🎧 | div |
| 29-rhythm-screens.jsx | 1890 | 🎧 通常鑑賞 | 🎧 | button |
| 29-rhythm-screens.jsx | 1893 | 🎬 MV鑑賞 | 🎬 | button |
| 29-rhythm-screens.jsx | 1896 | 🎧 この譜面を鑑賞する | 🎧 | button |
| 29-rhythm-screens.jsx | 1924 | ♥ | ♥ | button |
| 29-rhythm-screens.jsx | 2108 | 🔇 音を消す | 🔇 | button |
| 29-rhythm-screens.jsx | 2108 | 🔊 音ありで見る | 🔊 | button |
| 84-screen-card-battle.jsx | 954 | 📜 | 📜 | div |
| 84-screen-card-battle.jsx | 1225 | 🖐 自分で | 🖐 | button |
| 84-screen-card-battle.jsx | 1225 | 🤖 オート | 🤖 | button |
| 84-screen-card-battle.jsx | 1235 | 🖐自分で | 🖐 | button |
| 84-screen-card-battle.jsx | 1235 | 🤖オート | 🤖 | button |
| 84-screen-card-battle.jsx | 3140 | 🔀 ランダムにする(選べる曲全部から) | 🔀 | button |
| 84-screen-card-battle.jsx | 3169 | ⚔ | ⚔ | div |
| 84-screen-card-battle.jsx | 3238 | 🎫 セッション券で | 🎫 | button |
| 84-screen-card-battle.jsx | 4238 | ⚔️ | ⚔ | button |
| 84-screen-card-battle.jsx | 4245 | 🎮 | 🎮 | button |
| 84-screen-card-battle.jsx | 4252 | 🗂️ | 🗂 | button |
| 84-screen-card-battle.jsx | 4261 | 🏆 | 🏆 | button |
| 84-screen-card-battle.jsx | 4269 | 🎌 | 🎌 | button |
| 84-screen-card-battle.jsx | 4504 | 🃏済 | 🃏 | button |
| 84-screen-card-battle.jsx | 4505 | 🃏UP | 🃏 | button |
| 84-screen-card-battle.jsx | 4526 | 🔒 | 🔒 | button |
| 84-screen-card-battle.jsx | 4930 | ⚔️ 対戦 | ⚔ | icon+label |
| 84-screen-card-battle.jsx | 4931 | 🃏 デッキ編成 | 🃏 | icon+label |
| 84-screen-card-battle.jsx | 4932 | 🛒 マーケット | 🛒 | icon+label |
| 84-screen-card-battle.jsx | 4933 | 🏆 ランキング | 🏆 | icon+label |
| 84-screen-card-battle.jsx | 4938 | 📘 ルール | 📘 | icon+label |
| 84-screen-card-battle.jsx | 4939 | 📊 記録 | 📊 | icon+label |
| 84-screen-card-battle.jsx | 4940 | ⚙️ オプション | ⚙ | icon+label |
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
| 56-assistant-life-house-typed.jsx | 65 | 💗 仲良し度 | 💗 | icon+label |
| 56-assistant-life-house-typed.jsx | 65 | 🤝 友情 | 🤝 | icon+label |
| 56-assistant-life-house-typed.jsx | 70 | 🏡 家に戻る | 🏡 | label |
| 56-assistant-life-house-typed.jsx | 85 | 👀 見てみる — | 👀 | AluGo |
| 56-assistant-life-house-typed.jsx | 92 | 🏡 家に戻る | 🏡 | AluBtn |
| 56-assistant-life-house-typed.jsx | 191 | 💗 仲良し度 | 💗 | icon+label |
| 56-assistant-life-house-typed.jsx | 191 | 🤝 友情 | 🤝 | icon+label |
| 56-assistant-life-house-typed.jsx | 346 | 💗 仲良し度 | 💗 | icon+label |
| 56-assistant-life-house-typed.jsx | 346 | 🤝 友情 | 🤝 | icon+label |
| 56-assistant-life-house-typed.jsx | 350 | 🤝 友情に戻る | 🤝 | label |
| 56-assistant-life-house-typed.jsx | 447 | 💗 仲良し度 | 💗 | icon+label |
| 56-assistant-life-house-typed.jsx | 448 | 👀 修行を見る | 👀 | label |
| 56-assistant-life-house-typed.jsx | 448 | 🐾 マスモンに戻る | 🐾 | label |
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
| 56-assistant-life-map.jsx | 158 | ⚔ マスモンで対戦(β) | ⚔ | button |
| 56-assistant-life-map.jsx | 214 | 🔒 町の人 › | 🔒 | button |
| 56-assistant-life-map.jsx | 217 | 🎵 一緒に遊ぶ | 🎵 | button |
| 56-assistant-life-map.jsx | 218 | 🃏 対戦する | 🃏 | button |
| 56-assistant-life-map.jsx | 222 | 🎫 チケットを使う | 🎫 | button |
| 56-assistant-life-map.jsx | 225 | 🏡 部屋へ › | 🏡 | button |
| 56-assistant-life-map.jsx | 229 | 👀 修行を見る | 👀 | button |
| 56-assistant-life-map.jsx | 230 | 📣 応援する | 📣 | button |
| 56-assistant-life-map.jsx | 470 | 🃏 MFバトルカード | 🃏 | button |
| 56-assistant-life-map.jsx | 480 | 🏡 家へ | 🏡 | button |
| 56-assistant-life-map.jsx | 485 | 📃 一覧 ↓ | 📃 | button |
| 56-assistant-life-ux.jsx | 284 | 🎁 | 🎁 | button |
| 56-assistant-life-ux.jsx | 284 | 🤝💗 上がる | 🤝 💗 | button |
| 56-assistant-life-ux.jsx | 291 | 💗＋ | 💗 | button |
| 56-assistant-life-ux.jsx | 638 | 🤝 ふれあい1回 | 🤝 | button |
| 56-assistant-life-ux.jsx | 638 | 💗 | 💗 | button |
| 56-assistant-life-ux.jsx | 638 | 💗 今日の仲良し度はここまで | 💗 | button |
| 56-assistant-life-ux.jsx | 638 | ✨ 思い出アルバムに1枚 | ✨ | button |
| 56-assistant-life-ux.jsx | 638 | 🧺 おやつバスケットを1個もらいました！ | 🧺 | button |
| 56-assistant-life-ux.jsx | 640 | 🏡 家へ戻る | 🏡 | button |
| 56-assistant-life-ux.jsx | 667 | 🚶 | 🚶 | button |
| 56-assistant-life-ux.jsx | 667 | ❗ | ❗ | button |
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
| 58-screen-rhythm.jsx | 151 | ⚔ | ⚔ | button |
| 58-screen-rhythm.jsx | 318 | ⚔ 1周目から新しく始める | ⚔ | button |
| 58-screen-rhythm.jsx | 321 | ⚔ バトルへ戻って結果を見る | ⚔ | button |
| 58-screen-rhythm.jsx | 321 | ⚔ バトルへ戻る | ⚔ | button |
| 58-screen-rhythm.jsx | 347 | 🏆 | 🏆 | button |
| 58-screen-rhythm.jsx | 365 | 🏆 | 🏆 | button |
| 58-screen-rhythm.jsx | 572 | 🥁 叩いて練習する | 🥁 | button |
| 58-screen-rhythm.jsx | 576 | 📒 ノーツ図鑑 | 📒 | button |
| 58-screen-rhythm.jsx | 580 | 🎓 もう1度チュートリアルを見る | 🎓 | button |
| 58-screen-rhythm.jsx | 679 | 🎁 ギフトで受け取る | 🎁 | button |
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
| 56-assistant-life-ui.jsx | 74 | 🏡 家 | 🏡 | icon+label |
| 56-assistant-life-ui.jsx | 75 | 🗺 町 | 🗺 | icon+label |
| 56-assistant-life-ui.jsx | 76 | 🤝 友情 | 🤝 | icon+label |
| 56-assistant-life-ui.jsx | 77 | 🏠 フレンド | 🏠 | icon+label |
| 56-assistant-life-ui.jsx | 78 | 🐾 マスモン | 🐾 | icon+label |
| 56-assistant-life-ui.jsx | 273 | 💗 仲良し度 | 💗 | icon+label |
| 56-assistant-life-ui.jsx | 273 | 🤝 友情 | 🤝 | icon+label |
| 56-assistant-life-ui.jsx | 274 | 💬 | 💬 | label |
| 56-assistant-life-ui.jsx | 286 | 😊 元気 | 😊 | icon+label |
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
| 55-screen-breeder-market.jsx | 209 | 💎 ダイヤショップ | 💎 | icon+label |
| 55-screen-breeder-market.jsx | 210 | 🪙 ブリーダーP交換所 | 🪙 | icon+label |
| 55-screen-breeder-market.jsx | 211 | 🔄 アイテム交換所 | 🔄 | icon+label |
| 55-screen-breeder-market.jsx | 212 | 🎟️ ビートP交換所 | 🎟 | icon+label |
| 55-screen-breeder-market.jsx | 213 | 🃏 MFバトルカード | 🃏 | icon+label |
| 55-screen-breeder-market.jsx | 454 | 🎫 優待パスの手紙を読む | 🎫 | button |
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
| 56-monhero-success-r3-cup.jsx | 223 | 🏆 | 🏆 | div |
| 56-monhero-success-r3-cup.jsx | 295 | ⚔ 試合へ ▶ | ⚔ | button |
| 56-monhero-success-r3-cup.jsx | 300 | ⚔ 試合へ ▶ | ⚔ | button |
| 56-monsuc-aidx.jsx | 329 | 🔥 一撃入魂 | 🔥 | div |
| 56-monsuc-aidx.jsx | 343 | ✨ キラキラ声援! | ✨ | div |
| 56-monsuc-aidx.jsx | 346 | 🧿 | 🧿 | div |
| 56-monsuc-aidx.jsx | 346 | 📣 | 📣 | div |
| 56-monsuc-aidx.jsx | 378 | 🔀 あつ流アレンジ! | 🔀 | div |
| 56-screen-profile.jsx | 324 | 💬 | 💬 | button |
| 56-screen-profile.jsx | 346 | 💗 | 💗 | button |
| 56-screen-profile.jsx | 403 | 🖼️ | 🖼 | button |
| 56-screen-profile.jsx | 419 | 👗 | 👗 | button |
| 56-screen-profile.jsx | 527 | 🏡 助手ライフを開く ▸ | 🏡 | button |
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
| 56-monsuc-actfx.jsx | 86 | 💦 | 💦 | div |
| 56-monsuc-actfx.jsx | 163 | ✨ | ✨ | div |
| 56-monsuc-actfx.jsx | 170 | 👥 編成のおかげ | 👥 | div |
| 56-monsuc-actfx.jsx | 175 | ✨ 技を覚える | ✨ | div |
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
| 30-rhythm-play.jsx | 1069 | 👍 | 👍 | button |
| 30-rhythm-play.jsx | 1069 | 👎 | 👎 | button |
| 30-rhythm-play.jsx | 3896 | 👆 押したのに反応しないことがあった | 👆 | button |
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
| 56-monsuc-dex.jsx | 183 | 🔒 | 🔒 | button |
| 56-monsuc-dex.jsx | 202 | 🔒 | 🔒 | button |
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
| 19-difficulties-and-rules.jsx | 1275 | 🔥 極限チャレンジ | 🔥 | icon+label |
| 51-home-install-guide.jsx | 105 | 💾 データ引き継ぎを開く | 💾 | button |
| 56-assistant-life-masmon-grow.jsx | 414 | 📒 育成ノートを開く | 📒 | button |
| 56-assistant-life-roomedit.jsx | 330 | 🎀 | 🎀 | button |
| 56-assistant-life-success.jsx | 22 | 🌱 モンヒロサクセス(β) | 🌱 | label |
| 56-monhero-success-arena.jsx | 77 | 🤖 | 🤖 | button |
| 56-monhero-success-mm.jsx | 412 | ✏ | ✏ | button |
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
| 99-card-tournament.jsx | 574 | 🏆 | 🏆 | button |
