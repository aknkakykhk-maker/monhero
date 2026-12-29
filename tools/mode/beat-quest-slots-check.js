// データ選びだけを単独でも確かめられるようにする。
process.argv[2] = 'データ選び';
require('./beat-quest-commit-check');
