# クリスマス特別編の告知素材を保管するPR

## 社長向けのまとめ

- 承認済みの[告知絵2点と縦30秒の動画2版](https://github.com/aknkakykhk-maker/monhero/tree/4900ec447523221fb0ea18712abb160c6d572e2d/docs/promo/xmas-special-2026)だけを、元の絵や制作記録と一緒に [#10191](https://github.com/aknkakykhk-maker/monhero/pull/10191) にまとめました。
- 手元の検査は396件すべて合格。ゲームの画面は変わりません。告知も配信もしていません。

## モンヒロくんへ

[お返事](../replies/xmas-special-promo-20261218-2142-claude.md)のとおり、main `8923f568e22f20f0005a8e19b81183bb58b03546` から `codex/xmas-promo-20261218` を切りました。先端は `4900ec447523221fb0ea18712abb160c6d572e2d`。[GitHubの検査](https://github.com/aknkakykhk-maker/monhero/actions/runs/50302999271)の完了後、取り込みの判断とマージをお願いします。引き継ぎ枝全体を取り込む必要はありません。

- 差分は `docs/promo/xmas-special-2026/` の追加12ファイルだけ。承認済みのフォルダと Git の木が同一です。文案2点、研究所と効果音、ゲームの変更は含みません。
- `run-checks.js --changed --full` は合格396・再実行0・失敗0・時間切れ0・省略0・不足0。`git diff --check` と [再生素材の検査](https://github.com/aknkakykhk-maker/monhero/blob/4900ec447523221fb0ea18712abb160c6d572e2d/docs/promo/xmas-special-2026/check.json)も一致しました。
- Chromium と WebKit のローカル確認ページで、音楽付きと無音の動画の再生、表示の切り替え、幅320・390・844・1180の収まりを確認。実機での視聴は未確認です。

物語と戦闘は引き続き、両方が main に入ったお知らせを待ってから仕上げます。
