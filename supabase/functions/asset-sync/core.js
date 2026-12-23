// 音源を写す中身。通信と置き場は外から渡す(検査 tools/boot/asset-storage-check.js が偽物で動かす)。
//
// ・取り込み元はこのリポジトリの main の monster-hero/ だけ(下の RAW)。呼ぶ人は mode しか選べない
// ・一覧(asset-manifest.json)だけは、公開先のゲーム(下の MANIFEST)から読む。ビルドで作る物で、git には入っていない(main から読むと 404)。
//   公開が main より遅れている間は、一覧と中身が合わない物を置かずに飛ばす。次に呼んだときに置く
//     check … 何も書かず、足りない物を数える。試しの1曲が外からどう読めるかも見る
//     trial … 試しの1曲(TRIAL)だけ写す
//     all   … 足りない物を写す。1回の呼び出しで BATCH_BYTES までで、残りの数を返す(何回か呼ぶ)
// ・置き場の名前は中身の印(sha256 の先頭12桁).mp3。一覧(asset-manifest.json)の印・大きさと中身が合った物だけ置く。
//   中身が変われば別の名前になるので、置いた物を書き換えない(大きさの違う壊れた物だけ置き直す)。古い物は消さず、数だけ返す
// 写してよい種類。絵・動画へ広げるときは、ここと置き場の allowed_mime_types とゲームの MH_ASSET_KINDS に足す
export const KINDS = [{ re: /^audio\/[^/\\]+\.mp3$/, ext: "mp3", type: "audio/mpeg" }];
export const BUCKET = "game-assets";
export const FOLDER = "v1";
export const RAW = "https://raw.githubusercontent.com/aknkakykhk-maker/monhero/main/monster-hero/";
export const MANIFEST = "https://aknkakykhk-maker.github.io/monhero/monster-hero/asset-manifest.json";
export const TRIAL = "audio/bgm-monster-hero-theme.mp3";
export const BATCH_BYTES = 30 * 1024 * 1024;
export const MAX_FILE = 30 * 1024 * 1024;
const TIME_LIMIT_MS = 100_000;
const MAX_FAILS = 5;
const PAGE = 1000;
const GAME_ORIGIN = "https://aknkakykhk-maker.github.io";

const hashKey = async (bytes) => {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes), 0, 6);
  return Array.from(d, (b) => b.toString(16).padStart(2, "0")).join("");
};

// 一覧から、写す種類の物だけを取り出す(形の合わない行は使わない)
export function assetFiles(manifest) {
  const byName = new Map();
  for (const [path, f] of Object.entries((manifest && manifest.files) || {})) {
    const kind = KINDS.find((k) => k.re.test(path));
    if (!kind || !f || !/^[0-9a-f]{12}$/.test(f.v)) continue;
    if (!Number.isInteger(f.size) || f.size <= 0 || f.size > MAX_FILE) continue;
    const name = `${f.v}.${kind.ext}`;
    byName.set(name, { path, name, type: kind.type, v: f.v, size: f.size });
  }
  return [...byName.values()];
}

async function listAll(list) {
  const have = new Map();
  for (let offset = 0; ; offset += PAGE) {
    const rows = await list(offset, PAGE);
    for (const r of rows) have.set(r.name, r.size);
    if (rows.length < PAGE) return have;
  }
}

// ゲームと同じ所(Origin)から読んだときの見え方。2回読み、近くの控え(CDN)に当たるかも見る
async function probe(fetchImpl, url, v) {
  const out = [];
  for (let i = 0; i < 2; i++) {
    const t = Date.now();
    const res = await fetchImpl(url, { headers: { Origin: GAME_ORIGIN } });
    const bytes = await res.arrayBuffer();
    out.push({ status: res.status, ms: Date.now() - t, size: bytes.byteLength, same: (await hashKey(bytes)) === v,
      cors: res.headers.get("access-control-allow-origin"), cache: res.headers.get("cache-control"),
      cdn: res.headers.get("cf-cache-status"), type: res.headers.get("content-type") });
  }
  return out;
}

export async function runSync({ mode, fetchImpl, list, upload, publicBase, now = Date.now }) {
  if (!["check", "trial", "all"].includes(mode)) return { status: 400, json: { ok: false, error: "bad_request" } };
  const started = now();
  const res = await fetchImpl(MANIFEST);
  if (!res.ok) return { status: 502, json: { ok: false, error: "manifest" } };
  const files = assetFiles(await res.json());
  if (!files.length) return { status: 502, json: { ok: false, error: "manifest" } };
  const have = await listAll(list);
  const missing = files.filter((f) => have.get(f.name) !== f.size);
  const names = new Set(files.map((f) => f.name));
  const base = { mode, total: files.length, totalBytes: files.reduce((s, f) => s + f.size, 0),
    old: [...have.keys()].filter((n) => !names.has(n)).length };
  if (mode === "check") {
    const trial = files.find((f) => f.path === TRIAL);
    const ready = trial && have.get(trial.name) === trial.size;
    return { status: 200, json: { ok: true, ...base, remaining: missing.length, remainingBytes: missing.reduce((s, f) => s + f.size, 0),
      trial: ready ? await probe(fetchImpl, `${publicBase}${trial.name}`, trial.v) : null } };
  }
  const todo = mode === "trial" ? missing.filter((f) => f.path === TRIAL) : missing;
  const failed = [];
  let added = 0, addedBytes = 0;
  for (const f of todo) {
    // 大きさは一覧で先に分かるので、上限を超える前に止める(1つ目は必ず進める)
    if (added && addedBytes + f.size > BATCH_BYTES) break;
    if (failed.length >= MAX_FAILS || now() - started > TIME_LIMIT_MS) break;
    try {
      const got = await fetchImpl(`${RAW}${encodeURI(f.path)}`);
      if (!got.ok) throw new Error("fetch");
      const bytes = await got.arrayBuffer();
      if (bytes.byteLength !== f.size || (await hashKey(bytes)) !== f.v) throw new Error("hash");
      await upload(f, bytes, have.has(f.name));
      added++; addedBytes += f.size;
    } catch (e) { failed.push({ path: f.path, reason: String(e && e.message) }); }
  }
  return { status: 200, json: { ok: failed.length === 0, ...base, added, addedBytes, failed, remaining: todo.length - added } };
}
