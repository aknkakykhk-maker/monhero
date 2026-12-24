-- 戻し方。上から順に強い。置いた音源は消さない(消すのは窓口が社長に聞いてから)
-- ① ゲームに「GitHub Pages へ戻って」と知らせる(次に音源を1つ読んだあとから)
update public.game_asset_state set on_air = false;
-- ② 置き場を閉じる。★これだけでは、すぐには止まらない: 控え(CDN)にある物は、閉じて2分たっても外から読めた(2026-12-24 本番で確認)。
--    止まるのは控えに無い物だけなので、必ず①と一緒に使う
-- update storage.buckets set public = false where id = 'game-assets';
-- 元へ: update public.game_asset_state set on_air = true;  update storage.buckets set public = true where id = 'game-assets';
