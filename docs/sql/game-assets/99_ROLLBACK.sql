-- 戻し方。上から順に強い。置いた音源は消さない(消すのは窓口が社長に聞いてから)
-- ① ゲームに「GitHub Pages へ戻って」と知らせる(次に音源を1つ読んだあとから)
update public.game_asset_state set on_air = false;
-- ② すぐ止める: 置き場を閉じる(ゲームは読めないので GitHub Pages から読む。控え(CDN)から返り続けないかは docs/spec/ASSET_STORAGE.md の段階1で確かめる)
-- update storage.buckets set public = false where id = 'game-assets';
-- 元へ: update public.game_asset_state set on_air = true;  update storage.buckets set public = true where id = 'game-assets';
