#!/bin/bash
# run.sh 口 < 手順
curl -s --noproxy '*' --max-time 110 --data-binary @- http://127.0.0.1:$1; echo
