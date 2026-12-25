cd __S__/site; rm -f ../lay.log
for f in small ip land; do t=$(date +%s); timeout 1500 node tools/success/success-layout-$f-check.js > ../lay-$f.txt 2>&1; echo "$? $(( $(date +%s)-t ))s layout-$f" >> ../lay.log; done
t=$(date +%s); timeout 1500 node tools/success/success-layout-check.js > ../lay-base.txt 2>&1; echo "$? $(( $(date +%s)-t ))s layout" >> ../lay.log; echo END >> ../lay.log
