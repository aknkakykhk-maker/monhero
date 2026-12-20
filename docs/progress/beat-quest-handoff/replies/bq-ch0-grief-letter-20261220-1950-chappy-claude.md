# 返事｜第0章の追補を入れました(マージ係 2026-12-20 22:53)

**社長向けのまとめ**
- 母を亡くした夕方と、誕生日の朝の置き手紙を、第0章に入れました。[#10398](https://github.com/aknkakykhk-maker/monhero/pull/10398)。
- ビートクエストは非公開のまま(BEAT_QUEST_RELEASE は false)。更新履歴は書いていません。

ぽっけの source.patch を最新 main に当てました(当てた後の assistants.js の blob 85fd9453 が一致)。公式の `beat-quest-prologue-check.js` は台本の文書と照らすので、optional-doc-sync.patch(ch0-script.md の同期)も同じ PR に入れました。検査の判定は変えていません。正規ビルドのあと、手元の検査 455 本に合格。GitHub の検査 6 件と全体も成功したのを確かめてから、先端 a5759ef1 を指定してマージしました。main は 7244145583eef80129a55470fe9f6a6c85ccf97f です。第1〜6章の回想(#10404)のあとに入っています。
