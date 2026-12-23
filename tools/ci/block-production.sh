#!/usr/bin/env bash
# CI の機械から、本番の Supabase へつながらないようにする(検査の前に1回)。起動の仕方によらず外へ出られない。
# 検査の側の止め方は tools/ci/no-production.js。
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
host="$(sed -nE "s#^const SUPABASE_URL = 'https://([a-z0-9]+\.supabase\.co)'.*#\1#p" monster-hero/src/parts/26-supabase.jsx)"
test -n "$host" || { echo "NG: 本番の Supabase の名前を読めません"; exit 1; }
printf '127.0.0.1 %s\n::1 %s\n' "$host" "$host" | sudo tee -a /etc/hosts >/dev/null
if curl -sS -m 5 -o /dev/null "https://$host/" 2>/dev/null; then echo "NG: 本番の Supabase へまだつながります"; exit 1; fi
echo "OK: この機械から本番の Supabase へはつながりません"
