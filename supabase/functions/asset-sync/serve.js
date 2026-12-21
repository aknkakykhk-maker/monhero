// asset-sync の入口(Deno)。鍵は Edge Function の環境変数だけを使い、記録にも返事にも出さない。
// 受け取るのは合言葉(x-cron-token)と mode だけ。道筋・URL・中身は受け取らない
import { runSync, BUCKET, FOLDER } from "./core.js";

export function start({ createClient }) {
  const base = Deno.env.get("SUPABASE_URL") ?? "";
  const supabase = createClient(base, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", { auth: { persistSession: false } });
  const reply = (status, json) => new Response(JSON.stringify(json), { status, headers: { "Content-Type": "application/json" } });

  Deno.serve(async (req) => {
    if (req.method !== "POST") return reply(405, { ok: false, error: "method" });
    try {
      const token = req.headers.get("x-cron-token") ?? "";
      const auth = token ? await supabase.rpc("asset_sync_token_ok", { p_token: token }) : { data: false };
      if (auth.error) return reply(500, { ok: false, error: "token_check" });
      if (auth.data !== true) return reply(403, { ok: false, error: "forbidden" });
      const body = await req.json().catch(() => ({}));
      const bucket = supabase.storage.from(BUCKET);
      const result = await runSync({
        mode: body && body.mode,
        fetchImpl: fetch,
        publicBase: `${base}/storage/v1/object/public/${BUCKET}/${FOLDER}/`,
        list: async (offset, limit) => {
          const { data, error } = await bucket.list(FOLDER, { limit, offset, sortBy: { column: "name", order: "asc" } });
          if (error) throw new Error("list");
          return data.map((o) => ({ name: o.name, size: Number(o.metadata && o.metadata.size) }));
        },
        upload: async (file, bytes, replace) => {
          const { error } = await bucket.upload(`${FOLDER}/${file.name}`, bytes, { contentType: file.type, cacheControl: "31536000", upsert: replace });
          if (error) throw new Error("upload");
        },
      });
      console.log(JSON.stringify({ fn: "asset-sync", ...result.json }));
      return reply(result.status, result.json);
    } catch (e) {
      console.log(JSON.stringify({ fn: "asset-sync", error: String(e && e.message) }));
      return reply(500, { ok: false, error: "failed" });
    }
  });
}
