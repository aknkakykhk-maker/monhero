// 音源(monster-hero/audio/*.mp3)を GitHub の main から Storage の公開バケット game-assets へ写す。Supabase Edge Function(Deno)。
// 中身は serve.js(Deno で動く部分)と core.js(検査から偽物で動かせる部分)。資料: docs/spec/ASSET_STORAGE.md
// 公開の設定: verify_jwt を外す(合言葉 x-cron-token を DB の asset_sync_token_ok で照らすため)
import { createClient } from "npm:@supabase/supabase-js@2";
import { start } from "./serve.js";

start({ createClient });
