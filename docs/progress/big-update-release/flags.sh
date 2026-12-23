# 公開の印10個(9つ+monsucBoutNew)を入れる。扉の印はビルドが打つ
F=monster-hero/src/parts/17-release-changelog-login-missions.jsx
sed -i -E "s/^(const (BATTLE_FX_BOOST_PUBLIC_RELEASE|HOME_REFRESH_PUBLIC_RELEASE|RHYTHM_LIGHT_RELEASE|RHYTHM_SCENE_LIGHT_RELEASE|RHYTHM_HUD_LOOK_RELEASE) *= *)false/\1true/; s/^(  (monsucBeta4|monsucBoutNew): )false/\1true/" $F
sed -i -E "s/^(var DYE_V2_OPEN *= *)false/\1true/" monster-hero/data/ally-monsters.js
sed -i -E "s/^(const RHYTHM_(SINGULARITY|CLEAR_VIEW)_RELEASE *= *)false/\1true/" tools/mode/song-files/common.txt
# 公開したので、モンサクの検査の「公開の日まで切」の向きを替える(RELEASE-STEPS の4)
sed -i "s|ok(!/^\\\\s\*monsucBeta4:\\\\s\*true/m.test(all), '印 monsucBeta4 が入っている(公開の日まで切)')|ok(/^\\\\s*monsucBeta4:\\\\s*true/m.test(all), '印 monsucBeta4 が入っている(大型アップデートで公開した)')|" tools/success/monsuc-aid2-check.js
