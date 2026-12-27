cd $1; mkdir -p $3; xargs -a $2 -P 3 -I{} bash -c 'l=$(echo {}|tr / _); timeout 420 node {} > '$3'/$l.log 2>&1; echo "$? {}" >> '$3'/result'; echo NBFIN >> $3/result
