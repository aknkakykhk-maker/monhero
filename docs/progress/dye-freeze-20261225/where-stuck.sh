LOG=$1; for i in $(seq 75); do grep -q "答えない" $LOG && break; sleep 0.7; done; grep -q "答えない" $LOG || exit
kids(){ for c in $(pgrep -P $1); do echo $c; kids $c; done; }
for p in $(kids $(cat $LOG.pid)); do a=$(tr '\0' ' ' < /proc/$p/cmdline); case "$a" in *type=renderer*) [ $(awk '/VmRSS/{print $2}' /proc/$p/status) -gt 300000 ] || continue; n=renderer;; *type=gpu-process*) n=gpu;; *type=zygote*|*type=utility*) continue;; *) n=browser;; esac; echo "#### $n $p"; timeout 30 gdb -p $p -batch -ex "thread apply all bt 9" 2>/dev/null | grep -E "^Thread|^#" | cut -c1-230; done
