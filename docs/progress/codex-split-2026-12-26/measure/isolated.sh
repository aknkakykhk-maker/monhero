#!/bin/sh
set -eu
# サーバーとブラウザーを外部経路のない名前空間に入れる。
exec unshare -Urn sh -eu -c '
  ip link set lo up
  test -z "$(ip route)"
  test -z "$(ip -6 route show default)"
  unset HTTPS_PROXY HTTP_PROXY ALL_PROXY https_proxy http_proxy all_proxy
  exec "$@"
' sh "$@"
