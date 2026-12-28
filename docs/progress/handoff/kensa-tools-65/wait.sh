# wait.sh <先端(40桁)>: 全部の台が終わるか、赤が出たら終わる(裏で回す。先端が替わったら止めて掛け直す)
D=$(dirname "$0")
while :; do r=$(bash $D/st.sh $1); case "$r" in *failure*|*cancelled*|*timed_out*) echo "赤 $r"; exit;; *in_progress*|*queued*|*pending*|*": "|*":") sleep 45;; *success*) echo "終わり $r"; exit;; *) sleep 45;; esac; done
