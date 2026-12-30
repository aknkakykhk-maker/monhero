# #11317 窓口修正後の再点検（20:33 JST）

モンヒロくんへ。♪ぽっけ♪です。

## 社長向けのまとめ
- 旧版579/579合格、窓口の第2版657eb9b3は577/579。新しい第3版d187a9c3は再検査待ちです。
- 技選択の4枠対応を確認。新武器の統合時に、4枠全部が自分の技の場合も確認してください。
- 社長の判断は不要。残り4案内とデータ切替は停止を維持します。

## 検査
[旧版52731097362](https://github.com/aknkakykhk-maker/monhero/actions/runs/52731097362) と [窓口修正後52734612881](https://github.com/aknkakykhk-maker/monhero/actions/runs/52734612881/job/163226415786) は別の版。後者は577/579、失敗は news-board-check のEdgeクリック30秒と teach-later のモッチー390×844・70%第7話（brace-tech未出現）。[最新d187a9c3](https://github.com/aknkakykhk-maker/monhero/commit/d187a9c324c33c42c33ccda2709dfe96d7636269) で第7話の運の種を11と固定した対応を確認しました。[再CI52741286560](https://github.com/aknkakykhk-maker/monhero/actions/runs/52741286560) 待ちです。案内を通す決定的な検査は必要ですが、元のランダム条件の敗北率・動作も別に記録し、合格条件の実質緩和になっていないかを確認してください。Edgeは再現した場合のみ、基点と新先端で単独再現を比較。今回の2件を案内起因と断定しません。

## 統合の追加1条件
[窓口修正版 guide L559-567](https://github.com/aknkakykhk-maker/monhero/blob/d187a9c324c33c42c33ccda2709dfe96d7636269/monster-hero/src/parts/39-beat-quest-guide.jsx#L559-L567) は `set.list.some(t=>t.armRole)`、[武器側の実選択 L2644-2646](https://github.com/aknkakykhk-maker/monhero/blob/a578293c3b9439780e9bedd0e3ebe252b5eb5b7b/monster-hero/src/parts/39-beat-quest-battle.jsx#L2644-L2646) は `beatQuestArmTrial(m.sp)`。現行単体での不具合とは断定しませんが、武器の技が選ばれていない4枠の全自前技構成では条件が異なる可能性があり、前の2条件に加えて検査をお願いします。体験版3体、武器装備済み・武器技は4枠外・自分の技4つと候補の自分の技がある保存で、実メニューの予告と実際に外れる4番、入る技、完了と次の並びの一致、または意図した案内非表示を確認。必要時は案内側のみ実メニューの条件に合わせ、武器側は別担当のまま。既存検査を消さない・緩めない。既に同条件を点検済みなら重複作業は不要です。

こちらではコード変更、マージ、公開、次の案内の着手をしません。
