const ASSISTANT_LIFE_HOUSE_ORDER = Object.freeze(['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin']);
const ASSISTANT_LIFE_ROOM_LOOK = Object.freeze({
  mua: {
    wall: ['#fde4f0', '#f9c4dd'],
    furn: '🪞🎀🍰'
  },
  kiki: {
    wall: ['#ece7ff', '#d6ccfb'],
    furn: '🫖📚🗿'
  },
  momosuke: {
    wall: ['#ffe9d6', '#fdd0a8'],
    furn: '🎹🎧'
  },
  dra: {
    wall: ['#e3f8e6', '#bfe9c7'],
    furn: '🛏️🍪'
  },
  atsu: {
    wall: ['#ffe2e2', '#f8bcbc'],
    furn: '🥁🐉'
  },
  kyuko: {
    wall: ['#e0f2fe', '#b9e0f8'],
    furn: '📚🎼'
  },
  sorashido: {
    wall: ['#fff8d6', '#f6e59a'],
    furn: '🃏🧮'
  },
  erubin: {
    wall: ['#e8edf3', '#c9d3df'],
    furn: '⚔️🛡️'
  }
});
const assistantLifeWordsPlaces = () => typeof ASSISTANT_LIFE_WORDS !== 'undefined' && ASSISTANT_LIFE_WORDS.places || {};
const ASSISTANT_LIFE_PLACE_ICON = Object.freeze(Object.fromEntries(Object.entries(assistantLifeWordsPlaces()).map(([k, v]) => [k, v.icon])));
const ASSISTANT_LIFE_PLACE_SHOW = Object.freeze(Object.fromEntries(Object.entries(assistantLifeWordsPlaces()).map(([k, v]) => [k, v.show])));
const assistantLifePlaceShow = place => ASSISTANT_LIFE_PLACE_SHOW[place] || ASSISTANT_LIFE_PLACES[place] || '';
const ASSISTANT_LIFE_SPOT_FAC = Object.freeze({
  studio: 'rhythm',
  cardroom: 'card',
  ranch: 'management',
  market: 'market',
  temple: 'temple',
  battle: 'battle',
  home: 'life'
});
const assistantLifeFacilityOf = entry => entry && ASSISTANT_LIFE_SPOT_FAC[entry.place] || 'life';
const ASSISTANT_LIFE_TOD_LOOK = Object.freeze({
  morning: 'morning',
  day: 'noon',
  evening: 'evening',
  night: 'night'
});
const assistantLifeTimeLook = (now = Date.now()) => {
  try {
    const tod = typeof document !== 'undefined' && document.documentElement && document.documentElement.getAttribute('data-mh-tod');
    if (tod && ASSISTANT_LIFE_TOD_LOOK[tod]) return ASSISTANT_LIFE_TOD_LOOK[tod];
  } catch {}
  const h = new Date(Number(now) + 9 * 3600000).getUTCHours();
  return h >= 6 && h < 10 ? 'morning' : h >= 10 && h < 16 ? 'noon' : h >= 16 && h < 18 ? 'evening' : 'night';
};
const ASSISTANT_LIFE_VIEW = Object.freeze({
  morning: ['images/story-bg/monhero_plaza.jpg', 'images/story-bg/forest_morning.jpg'],
  noon: ['images/story-bg/monhero_plaza.jpg', 'images/story-bg/forest_deep.jpg'],
  evening: ['images/story-bg/monhero_plaza_evening.jpg', 'images/story-bg/forest_evening.jpg'],
  night: ['images/story-bg/monhero_night.jpg', 'images/story-bg/forest_night.jpg']
});
const ASSISTANT_LIFE_BGM_TRACK = 'kaze_ga_soyogu';
const ASSISTANT_LIFE_SLEEP_TALKS = Object.freeze([{
  id: 'life-sleep-mua-001',
  kind: 'life-sleep',
  who: 'mua',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'mua',
    e: 'happy',
    t: '…むにゃ…プリン、もう1個だけぇ…'
  }]
}, {
  id: 'life-sleep-mua-002',
  kind: 'life-sleep',
  who: 'mua',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'mua',
    e: 'happy',
    t: '…んふふ…このコーデ、まぢ優勝…'
  }]
}, {
  id: 'life-sleep-mua-003',
  kind: 'life-sleep',
  who: 'mua',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'mua',
    e: 'normal',
    t: '…あと5分…いや、あと5曲…'
  }]
}, {
  id: 'life-sleep-mua-004',
  kind: 'life-sleep',
  who: 'mua',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'mua',
    e: 'happy',
    t: '…モッチー…ふわふわ…ぢゃん…'
  }]
}, {
  id: 'life-sleep-mua-005',
  kind: 'life-sleep',
  who: 'mua',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'mua',
    e: 'normal',
    t: '…{name}…いっしょに、広場いこ…'
  }]
}, {
  id: 'life-sleep-mua-006',
  kind: 'life-sleep',
  who: 'mua',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'mua',
    e: 'excited',
    t: '…フルコン…きた…！ …すぅ…'
  }]
}, {
  id: 'life-sleep-kiki-001',
  kind: 'life-sleep',
  who: 'kiki',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'kiki',
    e: 'normal',
    t: '…すぅ…火力は…ぜんぶ攻撃に…'
  }]
}, {
  id: 'life-sleep-kiki-002',
  kind: 'life-sleep',
  who: 'kiki',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'kiki',
    e: 'happy',
    t: '…お茶が…はいりましたよ…むにゃ'
  }]
}, {
  id: 'life-sleep-kiki-003',
  kind: 'life-sleep',
  who: 'kiki',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'kiki',
    e: 'normal',
    t: '…ゴーレムさん…今日も、かたいでつね…'
  }]
}, {
  id: 'life-sleep-kiki-004',
  kind: 'life-sleep',
  who: 'kiki',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'kiki',
    e: 'happy',
    t: '…{name}…おはようございまつ…すぅ'
  }]
}, {
  id: 'life-sleep-kiki-005',
  kind: 'life-sleep',
  who: 'kiki',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'kiki',
    e: 'normal',
    t: '…しおりは…ここに…はさんで…'
  }]
}, {
  id: 'life-sleep-kiki-006',
  kind: 'life-sleep',
  who: 'kiki',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'kiki',
    e: 'happy',
    t: '…ちから…全開…でつ…'
  }]
}, {
  id: 'life-sleep-momosuke-001',
  kind: 'life-sleep',
  who: 'momosuke',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'momosuke',
    e: 'happy',
    t: '…むにゃ…もも、センター…♡'
  }]
}, {
  id: 'life-sleep-momosuke-002',
  kind: 'life-sleep',
  who: 'momosuke',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'momosuke',
    e: 'normal',
    t: '…HELL…もう1回…'
  }]
}, {
  id: 'life-sleep-momosuke-003',
  kind: 'life-sleep',
  who: 'momosuke',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'momosuke',
    e: 'happy',
    t: '…メタルナー…ぴかぴか…w'
  }]
}, {
  id: 'life-sleep-momosuke-004',
  kind: 'life-sleep',
  who: 'momosuke',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'momosuke',
    e: 'normal',
    t: '…アンコール…ありがと…すぅ'
  }]
}, {
  id: 'life-sleep-momosuke-005',
  kind: 'life-sleep',
  who: 'momosuke',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'momosuke',
    e: 'happy',
    t: '…{name}…見ててね…♡'
  }]
}, {
  id: 'life-sleep-momosuke-006',
  kind: 'life-sleep',
  who: 'momosuke',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'momosuke',
    e: 'normal',
    t: '…ミス…ゼロ…！！ …すぅ'
  }]
}, {
  id: 'life-sleep-dra-001',
  kind: 'life-sleep',
  who: 'dra',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'dra',
    e: 'happy',
    t: '…ぐぅ…グジラ…でっかいな…'
  }]
}, {
  id: 'life-sleep-dra-002',
  kind: 'life-sleep',
  who: 'dra',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'dra',
    e: 'normal',
    t: '…ふとんが…むにゃ…'
  }]
}, {
  id: 'life-sleep-dra-003',
  kind: 'life-sleep',
  who: 'dra',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'dra',
    e: 'happy',
    t: '…アルミ缶の…上に…すぅ'
  }]
}, {
  id: 'life-sleep-dra-004',
  kind: 'life-sleep',
  who: 'dra',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'dra',
    e: 'normal',
    t: '…おで…まだ…食べられるぞ…'
  }]
}, {
  id: 'life-sleep-dra-005',
  kind: 'life-sleep',
  who: 'dra',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'dra',
    e: 'happy',
    t: '…{name}…膝…だいじょうぶか…'
  }]
}, {
  id: 'life-sleep-dra-006',
  kind: 'life-sleep',
  who: 'dra',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'dra',
    e: 'normal',
    t: '…あと10時間…寝かせてくれ…'
  }]
}, {
  id: 'life-sleep-atsu-001',
  kind: 'life-sleep',
  who: 'atsu',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'atsu',
    e: 'normal',
    t: '…ドラゴン…もう1周…！'
  }]
}, {
  id: 'life-sleep-atsu-002',
  kind: 'life-sleep',
  who: 'atsu',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'atsu',
    e: 'happy',
    t: '…勝った…笑 …すぅ…'
  }]
}, {
  id: 'life-sleep-atsu-003',
  kind: 'life-sleep',
  who: 'atsu',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'atsu',
    e: 'normal',
    t: '…とりあえず…突っこむ…'
  }]
}, {
  id: 'life-sleep-atsu-004',
  kind: 'life-sleep',
  who: 'atsu',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'atsu',
    e: 'normal',
    t: '…てか…ノーカン…だろ…'
  }]
}, {
  id: 'life-sleep-atsu-005',
  kind: 'life-sleep',
  who: 'atsu',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'atsu',
    e: 'happy',
    t: '…{name}…ナイス…！'
  }]
}, {
  id: 'life-sleep-atsu-006',
  kind: 'life-sleep',
  who: 'atsu',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'atsu',
    e: 'normal',
    t: '…朝練…6時…！'
  }]
}, {
  id: 'life-sleep-kyuko-001',
  kind: 'life-sleep',
  who: 'kyuko',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'kyuko',
    e: 'normal',
    t: '…むにゃ…その本、あと1章だけぇ…'
  }]
}, {
  id: 'life-sleep-kyuko-002',
  kind: 'life-sleep',
  who: 'kyuko',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'kyuko',
    e: 'happy',
    t: '…ニャー…ふかふかぁ…'
  }]
}, {
  id: 'life-sleep-kyuko-003',
  kind: 'life-sleep',
  who: 'kyuko',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'kyuko',
    e: 'normal',
    t: '…ぐぬぬぬ…あと1枚…'
  }]
}, {
  id: 'life-sleep-kyuko-004',
  kind: 'life-sleep',
  who: 'kyuko',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'kyuko',
    e: 'happy',
    t: '…ほい…ありがとん…すぅ'
  }]
}, {
  id: 'life-sleep-kyuko-005',
  kind: 'life-sleep',
  who: 'kyuko',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'kyuko',
    e: 'normal',
    t: '…だいたい…97点…'
  }]
}, {
  id: 'life-sleep-kyuko-006',
  kind: 'life-sleep',
  who: 'kyuko',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'kyuko',
    e: 'happy',
    t: '…{name}…イルミネ、きれいだねぇ…'
  }]
}, {
  id: 'life-sleep-sorashido-001',
  kind: 'life-sleep',
  who: 'sorashido',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'sorashido',
    e: 'normal',
    t: '・・・表の・・・3行目・・・ずれてる・・・'
  }]
}, {
  id: 'life-sleep-sorashido-002',
  kind: 'life-sleep',
  who: 'sorashido',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'sorashido',
    e: 'happy',
    t: '・・・うぉぉぉ・・・新記録・・・むにゃ'
  }]
}, {
  id: 'life-sleep-sorashido-003',
  kind: 'life-sleep',
  who: 'sorashido',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'sorashido',
    e: 'normal',
    t: '・・・なんくるないさ・・・すぅ・・・'
  }]
}, {
  id: 'life-sleep-sorashido-004',
  kind: 'life-sleep',
  who: 'sorashido',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'sorashido',
    e: 'happy',
    t: '・・・確率・・・でーじ・・・高い・・・'
  }]
}, {
  id: 'life-sleep-sorashido-005',
  kind: 'life-sleep',
  who: 'sorashido',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'sorashido',
    e: 'normal',
    t: '・・・攻略本・・・完成・・・です・・・'
  }]
}, {
  id: 'life-sleep-sorashido-006',
  kind: 'life-sleep',
  who: 'sorashido',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'sorashido',
    e: 'happy',
    t: '・・・{name}・・・ちばりよー・・・'
  }]
}, {
  id: 'life-sleep-erubin-001',
  kind: 'life-sleep',
  who: 'erubin',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'erubin',
    e: 'normal',
    t: '…すぅ…デュラハン…いけ…'
  }]
}, {
  id: 'life-sleep-erubin-002',
  kind: 'life-sleep',
  who: 'erubin',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'erubin',
    e: 'happy',
    t: '…みんな…おやすみ…'
  }]
}, {
  id: 'life-sleep-erubin-003',
  kind: 'life-sleep',
  who: 'erubin',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'erubin',
    e: 'normal',
    t: '…もう1戦…いいね…'
  }]
}, {
  id: 'life-sleep-erubin-004',
  kind: 'life-sleep',
  who: 'erubin',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'erubin',
    e: 'happy',
    t: '…お茶…おいしいね…'
  }]
}, {
  id: 'life-sleep-erubin-005',
  kind: 'life-sleep',
  who: 'erubin',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'erubin',
    e: 'normal',
    t: '…ちがうよ…石油王じゃ…ないって…'
  }]
}, {
  id: 'life-sleep-erubin-006',
  kind: 'life-sleep',
  who: 'erubin',
  line: 'talk',
  lv: null,
  lines: [{
    who: 'erubin',
    e: 'happy',
    t: '…{name}…今日も、ありがとう…'
  }]
}, {
  id: 'life-sleep-mua-007',
  kind: 'life-sleep',
  who: 'mua',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'mua',
    e: 'surprise',
    t: 'ふぇっ！？ {name}！？ …あ、寝ぐせ見ないで〜！'
  }]
}, {
  id: 'life-sleep-mua-008',
  kind: 'life-sleep',
  who: 'mua',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'mua',
    e: 'troubled',
    t: '…ん…まだ朝？ あたし、朝ほんとに弱くて…ごめんね'
  }]
}, {
  id: 'life-sleep-mua-009',
  kind: 'life-sleep',
  who: 'mua',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'mua',
    e: 'troubled',
    t: 'んー…{name}…あと5分だけぇ…'
  }, {
    who: 'mua',
    e: 'happy',
    t: '…しょうがないなぁ、起きるぢゃん♪'
  }]
}, {
  id: 'life-sleep-mua-010',
  kind: 'life-sleep',
  who: 'mua',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'mua',
    e: 'angry',
    t: 'もう！ いい夢見てたのに〜！ …で、なに？ｗ'
  }]
}, {
  id: 'life-sleep-kiki-007',
  kind: 'life-sleep',
  who: 'kiki',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'kiki',
    e: 'surprise',
    t: '…まあ、{name}。私、うとうとしていましたか'
  }, {
    who: 'kiki',
    e: 'happy',
    t: 'お見苦しいところを。お茶でもいれまつね'
  }]
}, {
  id: 'life-sleep-kiki-008',
  kind: 'life-sleep',
  who: 'kiki',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'kiki',
    e: 'normal',
    t: '…はい、起きまつ。早寝なので、少しぼんやりしていまつ'
  }]
}, {
  id: 'life-sleep-kiki-009',
  kind: 'life-sleep',
  who: 'kiki',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'kiki',
    e: 'troubled',
    t: '…{name}…もう22時すぎでつよ…'
  }, {
    who: 'kiki',
    e: 'happy',
    t: '…でも、来てくれたのはうれしいでつ♪'
  }]
}, {
  id: 'life-sleep-kiki-010',
  kind: 'life-sleep',
  who: 'kiki',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'kiki',
    e: 'happy',
    t: '…ふふ、起こされてしまいました。少しだけ、お話ししまつか'
  }]
}, {
  id: 'life-sleep-momosuke-007',
  kind: 'life-sleep',
  who: 'momosuke',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'momosuke',
    e: 'surprise',
    t: 'わっ！！ な、なに！？ もも寝てないよ！！'
  }]
}, {
  id: 'life-sleep-momosuke-008',
  kind: 'life-sleep',
  who: 'momosuke',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'momosuke',
    e: 'troubled',
    t: '…ん…いま何時…？ 朝は、もも苦手なの…'
  }]
}, {
  id: 'life-sleep-momosuke-009',
  kind: 'life-sleep',
  who: 'momosuke',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'momosuke',
    e: 'angry',
    t: 'ちょっとー！！ 寝起きの顔見ないで！！'
  }, {
    who: 'momosuke',
    e: 'happy',
    t: '…まあ、{name}ならいっか♡'
  }]
}, {
  id: 'life-sleep-momosuke-010',
  kind: 'life-sleep',
  who: 'momosuke',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'momosuke',
    e: 'troubled',
    t: '…むにゃ…起こすなら、おやつ持ってきてw'
  }]
}, {
  id: 'life-sleep-dra-007',
  kind: 'life-sleep',
  who: 'dra',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'dra',
    e: 'surprise',
    t: '…ん、おお、{name}か。寝てたぞ'
  }]
}, {
  id: 'life-sleep-dra-008',
  kind: 'life-sleep',
  who: 'dra',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'dra',
    e: 'troubled',
    t: '…すまん、もうちょっとだけ寝かせてくれるか…'
  }]
}, {
  id: 'life-sleep-dra-009',
  kind: 'life-sleep',
  who: 'dra',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'dra',
    e: 'troubled',
    t: '…{name}…いま、いい夢だったんだがな…'
  }, {
    who: 'dra',
    e: 'happy',
    t: 'まあ、起こされたなら起きるか'
  }]
}, {
  id: 'life-sleep-dra-010',
  kind: 'life-sleep',
  who: 'dra',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'dra',
    e: 'normal',
    t: '…ぐぅ……はっ、起きてるぞ。目は閉じてるけどな'
  }]
}, {
  id: 'life-sleep-atsu-007',
  kind: 'life-sleep',
  who: 'atsu',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'atsu',
    e: 'surprise',
    t: '…ん！？ あ、{name}か！ 寝てた笑'
  }]
}, {
  id: 'life-sleep-atsu-008',
  kind: 'life-sleep',
  who: 'atsu',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'atsu',
    e: 'normal',
    t: '…おう…朝練の前に、もうちょい寝る…'
  }]
}, {
  id: 'life-sleep-atsu-009',
  kind: 'life-sleep',
  who: 'atsu',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'atsu',
    e: 'troubled',
    t: '…{name}かよ… 夜は寝かせろって笑'
  }, {
    who: 'atsu',
    e: 'happy',
    t: '…まあいいや、起きた！ なんだ？'
  }]
}, {
  id: 'life-sleep-atsu-010',
  kind: 'life-sleep',
  who: 'atsu',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'atsu',
    e: 'happy',
    t: '…ふぁ…起こしたなら、朝いっしょに走るぞ笑'
  }]
}, {
  id: 'life-sleep-kyuko-007',
  kind: 'life-sleep',
  who: 'kyuko',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'kyuko',
    e: 'surprise',
    t: '…ぇ、あ、{name}…？ 寝ぼけてたぁ'
  }]
}, {
  id: 'life-sleep-kyuko-008',
  kind: 'life-sleep',
  who: 'kyuko',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'kyuko',
    e: 'troubled',
    t: '…ん…朝はまだ、むりぃ…'
  }]
}, {
  id: 'life-sleep-kyuko-009',
  kind: 'life-sleep',
  who: 'kyuko',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'kyuko',
    e: 'troubled',
    t: '…{name}ぉ…いま、本の夢見てたのにぃ'
  }, {
    who: 'kyuko',
    e: 'happy',
    t: '…ま、いっか。ほい、起きたよ笑'
  }]
}, {
  id: 'life-sleep-kyuko-010',
  kind: 'life-sleep',
  who: 'kyuko',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'kyuko',
    e: 'normal',
    t: '…ぐぬぬぬ…起こされたぁ。ありがとん…なのかなぁ'
  }]
}, {
  id: 'life-sleep-sorashido-007',
  kind: 'life-sleep',
  who: 'sorashido',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'sorashido',
    e: 'surprise',
    t: '・・・はっ！？ {name}ですか・・・寝ぼけてました'
  }]
}, {
  id: 'life-sleep-sorashido-008',
  kind: 'life-sleep',
  who: 'sorashido',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'sorashido',
    e: 'troubled',
    t: '・・・まだ10時前ですよね・・・朝は弱いんです・・・'
  }]
}, {
  id: 'life-sleep-sorashido-009',
  kind: 'life-sleep',
  who: 'sorashido',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'sorashido',
    e: 'troubled',
    t: '・・・{name}・・・いま、表の夢の途中だったんですよ・・・'
  }, {
    who: 'sorashido',
    e: 'happy',
    t: '・・・まあいいです。起きたからには、計算しますねー'
  }]
}, {
  id: 'life-sleep-sorashido-010',
  kind: 'life-sleep',
  who: 'sorashido',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'sorashido',
    e: 'happy',
    t: '・・・ふぁ・・・{name}の声なら、目ざましより効きますね笑'
  }]
}, {
  id: 'life-sleep-erubin-007',
  kind: 'life-sleep',
  who: 'erubin',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'erubin',
    e: 'surprise',
    t: '…あ、{name}。ごめんね、寝てたみたい'
  }]
}, {
  id: 'life-sleep-erubin-008',
  kind: 'life-sleep',
  who: 'erubin',
  line: 'woken',
  lv: '1-4',
  lines: [{
    who: 'erubin',
    e: 'normal',
    t: '…ん…どうしたの？ 何かあった？'
  }]
}, {
  id: 'life-sleep-erubin-009',
  kind: 'life-sleep',
  who: 'erubin',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'erubin',
    e: 'troubled',
    t: '…{name}…もう23時すぎてるよ…'
  }, {
    who: 'erubin',
    e: 'happy',
    t: '…でも、顔見られてよかった。少しだけ話そっか'
  }]
}, {
  id: 'life-sleep-erubin-010',
  kind: 'life-sleep',
  who: 'erubin',
  line: 'woken',
  lv: '5-10',
  lines: [{
    who: 'erubin',
    e: 'happy',
    t: '…ふぁ…起こされちゃった笑 どうしたの？'
  }]
}]);
const assistantLifePickSleepTalk = (id, {
  wake = true,
  bondLv = 1,
  place = 'home'
} = {}) => {
  const all = (typeof ASSISTANT_LIFE_SLEEP_TALKS !== 'undefined' ? ASSISTANT_LIFE_SLEEP_TALKS : []).filter(t => t.who === id);
  const band = bondLv >= 5 ? '5-10' : '1-4';
  const talk = all.filter(t => t.line === 'talk'),
    woken = all.filter(t => t.line === 'woken' && (!t.lv || t.lv === band));
  const list = wake && woken.length && Math.random() < 0.4 ? woken : talk.length ? talk : woken;
  if (!list.length) return null;
  const t = list[Math.floor(Math.random() * list.length)];
  return {
    ...t,
    pair: [id],
    lv: 1,
    scene: 'any',
    lifePlace: place,
    lifeDoing: 'sleep'
  };
};
const assistantLifeOnlyPresent = (talk, ids) => {
  if (!talk || !Array.isArray(talk.lines)) return talk;
  const pair = Array.isArray(talk.pair) && talk.pair.some(x => !ids.includes(x)) ? talk.pair.filter(x => ids.includes(x)) : talk.pair;
  const narrowed = pair !== talk.pair ? {
    ...talk,
    pair: pair.length ? pair : [...ids]
  } : talk;
  if (talk.lines.every(l => ids.includes(l.who))) return narrowed;
  const lines = talk.lines.filter(l => ids.includes(l.who));
  return lines.length ? {
    ...narrowed,
    lines
  } : null;
};
const assistantLifeWhereOf = (life, id) => {
  if (!life) return null;
  const g = (life.groups || []).find(x => x.ids.includes(id));
  if (g) return {
    id,
    place: g.place,
    doing: g.doing,
    with: g.ids.filter(x => x !== id),
    group: g,
    reason: null
  };
  const s = (life.solo || {})[id];
  if (s) return {
    id,
    place: s.place,
    doing: s.doing,
    with: [],
    group: null,
    reason: s.reason || null
  };
  return null;
};
const assistantLifeCurrent = () => {
  if (!assistantLifeEnabled() || typeof ASSISTANT_LIFE_STORE === 'undefined') return null;
  const life = ASSISTANT_LIFE_STORE.state.life;
  return life && life.abs === assistantLifeSlotAt().abs ? life : null;
};
const assistantLifeAtBeat = id => {
  const w = assistantLifeWhereOf(assistantLifeCurrent(), id);
  return !!(w && w.doing === 'practice');
};
const assistantLifeAsleep = id => {
  try {
    const w = assistantLifeWhereOf(assistantLifeCurrent(), id);
    return !!(w && w.doing === 'sleep');
  } catch (_) {
    return false;
  }
};
const assistantLifeBeatIds = () => ASSISTANT_LIFE_HOUSE_ORDER.filter(assistantLifeAtBeat);
const assistantLifeAtCard = id => {
  try {
    const w = assistantLifeWhereOf(assistantLifeCurrent(), id);
    return !!(w && w.doing === 'cards' && w.place === 'cardroom');
  } catch (_) {
    return false;
  }
};
const assistantLifeAtBattle = id => {
  try {
    const w = assistantLifeWhereOf(assistantLifeCurrent(), id);
    return !!(w && w.doing === 'battle' && w.place === 'battle');
  } catch (_) {
    return false;
  }
};
const assistantLifeBattleIds = () => ASSISTANT_LIFE_HOUSE_ORDER.filter(assistantLifeAtBattle);
const assistantLifeCardIds = () => ASSISTANT_LIFE_HOUSE_ORDER.filter(assistantLifeAtCard);
const assistantLifeHostOf = ids => ids.find(id => ASSISTANT_LIFE_PREFS[id] && ASSISTANT_LIFE_PREFS[id].fav === 'home') || [...ids].sort((a, b) => ASSISTANT_LIFE_HOUSE_ORDER.indexOf(a) - ASSISTANT_LIFE_HOUSE_ORDER.indexOf(b))[0];
const ASSISTANT_LIFE_DIARY_KEY = 'mh_assistant_life_diary_v1';
const ASSISTANT_LIFE_DIARY_MAX = 40;
const normalizeAssistantLifeDiary = v => {
  const raw = v && typeof v === 'object' ? v : {};
  const items = Array.isArray(raw.items) ? raw.items.filter(x => x && typeof x.text === 'string').map(x => ({
    t: typeof x.t === 'string' ? x.t : '',
    text: x.text.slice(0, 80),
    ids: Array.isArray(x.ids) ? x.ids.filter(i => typeof i === 'string') : [],
    kind: typeof x.kind === 'string' ? x.kind : 'note',
    ...(typeof x.tid === 'string' && x.tid ? {
      tid: x.tid.slice(0, 80)
    } : {}),
    ...(typeof x.how === 'string' && x.how ? {
      how: x.how.slice(0, 20)
    } : {})
  })) : [];
  return {
    day: typeof raw.day === 'string' ? raw.day : null,
    items: items.slice(-ASSISTANT_LIFE_DIARY_MAX),
    slots: Array.isArray(raw.slots) ? raw.slots.filter(Number.isFinite).slice(-6) : []
  };
};
const ASSISTANT_LIFE_DIARY = {
  state: normalizeAssistantLifeDiary(null),
  loaded: false,
  loading: null,
  listeners: new Set(),
  emit() {
    for (const fn of this.listeners) {
      try {
        fn(this.state);
      } catch {}
    }
  },
  load() {
    if (this.loaded) return Promise.resolve(this.state);
    if (!this.loading) this.loading = (async () => {
      try {
        this.state = normalizeAssistantLifeDiary(await storeGet(ASSISTANT_LIFE_DIARY_KEY, null, false));
      } catch {}
      this.loaded = true;
      this.emit();
      return this.state;
    })();
    return this.loading;
  }
};
const assistantLifeClock = (now = Date.now()) => {
  const d = new Date(Number(now) + 9 * 3600000);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};
const assistantLifeDiaryAdd = async (text, ids = [], {
  kind = 'note',
  now = Date.now(),
  slotAbs = null,
  tid = null,
  how = null
} = {}) => {
  if (!assistantLifeEnabled() || !text) return;
  await ASSISTANT_LIFE_DIARY.load();
  const day = assistantLifeDayKey(now);
  const cur = ASSISTANT_LIFE_DIARY.state.day === day ? ASSISTANT_LIFE_DIARY.state : {
    day,
    items: [],
    slots: []
  };
  if (slotAbs != null && cur.slots.includes(slotAbs)) return;
  const items = [...cur.items, {
    t: assistantLifeClock(now),
    text: String(text).slice(0, 80),
    ids,
    kind,
    ...(typeof tid === 'string' && tid ? {
      tid
    } : {}),
    ...(typeof how === 'string' && how ? {
      how
    } : {})
  }].slice(-ASSISTANT_LIFE_DIARY_MAX);
  ASSISTANT_LIFE_DIARY.state = {
    day,
    items,
    slots: slotAbs != null ? [...cur.slots, slotAbs].slice(-6) : cur.slots
  };
  ASSISTANT_LIFE_DIARY.emit();
  try {
    storeSet(ASSISTANT_LIFE_DIARY_KEY, ASSISTANT_LIFE_DIARY.state, false);
  } catch {}
};
const assistantLifeName = id => typeof assistantById === 'function' && assistantById(id) ? assistantById(id).name : id;
const assistantLifeGroupNames = (ids, max = 4) => {
  const list = [...ids].sort((a, b) => ASSISTANT_LIFE_HOUSE_ORDER.indexOf(a) - ASSISTANT_LIFE_HOUSE_ORDER.indexOf(b)).map(assistantLifeName);
  return list.length > max ? `${list.slice(0, max - 1).join('・')} ほか${list.length - max + 1}人` : list.join('・');
};
const assistantLifeTodLabel = (now = Date.now()) => {
  try {
    if (typeof assistantLifeSlotAt === 'function') {
      const l = assistantLifeSlotAt(now).label;
      if (l) return l;
    }
  } catch (_) {}
  try {
    if (typeof timeOfDayLabelAt === 'function') return timeOfDayLabelAt(now);
  } catch (_) {}
  return typeof assistantLifeTimeNameOf === 'function' ? assistantLifeTimeNameOf(new Date(Number(now) + 9 * 3600000).getUTCHours()) : '';
};
const assistantLifeDiaryOnSlot = (life, slot, now = Date.now()) => {
  const gs = (life.groups || []).slice(0, 3);
  if (!gs.length) return;
  const text = gs.map(g => `${g.ids.map(assistantLifeName).join('・')} ${assistantLifePlaceShow(g.place)}で${ASSISTANT_LIFE_DOINGS[g.doing].label}`).join(' / ');
  void assistantLifeDiaryAdd(`${assistantLifeTodLabel(now)}: ${text}`, gs.flatMap(g => g.ids), {
    kind: 'slot',
    now,
    slotAbs: slot.abs
  });
};
const ASSISTANT_LIFE_LINKS = {
  beatInvite: null,
  cardInvite: null,
  chatWith: null,
  chatFollowLine: null,
  goPlace: null,
  masmonTrainBoost: null,
  marketPerkToday: null
};
const assistantLifeHouseCardIds = () => {
  try {
    const v = typeof assistantLifeCardIds === 'function' ? assistantLifeCardIds() : [];
    return Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
  } catch {
    return [];
  }
};
const assistantLifeCardSpent = id => {
  try {
    return typeof cardLifeRewardSpent === 'function' ? cardLifeRewardSpent(id) : null;
  } catch {
    return null;
  }
};
const assistantLifeOnWoken = ev => {
  if (!ev || !ev.assistantId || !ASSISTANT_LIFE_PREFS[ev.assistantId]) return;
  if (!ev.came) return;
  assistantLifeRhythmPlay(ev.assistantId, ev.at || Date.now());
  void assistantLifeDiaryAdd(`${assistantLifeName(ev.assistantId)} 起こされてモンヒロビートへ`, [ev.assistantId], {
    kind: 'woken'
  });
};
const assistantLifeOnCardMatch = ev => {
  if (!ev || !ev.assistantId || !ASSISTANT_LIFE_PREFS[ev.assistantId]) return;
  assistantLifeRhythmPlay(ev.assistantId, ev.at || Date.now());
  void assistantLifeDiaryAdd(`${assistantLifeName(ev.assistantId)}とMFバトルカードで対戦して${ev.won ? '勝った' : '負けた'}`, [ev.assistantId], {
    kind: 'card',
    now: ev.at || Date.now()
  });
};
const assistantLifeOnSessionLive = ev => {
  if (!ev || !ev.assistantId) return;
  const ids = [ev.assistantId, ...(ev.partnerIds || []).filter(x => x !== ev.assistantId)];
  const who = ids.map(assistantLifeName).join('・');
  for (const id of ids) assistantLifeRhythmPlay(id, ev.at || Date.now());
  void assistantLifeDiaryAdd(`${who} セッション${ev.duo ? '(デュオ)' : ''}${ev.levelUp && ev.level ? ` → 🎵Lv${ev.level}` : ''}`, ids, {
    kind: 'session'
  });
};
const useAssistantLifeDiary = () => {
  const [st, setSt] = React.useState(ASSISTANT_LIFE_DIARY.state);
  React.useEffect(() => {
    ASSISTANT_LIFE_DIARY.listeners.add(setSt);
    ASSISTANT_LIFE_DIARY.load().then(setSt).catch(() => {});
    return () => {
      ASSISTANT_LIFE_DIARY.listeners.delete(setSt);
    };
  }, []);
  return st.day === assistantLifeDayKey() ? st : {
    ...st,
    items: []
  };
};
const assistantLifeSessionInfo = id => {
  try {
    if (typeof RHYTHM_ASSIST_SESSION_STORE === 'undefined' || typeof rhythmAssistSessionLevel !== 'function') return null;
    const st = RHYTHM_ASSIST_SESSION_STORE.get();
    const lv = rhythmAssistSessionLevel(st, id);
    const mon = typeof rhythmAssistSessionMon === 'function' ? rhythmAssistSessionMon(st, id) : null;
    return {
      level: lv,
      lives: mon && Number.isFinite(mon.lives) ? mon.lives : 0
    };
  } catch {
    return null;
  }
};
const ASSISTANT_LIFE_INTRO_KEY = 'mh_assistant_life_intro_v1';
const ASSISTANT_LIFE_HOUSE_CSS = `
.mhl-root{position:fixed;inset:0;display:flex;justify-content:center;background:#05030f}
.mhl-page{position:relative;display:flex;flex-direction:column;width:100%;height:100%;overflow:hidden;color:#fff}
.mhl-sky{position:absolute;inset:0}
.mhl-sky.t-noon{background:linear-gradient(#7cc4f5,#cdeafe 60%,#e6f6d8)}.mhl-sky.t-morning{background:linear-gradient(#f9c6c9,#fde7c8 55%,#e8f3dc)}
.mhl-sky.t-evening{background:linear-gradient(#5b2a6e,#e8775a 50%,#f6c98b)}.mhl-sky.t-night{background:linear-gradient(#070b24,#1b2452 60%,#22305e)}
.mhl-wood{position:absolute;left:0;right:0;bottom:0;height:52%;background-size:cover;background-position:center bottom;opacity:.75}
.mhl-hdr{position:relative;z-index:5;padding:8px 12px 6px;background:linear-gradient(180deg,#140b2ef2,#140b2ecc 75%,#140b2e00)}
.mhl-en{font-size:9px;letter-spacing:.18em;font-weight:900;color:#f9a8d4}
.mhl-ti{font-size:22px;font-weight:900;line-height:1.05;background:linear-gradient(90deg,#fff,#fbcfe8 60%,#fde68a);-webkit-background-clip:text;background-clip:text;color:transparent}
.mhl-quick{display:flex;align-items:center;gap:5px;border-radius:999px;padding:3px 4px 3px 9px;border:1px solid #fbbf2488;background:rgba(15,23,42,.78);font-size:10.5px;font-weight:900;color:#fde68a}.mhl-quick b{color:#fff}.mhl-quick button{min-height:26px;border-radius:999px;padding:0 9px;background:#334155;color:#e2e8f0;font-size:10.5px;font-weight:900;border:1px solid #64748b}.mhl-quick.is-start{padding:3px 10px;min-height:30px;background:linear-gradient(90deg,#f59e0b,#ea580c);color:#fff;border-color:#fde68a}
.mhl-clock{border-radius:12px;padding:3px 8px;border:1px solid #ffffff33;background:rgba(15,23,42,.72);text-align:right}
.mhl-chip{display:inline-flex;align-items:center;gap:3px;background:linear-gradient(90deg,#be185d,#f59e0b);padding:1px 8px;border-radius:999px;font-size:10px;font-weight:900;white-space:nowrap}
.mhl-bar{flex:1;height:7px;border-radius:9px;background:#ffffff1f;overflow:hidden}.mhl-bar>i{display:block;height:100%;background:linear-gradient(90deg,#f472b6,#fbbf24)}
.mhl-body{position:relative;z-index:2;flex:1;min-height:0;overflow-y:auto;overflow-x:hidden}
.mhl-house{position:relative;margin:0 auto}
.mhl-roof{position:absolute;left:-8px;right:-8px;top:0;clip-path:polygon(50% 0,100% 100%,0 100%);background:repeating-linear-gradient(0deg,#7a2e1e 0 7px,#5e2216 7px 9px);box-shadow:inset 0 -6px 0 #3b140c}
.mhl-chim{position:absolute;width:20px;background:#6b4a3a;border:2px solid #3b2a20}
.mhl-attic{position:absolute;left:50%;transform:translateX(-50%);width:40px;height:40px;border-radius:50%;border:4px solid #e8c37a;background:#1e293b;display:grid;place-items:center;font-size:14px}
.mhl-hname{position:absolute;z-index:3;left:50%;transform:translateX(-50%);font-size:11px;font-weight:900;padding:1px 10px;border-radius:8px;background:linear-gradient(#5b3a1e,#3b2412);border:1.5px solid #e8c37a;color:#fff3d6;white-space:nowrap}
.mhl-frame{position:absolute;left:0;right:0;background:#6b4423;border-radius:4px;box-shadow:0 10px 24px #0008}
.mhl-room{position:absolute;overflow:hidden;border-radius:3px;padding:0;border:0;text-align:left;cursor:pointer}
.mhl-room:active{filter:brightness(1.12)}
.mhl-room .w{position:absolute;inset:0}
.mhl-room .fl{position:absolute;left:0;right:0;bottom:0;height:13px;background:repeating-linear-gradient(90deg,#b07a4a 0 22px,#9a6a3e 22px 24px)}
.mhl-room .win{position:absolute;right:6px;top:6px;width:27%;height:36%;border:3px solid #f5e6c8;border-radius:3px;overflow:hidden;background:#000}
.mhl-room .win img{width:100%;height:100%;object-fit:cover}
.mhl-room .win:before,.mhl-room .win:after{content:"";position:absolute;top:0;bottom:0;width:22%;background:linear-gradient(90deg,#f9a8d4cc,#f472b688);z-index:1}
.mhl-room .win:before{left:0}.mhl-room .win:after{right:0;transform:scaleX(-1)}
.mhl-room .pl{position:absolute;left:5px;top:5px;z-index:9;font-size:10px;font-weight:900;padding:0 6px;border-radius:6px;background:#fffbeb;color:#422006;border:1px solid #d6b37a}
.mhl-room .lv{position:absolute;left:5px;top:22px;z-index:3;font-size:9px;font-weight:900;padding:0 4px;border-radius:5px;background:#312e81;color:#fde68a;border:1px solid #fde68a88}
.mhl-room .fu{position:absolute;left:5px;bottom:9px;z-index:2;font-size:19px;letter-spacing:1px}
.mhl-room .pp{position:absolute;bottom:9px;right:10%;z-index:4;display:flex}
.mhl-room .pp>span{border-radius:50%;box-shadow:0 2px 6px #0008}.mhl-room .pp>span+span{margin-left:-10px}
.mhl-room .pp .lonely{box-shadow:0 0 0 2.5px #fbbf24,0 0 10px #fbbf24}.mhl-room .pp .after{box-shadow:0 0 0 2.5px #7dd3fc}
.mhl-room .bb{position:absolute;right:4px;z-index:5;max-width:88%;overflow:hidden;white-space:normal;line-height:1.2;text-align:center;font-size:9.5px;font-weight:900;background:#fff;color:#1e293b;border-radius:9px;padding:1px 6px;box-shadow:0 2px 5px #0007}
.mhl-room .off{position:absolute;inset:0;z-index:3;background:rgba(6,9,24,.5)}
.mhl-room .lamp{position:absolute;inset:0;z-index:3;background:radial-gradient(circle at 60% 40%,rgba(255,214,140,.45),transparent 70%);mix-blend-mode:screen;pointer-events:none}
.mhl-room .tag{position:absolute;left:3px;right:3px;top:2px;z-index:6;text-align:left;padding:0 5px 1px;border-radius:6px;background:linear-gradient(#fef3c7,#fde68a);color:#422006;border:1.5px solid #b45309;box-shadow:0 2px 4px #0008}
.mhl-room .tag small{display:block;height:19px;font-size:8.5px;line-height:19px;font-weight:800;color:#7c2d12;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mhl-room .tag b{display:block;font-size:10px;line-height:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mhl-room .tag i{display:none;font-style:normal}
.mhl-room[data-assistant-life-room-tag="1"] .pl{z-index:7}.mhl-room[data-assistant-life-room-tag="1"] .lv{top:38px}
[data-assistant-life-land="1"] .mhl-room .tag{top:22px;padding:0 4px}[data-assistant-life-land="1"] .mhl-room .tag b{font-size:9px;line-height:11px}[data-assistant-life-land="1"] .mhl-room .tag small{display:none}[data-assistant-life-land="1"] .mhl-room .tag i{display:inline}[data-assistant-life-land="1"] .mhl-room .tag[data-assistant-life-room-tag-mark="1"] small{display:block;margin-left:0!important;height:11px;font-size:9px;line-height:11px}[data-assistant-life-land="1"] .mhl-room .tag[data-assistant-life-room-tag-mark="1"] b{display:none}
[data-assistant-life-land="1"] .mhl-room[data-assistant-life-room-tag="1"] .lv{left:auto;right:3px;top:5px}
.mhl-room[data-assistant-life-room-v2="1"] .tag{background:linear-gradient(#e2e8f0e6,#cbd5e1e6);color:#1e293b;border:1.5px solid #64748b;box-shadow:0 1px 3px #0006}
.mhl-room[data-assistant-life-room-v2="1"] .tag small{font-size:10.5px;color:#334155}.mhl-room[data-assistant-life-room-v2="1"] .tag b{font-size:10.5px;line-height:13px}
[data-assistant-life-land="1"] .mhl-room[data-assistant-life-room-v2="1"] .tag b{font-size:10.5px;line-height:13px}[data-assistant-life-land="1"] .mhl-room[data-assistant-life-room-v2="1"] .tag[data-assistant-life-room-tag-mark="1"] small{font-size:10.5px;height:13px;line-height:13px}
.mhl-room .meet{position:absolute;top:5px;z-index:7;font-size:10.5px;line-height:15px;font-weight:900;padding:0 6px;border-radius:8px;background:#16a34a;color:#fff;border:1px solid #bbf7d0;box-shadow:0 0 8px #4ade80aa;white-space:nowrap}
.mhl-room .meet.zz{background:#4338ca;border-color:#c7d2fe;box-shadow:none}
.mhl-room[data-assistant-life-room-v2="1"][data-assistant-life-room-in=""] .w,.mhl-room[data-assistant-life-room-v2="1"][data-assistant-life-room-in=""] .fu{filter:saturate(.55)}
.mhl-room[data-assistant-life-room-v2="1"]:not([data-assistant-life-room-in=""]){box-shadow:0 0 0 2px #86efac,0 0 10px #4ade8088;z-index:1}
.mhl-room .lock{position:absolute;inset:0;z-index:6;display:grid;place-items:center;background:rgba(15,23,42,.78);font-size:11px;font-weight:900;color:#cbd5e1}
.mhl-liv{position:absolute;overflow:hidden;border-radius:3px;background:linear-gradient(#f3e3c4,#e7cfa2)}
.mhl-board{position:absolute;left:8px;top:6px;bottom:6px;border-radius:5px;background:#c08a52;border:3px solid #7c4a22;padding:3px 6px;overflow:hidden;display:flex;flex-direction:column;flex-wrap:wrap;align-content:flex-start;justify-content:flex-start;column-gap:24px}
.mhl-board>*{width:100%;flex:none}
[data-assistant-life-land="1"] .mhl-board{top:3px;bottom:3px;padding:2px 6px}
.mhl-board-more{margin-left:auto;flex:none;border-radius:999px;background:#fffbeb;color:#7c4a22;font-size:8.5px;font-weight:900;line-height:1;padding:2px 5px;white-space:nowrap}
.mhl-board b{display:block;font-size:9.5px;color:#fff}.mhl-board p{font-size:9px;font-weight:800;line-height:1.25;color:#1e293b;background:#fffbeb;border-radius:3px;padding:1px 4px;margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mhl-door{position:absolute;bottom:0;width:38px;border-radius:18px 18px 0 0;background:linear-gradient(#8b5a2b,#6b4423);border:2px solid #3b2412}
.mhl-find{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:900;padding:6px 10px;border-radius:999px;background:linear-gradient(135deg,#7c3aed,#db2777);border:1.5px solid #fff9;box-shadow:0 4px 12px #0009}
.mhl-tile{position:relative;display:block;min-height:58px;border-radius:12px;padding:6px 6px 4px;text-align:left;clip-path:polygon(0 0,88% 0,100% 20%,100% 100%,0 100%);overflow:hidden;box-shadow:inset 0 -4px 0 #0003;color:#fff}
.mhl-tile:active{transform:scale(.97)}@media (prefers-reduced-motion:no-preference){.mhl-glow{animation:mhl-glow 1.3s ease-in-out infinite}}@keyframes mhl-glow{0%,100%{filter:brightness(1);transform:scale(1)}50%{filter:brightness(1.7) saturate(1.3);transform:scale(1.05)}}.mhl-tile:disabled{opacity:.55}
.mhl-tile i{font-style:normal;font-size:17px;display:block;line-height:1}.mhl-tile b{display:block;font-size:12px;font-weight:900;margin-top:2px;text-shadow:0 1px 2px #0007;white-space:nowrap}
.mhl-tile small{display:block;font-size:9px;font-weight:800;line-height:1.2;white-space:normal}.mhl-tile b>span,.mhl-tile small>span{white-space:nowrap}
.mhl-tile.mhl-main{flex:1.8 1 0%;min-height:66px}.mhl-tile.mhl-main i{font-size:22px}.mhl-tile.mhl-main b{font-size:17px}.mhl-tile.mhl-main small{font-size:11px}
.mhl-tile em{position:absolute;right:6px;top:4px;font-style:normal;font-size:9px;font-weight:900;background:#0f172acc;border-radius:999px;padding:0 5px}
.mhl-watch{background:linear-gradient(135deg,#fb7185,#f59e0b)}.mhl-call{background:linear-gradient(135deg,#38bdf8,#6366f1)}.mhl-give{background:linear-gradient(135deg,#34d399,#16a34a)}.mhl-beat{background:linear-gradient(135deg,#a855f7,#ec4899)}.mhl-card{background:linear-gradient(90deg,#fde68a,#fbbf24,#f59e0b);color:#1e1b4b}.mhl-card-up{margin-left:6px;border-radius:999px;background:#1e1b4b;color:#fde68a;padding:1px 7px;font-size:11px}
.mhl-icons{display:flex;gap:6px}.mhl-icons button{flex:1;min-height:48px;border-radius:12px;background:rgba(30,41,59,.9);border:1px solid #ffffff2a;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:10px;font-weight:900;color:#e2e8f0}
.mhl-icons button.on{background:linear-gradient(#f472b633,#f472b611);border-color:#f9a8d4;color:#fff}.mhl-icons button i{font-style:normal;font-size:17px;line-height:1.1}
.mhl-icons button{white-space:nowrap;padding-left:0;padding-right:0;min-width:0}
[data-assistant-life-map-nav] .mhl-icons button[data-long]{font-size:9px;letter-spacing:-.03em}
.mhl-sheet{position:absolute;left:0;right:0;bottom:0;z-index:20;max-height:86%;overflow-y:auto;border-radius:22px 22px 0 0;background:linear-gradient(#1e1b4b,#0b1020 40%);border-top:2px solid #f9a8d4;box-shadow:0 -10px 30px #000a;padding:12px 14px calc(14px + env(safe-area-inset-bottom))}
.mhl-row{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px dashed #ffffff1a;font-size:12px;font-weight:800}
.mhl-row .k{width:78px;flex:none;color:#cbd5e1;font-size:10.5px}
.mhl-btn{min-height:44px;border-radius:12px;font-size:12px;font-weight:900;color:#fff}.mhl-btn:disabled{opacity:.45}
/* 背の低い横(🔄横 667×375 など)では、部屋のシートの下に止めたボタンの段が画面を占めて、見出しの下の行を隠していた(2026-11-08 ミハリ)。ボタンを少し低くする */
@media (orientation:landscape) and (max-height:420px){[data-assistant-life-room-acts] .mhl-btn{min-height:34px;font-size:11.5px}[data-assistant-life-room-acts]{gap:5px}}
.mhl-scene{position:absolute;inset:0;z-index:30;overflow:hidden;background:#000}
.mhl-scene .bg{position:absolute;inset:0;background-size:cover;background-position:center}
.mhl-scene .st{position:absolute;bottom:0;object-fit:contain;object-position:bottom}/* 2026-11-15 drop-shadow は絵の箱で切れて、後ろに四角い影の面が出た(窓口の指摘)のでやめた */
@keyframes mhlIntroTitle{0%{opacity:0;transform:scale(.9)}30%{opacity:1;transform:scale(1)}100%{opacity:1}}
@keyframes mhlDoorL{from{transform:translateX(0)}to{transform:translateX(-102%)}}
@keyframes mhlDoorR{from{transform:translateX(0)}to{transform:translateX(102%)}}
@keyframes mhlPop{0%{transform:scale(0)}70%{transform:scale(1.15)}100%{transform:scale(1)}}
@keyframes mhlFade{from{opacity:1}to{opacity:0}}
.mhl-intro{position:absolute;inset:0;z-index:40;pointer-events:auto}
.mhl-intro .door{position:absolute;top:0;bottom:0;width:50.5%;background:repeating-linear-gradient(0deg,#f5e6c8 0 12px,#e8d3a8 12px 14px);box-shadow:inset 0 0 0 4px #6b4423}
.mhl-pop .pp>span{animation:mhlPop .35s ease-out both}
@media (prefers-reduced-motion:reduce){.mhl-intro{display:none}.mhl-pop .pp>span{animation:none}}
`;
const ASSISTANT_LIFE_GRID4_CSS = ASSISTANT_LIFE_HOUSE_CSS.split('\n').filter(l => /^\[data-assistant-life-land="1"\] \.mhl-(room|board)/.test(l)).join('\n').split('[data-assistant-life-land="1"]').join('[data-assistant-life-grid4="1"]') + '\n[data-assistant-life-grid4="1"] .mhl-room .tag b,[data-assistant-life-grid4="1"] .mhl-room[data-assistant-life-room-v2="1"] .tag b{white-space:normal;word-break:auto-phrase;font-size:10.5px;line-height:12px;max-height:36px;text-overflow:clip}[data-assistant-life-grid4="1"] .mhl-room .tag{top:21px}' + '\n.mhl-room .tag[data-assistant-life-room-say="1"] b{display:block!important}' + '\n.mhl-room .evm{position:absolute;right:2px;bottom:2px;z-index:8;font-size:15px;line-height:1;filter:drop-shadow(0 1px 2px #000a)}' + '\n' + ['.mhl-room .pl', '.mhl-room .lv', '.mhl-room .bb', '.mhl-room .bb *', '.mhl-room .tag small', '.mhl-room .tag small *', '.mhl-room .tag b', '.mhl-room .tag b *', '.mhl-room .meet', '.mhl-room .lock', '.mhl-room [data-assistant-life-room-town]', '.mhl-board b', '.mhl-board p', '.mhl-board p *', '.mhl-board-more', '[data-assistant-life-living-name]', '[data-assistant-life-rel-living]', '[data-assistant-life-rel-living] *'].map(x => `.mhl-house[data-assistant-life-house-typed="1"] ${x}`).join(',') + '{font-size:11px!important}' + '\n.mhl-house[data-assistant-life-house-typed="1"] .mhl-room .tag b{line-height:13px!important}' + '\n.mhl-house[data-assistant-life-house-typed="1"] .mhl-room .lv{top:23px}' + '\n.mhl-house[data-assistant-life-house-typed="1"] .mhl-board b{line-height:1.3}.mhl-house[data-assistant-life-house-typed="1"] .mhl-board p{-webkit-line-clamp:2;line-height:1.3}.mhl-house[data-assistant-life-house-typed="1"] .mhl-board{flex-wrap:nowrap}' + '\n.mhl-house[data-assistant-life-house-typed="1"] .mhl-room .evm{font-size:16px}';
const ASSISTANT_LIFE_FX_CSS = '.mh-gfx-chips.left{left:auto;right:10px;align-items:flex-end}';
function AssistantLifeHouseStyle() {
  return React.createElement("style", null, ASSISTANT_LIFE_HOUSE_CSS + '\n' + ASSISTANT_LIFE_GRID4_CSS + '\n' + ASSISTANT_LIFE_FX_CSS);
}
function AssistantLifeNames({
  text
}) {
  const parts = String(text || '').split('・');
  return React.createElement(React.Fragment, null, parts.map((n, i) => React.createElement(React.Fragment, {
    key: i
  }, i ? '・' : '', React.createElement("span", {
    "data-assistant-life-name": true,
    className: "whitespace-nowrap"
  }, n), i < parts.length - 1 ? React.createElement("wbr", null) : null)));
}
function AssistantLifeChunks({
  text
}) {
  const out = [];
  String(text || '').split(' ').forEach((tok, i) => {
    if (i) out.push(' ');
    const m = tok.match(/^(.+?で)(.+)$/);
    const subs = tok.includes('・') ? tok.split('・').map((x, k, a) => k < a.length - 1 ? `${x}・` : x) : m && [...Object.values(ASSISTANT_LIFE_PLACES), ...Object.values(ASSISTANT_LIFE_PLACE_SHOW)].includes(m[1].slice(0, -1)) ? [m[1], m[2]] : [tok];
    subs.forEach((x, k) => {
      if (k) out.push(React.createElement("wbr", {
        key: `w${i}-${k}`
      }));
      out.push(React.createElement("span", {
        key: `c${i}-${k}`,
        "data-assistant-life-chunk": true,
        className: "whitespace-nowrap"
      }, x));
    });
  });
  return React.createElement(React.Fragment, null, out);
}
const assistantLifeBoardShort = (text, max = 2) => {
  const ps = String(text || '').split(' / ');
  return ps.length > max ? `${ps.slice(0, max).join(' / ')} ほか${ps.length - max}組` : String(text || '');
};
const assistantLifeTagFit = (text, availPx, max = 10.5, min = 7.5) => {
  const em = [...String(text || '')].reduce((n, c) => n + (/[\u0000-\u00ff]/.test(c) ? 0.6 : /\p{Extended_Pictographic}/u.test(c) ? 1.2 : 1), 0) || 1;
  return Math.max(min, Math.min(max, Math.floor(availPx / em * 10) / 10));
};
const ASSISTANT_LIFE_TAG_SPLIT = Object.freeze([['モンヒロバトル', 'モンヒロ', 'バトル'], ['モンヒロビート', 'モンヒロ', 'ビート'], ['MFバトルカード', 'MFバトル', 'カード']]);
const assistantLifeTagChunks = text => {
  const t = String(text || ''),
    hit = ASSISTANT_LIFE_TAG_SPLIT.find(x => t.includes(x[0]));
  if (!hit) return t;
  const i = t.indexOf(hit[0]),
    nb = (x, k) => React.createElement("span", {
      key: k,
      className: "whitespace-nowrap"
    }, x);
  return React.createElement(React.Fragment, null, t.slice(0, i), nb(hit[1], 'a'), React.createElement("wbr", null), nb(hit[2] + t.slice(i + hit[0].length), 'b'));
};
const ASSISTANT_LIFE_SAY_WORDS = Object.freeze({
  studio: ['モンヒロ', 'ビート'],
  cardroom: ['MFバトル', 'カード'],
  cafe: ['おやつ', '屋さん'],
  hill: ['ひなたの', '丘'],
  ranch: ['M/B', '管理']
});
const ASSISTANT_LIFE_SAY_SPECIAL = Object.freeze({
  battle: ['モンヒロ', 'バトル中'],
  'cardroom:cards': ['MFバトル', 'カードを', '研究'],
  'cafe:snack': ['おやつ', '屋さんで', 'ひと休み']
});
const assistantLifeSayOutShort = place => [ASSISTANT_LIFE_PLACE_ICON[place] || '🚶', assistantLifePlaceShow(place) || 'おでかけ先'];
const assistantLifeSayOut = (place, doingKey) => {
  const icon = ASSISTANT_LIFE_PLACE_ICON[place] || '🚶';
  const sp = ASSISTANT_LIFE_SAY_SPECIAL[`${place}:${doingKey}`] || ASSISTANT_LIFE_SAY_SPECIAL[place];
  if (sp) return [icon, ...sp];
  const words = ASSISTANT_LIFE_SAY_WORDS[place] || [assistantLifePlaceShow(place) || 'おでかけ先'];
  const d = ASSISTANT_LIFE_DOINGS[doingKey],
    last = words[words.length - 1];
  return d && d.places.includes(place) ? [icon, ...words.slice(0, -1), `${last}で`, d.label] : [icon, ...words.slice(0, -1), `${last}に`, 'おでかけ'];
};
const assistantLifeSayFill = (rooms, life) => {
  for (const id of Object.keys(rooms)) {
    const r = rooms[id];
    if (!r || !r.tag) continue;
    const t0 = String(r.tag[0] || ''),
      t1 = String(r.tag[1] || '');
    const away = typeof assistantLifeFriendAwayOf === 'function' ? (() => {
      try {
        return assistantLifeFriendAwayOf(id);
      } catch {
        return null;
      }
    })() : null;
    const came = t0.match(/^🚪 (.+さんの)(.+が)来ている$/u);
    let say = r.say,
      short = r.sayShort || null;
    if (away) {
      say = ['🏘', `${away.name}の`, '家に', 'おでかけ'];
      short = ['🏘', `${away.name}の家`];
    } else if (came) {
      say = ['🚪', came[1], came[2], '来ている'];
      short = ['🚪', 'お客さん'];
    } else if (r.rel === 'living') {
      say = ['🛋️', 'みんなの', '居間に'];
      short = ['🛋️', '居間に'];
    }
    if (!Array.isArray(say)) {
      const m = t0.match(/^(\S+) (.+)$/u);
      say = m ? [m[1], m[2]] : ['', t0];
    }
    let mark = null,
      markShort = null,
      m;
    if (m = t1.match(/^💢 (.+)と喧嘩中$/u)) {
      mark = ['💢', `${m[1]}と`, '喧嘩中'];
      markShort = ['💢', '喧嘩中'];
    } else if (m = t1.match(/^💢 (.+)と言い合いのあと$/u)) {
      mark = ['💢', `${m[1]}と`, '言い合いの', 'あと'];
      markShort = ['💢', '言い合い'];
    } else if (m = t1.match(/^🤝 (.+)と仲直り$/u)) {
      const w = r.mend && typeof assistantLifeWhereOf === 'function' ? assistantLifeWhereOf(life, id) : null;
      const both = !!(w && w.group && w.group.ids.includes(r.mend));
      mark = ['🤝', `${m[1]}と`, both ? '過ごす' : '仲直り'];
      markShort = ['🤝', '仲直り'];
    }
    rooms[id] = {
      ...r,
      say,
      sayShort: short || say,
      sayMark: mark,
      sayMarkShort: markShort || mark
    };
  }
  return rooms;
};
const assistantLifeSayMeasure = x => String(x).replace(/[\uFE0F\u200D]/gu, '');
const assistantLifeSayFont = (say, avail, max = 10.5) => {
  const parts = assistantLifeSayParts(say);
  return Math.max(8, Math.min(max, ...parts.map(x => assistantLifeTagFit(assistantLifeSayMeasure(x), avail, max, 8))));
};
const assistantLifeSayParts = say => {
  const a = (say || []).filter(x => x !== null && x !== undefined).map(String);
  return a.length > 1 && a[0] ? [`${a[0]} ${a[1]}`, ...a.slice(2)] : a.filter(Boolean);
};
const assistantLifeSaySplit = x => String(x).split(/(?<=[\u3041-\u309f])(?=[\u4e00-\u9fff])/u).filter(Boolean);
function AssistantLifeSayText({
  say,
  avail,
  font
}) {
  const parts = assistantLifeSayParts(say);
  const fits = x => assistantLifeTagFit(assistantLifeSayMeasure(x), avail, font, 0) >= font - 0.05;
  return React.createElement(React.Fragment, null, parts.map((x, i) => React.createElement(React.Fragment, {
    key: i
  }, i ? React.createElement("wbr", null) : null, fits(x) ? React.createElement("span", {
    "data-assistant-life-say-chunk": true,
    className: "whitespace-nowrap"
  }, x) : React.createElement("span", {
    "data-assistant-life-say-chunk": true
  }, assistantLifeSaySplit(x).map((y, j) => React.createElement(React.Fragment, {
    key: j
  }, j ? React.createElement("wbr", null) : null, React.createElement("span", {
    className: fits(y) ? 'whitespace-nowrap' : ''
  }, y)))))));
}
const assistantLifeTagNames = (text, budget) => {
  const m = String(text || '').match(/^(.*?)(?: ほか(\d+)人)?$/);
  const list = String(m[1] || '').split('・').filter(Boolean);
  let rest = Number(m[2]) || 0;
  const len = (a, r) => [...a.join('・')].length + (r ? [...` ほか${r}人`].length : 0);
  const out = [...list];
  while (out.length > 1 && len(out, rest) > budget) {
    out.pop();
    rest++;
  }
  return `${out.join('・')}${rest ? ` ほか${rest}人` : ''}`;
};
function AssistantLifeRoom({
  id,
  met,
  look,
  x,
  y,
  w,
  h,
  state,
  onOpen,
  idx,
  other = null,
  v2 = false,
  compact = false,
  typed = false
}) {
  const pw = typed ? 11 : 10;
  const faceSz = Math.round(Math.min(typed && w < 110 ? 36 : 40, h * (typed && w < 110 ? .4 : .44)));
  const bubOn = !typed || w >= 80;
  const L = ASSISTANT_LIFE_ROOM_LOOK[id];
  const view = ASSISTANT_LIFE_VIEW[look][idx % 2];
  const night = look === 'night';
  const ppl = state && state.in ? state.in : null;
  const sess = other ? null : assistantLifeSessionInfo(id);
  return React.createElement("button", {
    type: "button",
    className: "mhl-room",
    "data-assistant-life-room": id,
    "data-assistant-life-room-in": ppl ? ppl.join(',') : '',
    "data-assistant-life-room-tag": state && state.tag ? '1' : '0',
    "data-assistant-life-room-v2": v2 ? '1' : '0',
    style: {
      left: x,
      top: y,
      width: w,
      height: h
    },
    onClick: () => met && onOpen(id),
    "aria-label": `${assistantLifeName(id)}の部屋`
  }, React.createElement("div", {
    className: "w",
    style: {
      background: `linear-gradient(${L.wall[0]},${L.wall[1]})`,
      filter: night ? ppl ? 'brightness(.92)' : 'brightness(.55)' : undefined
    }
  }), React.createElement("div", {
    className: "win"
  }, React.createElement("img", {
    src: mhSmallArt(view),
    alt: "",
    loading: "lazy",
    style: {
      objectPosition: `${idx % 3 * 40}% 60%`
    }
  })), React.createElement("span", {
    className: "pl"
  }, met ? assistantLifeName(id) : '？'), v2 && met && !other && typeof assistantLifePartnerOk === 'function' && !assistantLifePartnerOk(id) && React.createElement("span", {
    className: "absolute z-[3] rounded-full bg-slate-700/95 px-1.5 text-[9.5px] font-black leading-[15px] text-slate-100",
    style: {
      left: 4,
      top: 24
    },
    "data-assistant-life-room-town": id
  }, "町の人"), v2 && met && ppl && ppl.includes(id) && (w >= 150 || state.sleep || w - [...assistantLifeName(id)].length * pw - 23 >= 14) && React.createElement("span", {
    className: `meet${state.sleep ? ' zz' : ''}`,
    "data-assistant-life-room-meet": id,
    style: w >= 150 ? {
      left: [...assistantLifeName(id)].length * pw + 24
    } : {
      right: 3
    }
  }, w >= 150 ? state.sleep ? '💤 おやすみ中' : '● いま会える' : state.sleep ? '💤' : (() => {
    const room = w - [...assistantLifeName(id)].length * 10 - 17 - 3 - 3;
    return room >= 48 ? '会える' : room >= 14 ? '●' : '';
  })()), met && sess && sess.level > 1 && React.createElement("span", {
    className: "lv",
    "data-assistant-life-room-session": sess.level
  }, "🎵Lv", sess.level), React.createElement("span", {
    className: "fu",
    "aria-hidden": "true"
  }, L.furn), React.createElement("div", {
    className: "fl"
  }), typeof AssistantLifeRoomFurn === 'function' && React.createElement(AssistantLifeRoomFurn, {
    id: id,
    put: other ? other.put || {} : null,
    layoutItems: other && Array.isArray(other.layout) ? other.layout : null,
    w: w,
    h: h,
    faces: ppl ? ppl.length : 0,
    baseCount: [...String(L.furn || '')].filter(c => /\p{Extended_Pictographic}/u.test(c)).length
  }), ppl && !state.sleep && (look === 'night' || look === 'evening') && React.createElement("div", {
    className: "lamp"
  }), ppl && state.sleep && React.createElement("div", {
    className: "off",
    style: {
      background: night ? 'rgba(3,5,16,.6)' : 'rgba(30,27,75,.35)'
    }
  }), !ppl && met && React.createElement("div", {
    className: "off",
    style: night ? {
      background: 'rgba(3,5,16,.72)'
    } : undefined
  }), ppl && React.createElement("div", {
    className: "pp"
  }, ppl.map(pid => {
    const who = assistantById(pid);
    return who ? React.createElement("span", {
      key: pid,
      className: state.lonely && pid === id ? 'lonely' : state.after ? 'after' : '',
      "data-assistant-life-room-face": pid,
      style: {
        position: 'relative',
        ...(v2 && !other && typeof assistantLifePartnerOk === 'function' && !assistantLifePartnerOk(pid) ? {
          filter: 'grayscale(.55) brightness(.85)'
        } : {})
      }
    }, React.createElement(AssistantFace, {
      who: who,
      size: faceSz,
      accent: who.accent
    }), met && typeof AssistantLifeSleepEyes === 'function' && state.sleep && (() => {
      const sz = faceSz - 4;
      return React.createElement(React.Fragment, null, React.createElement(AssistantLifeSleepEyes, {
        pid: pid,
        src: assistantFaceSrc(who, null),
        w: sz,
        h: sz,
        style: {
          left: 2,
          top: 2
        }
      }), typeof AssistantLifeSleepGlassesPut === 'function' && React.createElement(AssistantLifeSleepGlassesPut, {
        pid: pid,
        src: assistantFaceSrc(who, null),
        gw: sz * 0.46,
        style: {
          left: -sz * 0.34,
          bottom: -sz * 0.12
        }
      }));
    })()) : null;
  })), ppl && state.bub && bubOn && React.createElement("span", {
    className: "bb",
    "data-assistant-life-room-bub": true,
    style: {
      ...(w < 110 ? {
        top: 22,
        bottom: 'auto'
      } : {
        bottom: faceSz + 14
      }),
      fontSize: w < 150 && !typed ? 8.5 : undefined
    }
  }, [].concat(state.lonely && !state.sleep && !state.after && w < 150 ? ['💭 さみしいな…'] : state.bub).map((x, i) => React.createElement(React.Fragment, {
    key: i
  }, i ? React.createElement("wbr", null) : null, React.createElement("span", {
    className: "whitespace-nowrap",
    "data-assistant-life-chunk": true
  }, x)))), typeof AssistantLifeRelRoomLayer === 'function' && React.createElement(AssistantLifeRelRoomLayer, {
    state: state,
    h: h
  }), met && !other && typeof AssistantMasmonRoomPet === 'function' && React.createElement(AssistantMasmonRoomPet, {
    id: id,
    h: h,
    life: typeof assistantLifeCurrent === 'function' ? assistantLifeCurrent() : null
  }), state && state.tag && (() => {
    const t = state.tag;
    const mark = !!t[1] && /^(💢|🤝)/u.test(t[1]);
    const n = Number((String(t[1] || '').match(/^(\d+)人で/) || [])[1]) || 0;
    const ml = [...assistantLifeName(id)].length * pw + 20;
    const names = t[2] ? assistantLifeTagNames(t[2], Math.floor((w - 6 - ml - 10) / (typed ? 11.4 : v2 ? 10.8 : 8.8))) : null;
    const tagLand = typeof window !== 'undefined' && window.innerWidth > window.innerHeight;
    const tagFit = assistantLifeTagFit(t[0], w - 26, 10.5, 0);
    const short = [...String(t[0])].length <= 9;
    const avail = tagLand ? w - 6 - 8 - 3 : w - 6 - 8 - 3 - 2;
    const fMax = typed ? 11 : 10.5;
    const oneFit = x => assistantLifeTagFit(assistantLifeSayMeasure(assistantLifeSayParts(x).join('')), avail, fMax, 0);
    const sayFull = Array.isArray(state.say) ? compact && state.sayMark ? state.sayMark : state.say : null;
    const sayAlt = Array.isArray(state.say) ? (compact && state.sayMark ? state.sayMarkShort : state.sayShort) || sayFull : null;
    const sayBare = sayAlt && sayAlt.length >= 2 ? ['', ...sayAlt.slice(1)] : sayAlt;
    const allFit = x => assistantLifeSayParts(x).every(c => assistantLifeTagFit(assistantLifeSayMeasure(c), avail, fMax, 0) >= fMax - 0.05);
    const sayFullBare = sayFull && sayFull.length >= 2 ? ['', ...sayFull.slice(1)] : sayFull;
    const say = typed && !tagLand && sayFull ? [sayFull, sayFullBare].find(x => x && allFit(x)) || sayFullBare : typed && tagLand && sayFull ? [sayFull, sayAlt, sayBare].find(x => x && oneFit(x) >= fMax) || sayFull : !tagLand || !sayFull || oneFit(sayFull) >= fMax ? sayFull : [sayAlt, sayBare].find(x => x && oneFit(x) >= fMax) || [sayFull, sayAlt, sayBare].filter(Boolean).sort((a, b) => oneFit(b) - oneFit(a))[0];
    if (say) {
      const f = typed ? 11 : tagLand ? Math.max(7, oneFit(say)) : assistantLifeSayFont(say, avail);
      return React.createElement("span", {
        className: "tag",
        "data-assistant-life-room-away": id,
        "data-assistant-life-room-tag-mark": mark ? '1' : '0',
        "data-assistant-life-room-say": compact ? '1' : '0'
      }, !compact && (mark || !names ? React.createElement("small", {
        "data-assistant-life-room-what": true,
        style: {
          marginLeft: ml
        }
      }, t[1]) : React.createElement("small", {
        "data-assistant-life-room-with": true,
        style: {
          marginLeft: ml
        }
      }, React.createElement(AssistantLifeNames, {
        text: names
      }))), React.createElement("b", {
        "data-assistant-life-room-say-text": true,
        style: {
          whiteSpace: 'normal',
          fontSize: f,
          lineHeight: tagLand ? '13px' : `${Math.round(f * 1.18)}px`,
          ...(tagLand && !typed ? {
            whiteSpace: 'nowrap'
          } : {}),
          maxHeight: 'none',
          overflow: 'visible',
          textOverflow: 'clip'
        }
      }, v2 && w >= 150 ? React.createElement("span", {
        "data-assistant-life-room-out": true,
        className: "mr-1 rounded bg-slate-600 px-1 text-white"
      }, "留守") : null, React.createElement(AssistantLifeSayText, {
        say: say,
        avail: avail,
        font: f
      })));
    }
    return React.createElement("span", {
      className: "tag",
      "data-assistant-life-room-away": id,
      "data-assistant-life-room-tag-mark": mark ? '1' : '0'
    }, mark || !names ? React.createElement("small", {
      "data-assistant-life-room-what": true,
      style: {
        marginLeft: ml
      }
    }, t[1]) : React.createElement("small", {
      "data-assistant-life-room-with": true,
      style: {
        marginLeft: ml
      }
    }, React.createElement(AssistantLifeNames, {
      text: names
    })), React.createElement("b", {
      style: w < 150 && !tagLand ? tagFit >= 10.5 ? {
        whiteSpace: 'nowrap',
        fontSize: 10.5
      } : {
        whiteSpace: 'normal',
        fontSize: Math.max(9, Math.min(10.5, Math.floor((w - 26) / 5.2 * 10) / 10)),
        lineHeight: '12px'
      } : undefined
    }, v2 && w >= 150 ? React.createElement("span", {
      "data-assistant-life-room-out": true,
      className: "mr-1 rounded bg-slate-600 px-1 text-white"
    }, "留守") : null, w < 150 && !tagLand && tagFit < 10.5 ? assistantLifeTagChunks(t[0]) : t[0], React.createElement("i", {
      "data-assistant-life-room-tag-short": true
    }, n > 1 && short ? `・${n}人` : '', mark ? ` ${[...t[1]][0]}` : '')));
  })(), !met && React.createElement("span", {
    className: "lock"
  }, other ? 'まだいない' : 'まだ会っていない'), met && state && state.ev && React.createElement("span", {
    className: "evm",
    "data-assistant-life-room-ev": id,
    "aria-label": "いま、できごとがあります",
    style: typed && w < 110 && !(ppl && ppl.includes(id)) ? {
      top: 3,
      bottom: 'auto'
    } : undefined
  }, "❗"), met && !other && typeof assistantLifeBodyCondShort === 'function' && assistantLifeBodyCondShort(id) && React.createElement("span", {
    className: "evm",
    style: {
      right: 'auto',
      left: 2
    },
    "data-assistant-life-room-body": id,
    "aria-label": assistantLifeBodyCondShort(id)
  }, assistantLifeBodyBadge(id)));
}
function AssistantLifeHouseArt({
  width,
  land: landIn,
  look,
  rooms,
  metSet,
  onOpen,
  diary,
  pop,
  onBoard,
  life = null,
  peerSt = null,
  hname = '🏡 助手の家',
  other = null,
  v2 = false,
  grid4 = false,
  typed = false
}) {
  const g4 = grid4 && !landIn,
    land = landIn || g4;
  const wall = 6,
    cols = land ? 4 : 2,
    rows = land ? 2 : 4;
  const rw = (width - wall * (cols + 1)) / cols;
  const rh = g4 ? Math.round(rw * 1.12) : land ? Math.round(rw * 0.74) : Math.round(rw * 0.5);
  const lh = land ? 62 : 78,
    roofH = g4 ? 40 : land ? 44 : 64;
  const bodyH = wall + rows * (rh + wall) + lh + wall,
    ly = wall + rows * (rh + wall);
  const night = look === 'night';
  const items = (diary.items || []).slice(-3).reverse();
  const total = (diary.items || []).length;
  const boardRef = React.useRef(null);
  const [shownN, setShownN] = React.useState(items.length);
  React.useLayoutEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const w = el.clientWidth;
    const n = [...el.querySelectorAll('[data-assistant-life-board-item]')].filter(p => p.offsetLeft + 1 < w).length;
    if (n !== shownN) setShownN(n);
  });
  const restN = Math.max(0, total - Math.min(shownN, items.length));
  return React.createElement("div", {
    className: `mhl-house${pop ? ' mhl-pop' : ''}`,
    "data-assistant-life-house": true,
    "data-assistant-life-grid4": g4 ? '1' : '0',
    "data-assistant-life-house-typed": typed ? '1' : undefined,
    style: {
      width,
      height: roofH + bodyH
    }
  }, React.createElement("div", {
    className: "mhl-chim",
    style: {
      left: width * .72,
      top: roofH * .05,
      height: roofH * .6
    }
  }), React.createElement("div", {
    className: "mhl-roof",
    style: {
      height: roofH
    }
  }), React.createElement("span", {
    className: "mhl-hname",
    "data-assistant-life-hname": true,
    style: {
      top: roofH - 22
    }
  }, hname), React.createElement("div", {
    className: "mhl-frame",
    style: {
      top: roofH,
      height: bodyH
    }
  }, ASSISTANT_LIFE_HOUSE_ORDER.map((id, i) => {
    const r = Math.floor(i / cols),
      c = i % cols;
    return React.createElement(AssistantLifeRoom, {
      key: id,
      id: id,
      idx: i + r,
      met: metSet.has(id),
      look: look,
      x: wall + c * (rw + wall),
      y: wall + r * (rh + wall),
      w: rw,
      h: rh,
      state: rooms[id],
      onOpen: onOpen,
      v2: v2 && !other,
      other: other ? other[id] || {} : null,
      compact: land,
      typed: typed
    });
  }), React.createElement("div", {
    className: "mhl-liv",
    "data-assistant-life-living": true,
    style: {
      left: wall,
      top: ly,
      width: width - 2 * wall,
      height: lh,
      filter: night ? 'brightness(.62)' : undefined
    }
  }, React.createElement("button", {
    type: "button",
    ref: boardRef,
    className: "mhl-board text-left",
    "data-assistant-life-board": true,
    onClick: onBoard,
    style: {
      width: Math.min(width * (land ? typed ? .5 : .42 : .52), typed ? 280 : 240)
    },
    "aria-label": "今日あったことを全部見る"
  }, React.createElement("b", {
    className: "flex items-center gap-1"
  }, "📌 今日あったこと", typed ? React.createElement("span", {
    className: "ml-auto"
  }, "›") : null, !typed && items.length > 0 && React.createElement("span", {
    className: "mhl-board-more",
    "data-assistant-life-board-more": restN
  }, restN > 0 ? `ほか${restN}件 ›` : '全部 ›')), items.length ? items.slice(0, land || typed ? 1 : 2).map((x, i) => React.createElement("p", {
    key: i,
    "data-assistant-life-board-item": true
  }, React.createElement(AssistantLifeChunks, {
    text: `${x.t} ${assistantLifeBoardShort(x.text, land ? 2 : 1)}`
  }))) : React.createElement("p", null, React.createElement(AssistantLifeChunks, {
    text: typed ? '👀 見ると ここに残ります' : '👀 見守ると ここに残ります'
  }))), React.createElement("div", {
    className: "mhl-door",
    style: {
      left: width * (land ? .62 : .66),
      height: lh - 14
    }
  }), React.createElement("span", {
    className: "absolute text-[24px]",
    style: {
      left: width * (land ? .62 : .66) + 46,
      bottom: 6
    },
    "aria-hidden": "true"
  }, "🛋️"), React.createElement("span", {
    className: "absolute right-2 top-1 text-[9px] font-black text-amber-900",
    "data-assistant-life-living-name": true
  }, "みんなの居間"), night && React.createElement("span", {
    className: "absolute text-[18px]",
    style: {
      right: 40,
      bottom: 6
    },
    "aria-hidden": "true"
  }, "🔥"), !other && typeof AssistantLifeRelLiving === 'function' && React.createElement(AssistantLifeRelLiving, {
    life: life,
    peerSt: peerSt,
    width: width,
    lh: lh,
    land: land
  }))));
}
const assistantLifeRoomsOf = (life, metIds) => {
  const rooms = {};
  const peer = typeof ASSISTANT_PEER_STORE !== 'undefined' ? ASSISTANT_PEER_STORE.state : null;
  for (const id of ASSISTANT_LIFE_HOUSE_ORDER) {
    if (!metIds.includes(id)) {
      rooms[id] = null;
      continue;
    }
    const w = assistantLifeWhereOf(life, id);
    if (!w) {
      rooms[id] = {
        in: [id],
        bub: ''
      };
      continue;
    }
    const doing = ASSISTANT_LIFE_DOINGS[w.doing] || {
      label: ''
    };
    if (w.place === 'home') {
      const ids = w.group ? w.group.ids : [id];
      const host = w.group ? assistantLifeHostOf(ids) : id;
      if (host === id) {
        const lonely = w.reason === 'lonely';
        rooms[id] = {
          in: [host, ...ids.filter(x => x !== host)],
          lonely,
          sleep: w.doing === 'sleep',
          bub: w.doing === 'sleep' ? ['💤 おやすみ中'] : lonely ? ['💭 だれか', '来ないかな…'] : ids.length > 1 ? ['部屋で', `${ids.length}人で`, doing.label] : ['部屋で', doing.label]
        };
        if (w.doing !== 'sleep' && !lonely) {
          const visit = ids.length > 1 && typeof assistantLifeFurnVisitOf === 'function' ? assistantLifeFurnVisitOf(host, ids) : null;
          const use = ids.length === 1 && typeof assistantLifeFurnUseBub === 'function' ? assistantLifeFurnUseBub(host) : null;
          if (visit) rooms[id] = {
            ...rooms[id],
            bub: assistantLifeFurnVisitBub(visit) || rooms[id].bub,
            furnVisit: visit.id
          };else if (use) rooms[id] = {
            ...rooms[id],
            bub: use.bub,
            furnUse: use.key
          };
        }
      } else rooms[id] = {
        tag: [`🚪 ${assistantLifeName(host)}の部屋へ`, `${ids.length}人で ${doing.label}`, assistantLifeGroupNames(ids, 4)],
        say: ['🚪', `${assistantLifeName(host)}の`, '部屋で', doing.label || '過ごす'],
        sayShort: ['🚪', `${assistantLifeName(host)}の部屋`]
      };
      continue;
    }
    const sub = w.group ? `${w.group.ids.length}人で ${doing.label}` : `ひとりで ${doing.label}`;
    rooms[id] = {
      tag: [`${ASSISTANT_LIFE_PLACE_ICON[w.place] || '🚶'} ${assistantLifePlaceShow(w.place)}へ`, sub, w.group ? assistantLifeGroupNames(w.group.ids, 4) : null],
      say: assistantLifeSayOut(w.place, w.doing),
      sayShort: assistantLifeSayOutShort(w.place)
    };
  }
  const q = peer && peer.quarrel && peer.quarrel.pending;
  if (q && q.pair) {
    const pair = String(q.pair).split('-');
    for (const id of pair) {
      const other = pair.find(x => x !== id);
      if (!rooms[id] || !other) continue;
      const mark = `💢 ${assistantLifeName(other)}と言い合いのあと`;
      rooms[id] = rooms[id].in ? {
        ...rooms[id],
        after: true,
        bub: [`💢 ${assistantLifeName(other)}と`, '言い合いのあと']
      } : {
        ...rooms[id],
        tag: [rooms[id].tag[0], mark, rooms[id].tag[2] || null]
      };
    }
  }
  if (typeof assistantLifeRelDecorateRooms === 'function') {
    try {
      assistantLifeRelDecorateRooms(rooms, life, peer);
    } catch {}
  }
  if (typeof assistantLifeFriendDecorateRooms === 'function') {
    try {
      assistantLifeFriendDecorateRooms(rooms);
    } catch {}
  }
  assistantLifeSayFill(rooms, life);
  return rooms;
};
const ASSISTANT_LIFE_ROOM_MORE = {
  open: false
};
function AssistantLifeRoomSheet({
  id,
  life,
  peerSt,
  bondLevelOf,
  diary,
  onClose,
  onPeek,
  onInvite,
  onWatch,
  onGive,
  onBeat,
  onCard,
  canGive,
  slot,
  land = false,
  onMediate = null,
  onRelView = null,
  roomState = null,
  furnItems = null,
  onGiveFurn = null,
  openFurn = false,
  onFurnTalk = null,
  onMasmon = null,
  onChat = null,
  follow = null,
  onFollowDone = null,
  onGiveSolo = null,
  canGiveSolo = false,
  returnToMap = false,
  uiV2 = false,
  onGoPlace = null,
  typed = null
}) {
  const [furnOpen, setFurnOpen] = React.useState(!!openFurn);
  const [layoutOpen, setLayoutOpen] = React.useState(false);
  const layoutOn = typeof assistantLifeRoomEditEnabled === 'function' && assistantLifeRoomEditEnabled();
  const soloOn = typeof assistantLifeSoloOn === 'function' && assistantLifeSoloOn() && !!onGiveSolo;
  const who = assistantById(id);
  if (!who) return null;
  const w = assistantLifeWhereOf(life, id);
  const home = !w || w.place === 'home';
  const doing = w ? (ASSISTANT_LIFE_DOINGS[w.doing] || {
    label: ''
  }).label : '';
  const mood = ASSISTANT_LIFE_MOODS[(life && life.moods || {})[id]] || '';
  const lv = typeof bondLevelOf === 'function' ? bondLevelOf(id) : null;
  const friends = ASSISTANT_LIFE_HOUSE_ORDER.filter(x => x !== id).map(x => ({
    id: x,
    lv: typeof assistantPeerLevel === 'function' ? assistantPeerLevel(peerSt, id, x) : 1
  })).sort((a, b) => b.lv - a.lv).slice(0, 3);
  const sess = assistantLifeSessionInfo(id);
  const items = (diary.items || []).filter(x => (x.ids || []).includes(id)).slice(-3);
  const watched = life && life.watched || [];
  const groupKey = w && w.group ? assistantLifeGroupKey(w.group) : null;
  const canWatch = groupKey ? !watched.includes(groupKey) : !watched.includes(`solo:${id}`);
  const atBeat = w && w.doing === 'practice';
  const beatFree = !!atBeat && typeof rhythmAssistSessionVisitFree === 'function' && (() => {
    try {
      return rhythmAssistSessionVisitFree(id) === true;
    } catch (_) {
      return false;
    }
  })();
  const asleep = !!(w && w.doing === 'sleep');
  const slotDef = Number.isFinite(slot.to) ? slot : ASSISTANT_LIFE_SLOTS[slot.i];
  const groupNames = w && w.group ? assistantLifeGroupNames(w.group.ids, 8) : null;
  const groupText = w && w.group ? '' : ' ・ ひとり';
  const where = !w ? '🏡 部屋で過ごしている' : home ? `🏡 部屋で${doing}${groupText}` : `${ASSISTANT_LIFE_PLACE_ICON[w.place] || '🚶'} ${assistantLifePlaceShow(w.place)}で${doing}${groupText}`;
  const scrollRef = React.useRef(null);
  const sheetRef = React.useRef(null);
  const [moreOpen, setMoreOpen] = React.useState(ASSISTANT_LIFE_ROOM_MORE.open);
  const [cheerNote, setCheerNote] = React.useState('');
  const toSheet = () => {
    try {
      const box = scrollRef.current,
        el = sheetRef.current;
      if (box && el) box.scrollTo({
        top: el.offsetTop - 8,
        behavior: 'smooth'
      });
    } catch (_) {}
  };
  const people = !w ? [id] : home ? w.group ? w.group.ids.filter(x => ASSISTANT_LIFE_PREFS[x]) : [id] : [];
  const sleepIds = people.filter(x => {
    const e = assistantLifeWhereOf(life, x);
    return e && e.doing === 'sleep';
  });
  const friendAway = typeof assistantLifeFriendAwayOf === 'function' && !!assistantLifeFriendAwayOf(id);
  const away = home ? null : friendAway ? {
    title: '🏘 フレンドの家へ',
    sub: ''
  } : {
    title: `${ASSISTANT_LIFE_PLACE_ICON[w.place] || '🚶'} ${assistantLifePlaceShow(w.place)}へ`,
    sub: `${w.group ? `${assistantLifeGroupNames(w.group.ids.filter(x => x !== id), 3)}と一緒 ・ ` : ''}${slotDef ? `${slotDef.to % 24}時まで` : ''}`
  };
  const rvFurn = typeof assistantLifeFurnEnabled === 'function' && assistantLifeFurnEnabled() && typeof assistantLifeRoomOf === 'function' ? Object.entries(assistantLifeRoomOf(id).put || {}).filter(([, k]) => k).map(([slot, k]) => {
    const f = assistantLifeFurnOf(k);
    return f ? {
      slot,
      key: k,
      emoji: f.emoji,
      name: f.name
    } : null;
  }).filter(Boolean) : [];
  const rvTeam = typeof assistantLifeRoomMasmons === 'function' ? assistantLifeRoomMasmons(id, life) : [];
  const allTeamN = (() => {
    try {
      const t = typeof assistantLifeMasmonTeamOf === 'function' ? assistantLifeMasmonTeamOf(id) : [];
      return Array.isArray(t) ? t.length : 0;
    } catch (_) {
      return 0;
    }
  })();
  const rvAct = (k, label, cls, fn, dis = false) => React.createElement("button", {
    key: k,
    type: "button",
    "data-assistant-life-roomview-act": k,
    disabled: dis,
    onClick: fn,
    className: `rounded-xl px-1 py-2 min-h-[44px] text-[12px] font-black text-white shadow active:scale-95 disabled:opacity-40 ${cls}`
  }, label);
  const rvDock = land || uiV2 ? null : React.createElement("div", {
    className: "grid grid-cols-3 gap-1.5",
    "data-assistant-life-roomview-dock": true
  }, rvAct('sheet', home ? '👀 ようす' : '👀 詳しく', 'bg-gradient-to-br from-rose-400 to-amber-500', toSheet), rvAct('chat', asleep ? '💤 起こす' : '💬 おしゃべり', 'bg-gradient-to-br from-sky-400 to-indigo-500', () => onChat ? onChat(id, null) : toSheet(), !onChat && !home), rvAct('give', '🎁 贈る', 'bg-pink-600', () => {
    if (soloOn && canGiveSolo) onGiveSolo(id, w && w.group ? w.group.ids : [id]);else if (w && w.group && canGive) onGive(w.group);else toSheet();
  }), rvAct('furn', '🪑 家具', 'bg-orange-600', () => setFurnOpen(true), !(typeof assistantLifeFurnEnabled === 'function' && assistantLifeFurnEnabled() && onGiveFurn)), rvAct('masmon', `🐾 マスモン ${allTeamN || ''}`.trim(), 'bg-teal-600', () => onMasmon ? onMasmon(id) : toSheet(), !onMasmon), rvAct('beat', atBeat ? '🎵 会いに行く' : '🎵 ビート', 'bg-gradient-to-br from-violet-500 to-pink-500', () => onBeat(id), typeof ASSISTANT_LIFE_LINKS.beatInvite !== 'function'));
  const rvSheetW = land && typeof window !== 'undefined' && window.innerWidth < 760 ? '50%' : '42%';
  const rvScene = typeof AssistantLifeRoomScene === 'function' ? React.createElement(AssistantLifeRoomScene, {
    id: id,
    look: typeof assistantLifeTimeLook === 'function' ? assistantLifeTimeLook() : 'noon',
    land: land,
    people: people,
    sleepIds: sleepIds,
    away: away,
    team: rvTeam,
    furn: rvFurn,
    bubble: follow && follow.text ? follow.text : '',
    title: `${who.name}の部屋`,
    sub: `${lv != null ? `💗 仲良し度 Lv${lv} ・ ` : ''}${where}`,
    onPerson: () => toSheet(),
    onMasmon: onMasmon ? () => onMasmon(id) : null,
    dock: rvDock,
    padLeft: 78,
    layoutWho: layoutOn ? id : null
  }) : null;
  const followCard = follow && onChat && React.createElement("div", {
    className: "col-span-2 rounded-2xl border-2 border-pink-300 bg-slate-950/95 px-3 py-2",
    "data-assistant-life-room-follow": follow.kind
  }, React.createElement("p", {
    className: `${land ? 'text-[11px]' : 'text-[12px]'} font-bold leading-snug text-pink-50`,
    style: JA_WRAP_STYLE
  }, jaWrap(`${who.name}「${follow.text}」`)), React.createElement("div", {
    className: "mt-1.5 grid grid-cols-2 gap-1.5"
  }, React.createElement("button", {
    type: "button",
    className: "mhl-btn bg-pink-500",
    "data-assistant-life-room-follow-chat": true,
    onClick: () => onChat(id, follow)
  }, "💬 おしゃべりする"), React.createElement("button", {
    type: "button",
    className: "mhl-btn bg-slate-700",
    "data-assistant-life-room-follow-bye": true,
    onClick: () => onFollowDone && onFollowDone()
  }, "またね")));
  const cardSpent = typeof ASSISTANT_LIFE_LINKS.cardInvite === 'function' && onCard && !asleep && assistantLifeHouseCardIds().includes(id) ? assistantLifeCardSpent(id) : null;
  const canCardNow = typeof ASSISTANT_LIFE_LINKS.cardInvite === 'function' && onCard && !asleep && assistantLifeHouseCardIds().includes(id);
  const furnOn = typeof assistantLifeFurnEnabled === 'function' && assistantLifeFurnEnabled() && !!onGiveFurn;
  const beatRow = typeof ASSISTANT_LIFE_LINKS.beatInvite === 'function' && React.createElement(AssistantLifeDoRow, {
    k: "beat",
    icon: "🎵",
    label: asleep ? '起こしてモンヒロビートに誘う' : atBeat ? 'モンヒロビートで会う' : 'モンヒロビートに誘う',
    sub: atBeat && beatFree ? 'いまモンヒロビートにいるので、券なしで一緒に遊べる' : '一緒に演奏する(セッション券を使う)',
    gain: atBeat && beatFree ? '券なし' : '',
    on: () => onBeat(id)
  });
  const cardRow = canCardNow && React.createElement(AssistantLifeDoRow, {
    k: cardSpent ? 'card-spent' : 'card',
    icon: "🃏",
    label: "MFバトルカードで対戦する",
    sub: "MFバトルカードにいる助手と対戦すると、ごほうびアップ",
    gain: `ごほうび ${typeof CARD_LIFE_UP_LABEL !== 'undefined' ? CARD_LIFE_UP_LABEL : 'アップ'}`,
    on: () => onCard(id),
    disabled: !!cardSpent,
    why: cardSpent ? typeof cardLifeSpentText === 'function' ? cardLifeSpentText(cardSpent) : 'ごほうびアップは使い切りました' : ''
  });
  const hotBeat = !!(atBeat && beatFree && !asleep),
    hotCard = !!(canCardNow && !cardSpent);
  const doList = uiV2 && typeof AssistantLifeDoRow === 'function' ? React.createElement("div", {
    "data-assistant-life-room-do-list": true
  }, typeof AssistantLifeBondRoad === 'function' && React.createElement(AssistantLifeBondRoad, {
    id: id,
    points: typeof assistantLifeBondPointsOf === 'function' ? assistantLifeBondPointsOf(id) : null,
    level: lv,
    land: land
  }), React.createElement("p", {
    className: "mt-3 text-[12px] font-black text-amber-200"
  }, who.name, "とできること"), follow && onChat && followCard, hotCard && cardRow, hotBeat && beatRow, typeof AssistantLifePlacePerk === 'function' && w && !asleep && !['cardroom', 'studio'].includes(w.place) && React.createElement(AssistantLifePlacePerk, {
    life: life,
    ids: [id],
    place: w.place,
    land: land,
    onGo: onGoPlace
  }), (() => {
    if (!w || w.place !== 'battle') return null;
    let ti = null;
    try {
      ti = typeof assistantMasmonTrainRowInfo === 'function' ? assistantMasmonTrainRowInfo(id) : null;
    } catch (_) {
      ti = null;
    }
    if (!ti) return null;
    return React.createElement("div", {
      "data-assistant-life-room-train": id
    }, React.createElement(AssistantLifeDoRow, {
      k: "train-watch",
      icon: "👀",
      label: "修行を見る",
      sub: "マスモンの練習試合を見る(今日覚えた技・熟練の伸びが分かる)",
      on: typeof assistantMasmonTrainWatchOpen === 'function' ? () => {
        try {
          assistantMasmonTrainWatchOpen(id);
        } catch (_) {}
      } : null
    }), React.createElement(AssistantLifeDoRow, {
      k: "cheer",
      icon: "📣",
      label: `応援する(今日${ti.perDay - ti.left}/${ti.perDay})`,
      sub: "修行が少し進み、仲良し度も上がる(時間帯に1回)",
      gain: "💗 +",
      disabled: !ti.canCheer,
      why: ti.why || '',
      on: typeof assistantMasmonCheer === 'function' ? () => {
        let r = null;
        try {
          r = assistantMasmonCheer(id);
        } catch (_) {
          r = null;
        }
        setCheerNote(r && r.ok ? `📣 ${r.nick} ${r.tech} 熟練 +1・💗 +${r.bond}` : r && r.why || '');
      } : null
    }), cheerNote && React.createElement("p", {
      className: "mt-1 rounded-lg bg-emerald-900/70 px-2 py-1 text-[11.5px] font-black text-emerald-100",
      "data-assistant-life-room-cheer-msg": id
    }, cheerNote));
  })(), onChat && !follow && React.createElement(AssistantLifeDoRow, {
    k: "chat",
    icon: asleep ? '💤' : '💬',
    label: asleep ? '起こしておしゃべりする' : 'おしゃべりする',
    sub: "話すと仲良し度が少し上がる(1日の上限あり)",
    gain: "💗 +",
    on: () => onChat(id, null)
  }), soloOn && React.createElement(AssistantLifeDoRow, {
    k: "give-solo",
    icon: "🎁",
    label: w && w.group ? `${who.name}だけに贈る` : `${who.name}に贈る`,
    sub: "好きなものは 1.5倍・苦手なものは半分",
    gain: "💗 +",
    on: () => onGiveSolo(id, w && w.group ? w.group.ids : [id]),
    disabled: !canGiveSolo,
    why: "今日はもう贈れません"
  }), w && w.group && React.createElement(AssistantLifeDoRow, {
    k: "give",
    icon: "🎁",
    label: soloOn ? `${w.group.ids.length}人に贈る` : '贈る',
    sub: "一緒にいる組に贈る",
    gain: React.createElement(React.Fragment, null, "🤝 友情Lv +", React.createElement("br", null), "💗 +"),
    on: () => onGive(w.group),
    disabled: !canGive,
    why: "今日はもう贈れません"
  }), !hotBeat && beatRow, !hotCard && cardRow, React.createElement("button", {
    type: "button",
    className: "mt-2 flex min-h-[44px] w-full items-center justify-center gap-1 rounded-2xl border border-white/20 bg-white/5 text-[13px] font-black text-slate-200 active:scale-[.98]",
    "data-assistant-life-room-more": true,
    "aria-expanded": moreOpen,
    onClick: () => {
      ASSISTANT_LIFE_ROOM_MORE.open = !moreOpen;
      setMoreOpen(!moreOpen);
    }
  }, moreOpen ? '閉じる ▲' : 'もっと見る ▼'), moreOpen && React.createElement("div", {
    "data-assistant-life-room-more-list": true
  }, (() => {
    let bi = null;
    try {
      bi = typeof assistantMasmonBattleRowInfo === 'function' ? assistantMasmonBattleRowInfo(id) : null;
    } catch (_) {
      bi = null;
    }
    if (!bi || !(typeof assistantMasmonBattleOpen === 'function')) return null;
    return React.createElement(AssistantLifeDoRow, {
      k: "masmon-battle",
      icon: "⚔",
      label: (bi.label || 'マスモンで対戦(β)').replace(/^⚔\s*/, ''),
      sub: bi.sub || '',
      on: () => {
        try {
          assistantMasmonBattleOpen({
            assistantId: id,
            from: 'room'
          });
        } catch (_) {}
      },
      disabled: !!bi.disabled,
      why: bi.why || ''
    });
  })(), (() => {
    let si = null;
    try {
      si = typeof assistantLifeSuccessRowInfo === 'function' ? assistantLifeSuccessRowInfo(id) : null;
    } catch (_) {
      si = null;
    }
    if (!si) return null;
    return React.createElement(AssistantLifeDoRow, {
      k: "monhero-success",
      icon: "🌱",
      label: si.label.replace(/^🌱\s*/, ''),
      sub: si.sub,
      on: () => {
        try {
          assistantLifeSuccessOpen({
            assistantId: id,
            from: 'room'
          });
        } catch (_) {}
      }
    });
  })(), w && w.group ? React.createElement(AssistantLifeDoRow, {
    k: "watch",
    icon: "👀",
    label: home ? '見守る' : '見守りに行く',
    sub: "組のおしゃべりを見る(同じ組は時間帯に1回)",
    gain: React.createElement(React.Fragment, null, "🤝 友情Lv +", React.createElement("br", null), "💗 +"),
    on: () => onWatch(w.group),
    disabled: !canWatch,
    why: "この時間帯はもう見守りました"
  }) : React.createElement(AssistantLifeDoRow, {
    k: "peek",
    icon: "👀",
    label: "ようすを見る",
    sub: "ひとりごとや、あなたへのひとこと(時間帯に1回)",
    on: () => onPeek(id),
    disabled: !canWatch,
    why: "この時間帯はもう見ました"
  }), (!w || !w.group || soloOn) && React.createElement(AssistantLifeDoRow, {
    k: "invite",
    icon: "📣",
    label: asleep ? 'そっと声をかける' : '声をかける',
    sub: "さみしそうなときは、次の時間にだれかのところへ行く",
    on: () => onInvite(id),
    disabled: !!(w && w.reason === 'distance'),
    why: "いまは遠くにいて声が届きません"
  }), React.createElement(AssistantLifeDoRow, {
    k: "masmon",
    icon: "🐾",
    label: `${who.name}のマスモン${allTeamN ? ` ${allTeamN}体` : ''}`,
    sub: "育ち方・編成を見る",
    on: onMasmon ? () => onMasmon(id) : null,
    why: "まだ見られません"
  }), (() => {
    let pi = null;
    try {
      pi = typeof assistantLifePlanRowInfo === 'function' ? assistantLifePlanRowInfo(id) : null;
    } catch (_) {
      pi = null;
    }
    return pi ? React.createElement(AssistantLifeDoRow, {
      k: "plan",
      icon: "📅",
      label: "次の行き先を決める",
      sub: pi.sub,
      on: () => assistantLifePlanOpen({
        who: id
      })
    }) : null;
  })(), furnOn && React.createElement(AssistantLifeDoRow, {
    k: "furn",
    icon: "🪑",
    label: "部屋の家具",
    sub: `置いてある家具 ${rvFurn.length}個`,
    on: () => setFurnOpen(true)
  })), React.createElement("p", {
    className: "mt-3 text-[11px] font-black text-slate-300"
  }, "詳しく")) : null;
  if (uiV2 && typed && typeof AssistantLifeRoomTyped === 'function' && typeof assistantLifeTypedRoomOn === 'function' && assistantLifeTypedRoomOn()) {
    const groupIds = w && w.group ? w.group.ids : [id];
    const giveSolo = soloOn && canGiveSolo,
      giveGroup = !!(w && w.group && canGive);
    const give = giveSolo ? {
      k: 'give-solo',
      on: () => onGiveSolo(id, groupIds)
    } : giveGroup ? {
      k: 'give',
      on: () => onGive(w.group)
    } : {
      k: soloOn ? 'give-solo' : 'give',
      disabled: true,
      why: soloOn || w && w.group ? '今日はもう贈れません' : '一緒にいる2人に贈れます(いまはひとり)'
    };
    const distant = !!(w && w.reason === 'distance');
    const talk = {
      label: asleep ? 'そっと話しかける' : `${who.name}と話す`,
      on: () => onInvite(id),
      disabled: distant,
      why: distant ? 'いまは遠くにいて声が届きません' : ''
    };
    const beatOn = typeof ASSISTANT_LIFE_LINKS.beatInvite === 'function';
    let battleInfo = null;
    try {
      battleInfo = typeof assistantMasmonBattleRowInfo === 'function' && typeof assistantMasmonBattleOpen === 'function' ? assistantMasmonBattleRowInfo(id) : null;
    } catch (_) {
      battleInfo = null;
    }
    let succInfo = null;
    try {
      succInfo = typeof assistantLifeSuccessRowInfo === 'function' ? assistantLifeSuccessRowInfo(id) : null;
    } catch (_) {
      succInfo = null;
    }
    const play = [...(beatOn ? [{
      k: 'beat',
      icon: '🎵',
      label: atBeat ? 'モンヒロビートで会う' : 'モンヒロビートに誘う',
      sub: atBeat && beatFree ? 'いまモンヒロビートにいるので、券なしで一緒に遊べる' : '一緒に演奏する(セッション券を使う)',
      go: '誘う',
      gain: '💗+',
      on: () => onBeat(id)
    }] : []), ...(canCardNow ? [{
      k: cardSpent ? 'card-spent' : 'card',
      icon: '🃏',
      label: 'MFバトルカードで対戦する',
      sub: 'MFバトルカードにいる助手と対戦すると、ごほうびアップ',
      go: '誘う',
      gain: 'アップ',
      on: () => onCard(id),
      disabled: !!cardSpent,
      why: cardSpent ? typeof cardLifeSpentText === 'function' ? cardLifeSpentText(cardSpent) : 'ごほうびアップは使い切りました' : ''
    }] : []), ...(battleInfo ? [{
      k: 'masmon-battle',
      icon: '⚔',
      label: (battleInfo.label || 'マスモンで対戦(β)').replace(/^⚔\s*/, ''),
      sub: battleInfo.sub || '',
      go: '誘う',
      on: () => {
        try {
          assistantMasmonBattleOpen({
            assistantId: id,
            from: 'room'
          });
        } catch (_) {}
      },
      disabled: !!battleInfo.disabled,
      why: battleInfo.why || ''
    }] : []), ...(succInfo ? [{
      k: 'monhero-success',
      icon: '🌱',
      label: succInfo.label.replace(/^🌱\s*/, ''),
      sub: succInfo.sub,
      go: '誘う',
      on: () => {
        try {
          assistantLifeSuccessOpen({
            assistantId: id,
            from: 'room'
          });
        } catch (_) {}
      }
    }] : [])];
    let planInfo = null;
    try {
      planInfo = typeof assistantLifePlanRowInfo === 'function' ? assistantLifePlanRowInfo(id) : null;
    } catch (_) {
      planInfo = null;
    }
    const more = [w && w.group ? {
      k: 'watch',
      icon: '👀',
      label: home ? '見守る' : '見守りに行く',
      short: '見守る',
      sub: '組のおしゃべりを見る(同じ組は時間帯に1回)',
      go: '見る',
      gain: '🤝💗+',
      on: () => onWatch(w.group),
      disabled: !canWatch,
      why: 'この時間帯はもう見守りました'
    } : {
      k: 'peek',
      icon: '👀',
      label: 'ようすを見る',
      short: 'ようす',
      sub: 'ひとりごとや、あなたへのひとこと(時間帯に1回)',
      go: '見る',
      on: () => onPeek(id),
      disabled: !canWatch,
      why: 'この時間帯はもう見ました'
    }, ...(onChat && !follow ? [{
      k: 'chat',
      icon: asleep ? '💤' : '💬',
      label: asleep ? '起こしておしゃべりする' : 'おしゃべりする',
      short: 'おしゃべり',
      sub: '話すと仲良し度が少し上がる(1日の上限あり)',
      go: '話す',
      gain: '💗+',
      on: () => onChat(id, null)
    }] : []), {
      k: 'masmon',
      icon: '🐾',
      label: `${who.name}のマスモン${allTeamN ? ` ${allTeamN}体` : ''}`,
      short: 'マスモン',
      sub: '育ち方・編成を見る',
      go: '見る',
      on: onMasmon ? () => onMasmon(id) : null,
      why: 'まだ見られません'
    }, ...(planInfo ? [{
      k: 'plan',
      icon: '📅',
      label: '次の行き先を決める',
      short: '予定',
      sub: planInfo.sub,
      go: '決める',
      on: () => assistantLifePlanOpen({
        who: id
      })
    }] : []), ...(furnOn ? [{
      k: 'furn',
      icon: '🪑',
      label: '部屋の家具',
      short: '家具',
      sub: `置いてある家具 ${rvFurn.length}個`,
      go: '開く',
      on: () => setFurnOpen(true)
    }] : [])];
    let trainInfo = null;
    try {
      trainInfo = w && w.place === 'battle' && typeof assistantMasmonTrainRowInfo === 'function' ? assistantMasmonTrainRowInfo(id) : null;
    } catch (_) {
      trainInfo = null;
    }
    const perk = typeof AssistantLifePlacePerk === 'function' && w && !asleep && !['home', 'cardroom', 'studio'].includes(w.place) ? React.createElement(AssistantLifePlacePerk, {
      life: life,
      ids: [id],
      place: w.place,
      land: land,
      onGo: onGoPlace
    }) : null;
    const hot = trainInfo || perk || atBeat && beatFree && !asleep ? React.createElement(React.Fragment, null, atBeat && beatFree && !asleep && React.createElement(AssistantLifeRoomTypedRow, {
      k: "beat-free",
      icon: "🎵",
      label: "モンヒロビートで会う",
      sub: "いまモンヒロビートにいるので、券なしで一緒に遊べる",
      go: "会う",
      gain: "券なし",
      on: () => onBeat(id)
    }), trainInfo && React.createElement("div", {
      "data-assistant-life-room-train": id
    }, React.createElement(AssistantLifeRoomTypedRow, {
      k: "train-watch",
      icon: "👀",
      label: "修行を見る",
      sub: "マスモンの練習試合を見る(今日覚えた技・熟練の伸びが分かる)",
      go: "見る",
      on: typeof assistantMasmonTrainWatchOpen === 'function' ? () => {
        try {
          assistantMasmonTrainWatchOpen(id);
        } catch (_) {}
      } : null
    }), React.createElement(AssistantLifeRoomTypedRow, {
      k: "cheer",
      icon: "📣",
      label: `応援する(今日${trainInfo.perDay - trainInfo.left}/${trainInfo.perDay})`,
      sub: "修行が少し進み、仲良し度も上がる(時間帯に1回)",
      go: "応援",
      gain: "💗+",
      disabled: !trainInfo.canCheer,
      why: trainInfo.why || '',
      on: typeof assistantMasmonCheer === 'function' ? () => {
        let r = null;
        try {
          r = assistantMasmonCheer(id);
        } catch (_) {
          r = null;
        }
        setCheerNote(r && r.ok ? `📣 ${r.nick} ${r.tech} 熟練 +1・💗 +${r.bond}` : r && r.why || '');
      } : null
    }), cheerNote && React.createElement("div", {
      className: "alu-n",
      "data-assistant-life-room-cheer-msg": id
    }, cheerNote)), perk) : null;
    const followNode = follow && onChat ? React.createElement("div", {
      className: "alu-card",
      "data-assistant-life-room-follow": follow.kind
    }, React.createElement("div", {
      className: "alu-t"
    }, who.name, "「", follow.text, "」"), React.createElement("div", {
      style: {
        display: 'flex',
        gap: 8,
        marginTop: 8
      }
    }, React.createElement(AluBtn, {
      onClick: () => onChat(id, follow),
      "data-assistant-life-room-follow-chat": true
    }, "おしゃべりする"), React.createElement(AluBtn, {
      onClick: () => onFollowDone && onFollowDone(),
      "data-assistant-life-room-follow-bye": true
    }, "またね"))) : null;
    const rhythm = (() => {
      try {
        const sh = assistantLifeRhythmShiftOn((ASSISTANT_LIFE_STORE.state.rhythm || {})[id], assistantLifeDayKey());
        const rh = ASSISTANT_LIFE_RHYTHM[id];
        return rh ? `🕰 生活のリズム: ${rh.label}${Math.abs(sh) >= 0.3 ? `(いまは ${assistantLifeRhythmLabel(sh)})` : ''}` : '';
      } catch (_) {
        return '';
      }
    })();
    const feel = asleep ? '💤 ぐっすり寝ている' : w && w.reason === 'lonely' ? '💭 さみしそう(だれか来てほしい)' : mood ? `気分: ${mood}` : '';
    const statusLine = [`${where}${groupNames ? `(${groupNames})` : ''}`, !home && slotDef ? `⏱ ${slotDef.to % 24}時までいる` : '', feel].filter(Boolean).join(' · ');
    const details = React.createElement("div", {
      "data-assistant-life-room-details": true,
      style: {
        marginTop: 8
      }
    }, React.createElement("div", {
      className: "alu-n"
    }, "詳しく"), React.createElement(AluRow, {
      text: `友情Lv ${friends.map(f => `${assistantLifeName(f.id)} Lv${f.lv}`).join('・')}`,
      note: "1番仲のいい3人"
    }), sess ? React.createElement(AluRow, {
      text: `セッションLv${sess.level}`,
      note: `一緒に ${sess.lives}回`
    }) : null, rhythm ? React.createElement(AluRow, {
      text: rhythm.replace(/^🕰 /, ''),
      note: ""
    }) : null, typeof AssistantLifeRoomTypedLikes === 'function' && React.createElement(AssistantLifeRoomTypedLikes, {
      id: id
    }), typeof amgpOn === 'function' && amgpOn() && typeof assistantMasmonNoteOpen === 'function' && React.createElement(AluRow, {
      text: "育成ノート",
      note: "予定を組む・疲れとストレスを見る",
      action: React.createElement(AluBtn, {
        onClick: () => assistantMasmonNoteOpen(id),
        "data-amgp-room-link": true
      }, "開く")
    }), soloOn && typeof AssistantLifeRoomTypedCheki === 'function' && React.createElement(AssistantLifeRoomTypedCheki, {
      id: id
    }), React.createElement("div", {
      className: "alu-n",
      style: {
        marginTop: 6
      }
    }, "今日あったこと"), items.length ? items.map((x, i) => React.createElement(AluRow, {
      key: i,
      text: x.text,
      note: x.t
    })) : React.createElement("div", {
      className: "alu-n"
    }, "まだありません"));
    const typedScene = typeof AssistantLifeRoomScene === 'function' ? React.createElement(AssistantLifeRoomScene, {
      id: id,
      look: typeof assistantLifeTimeLook === 'function' ? assistantLifeTimeLook() : 'noon',
      land: land,
      people: people,
      sleepIds: sleepIds,
      away: away,
      team: rvTeam,
      furn: rvFurn,
      bubble: follow && follow.text ? follow.text : '',
      title: "",
      sub: "",
      onPerson: null,
      onMasmon: onMasmon ? () => onMasmon(id) : null,
      dock: null,
      layoutWho: layoutOn ? id : null,
      hero: true
    }) : null;
    const canGiveAny = !give.disabled;
    return React.createElement("div", {
      className: "absolute inset-0",
      style: {
        zIndex: 25
      },
      "data-assistant-life-room-sheet": id
    }, React.createElement(AssistantLifeRoomTyped, {
      id: id,
      who: who,
      land: land,
      tabs: typed.tabs,
      tab: typed.tab,
      onTab: typed.onTab,
      onBack: onClose,
      scene: typedScene,
      lv: lv,
      sleeping: asleep,
      statusLine: statusLine,
      talk: talk,
      give: give,
      play: play,
      hot: hot,
      follow: followNode,
      rel: typeof AssistantLifeRelSheetRow === 'function' ? React.createElement(AssistantLifeRelSheetRow, {
        id: id,
        state: roomState,
        peerSt: peerSt,
        onMediate: onMediate,
        onView: onRelView
      }) : null,
      more: more,
      details: details,
      moreOpen: moreOpen,
      onMore: () => {
        ASSISTANT_LIFE_ROOM_MORE.open = !moreOpen;
        setMoreOpen(!moreOpen);
      },
      result: typed.result,
      onResultClose: typed.onResultClose,
      nextAfter: canGiveAny ? {
        label: '贈る',
        on: give.on
      } : null
    }), furnOpen && typeof AssistantLifeFurnSheet === 'function' && React.createElement(AssistantLifeFurnSheet, {
      id: id,
      furnItems: furnItems || {},
      onGiveFurn: onGiveFurn,
      land: land,
      onClose: () => setFurnOpen(false),
      onTalk: (talk2, text) => {
        setFurnOpen(false);
        if (onFurnTalk) onFurnTalk(talk2, text);
      },
      onLayout: layoutOn ? () => {
        setFurnOpen(false);
        setLayoutOpen(true);
      } : null
    }), layoutOpen && layoutOn && typeof AssistantLifeRoomEditor === 'function' && React.createElement(AssistantLifeRoomEditor, {
      id: id,
      land: land,
      onClose: () => setLayoutOpen(false),
      room: {
        look: typeof assistantLifeTimeLook === 'function' ? assistantLifeTimeLook() : 'noon',
        people,
        sleepIds,
        away,
        team: rvTeam
      }
    }));
  }
  return React.createElement("div", {
    className: "absolute inset-0",
    style: {
      zIndex: 25
    },
    "data-assistant-life-room-sheet": id
  }, !furnOpen && !layoutOpen && React.createElement("button", {
    type: "button",
    "aria-label": "戻る",
    "data-assistant-life-roomview-close": true,
    "data-assistant-life-room-close": uiV2 ? '' : undefined,
    onClick: onClose,
    className: "absolute z-[40] min-h-[44px] rounded-xl border border-pink-300/60 bg-slate-950/85 px-2.5 py-1.5 text-[12px] font-black text-pink-100 active:scale-95",
    style: {
      left: 'calc(10px + env(safe-area-inset-left))',
      top: land ? 6 : 'calc(8px + env(safe-area-inset-top))'
    }
  }, "← 戻る"), land ? rvScene && React.createElement("div", {
    className: "absolute inset-y-0 left-0 bg-[#0b1020]",
    style: {
      width: rvSheetW === '42%' ? '58%' : '50%'
    }
  }, rvScene) : null, React.createElement("div", {
    ref: scrollRef,
    className: land ? 'contents' : 'absolute inset-0 overflow-y-auto overflow-x-hidden bg-[#0b1020]',
    "data-assistant-life-roomview-scroll": true
  }, !land && rvScene && React.createElement("div", {
    style: {
      height: uiV2 ? 'min(70vh, 150vw)' : 'min(calc(100% - 52px), max(470px, 132vw))'
    }
  }, rvScene), React.createElement("div", {
    ref: sheetRef,
    className: "mhl-sheet",
    style: land ? {
      left: 'auto',
      width: rvSheetW,
      top: 0,
      maxHeight: '100%',
      borderRadius: '22px 0 0 22px',
      borderTop: 0,
      borderLeft: '2px solid #f9a8d4',
      paddingTop: 10
    } : {
      position: 'relative',
      maxHeight: 'none',
      zIndex: 1
    }
  }, !uiV2 && React.createElement("p", {
    className: "mhl-en"
  }, "ROOM · ", String(who.id).toUpperCase()), !uiV2 && React.createElement("p", {
    className: "text-[21px] font-black"
  }, who.name, "の部屋"), React.createElement("p", {
    className: "mt-1 max-w-[62%] text-[12px] font-bold",
    style: {
      ...JA_WRAP_STYLE,
      ...(land ? {
        maxWidth: 'none'
      } : {})
    },
    "data-assistant-life-room-where": true
  }, jaWrap(where), groupNames && (w.group.ids.length <= 2 ? React.createElement(React.Fragment, null, " ・ ", React.createElement("span", {
    className: "whitespace-nowrap"
  }, w.group.ids.length, "人(", groupNames, ")")) : React.createElement(React.Fragment, null, " ・ ", w.group.ids.length, "人(", React.createElement(AssistantLifeNames, {
    text: groupNames
  }), ")"))), !home && React.createElement("p", {
    className: "text-[11px] font-bold text-violet-200"
  }, "⏱ ", slotDef ? `${slotDef.to % 24}時まで` : '', "いる"), (() => {
    const sh = assistantLifeRhythmShiftOn((ASSISTANT_LIFE_STORE.state.rhythm || {})[id], assistantLifeDayKey());
    const rh = ASSISTANT_LIFE_RHYTHM[id];
    return React.createElement("p", {
      className: "text-[10.5px] font-bold text-sky-200",
      "data-assistant-life-room-rhythm": assistantLifeRhythmLabel(sh)
    }, "🕰 生活のリズム: ", rh ? rh.label : '', Math.abs(sh) >= 0.3 ? `(いまは ${assistantLifeRhythmLabel(sh)})` : '');
  })(), typeof assistantLifeBodyCondShort === 'function' && assistantLifeBodyCondShort(id) && React.createElement("p", {
    className: "text-[11px] font-bold text-rose-200",
    "data-assistant-life-room-cond": id
  }, assistantLifeBodyCondShort(id)), asleep ? React.createElement("p", {
    className: "text-[11px] font-bold text-indigo-200",
    "data-assistant-life-room-asleep": true
  }, "💤 ぐっすり寝ている") : w && w.reason === 'lonely' ? React.createElement("p", {
    className: "text-[11px] font-bold text-amber-200"
  }, "💭 さみしそう(だれか来てほしい)") : mood ? React.createElement("p", {
    className: "text-[11px] font-bold text-pink-200"
  }, "気分: ", mood) : null, typeof AssistantLifeRelSheetRow === 'function' && React.createElement(AssistantLifeRelSheetRow, {
    id: id,
    state: roomState,
    peerSt: peerSt,
    onMediate: onMediate,
    onView: onRelView
  }), doList, React.createElement("div", {
    className: uiV2 ? 'mt-1' : land ? 'mt-2' : 'mt-8'
  }, lv != null && !uiV2 && React.createElement("div", {
    className: "mhl-row"
  }, React.createElement("span", {
    className: "k"
  }, "💗 仲良し度"), React.createElement("b", null, "Lv", lv)), React.createElement("div", {
    className: "mhl-row"
  }, React.createElement("span", {
    className: "k"
  }, "🤝 友情Lv"), React.createElement("span", {
    className: "flex flex-wrap gap-x-3 text-[11px]"
  }, friends.map(f => React.createElement("span", {
    key: f.id
  }, assistantLifeName(f.id), " ", React.createElement("b", {
    className: f.lv >= 5 ? 'text-pink-300' : f.lv >= 3 ? 'text-amber-300' : ''
  }, "Lv", f.lv))))), typeof AssistantLifeGiftLikesRow === 'function' && React.createElement(AssistantLifeGiftLikesRow, {
    id: id,
    compact: land
  }), !uiV2 && typeof AssistantMasmonRoomRow === 'function' && React.createElement(AssistantMasmonRoomRow, {
    id: id,
    onOpen: onMasmon
  }), typeof AssistantMasmonNoteRoomLink === 'function' && React.createElement(AssistantMasmonNoteRoomLink, {
    id: id
  }), soloOn && typeof AssistantLifeChekiRow === 'function' && React.createElement(AssistantLifeChekiRow, {
    pair: [id]
  }), sess && React.createElement("div", {
    className: "mhl-row",
    "data-assistant-life-room-session-row": true
  }, React.createElement("span", {
    className: "k"
  }, "🎵 セッション"), React.createElement("b", null, "セッションLv", sess.level), React.createElement("span", {
    className: "ml-auto text-[10px] text-slate-300"
  }, "一緒に ", sess.lives, "回")), React.createElement("div", {
    className: "py-1.5"
  }, React.createElement("p", {
    className: "text-[10.5px] font-black text-slate-300"
  }, "今日あったこと"), items.length ? items.map((x, i) => React.createElement("p", {
    key: i,
    className: "text-[11px] font-bold text-slate-100"
  }, React.createElement("b", {
    className: "mr-1.5 text-amber-200"
  }, x.t), React.createElement(AssistantLifeChunks, {
    text: x.text
  }))) : React.createElement("p", {
    className: "text-[11px] text-slate-400"
  }, "まだありません"))), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-1.5",
    "data-assistant-life-room-acts": true,
    style: land && !uiV2 ? {
      position: 'sticky',
      bottom: -10,
      zIndex: 6,
      background: '#0b1020',
      paddingTop: 6,
      paddingBottom: 6,
      marginBottom: -4,
      boxShadow: '0 -14px 12px #0b1020'
    } : undefined
  }, !uiV2 && followCard, !uiV2 && React.createElement(React.Fragment, null, w && w.group ? React.createElement("button", {
    type: "button",
    className: "mhl-btn mhl-watch",
    "data-assistant-life-room-act": "watch",
    disabled: !canWatch,
    onClick: () => onWatch(w.group)
  }, canWatch ? home ? '👀 見守る' : '👀 見守りに行く' : uiV2 ? '今日は見守り済み' : '見守りました') : React.createElement("button", {
    type: "button",
    className: "mhl-btn mhl-watch",
    "data-assistant-life-room-act": "peek",
    disabled: !canWatch,
    onClick: () => onPeek(id)
  }, canWatch ? '👀 ようすを見る' : uiV2 ? '今日は確認済み' : '見た'), (!w || !w.group || soloOn) && React.createElement("button", {
    type: "button",
    className: "mhl-btn mhl-call",
    "data-assistant-life-room-act": "invite",
    disabled: w && w.reason === 'distance',
    onClick: () => onInvite(id)
  }, asleep ? '💤 そっと声をかける' : '💬 声をかける'), w && w.group && React.createElement("button", {
    type: "button",
    className: "mhl-btn mhl-give",
    "data-assistant-life-room-act": "give",
    disabled: !canGive,
    onClick: () => onGive(w.group)
  }, soloOn ? '🎁 2人に贈る' : '🎁 贈る'), soloOn && React.createElement("button", {
    type: "button",
    className: `mhl-btn mhl-give ${w && w.group ? '' : 'col-span-2'}`,
    "data-assistant-life-room-act": "give-solo",
    disabled: !canGiveSolo,
    onClick: () => onGiveSolo(id, w && w.group ? w.group.ids : [id]),
    style: {
      background: 'linear-gradient(90deg,#db2777,#be185d)'
    }
  }, w && w.group ? `🎁 ${who.name}だけに贈る` : `🎁 ${who.name}に贈る`), onChat && !follow && React.createElement("button", {
    type: "button",
    className: "mhl-btn mhl-call col-span-2",
    "data-assistant-life-room-act": "chat",
    onClick: () => onChat(id, null)
  }, asleep ? uiV2 ? `💤 ${who.name}を起こしておしゃべり` : '💤 起こしておしゃべり' : uiV2 ? `💬 ${who.name}とおしゃべりする` : '💬 おしゃべりする'), typeof ASSISTANT_LIFE_LINKS.beatInvite === 'function' && React.createElement("button", {
    type: "button",
    className: "mhl-btn mhl-beat col-span-2",
    "data-assistant-life-room-act": "beat",
    onClick: () => onBeat(id)
  }, asleep ? '🎵 起こしてモンヒロビートに誘う' : atBeat && beatFree ? React.createElement(React.Fragment, null, "🎵 会いに行く", React.createElement("em", {
    className: "ml-1 rounded-full bg-amber-300 px-1.5 text-[10px] not-italic text-amber-950",
    "data-assistant-life-room-free": true
  }, "券なし")) : uiV2 ? `🎵 ${who.name}とモンヒロビート` : '🎵 一緒にモンヒロビート'), typeof assistantLifeFurnEnabled === 'function' && assistantLifeFurnEnabled() && onGiveFurn && React.createElement("button", {
    type: "button",
    className: "mhl-btn col-span-2 bg-gradient-to-r from-amber-500 to-orange-600",
    "data-assistant-life-room-act": "furn",
    onClick: () => setFurnOpen(true)
  }, "🪑 部屋の家具"), typeof ASSISTANT_LIFE_LINKS.cardInvite === 'function' && onCard && !asleep && assistantLifeHouseCardIds().includes(id) && (assistantLifeCardSpent(id) ? React.createElement("button", {
    type: "button",
    disabled: true,
    className: "mhl-btn col-span-2 cursor-not-allowed bg-slate-600 text-slate-200 opacity-80",
    "data-assistant-life-room-act": "card-spent"
  }, typeof cardLifeSpentText === 'function' ? cardLifeSpentText(assistantLifeCardSpent(id)) : '🃏 ごほうびアップは使い切りました') : React.createElement("button", {
    type: "button",
    className: "mhl-btn mhl-card col-span-2",
    "data-assistant-life-room-act": "card",
    onClick: () => onCard(id)
  }, "🃏 MFバトルカードで対戦する ", React.createElement("span", {
    className: "mhl-card-up"
  }, "ごほうびアップ")))), !uiV2 && React.createElement("button", {
    type: "button",
    "data-assistant-life-room-close": true,
    "data-mhl-sheet-close": true,
    onClick: onClose,
    className: "col-span-2 min-h-[44px] w-full rounded-xl border border-slate-600 text-[12px] font-black text-slate-300 active:scale-[.98]"
  }, "閉じる")))), furnOpen && typeof AssistantLifeFurnSheet === 'function' && React.createElement(AssistantLifeFurnSheet, {
    id: id,
    furnItems: furnItems || {},
    onGiveFurn: onGiveFurn,
    land: land,
    onClose: () => setFurnOpen(false),
    onTalk: (talk, text) => {
      setFurnOpen(false);
      if (onFurnTalk) onFurnTalk(talk, text);
    },
    onLayout: layoutOn ? () => {
      setFurnOpen(false);
      setLayoutOpen(true);
    } : null
  }), layoutOpen && layoutOn && typeof AssistantLifeRoomEditor === 'function' && React.createElement(AssistantLifeRoomEditor, {
    id: id,
    land: land,
    onClose: () => setLayoutOpen(false),
    room: {
      look: typeof assistantLifeTimeLook === 'function' ? assistantLifeTimeLook() : 'noon',
      people,
      sleepIds,
      away,
      team: rvTeam
    }
  }));
}
const ASSISTANT_LIFE_STAND_BOX = new Map();
const assistantLifeStandFrameSrc = src => {
  const s = String(src || '');
  const m = /\/assistant\/(stand-[a-z0-9-]+)\/([a-z]+)_([a-z]+)\.(png|webp)/i.exec(s);
  if (!m || m[3] === 'normal') return src;
  return s.replace(`/${m[1]}/${m[2]}_${m[3]}.${m[4]}`, `/${m[1]}/${m[2]}_normal.${m[4]}`);
};
const assistantLifeStandBox = src => new Promise(res => {
  if (ASSISTANT_LIFE_STAND_BOX.has(src)) {
    res(ASSISTANT_LIFE_STAND_BOX.get(src));
    return;
  }
  const frameSrc = assistantLifeStandFrameSrc(src);
  if (frameSrc !== src) {
    assistantLifeStandBox(frameSrc).then(box => {
      ASSISTANT_LIFE_STAND_BOX.set(src, box);
      res(box);
    });
    return;
  }
  const im = new Image();
  im.onload = () => {
    const whole = im.naturalWidth && im.naturalHeight ? {
      t: 0,
      b: 1,
      l: 0,
      r: 1,
      ar: im.naturalWidth / im.naturalHeight
    } : null;
    let c = null;
    try {
      const W = 96,
        H = Math.max(1, Math.round(96 * im.naturalHeight / im.naturalWidth));
      c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d');
      g.drawImage(im, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H).data;
      let t = H,
        b = -1,
        l = W,
        r = -1;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 40) {
        if (y < t) t = y;
        if (y > b) b = y;
        if (x < l) l = x;
        if (x > r) r = x;
      }
      const box = b < 0 ? whole : {
        t: t / H,
        b: (b + 1) / H,
        l: l / W,
        r: (r + 1) / W,
        ar: im.naturalWidth / im.naturalHeight
      };
      ASSISTANT_LIFE_STAND_BOX.set(src, box);
      res(box);
    } catch (_) {
      ASSISTANT_LIFE_STAND_BOX.set(src, whole);
      res(whole);
    }
    if (c) {
      c.width = 0;
      c.height = 0;
    }
  };
  im.onerror = () => {
    ASSISTANT_LIFE_STAND_BOX.set(src, null);
    res(null);
  };
  im.src = src;
});
const ASSISTANT_LIFE_STAND_FACE = Object.freeze({
  mua: {
    top: 0.145,
    eye: 0.3275,
    chin: 0.425,
    m: 0.724
  },
  kiki: {
    top: 0.195,
    eye: 0.46,
    chin: 0.595,
    m: 0.847
  },
  momosuke: {
    top: 0.075,
    eye: 0.3925,
    chin: 0.535,
    m: 1.022
  },
  dra: {
    head: true,
    top: 0.10,
    eye: 0.46,
    m: 2.017
  },
  atsu: {
    top: 0.09,
    eye: 0.31,
    chin: 0.435,
    m: 0.895
  },
  kyuko: {
    top: 0.01,
    eye: 0.40,
    chin: 0.56,
    m: 1.040,
    fit: 0.95
  },
  sorashido: {
    top: 0.01,
    eye: 0.2455,
    chin: 0.3739,
    m: 0.956
  },
  erubin: {
    top: 0.01,
    eye: 0.2325,
    chin: 0.46,
    m: 1.224
  }
});
const ASSISTANT_LIFE_STAND_EC = 0.1639;
const ASSISTANT_LIFE_STAND_FACE_LEN = 2.63;
const ASSISTANT_LIFE_STAND_CUT = Object.freeze({
  above: 0.55,
  below: 1.8,
  fade: 0.45
});
const ASSISTANT_LIFE_STAND_FACE_OUTFIT = Object.freeze({
  halloween: {
    mua: {
      top: 0.2,
      eye: 0.358,
      chin: 0.433,
      m: 0.557,
      above: 0.85
    },
    kiki: {
      top: 0.217,
      eye: 0.412,
      chin: 0.498,
      m: 0.54,
      above: 0.95
    },
    momosuke: {
      top: 0.065,
      eye: 0.39,
      chin: 0.508,
      m: 0.846
    }
  },
  'card-master': {
    mua: {
      top: 0.09,
      eye: 0.22,
      chin: 0.295,
      m: 0.55
    }
  },
  sekiyuou: {
    erubin: {
      top: 0.02,
      eye: 0.225,
      chin: 0.47,
      m: 1.25
    }
  },
  hosei: {
    sorashido: {
      top: 0.015,
      eye: 0.345,
      chin: 0.55,
      m: 1.248
    }
  },
  'stand-normal': {
    mua: {
      top: 0.1592,
      eye: 0.3668,
      chin: 0.4305,
      m: 0.58,
      cx: 0.5339,
      hl: 3.60,
      hr: 4.30,
      above: 0.7
    },
    momosuke: {
      top: 0.0635,
      eye: 0.3248,
      chin: 0.4296,
      m: 0.78,
      cx: 0.5051,
      hl: 3.02,
      hr: 3.14,
      above: 0.7
    },
    kiki: {
      top: 0.0879,
      eye: 0.3357,
      chin: 0.4301,
      m: 0.904,
      cx: 0.5388,
      hl: 2.08,
      hr: 1.83
    },
    atsu: {
      top: 0.0726,
      eye: 0.3274,
      chin: 0.4296,
      m: 0.76,
      cx: 0.4669,
      hl: 2.29,
      hr: 2.13
    },
    kyuko: {
      top: 0.0584,
      eye: 0.3167,
      chin: 0.4297,
      m: 0.949,
      cx: 0.5084,
      hl: 2.22,
      hr: 2.28
    },
    sorashido: {
      top: 0.0008,
      eye: 0.2722,
      chin: 0.4301,
      m: 1.175,
      cx: 0.4165,
      hl: 1.38,
      hr: 1.30
    },
    erubin: {
      top: 0.0109,
      eye: 0.2535,
      chin: 0.4303,
      m: 1.316,
      cx: 0.4834,
      hl: 1.28,
      hr: 1.24
    }
  },
  'stand-sekiyuou': {
    erubin: {
      top: 0.0034,
      eye: 0.285,
      chin: 0.43,
      m: 1.079,
      cx: 0.5166,
      hl: 1.73,
      hr: 1.72
    }
  },
  'stand-hosei': {
    sorashido: {
      top: 0.0227,
      eye: 0.2938,
      chin: 0.4301,
      m: 1.059,
      cx: 0.3906,
      hl: 1.91,
      hr: 1.84
    }
  },
  'stand-halloween': {
    mua: {
      top: 0.1808,
      eye: 0.3718,
      chin: 0.4301,
      m: 0.541,
      cx: 0.5108,
      hl: 4.20,
      hr: 4.20,
      above: 0.95
    },
    momosuke: {
      top: 0.0614,
      eye: 0.312,
      chin: 0.4303,
      m: 0.88,
      cx: 0.5274,
      hl: 2.99,
      hr: 2.61,
      above: 0.95
    },
    kiki: {
      top: 0.1495,
      eye: 0.3352,
      chin: 0.4305,
      m: 0.709,
      cx: 0.5304,
      hl: 2.84,
      hr: 2.20,
      above: 0.95
    }
  },
  'stand-card-master': {
    mua: {
      top: 0.116,
      eye: 0.3209,
      chin: 0.4298,
      m: 1.01,
      cx: 0.4725,
      hl: 3.80,
      hr: 3.65,
      above: 0.75
    }
  },
  winter: {
    kyuko: {
      top: 0.004,
      eye: 0.132,
      chin: 0.191,
      m: 0.441
    }
  },
  'stand-winter': {
    kyuko: {
      top: 0.0125,
      eye: 0.3308,
      chin: 0.43,
      m: 0.738,
      cx: 0.5292,
      hl: 2.23,
      hr: 2.66
    }
  },
  twintail: {
    kiki: {
      top: 0.112,
      eye: 0.183,
      chin: 0.244,
      m: 0.383,
      above: 0.95
    }
  },
  'stand-twintail': {
    kiki: {
      top: 0.1823,
      eye: 0.3406,
      chin: 0.4299,
      m: 0.664,
      cx: 0.5227,
      hl: 1.84,
      hr: 1.80,
      above: 0.95
    }
  },
  santa: {
    mua: {
      top: 0.1007,
      eye: 0.2132,
      chin: 0.2677,
      m: 0.406,
      above: 0.95
    },
    kiki: {
      top: 0.0941,
      eye: 0.1797,
      chin: 0.2325,
      m: 0.393,
      above: 0.95
    },
    momosuke: {
      top: 0.0735,
      eye: 0.1865,
      chin: 0.2374,
      m: 0.379,
      above: 0.95
    },
    sorashido: {
      top: 0.0026,
      eye: 0.1116,
      chin: 0.1664,
      m: 0.408,
      above: 0.95
    },
    atsu: {
      top: 0.0175,
      eye: 0.0994,
      chin: 0.1473,
      m: 0.357,
      above: 0.95
    },
    erubin: {
      top: 0.0589,
      eye: 0.1006,
      chin: 0.147,
      m: 0.345,
      above: 0.95
    },
    kyuko: {
      top: 0.0727,
      eye: 0.1552,
      chin: 0.218,
      m: 0.467,
      above: 0.95
    }
  },
  'stand-santa': {
    mua: {
      top: 0.1604,
      eye: 0.3418,
      chin: 0.4297,
      m: 0.654,
      cx: 0.4593,
      hl: 2.80,
      hr: 3.27,
      above: 0.95
    },
    kiki: {
      top: 0.1741,
      eye: 0.3325,
      chin: 0.4302,
      m: 0.727,
      cx: 0.5748,
      hl: 2.90,
      hr: 1.82,
      above: 0.95
    },
    momosuke: {
      top: 0.1332,
      eye: 0.3379,
      chin: 0.4301,
      m: 0.686,
      cx: 0.5627,
      hl: 3.60,
      hr: 3.01,
      above: 0.95
    },
    sorashido: {
      top: 0.0065,
      eye: 0.2885,
      chin: 0.4301,
      m: 1.054,
      cx: 0.579,
      hl: 1.65,
      hr: 1.52,
      above: 0.95
    },
    atsu: {
      top: 0.0562,
      eye: 0.3048,
      chin: 0.4299,
      m: 0.931,
      cx: 0.455,
      hl: 1.70,
      hr: 1.78,
      above: 0.95
    },
    erubin: {
      top: 0.1733,
      eye: 0.2947,
      chin: 0.4301,
      m: 1.007,
      cx: 0.5504,
      hl: 2.02,
      hr: 1.99,
      above: 0.95
    },
    kyuko: {
      top: 0.1435,
      eye: 0.3062,
      chin: 0.4299,
      m: 0.921,
      cx: 0.4356,
      hl: 1.70,
      hr: 2.82,
      above: 0.95
    }
  }
});
const assistantLifeStandOutfitOf = src => {
  const m = /\/assistant\/([a-z0-9-]+)\/[a-z]+_[a-z]+\.(?:png|webp)/i.exec(String(src || ''));
  return m && m[1] !== 'face' && m[1] !== 'temp' ? m[1] : null;
};
const assistantLifeStandFace = (pid, src) => {
  const who = typeof assistantById === 'function' ? assistantById(pid) : null;
  const own = who && who.imagePrefix && String(src || '').includes(`/${who.imagePrefix}_`);
  const outfit = own ? assistantLifeStandOutfitOf(src) : null;
  if (outfit) return ASSISTANT_LIFE_STAND_FACE_OUTFIT[outfit] && ASSISTANT_LIFE_STAND_FACE_OUTFIT[outfit][pid] || {
    top: 0.05,
    eye: 0.33,
    chin: 0.47,
    m: 1
  };
  return own && ASSISTANT_LIFE_STAND_FACE[pid] || {
    top: 0.05,
    eye: 0.33,
    chin: 0.47,
    m: 1
  };
};
const assistantLifeStandVisH = (face, F) => F / (ASSISTANT_LIFE_STAND_EC * (face && face.m || 1)) * (face && face.fit || 1);
const assistantLifeStandRule = ({
  face,
  box,
  F,
  topY,
  cx = 0
}) => {
  if (!face || !box || !(F > 0)) return null;
  const vh = assistantLifeStandVisH(face, F),
    ih = vh / (box.b - box.t),
    iw = ih * box.ar;
  const visTop = topY - (face.top || 0) * vh,
    imgTop = visTop - box.t * ih;
  const U = F * ASSISTANT_LIFE_STAND_FACE_LEN;
  const frameTop = topY - (face.above || ASSISTANT_LIFE_STAND_CUT.above) * U,
    frameBottom = topY + ASSISTANT_LIFE_STAND_CUT.below * U;
  const clip = [Math.max(0, frameTop - imgTop), Math.max(0, imgTop + ih - frameBottom)];
  const fade = face.head ? null : [Math.max(0, (frameBottom - ASSISTANT_LIFE_STAND_CUT.fade * U - imgTop) / ih), Math.min(1, (frameBottom - imgTop) / ih)];
  return {
    top: imgTop,
    height: ih,
    width: iw,
    left: cx - (box.l + box.r) / 2 * iw,
    clip,
    fade,
    frameTop,
    frameBottom,
    visTop,
    visBottom: visTop + vh,
    U
  };
};
const assistantLifeStandLayout = (items, W, H) => {
  const n = items.length;
  if (!n || !W || !H || items.some(x => !x.box)) return null;
  const sw = W * 0.92 / n;
  const fh = H * {
    1: 0.085,
    2: 0.04,
    3: 0.064,
    4: 0.055
  }[Math.min(4, n)];
  const visH = (x, F) => assistantLifeStandVisH(x.face, F);
  const VIS_W_MAX_F = 5.6;
  const visW = (x, F) => Math.min(visH(x, F) * (x.box.r - x.box.l) * x.box.ar / (x.box.b - x.box.t), F * VIS_W_MAX_F);
  let F = fh;
  for (const x of items) {
    const w1 = visW(x, 1);
    if (w1 > 0) F = Math.min(F, sw * 1.08 / w1);
  }
  const STAND_OV_MAX = 0.25;
  const realW = (x, F2) => visH(x, F2) * (x.box.r - x.box.l) * x.box.ar / (x.box.b - x.box.t);
  if (n >= 2) {
    let need = 0;
    for (let i = 0; i < n; i++) {
      need += realW(items[i], 1);
      if (i) need -= STAND_OV_MAX * Math.min(realW(items[i - 1], 1), realW(items[i], 1));
    }
    if (need > 0) F = Math.min(F, W / need);
  }
  const eyeOff = items.reduce((a, x) => a + ((x.face.eye || 0.4) - (x.face.top || 0)) * visH(x, F), 0) / n;
  const topY = H * (W > H ? 0.36 : 0.42) - eyeOff;
  const lays = items.map((x, i) => {
    const cx = W * 0.04 + sw * (i + 0.5);
    const p = {
      ...assistantLifeStandRule({
        face: x.face,
        box: x.box,
        F,
        topY,
        cx
      }),
      cx,
      face: F
    };
    const vl = p.left + x.box.l * p.width,
      vr = p.left + x.box.r * p.width;
    const dx = vr > W ? W - vr : vl < 0 ? -vl : 0;
    return dx ? {
      ...p,
      left: p.left + dx,
      cx: cx + dx
    } : p;
  });
  if (n >= 2) {
    const vis = lays.map((p, i) => ({
      l: p.left + items[i].box.l * p.width,
      r: p.left + items[i].box.r * p.width
    }));
    const shift = vis.map(() => 0);
    const gapOf = i => STAND_OV_MAX * Math.min(vis[i - 1].r - vis[i - 1].l, vis[i].r - vis[i].l);
    for (let i = 1; i < n; i++) {
      const d = vis[i - 1].r + shift[i - 1] - gapOf(i) - (vis[i].l + shift[i]);
      if (d > 0) shift[i] += d;
    }
    const over = vis[n - 1].r + shift[n - 1] - W;
    if (over > 0) {
      shift[n - 1] -= over;
      for (let i = n - 2; i >= 0; i--) {
        const d = vis[i].r + shift[i] - (vis[i + 1].l + shift[i + 1] + gapOf(i + 1));
        if (d > 0) shift[i] -= d;
      }
    }
    for (let i = 0; i < n; i++) {
      const lo = -vis[i].l,
        hi = W - vis[i].r;
      const s2 = Math.max(lo, Math.min(hi, shift[i]));
      if (s2) lays[i] = {
        ...lays[i],
        left: lays[i].left + s2,
        cx: lays[i].cx + s2
      };
    }
  }
  const cuts = lays.filter((p, i) => !items[i].face.head);
  if (cuts.length >= 2) {
    const cutY = Math.min(...cuts.map(p => Math.min(p.frameBottom, p.top + p.height)));
    for (let i = 0; i < lays.length; i++) {
      const p = lays[i];
      if (items[i].face.head) continue;
      lays[i] = {
        ...p,
        clip: [p.clip[0], Math.max(0, p.top + p.height - cutY)],
        frameBottom: cutY,
        fade: [Math.max(0, (cutY - ASSISTANT_LIFE_STAND_CUT.fade * p.U - p.top) / p.height), Math.min(1, (cutY - p.top) / p.height)]
      };
    }
  }
  return lays;
};
function AssistantLifeStands({
  ids,
  sleepIds = []
}) {
  const ref = React.useRef(null);
  const [size, setSize] = React.useState({
    w: 0,
    h: 0
  });
  const srcs = ids.map(pid => {
    const who = assistantById(pid);
    if (!who) return null;
    const s = assistantFullImage(who, sleepIds.includes(pid) ? 'normal' : 'happy');
    return sleepIds.includes(pid) && typeof assistantLifeSleepSrc === 'function' ? assistantLifeSleepSrc(pid, s) : s;
  });
  const [boxes, setBoxes] = React.useState(() => srcs.map(s => s ? ASSISTANT_LIFE_STAND_BOX.get(s) || null : null));
  const key = srcs.join('|');
  React.useEffect(() => {
    let alive = true;
    Promise.all(srcs.map(s => s ? assistantLifeStandBox(s) : Promise.resolve(null))).then(b => {
      if (alive) setBoxes(b);
    });
    return () => {
      alive = false;
    };
  }, [key]);
  React.useLayoutEffect(() => {
    const el = ref.current && ref.current.parentElement;
    if (!el) return undefined;
    const f = () => setSize(prev => prev.w === el.clientWidth && prev.h === el.clientHeight ? prev : {
      w: el.clientWidth,
      h: el.clientHeight
    });
    f();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(f) : null;
    if (ro) ro.observe(el);else window.addEventListener('resize', f);
    return () => {
      if (ro) ro.disconnect();else window.removeEventListener('resize', f);
    };
  }, []);
  const items = ids.map((pid, i) => ({
    pid,
    src: srcs[i],
    box: boxes[i],
    face: assistantLifeStandFace(pid, srcs[i])
  })).filter(x => x.src);
  const lay = assistantLifeStandLayout(items, size.w, size.h);
  return React.createElement(React.Fragment, null, React.createElement("span", {
    ref: ref,
    hidden: true
  }), items.map((x, i) => {
    const zz = sleepIds.includes(x.pid);
    const filter = zz ? 'brightness(.45) saturate(.6) drop-shadow(0 6px 12px #0008)' : undefined;
    const p = lay && lay[i];
    return React.createElement(React.Fragment, {
      key: x.pid
    }, React.createElement("img", {
      className: "st",
      "data-assistant-life-scene-stand": x.pid,
      "data-assistant-life-scene-sleep": zz ? '1' : '0',
      src: x.src,
      alt: "",
      "data-assistant-life-scene-face": p ? Math.round(p.face) : '',
      "data-assistant-life-scene-vis": p ? `${Math.round(p.visTop)},${Math.round(p.visBottom)}` : '',
      style: p ? {
        left: p.left,
        top: p.top,
        height: p.height,
        width: p.width,
        maxWidth: 'none',
        bottom: 'auto',
        objectFit: 'fill',
        filter,
        clipPath: `inset(${p.clip[0].toFixed(1)}px 0 ${p.clip[1].toFixed(1)}px 0)`,
        ...(p.fade ? {
          WebkitMaskImage: `linear-gradient(to bottom,#000 ${(p.fade[0] * 100).toFixed(1)}%,transparent ${(p.fade[1] * 100).toFixed(1)}%)`,
          maskImage: `linear-gradient(to bottom,#000 ${(p.fade[0] * 100).toFixed(1)}%,transparent ${(p.fade[1] * 100).toFixed(1)}%)`
        } : {})
      } : {
        opacity: 0,
        height: '50%',
        filter
      }
    }), zz && p && typeof AssistantLifeSleepEyes === 'function' && React.createElement(AssistantLifeSleepEyes, {
      pid: x.pid,
      src: x.src,
      w: p.width,
      h: p.height,
      style: {
        left: p.left,
        top: p.top,
        filter: 'brightness(.45) saturate(.6)',
        zIndex: 1
      }
    }), zz && p && typeof AssistantLifeSleepGlassesPut === 'function' && React.createElement(AssistantLifeSleepGlassesPut, {
      pid: x.pid,
      src: x.src,
      gw: p.width * 0.3,
      style: {
        left: p.left + p.width * 0.76,
        top: p.top + p.height * 0.7,
        filter: 'brightness(.5) saturate(.6)',
        zIndex: 1
      }
    }), zz && p && React.createElement("span", {
      className: "absolute text-[34px]",
      style: {
        left: p.cx + 20,
        top: Math.max(40, p.visTop)
      },
      "aria-hidden": "true"
    }, "💤"));
  }));
}
const assistantLifeSceneBg = (place, look) => {
  const v = ASSISTANT_LIFE_VIEW[look];
  if (place === 'plaza') return {
    src: v[0]
  };
  if (place === 'hill' || place === 'garden') return {
    src: v[1]
  };
  if (place === 'cafe' || place === 'market') return {
    src: 'images/story-bg/monhero_town.jpg',
    tint: look
  };
  const pos = {
    studio: '20% 18%',
    ranch: '8% 38%',
    cardroom: '50% 86%',
    library: '82% 24%'
  }[place];
  if (pos) return {
    src: 'data/images/home-background.jpg',
    pos,
    zoom: true,
    tint: look
  };
  return null;
};
const assistantLifeTodOn = () => {
  try {
    return !!document.documentElement.getAttribute('data-mh-tod');
  } catch (_) {
    return false;
  }
};
const ASSISTANT_LIFE_TINT = Object.freeze({
  morning: 'linear-gradient(180deg,rgba(255,190,190,.25),transparent 60%)',
  noon: 'none',
  evening: 'linear-gradient(180deg,rgba(255,120,80,.35),rgba(110,50,90,.35))',
  night: 'linear-gradient(180deg,rgba(10,15,50,.6),rgba(10,15,50,.5))'
});
const assistantLifeSceneSnap = ids => {
  const list = (ids || []).slice(0, 4);
  let peer = 0,
    me = 0,
    meOk = false;
  try {
    const st = typeof ASSISTANT_PEER_STORE !== 'undefined' ? ASSISTANT_PEER_STORE.state : null;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) peer += Number(assistantPeerPoints(st, list[i], list[j])) || 0;
  } catch (_) {}
  try {
    for (const id of list) {
      const p = typeof assistantLifeBondPointsOf === 'function' ? assistantLifeBondPointsOf(id) : null;
      if (Number.isFinite(p)) {
        me += p;
        meOk = true;
      }
    }
  } catch (_) {}
  return {
    peer,
    me: meOk ? me : null
  };
};
function AssistantLifeScene({
  scene,
  look,
  onClose,
  onGive,
  canGive,
  watchLeft = 0,
  nextSlot = '',
  noResult = false
}) {
  const peer = typeof useAssistantPeerState === 'function' ? useAssistantPeerState() : null;
  const [started, setStarted] = React.useState(false);
  React.useEffect(() => {
    if (peer && peer.talking) setStarted(true);
  }, [peer && peer.talking]);
  const done = started && peer && !peer.talking;
  const ids = (scene.ids || []).slice(0, 4);
  const bg = scene.place === 'home' || !scene.place ? null : assistantLifeSceneBg(scene.place, look);
  const host = scene.place === 'home' ? assistantLifeHostOf(ids) : null;
  const room = host ? ASSISTANT_LIFE_ROOM_LOOK[host] : null;
  const hint = ids.length >= 2 && typeof assistantLifePairHint === 'function' && peer ? assistantLifePairHint(peer, ASSISTANT_LIFE_STORE.state.life, ids[0], ids[1]) : null;
  const stage = hint && typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' ? ASSISTANT_PEER_BOND_LEVELS.find(s => s.level === hint.lv) : null;
  const placeName = scene.place === 'home' ? `${assistantLifeName(host)}の部屋` : assistantLifePlaceShow(scene.place);
  return React.createElement("div", {
    className: "mhl-scene",
    "data-assistant-life-scene": scene.place || 'home'
  }, bg ? React.createElement("div", {
    className: "bg",
    style: {
      backgroundImage: `url(${bg.src})`,
      backgroundPosition: bg.pos || 'center',
      backgroundSize: bg.zoom ? '260%' : 'cover',
      filter: bg.zoom ? 'blur(2px)' : undefined
    }
  }) : React.createElement("div", {
    className: "bg",
    style: {
      background: room ? `linear-gradient(${room.wall[0]},${room.wall[1]})` : '#1e1b4b'
    }
  }, React.createElement("div", {
    className: "absolute inset-x-0 bottom-0 h-[24%]",
    style: {
      background: 'repeating-linear-gradient(90deg,#b07a4a 0 46px,#9a6a3e 46px 50px)'
    }
  }), React.createElement("div", {
    className: "absolute right-[8%] top-[16%] h-[20%] w-[34%] overflow-hidden rounded border-[5px] border-[#f5e6c8]"
  }, React.createElement("img", {
    src: ASSISTANT_LIFE_VIEW[look][1],
    alt: "",
    className: "h-full w-full object-cover"
  })), room && React.createElement("span", {
    className: "absolute bottom-[24%] left-3 text-[46px] opacity-90",
    "aria-hidden": "true"
  }, room.furn)), bg && bg.tint && (assistantLifeTodOn() && typeof TimeOfDayTint === 'function' ? React.createElement(TimeOfDayTint, null) : React.createElement("div", {
    className: "absolute inset-0",
    style: {
      background: ASSISTANT_LIFE_TINT[bg.tint]
    }
  })), !bg && look === 'night' && React.createElement("div", {
    className: "absolute inset-0",
    style: {
      background: 'rgba(10,15,50,.35)'
    }
  }), React.createElement("div", {
    className: "absolute inset-0",
    style: {
      background: 'linear-gradient(180deg,transparent 45%,rgba(10,6,30,.7) 85%)'
    }
  }), React.createElement(AssistantLifeStands, {
    ids: ids,
    sleepIds: scene.sleep || []
  }), React.createElement("div", {
    className: "mhl-hdr absolute inset-x-0 top-0",
    style: {
      paddingTop: 'calc(8px + env(safe-area-inset-top))'
    }
  }, React.createElement("div", {
    className: "flex items-start gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-assistant-life-scene-back": true,
    onClick: () => {
      if (peer && peer.talking && typeof ASSISTANT_PEER_STORE !== 'undefined') ASSISTANT_PEER_STORE.set({
        stopTalkAt: Date.now()
      });
      onClose();
    },
    "aria-label": "戻る",
    className: "min-h-[44px] shrink-0 whitespace-nowrap rounded-full bg-black/45 px-2.5 text-[12px] font-black text-slate-100"
  }, "← 戻る"), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "flex items-center gap-1.5",
    "data-assistant-life-scene-title": true
  }, React.createElement("span", {
    "aria-hidden": "true",
    "data-assistant-life-scene-icon": true,
    className: "text-[19px] leading-none"
  }, ASSISTANT_LIFE_PLACE_ICON[scene.place] || '🏡'), React.createElement("span", {
    className: "mhl-ti",
    style: {
      fontSize: 19
    }
  }, placeName)))), scene.title && React.createElement("p", {
    "data-assistant-life-scene-rel-title": true,
    className: "mt-1 w-fit rounded-full bg-slate-900/85 px-2.5 py-0.5 text-[12px] font-black text-white"
  }, scene.title), ids.length >= 3 && React.createElement("p", {
    "data-assistant-life-scene-group": true,
    className: "mt-1 w-fit rounded-full border border-white/15 bg-slate-900/85 px-2.5 py-0.5 text-[11px] font-black text-white"
  }, ids.length, "人で ・ ", React.createElement(AssistantLifeNames, {
    text: assistantLifeGroupNames(ids, 8)
  })), hint && ids.length === 2 && React.createElement("p", {
    className: "mt-1 w-fit rounded-full border border-pink-300/40 bg-slate-900/85 px-2.5 py-0.5 text-[11px] font-black text-pink-100"
  }, ids.slice(0, 2).map(assistantLifeName).join('・'), " 友情Lv", hint.lv, stage ? ` ${assistantPeerStageName(stage)}` : '')), done && React.createElement("div", {
    className: "absolute inset-x-3 flex flex-col gap-1.5",
    style: {
      bottom: 'calc(14px + env(safe-area-inset-bottom))'
    },
    "data-assistant-life-scene-done": true
  }, scene.before && !noResult && (() => {
    const now = assistantLifeSceneSnap(ids);
    const dPeer = Math.max(0, Math.round(now.peer - scene.before.peer));
    const dMe = now.me != null && scene.before.me != null ? Math.max(0, Math.round(now.me - scene.before.me)) : 0;
    return React.createElement("div", {
      className: "rounded-2xl border-2 border-amber-300 bg-slate-950 px-3 py-2 text-white",
      "data-assistant-life-scene-result": true
    }, React.createElement("p", {
      className: "text-[12px] font-black text-amber-200"
    }, "見守った結果"), React.createElement("p", {
      className: "mt-0.5 text-[16px] font-black",
      "data-assistant-life-scene-gain": true
    }, dPeer > 0 && React.createElement("span", {
      className: "mr-3 whitespace-nowrap"
    }, "🤝 友情 +", dPeer), dMe > 0 && React.createElement("span", {
      className: "whitespace-nowrap"
    }, "💗 仲良し度 +", dMe), !dPeer && !dMe && React.createElement("span", {
      className: "text-[13px]"
    }, "今日はもう上がりきっています")), React.createElement("p", {
      className: "mt-0.5 text-[12px] font-bold text-slate-200",
      style: JA_WRAP_STYLE,
      "data-assistant-life-scene-next": true
    }, jaWrap(`次は: ${watchLeft > 0 ? `ほかの組も見守れます(あと${watchLeft}組)` : nextSlot ? `${nextSlot}に、また別の組を見守れます` : '次の時間帯に、また別の組を見守れます'}`)));
  })(), React.createElement("div", {
    className: "flex gap-1.5"
  }, ids.length >= 2 && React.createElement("button", {
    type: "button",
    className: "mhl-btn mhl-give flex-1",
    disabled: !canGive,
    onClick: () => onGive(ids)
  }, "🎁 贈る"))));
}
const assistantLifeViewSize = () => {
  if (typeof window === 'undefined') return {
    w: 390,
    h: 844,
    rot: false
  };
  const rot = typeof RHYTHM_VIEW_ROTATION === 'object' && !!RHYTHM_VIEW_ROTATION && typeof RHYTHM_VIEW_ROTATION.active === 'function' && RHYTHM_VIEW_ROTATION.active();
  return rot ? {
    w: window.innerHeight,
    h: window.innerWidth,
    rot: true
  } : {
    w: window.innerWidth,
    h: window.innerHeight,
    rot: false
  };
};
const useAssistantLifeViewSize = () => {
  const [size, setSize] = React.useState(assistantLifeViewSize);
  React.useEffect(() => {
    const f = () => setSize(prev => {
      const n = assistantLifeViewSize();
      return n.w === prev.w && n.h === prev.h && n.rot === prev.rot ? prev : n;
    });
    let ts = [];
    const g = () => {
      f();
      ts.forEach(clearTimeout);
      ts = [100, 300, 800].map(ms => setTimeout(f, ms));
    };
    window.addEventListener('resize', g);
    window.addEventListener('orientationchange', g);
    const off = typeof RHYTHM_VIEW_ROTATION === 'object' && RHYTHM_VIEW_ROTATION && typeof RHYTHM_VIEW_ROTATION.subscribe === 'function' ? RHYTHM_VIEW_ROTATION.subscribe(g) : null;
    f();
    return () => {
      window.removeEventListener('resize', g);
      window.removeEventListener('orientationchange', g);
      if (off) off();
      ts.forEach(clearTimeout);
    };
  }, []);
  return size;
};
const useAssistantLifeLand = () => {
  const v = useAssistantLifeViewSize();
  return v.w > v.h && v.h < 600;
};
function AssistantLifeQuickChip({
  quickRun,
  onStop,
  onStart,
  land
}) {
  if (!quickRun || typeof quickRun !== 'object') return null;
  const loops = Number.isFinite(Number(quickRun.loops)) ? Math.max(1, Math.floor(Number(quickRun.loops))) : 1;
  if (quickRun.live) {
    return React.createElement("div", {
      className: "mhl-quick shrink-0 self-center",
      "data-assistant-life-quick": "live",
      "data-assistant-life-quick-run": "live",
      "data-assistant-life-quick-loop": loops
    }, React.createElement("span", {
      className: "whitespace-nowrap"
    }, "⚡ 裏クイック ", React.createElement("b", null, loops, "周目")), onStop && React.createElement("button", {
      type: "button",
      "data-assistant-life-quick-stop": true,
      onClick: onStop,
      "aria-label": "裏クイックを止める"
    }, "止める"));
  }
  if (quickRun.canStart && onStart) {
    return React.createElement("div", {
      className: "shrink-0 self-center",
      "data-assistant-life-quick": "start",
      "data-assistant-life-quick-run": "stopped"
    }, React.createElement("button", {
      type: "button",
      className: "mhl-quick is-start",
      "data-assistant-life-quick-start": true,
      onClick: onStart,
      "aria-label": "裏クイックを始める"
    }, React.createElement("span", {
      className: "whitespace-nowrap"
    }, "▶ 裏クイック")));
  }
  return null;
}
function AssistantLifeHouse({
  metIds,
  onReplay,
  peerItems = null,
  onUseItem = null,
  bondLevelOf = null,
  furnItems = null,
  onGiveFurn = null,
  onGiveSolo = null,
  quickRun = null,
  onQuickRunStop = null,
  onQuickRunStart = null,
  quickRunStrip = null
}) {
  const st = useAssistantLifeNow(metIds);
  const diary = useAssistantLifeDiary();
  const peerSt = typeof useAssistantPeerState === 'function' ? useAssistantPeerState() : null;
  const land = useAssistantLifeLand();
  if (typeof useAssistantLifeFriendState === 'function') useAssistantLifeFriendState();
  const [tab, setTab] = React.useState('house');
  React.useEffect(() => () => {
    try {
      if (typeof CRASH_WATCH === 'object' && CRASH_WATCH.over) CRASH_WATCH.over('');
    } catch (e) {}
  }, []);
  React.useEffect(() => {
    try {
      if (typeof CRASH_WATCH === 'object' && CRASH_WATCH.over) CRASH_WATCH.over('ASSISTANT_LIFE', tab);
    } catch (e) {}
  }, [tab]);
  const [uiV2, setUiV2] = React.useState(() => assistantLifeUiV2Of(assistantLifeUiV2Last));
  const [giftItemsOpen, setGiftItemsOpen] = React.useState(false);
  const [giftOpen, setGiftOpen] = React.useState(false);
  const [callPicker, setCallPicker] = React.useState(false);
  const [lifeStatusExpanded, setLifeStatusExpanded] = React.useState(false);
  const [guideSeen, setGuideSeen] = React.useState(null);
  const [guideOpen, setGuideOpen] = React.useState(false);
  React.useEffect(() => {
    let alive = true;
    Promise.resolve(storeGet(ASSISTANT_LIFE_GUIDE_KEY, false, false)).then(v => {
      if (alive) setGuideSeen(v === true);
    }).catch(() => {
      if (alive) setGuideSeen(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  const markGuideSeen = () => {
    setGuideSeen(true);
    setGuideOpen(false);
    try {
      void storeSet(ASSISTANT_LIFE_GUIDE_KEY, true, false);
    } catch {}
  };
  const [mapFocusPlace, setMapFocusPlace] = React.useState(null);
  const [mapFocusAssistantId, setMapFocusAssistantId] = React.useState(null);
  const [mapFocusKey, setMapFocusKey] = React.useState(0);
  React.useEffect(() => {
    let alive = true;
    assistantLifeUiV2Load().then(v => {
      assistantLifeUiV2Last = v === true || v === false ? v : null;
      if (alive) setUiV2(assistantLifeUiV2Of(v));
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [!!(st.open && st.loaded)]);
  const [roomId, setRoomId] = React.useState(st.focus || null);
  React.useEffect(() => {
    if (roomId && typeof assistantLifeTownPersonGuard === 'function' && assistantLifeTownPersonGuard(roomId)) setRoomId(null);
  }, [roomId]);
  React.useEffect(() => {
    if (typeof friendsSetLifeSpot !== 'function') return;
    if (uiV2 && tab === 'items') return;
    friendsSetLifeSpot({
      house: 'h',
      where: 'w',
      friends: 'f',
      items: 'i',
      visit: 'p'
    }[tab] || 'h', tab === 'house' && roomId ? String(roomId) : '');
  }, [tab, roomId, uiV2]);
  React.useEffect(() => () => {
    if (typeof friendsSetLifeSpot === 'function') friendsSetLifeSpot('');
  }, []);
  const [scene, setScene] = React.useState(null);
  const [aluResult, setAluResult] = React.useState(null);
  const [dailyScene, setDailyScene] = React.useState(null);
  const [dailyKey, setDailyKey] = React.useState(0);
  const [follow, setFollow] = React.useState(null);
  const followAfterRef = React.useRef(null);
  const [note, setNote] = React.useState('');
  const [give, setGive] = React.useState(null);
  const [masmonId, setMasmonId] = React.useState(null);
  const [intro, setIntro] = React.useState(null);
  const [boardOpen, setBoardOpen] = React.useState(false);
  const vw = useAssistantLifeViewSize().w;
  const openNow = !!(st.open && st.loaded);
  React.useEffect(() => {
    if (!openNow) {
      setIntro(null);
      return undefined;
    }
    let alive = true;
    (async () => {
      let last = null;
      try {
        last = await storeGet(ASSISTANT_LIFE_INTRO_KEY, null, false);
      } catch {}
      const day = assistantLifeDayKey();
      if (!alive) return;
      const kind = last === day ? 'short' : 'long';
      setIntro(kind);
      if (kind === 'long') {
        try {
          storeSet(ASSISTANT_LIFE_INTRO_KEY, day, false);
        } catch {}
      }
      setTimeout(() => {
        if (alive) setIntro(null);
      }, kind === 'long' ? 1200 : 400);
    })();
    return () => {
      alive = false;
    };
  }, [openNow]);
  React.useEffect(() => {
    if (typeof assistantLifeRelTick === 'function') {
      try {
        void assistantLifeRelTick();
      } catch {}
    }
    if (typeof ASSISTANT_LIFE_REL_STORE !== 'undefined') void ASSISTANT_LIFE_REL_STORE.load().then(() => {
      try {
        ASSISTANT_LIFE_STORE.emit();
      } catch {}
    });
  }, []);
  React.useEffect(() => {
    if (roomId) setNote('');
  }, [roomId]);
  React.useEffect(() => {
    setNote('');
  }, [tab]);
  React.useEffect(() => {
    if ((giftOpen || give) && typeof assistantLifeItemIntroArm === 'function') assistantLifeItemIntroArm();
  }, [giftOpen, !!give]);
  React.useEffect(() => {
    if (!note || typeof document === 'undefined') return undefined;
    const busySel = '[data-assistant-peer-talk], [data-assistant-life-scene], [data-growth-fx-sheet]';
    const off = ev => {
      const el = ev && ev.target;
      if (el && el.closest && el.closest(`[data-assistant-life-tier-help], ${busySel}`)) return;
      setNote('');
    };
    let idle = 0;
    const timer = setInterval(() => {
      if (document.querySelector(busySel)) {
        idle = 0;
        return;
      }
      idle += 500;
      if (idle >= 8000) setNote('');
    }, 500);
    const arm = setTimeout(() => document.addEventListener('pointerup', off, true), 0);
    return () => {
      clearInterval(timer);
      clearTimeout(arm);
      document.removeEventListener('pointerup', off, true);
    };
  }, [note]);
  React.useEffect(() => {
    if (st.focus) {
      setRoomId(st.focus);
      ASSISTANT_LIFE_STORE.set({
        focus: null
      });
    }
  }, [st.focus]);
  React.useEffect(() => {
    const f = st.mapFocus;
    if (!f || !f.place) return;
    setRoomId(null);
    setScene(null);
    setMapFocusPlace(f.place);
    setMapFocusAssistantId(f.id || null);
    setMapFocusKey(k => k + 1);
    setTab('where');
    ASSISTANT_LIFE_STORE.set({
      mapFocus: null
    });
  }, [st.mapFocus]);
  const [furnBack, setFurnBack] = React.useState(null);
  React.useEffect(() => {
    const b = ASSISTANT_LIFE_STORE.state.shopBack;
    if (!b) return;
    ASSISTANT_LIFE_STORE.set({
      shopBack: null
    });
    setTab(b.tab || 'items');
    if (b.room) {
      setRoomId(b.room);
      if (b.furn) setFurnBack(b.room);
    }
  }, []);
  React.useEffect(() => {
    if (uiV2 && tab === 'items') {
      setTab('house');
      if (!roomId) {
        setGiftItemsOpen(true);
        setGiftOpen(true);
      }
    }
  }, [uiV2, tab]);
  if (!assistantLifeEnabled() || !st.loaded || !st.open) return null;
  const life = st.life || {};
  const ids = (metIds || []).filter(id => ASSISTANT_LIFE_PREFS[id]);
  const metSet = new Set(ids);
  const partnerOk = pid => typeof assistantLifePartnerOk !== 'function' || assistantLifePartnerOk(pid);
  const slot = assistantLifeSlotAt();
  const look = assistantLifeTimeLook();
  const day = assistantLifeDayKey();
  const play = assistantLifePlayForDay(st.play, day);
  const tier = assistantLifeTierOf(play.points);
  const next = ASSISTANT_LIFE_TIERS[assistantLifeTierIndex(tier) + 1] || null;
  const watchLeft = assistantLifeWatchLeft(st.play, day);
  const rooms0 = assistantLifeRoomsOf(life, ids);
  const topOn = uiV2 && typeof assistantLifeTopHouseOn === 'function' && assistantLifeTopHouseOn();
  const evIds = (() => {
    if (!topOn || typeof assistantLifeDailyWho !== 'function') return [];
    try {
      const sl = assistantLifeSlotAt();
      const ds = ASSISTANT_LIFE_DAILY_STORE.state;
      if (ds.day === assistantLifePerkDay() && ds.heard.includes(sl.id)) return [];
      const c = assistantLifeDailyWho(life, ids, sl.i);
      return c ? c.ids : [];
    } catch (_) {
      return [];
    }
  })();
  const rooms = evIds.length ? Object.fromEntries(Object.entries(rooms0).map(([k, v]) => [k, v && evIds.includes(k) ? {
    ...v,
    ev: true
  } : v])) : rooms0;
  const nameOf = assistantLifeName;
  const close = () => {
    setScene(null);
    assistantLifeCloseScreen();
  };
  const typedTown = uiV2 && typeof AssistantLifeTownTyped === 'function' && typeof AluFrame === 'function' && !(typeof window !== 'undefined' && window.__mhAssistantLifeUntypedTown);
  const typedHouse = uiV2 && tab === 'house' && typeof AssistantLifeHouseTyped === 'function' && typeof AluFrame === 'function' && !(typeof window !== 'undefined' && window.__mhAssistantLifeUntypedHouse);
  const typedFriends = uiV2 && tab === 'friends' && typeof AssistantLifeFriendsTyped === 'function' && typeof AluFrame === 'function' && !(typeof window !== 'undefined' && window.__mhAssistantLifeUntypedFriends);
  const typedMasmon = uiV2 && tab === 'masmon' && typeof AssistantLifeMasmonTyped === 'function' && typeof AluFrame === 'function';
  const typedVisit = uiV2 && tab === 'visit' && typeof AssistantLifeVisitTyped === 'function' && typeof AluFrame === 'function' && !(typeof window !== 'undefined' && window.__mhAssistantLifeUntypedVisit);
  const backFromUiV2 = () => {
    if (uiV2 && tab !== 'house') {
      setRoomId(null);
      setCallPicker(false);
      setTab('house');
      return;
    }
    close();
  };
  const showFollow = () => {
    const id = followAfterRef.current;
    followAfterRef.current = null;
    if (!id || typeof ASSISTANT_LIFE_LINKS.chatFollowLine !== 'function') return;
    let f = null;
    try {
      f = ASSISTANT_LIFE_LINKS.chatFollowLine(id);
    } catch {
      f = null;
    }
    if (!f || !f.text) return;
    setRoomId(id);
    setFollow({
      ...f,
      id
    });
  };
  const playTalk = (talk, ctx) => {
    if (!talk) return;
    const speakers = [...new Set((talk.lines || []).map(l => l && l.who).filter(Boolean))];
    const sceneIds = [...new Set([...(ctx && ctx.ids || []), ...speakers])];
    const sleepIds = ctx && ctx.sleep ? ctx.ids || [] : [];
    setRoomId(null);
    setNote('');
    setScene({
      ids: sceneIds,
      place: ctx && ctx.place || 'home',
      key: `${talk.id}-${Date.now()}`,
      sleep: sleepIds,
      before: ctx && ctx.before || null,
      resultTitle: ctx && ctx.resultTitle || null
    });
    if (onReplay) onReplay(talk);
    if (sceneIds.length >= 2 && !(ctx && ctx.gift)) void assistantLifeDiaryAdd(`${sceneIds.map(nameOf).join('・')}の様子を見守った`, sceneIds, {
      kind: 'watch'
    });
  };
  const watch = async g => {
    const before = assistantLifeSceneSnap(g.ids);
    const talk = await assistantLifeWatch(g);
    if (!talk) {
      setNote('この組の掛け合いは、いまは見られません');
      return;
    }
    playTalk(talk, {
      ids: g.ids,
      place: g.place,
      before,
      resultTitle: '👀 見た'
    });
    typeof assistantLifeGoalNote === 'function' && void assistantLifeGoalNote('watch');
  };
  const peek = id => {
    const key = `solo:${id}`;
    if ((life.watched || []).includes(key)) return;
    const w = assistantLifeWhereOf(life, id);
    const sleeping = !!(w && w.doing === 'sleep');
    const relSolo = !sleeping && typeof assistantLifeRelSoloTalk === 'function' ? assistantLifeRelSoloTalk(id, rooms[id]) : null;
    const talk = sleeping ? assistantLifePickSleepTalk(id, {
      wake: false,
      place: w.place
    }) : relSolo || assistantLifeOnlyPresent(assistantLifePickSoloTalk(id, life), [id]);
    if (!talk) {
      setNote(`${nameOf(id)}は、いまは静かに過ごしています`);
      return;
    }
    ASSISTANT_LIFE_STORE.set({
      life: {
        ...life,
        watched: [...(life.watched || []), key]
      }
    });
    assistantLifeSaveLife();
    if (!sleeping) assistantLifeMarkSeen(talk);
    playTalk(talk, {
      ids: [id],
      place: w ? w.place : 'home',
      sleep: sleeping
    });
    typeof assistantLifeGoalNote === 'function' && void assistantLifeGoalNote('watch');
  };
  const invite = async id => {
    const w = assistantLifeWhereOf(life, id);
    const sleeping = !!(w && w.doing === 'sleep');
    const relSolo = !sleeping && typeof assistantLifeRelSoloTalk === 'function' ? assistantLifeRelSoloTalk(id, rooms[id]) : null;
    const talk = sleeping ? assistantLifePickSleepTalk(id, {
      wake: true,
      bondLv: typeof bondLevelOf === 'function' ? bondLevelOf(id) : 1,
      place: w.place
    }) : relSolo || assistantLifePickCallTalk(id, life);
    const before = assistantLifeSceneSnap([id]);
    if (!(await assistantLifeNudge('invite', id))) return;
    typeof assistantLifeGoalNote === 'function' && void assistantLifeGoalNote('talk');
    followAfterRef.current = !sleeping && typeof ASSISTANT_LIFE_LINKS.chatFollowLine === 'function' ? id : null;
    if (talk) {
      if (!sleeping) assistantLifeMarkSeen(talk);
      playTalk(talk, {
        ids: [id],
        place: w ? w.place : 'home',
        sleep: sleeping,
        before,
        resultTitle: '💬 話した'
      });
    } else if (followAfterRef.current) showFollow();
    setNote(sleeping ? `${nameOf(id)}は寝ています。次の時間に、起きてだれかのところへ行きます` : `${nameOf(id)}に声をかけました。次の時間に、だれかのところへ行きます`);
  };
  const relView = (tid, how = null) => {
    const v = typeof assistantLifeRelViewOf === 'function' ? assistantLifeRelViewOf(tid, how) : null;
    if (!v || !onReplay) {
      setNote('この場面は、いまは見られません');
      return;
    }
    const speakers = [...new Set((v.talk.lines || []).map(l => l && l.who).filter(Boolean))];
    setRoomId(null);
    setBoardOpen(false);
    setNote('');
    setScene({
      ids: [...new Set([...v.ids, ...speakers])],
      place: 'home',
      key: `rel-${tid}-${Date.now()}`,
      sleep: [],
      title: v.title
    });
    onReplay(v.talk);
  };
  const mediate = async id => {
    const talk = typeof assistantLifeRelMediate === 'function' ? await assistantLifeRelMediate(id) : null;
    if (!talk) {
      setNote('いまは取り持てません');
      return;
    }
    const g = (life.groups || []).find(x => talk.pair.every(p => x.ids.includes(p)));
    playTalk(talk, {
      ids: talk.pair,
      place: g ? g.place : 'home'
    });
  };
  const canGive = !!(peerItems && onUseItem);
  const itemInfos = assistantLifeItemInfos();
  const haveOf = kind => peerItems && Number(peerItems[kind]) || 0;
  const usedOf = kind => !!(typeof assistantLifeGiftReason === 'function' && assistantLifeGiftReason(kind, peerSt, 1));
  const soloOn = typeof assistantLifeSoloOn === 'function' && assistantLifeSoloOn() && !!onGiveSolo;
  const soloLeft = soloOn ? assistantLifeSoloLeft() : 0;
  const openGiveSolo = (who, ids, pickKind = null) => {
    if (!soloOn || !who) return;
    const usable = assistantLifeSoloKinds().filter(g => haveOf(g.kind) > 0 && !assistantLifeSoloReason(g.kind, peerSt, haveOf(g.kind)));
    const kind = pickKind || (usable[0] || assistantLifeSoloKinds()[0] || {}).kind;
    const list = Array.isArray(ids) && ids.length ? ids : [who];
    const ps = [];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) ps.push([list[i], list[j]]);
    setRoomId(null);
    setScene(null);
    setNote('');
    setGive({
      ids: list,
      pair: ps[0] || null,
      solo: who,
      kind
    });
  };
  const openGive = (gids, pickKind = null) => {
    const list = Array.isArray(gids) ? gids : gids && gids.ids || [];
    if (list.length === 1 && soloOn) {
      openGiveSolo(list[0], list, pickKind);
      return;
    }
    if (list.length < 2) return;
    const kind = pickKind || itemInfos.find(x => haveOf(x.kind) > 0 && !usedOf(x.kind))?.kind || 'gift';
    const ps = [];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) ps.push([list[i], list[j]]);
    const best = ps.find(([a, b]) => assistantLifePairHint(peerSt, life, a, b).near) || ps.find(([a, b]) => assistantLifePairHint(peerSt, life, a, b).after) || ps[0];
    setRoomId(null);
    setScene(null);
    setNote('');
    setGive({
      ids: list,
      pair: list.length === 2 ? [...list] : best,
      kind
    });
  };
  const buyTarget = solo => {
    const groups = (life.groups || []).map(g => (g.ids || []).filter(id => ids.includes(id))).filter(g => g.length >= (solo ? 1 : 2));
    return groups[0] || (solo && ids.length ? [ids[0]] : null);
  };
  const openBuy = (kind, solo) => {
    const g = buyTarget(solo);
    if (!g) return;
    if (solo) openGiveSolo(g[0], g, kind);else openGive(g, kind);
  };
  const doGive = async (opts = null) => {
    const keptText = opts && opts.bought ? `。買った${opts.bought.name}は持ち物に残っています` : '';
    if (give && give.solo && soloOn) {
      const who = give.solo,
        kind = give.kind;
      const before = assistantLifeSceneSnap([who]);
      const talk = await onGiveSolo(who, kind);
      const info = assistantLifeItemInfo(kind);
      setGive(null);
      if (!talk) {
        setNote(`${info ? info.name : '道具'}は、いまは贈れません(1人には1日3回・同じ道具は1日1回・持っている数を見てください)${keptText}`);
        return;
      }
      const w = assistantLifeWhereOf(life, who);
      const likeText = talk.like === 'like' ? ' ・ 💗 好きなもの！' : talk.like === 'bad' ? ' ・ 💧 ちょっと苦手…' : '';
      playTalk(talk, {
        ids: [who],
        place: w ? w.place : 'home',
        gift: true,
        before,
        resultTitle: '🎁 贈った'
      });
      typeof assistantLifeGoalNote === 'function' && void assistantLifeGoalNote('give');
      setNote(`${nameOf(who)}に${info ? `${info.emoji} ${info.name}` : ''}を贈った。💗 仲良し度 +${talk.amount}${likeText}`);
      return;
    }
    if (!give || !give.pair) return;
    const before = assistantLifeSceneSnap(give.pair);
    const talk = await onUseItem(give.kind, give.pair);
    const info = assistantLifeItemInfo(give.kind);
    if (!talk) {
      setNote(`${info.name}は、いまは贈れません(同じ道具は1日1回・合わせて1日3回・持っている数を見てください)${keptText}`);
      setGive(null);
      return;
    }
    const g = (life.groups || []).find(x => give.pair.every(id => x.ids.includes(id)));
    setGive(null);
    void assistantLifeDiaryAdd(`${give.pair.map(nameOf).join('と')}に${info.name}を贈った`, give.pair, {
      kind: 'give'
    });
    playTalk(talk, {
      ids: give.pair,
      place: g ? g.place : 'home',
      gift: true,
      before,
      resultTitle: '🎁 贈った'
    });
    typeof assistantLifeGoalNote === 'function' && void assistantLifeGoalNote('give');
  };
  const chatOn = typeof ASSISTANT_LIFE_LINKS.chatWith === 'function';
  const chat = (id, f) => {
    try {
      if (typeof ASSISTANT_LIFE_LINKS.chatWith !== 'function') return;
      const w = assistantLifeWhereOf(life, id);
      const asleep = !!(w && w.doing === 'sleep');
      if (asleep) {
        assistantLifeRhythmPlay(id, Date.now());
        void assistantLifeDiaryAdd(`${assistantLifeName(id)} 起こされておしゃべり`, [id], {
          kind: 'woken'
        });
      }
      setFollow(null);
      typeof assistantLifeGoalNote === 'function' && void assistantLifeGoalNote('talk');
      ASSISTANT_LIFE_LINKS.chatWith(id, {
        asleep,
        follow: f || null
      });
    } catch {}
  };
  const beat = id => {
    try {
      if (typeof ASSISTANT_LIFE_LINKS.beatInvite === 'function') {
        typeof assistantLifeGoalNote === 'function' && void assistantLifeGoalNote('play');
        close();
        ASSISTANT_LIFE_LINKS.beatInvite(id);
      }
    } catch {}
  };
  const card = id => {
    try {
      if (typeof ASSISTANT_LIFE_LINKS.cardInvite === 'function') {
        typeof assistantLifeGoalNote === 'function' && void assistantLifeGoalNote('play');
        close();
        ASSISTANT_LIFE_LINKS.cardInvite(id);
      }
    } catch {}
  };
  const unwatched = (life.groups || []).filter(g => !(life.watched || []).includes(assistantLifeGroupKey(g)));
  const awayFriend = id => typeof assistantLifeFriendAwayOf === 'function' && !!assistantLifeFriendAwayOf(id);
  const lonely = Object.entries(life.solo || {}).find(([id, s]) => s.reason === 'lonely' && !awayFriend(id) && partnerOk(id));
  const beatIds = ids.filter(id => {
    const w = assistantLifeWhereOf(life, id);
    return w && w.doing === 'practice';
  });
  const groupLeft = typeof assistantLifeGiftLeft === 'function' ? Math.max(0, Number(assistantLifeGiftLeft(peerSt)) || 0) : 0;
  const giveLeftAll = groupLeft + (soloOn ? soloLeft : 0);
  const itemsLeft = Math.min(typeof assistantLifeGiftLeft === 'function' ? assistantLifeGiftLeft(peerSt) : 0, itemInfos.filter(x => !usedOf(x.kind) && haveOf(x.kind) > 0).length);
  const soloInfos = soloOn ? assistantLifeSoloDefs().filter(g => !(typeof assistantLifeTasteGiftHidden === 'function' && assistantLifeTasteGiftHidden(g))).map(g => assistantLifeItemInfo(g.kind)).filter(Boolean) : [];
  const itemsHave = [...itemInfos, ...soloInfos].reduce((n, x) => n + haveOf(x.kind), 0);
  const giveGroup = (life.groups || [])[0];
  const giveSoloId = soloOn ? Object.keys(life.solo || {}).find(id => !awayFriend(id)) || giveGroup && giveGroup.ids[0] || null : null;
  const pad = 12;
  const houseW = land ? Math.min(560, Math.round(vw * 0.64) - pad * 2) : Math.min(380, vw - pad * 2);
  const tiles = React.createElement("div", {
    className: land ? 'grid grid-cols-2 gap-1.5' : 'flex gap-1.5',
    "data-assistant-life-today": true
  }, React.createElement("button", {
    type: "button",
    className: `mhl-tile mhl-watch mhl-main${land ? ' col-span-2' : ''}${uiV2 && guideSeen === false && unwatched.length ? ' mhl-glow' : ''}`,
    "data-assistant-life-today-act": "watch",
    disabled: watchLeft <= 0 || !unwatched.length,
    onClick: () => {
      if (guideSeen === false) markGuideSeen();
      if (unwatched[0]) watch(unwatched[0]);
    }
  }, React.createElement("em", {
    "data-assistant-life-today-watch-now": unwatched.length
  }, unwatched.length ? `今 ${unwatched.length}組` : 'いまは無し'), React.createElement("i", null, "👀"), React.createElement("b", null, "見守る"), React.createElement("small", {
    "data-assistant-life-today-gain": "watch"
  }, uiV2 ? unwatched.length ? guideSeen === false ? '👆 まずはここ' : '🤝💗 アップ' : (life.watched || []).length ? '✓ 済み・次の時間帯に' : '次の時間帯に' : unwatched.length ? '時間帯ごとに1回' : '次の時間帯に')), React.createElement("button", {
    type: "button",
    className: "mhl-tile mhl-call flex-1",
    "data-assistant-life-today-act": "call",
    disabled: !Object.keys(life.solo || {}).filter(id => !awayFriend(id) && partnerOk(id)).length,
    onClick: () => {
      if (uiV2) {
        setCallPicker(true);
        return;
      }
      const id = lonely ? lonely[0] : Object.keys(life.solo || {}).filter(id => !awayFriend(id) && partnerOk(id))[0];
      if (id) setRoomId(id);
    }
  }, React.createElement("em", null, "無料"), React.createElement("i", null, "💬"), React.createElement("b", null, "声をかける"), React.createElement("small", {
    "data-assistant-life-today-sub": true
  }, lonely ? `💭 ${nameOf(lonely[0])}` : React.createElement(React.Fragment, null, React.createElement("span", null, "ひとりの"), React.createElement("span", null, "助手に")))), React.createElement("button", {
    type: "button",
    className: "mhl-tile mhl-give flex-1",
    "data-assistant-life-today-act": "give",
    disabled: !uiV2 && (!canGive || !giveGroup && !giveSoloId),
    onClick: () => {
      if (uiV2) {
        setGiftItemsOpen(false);
        setGiftOpen(true);
        return;
      }
      if (itemsLeft > 0 && giveGroup) openGive(giveGroup.ids);else if (soloLeft > 0 && giveSoloId) openGiveSolo(giveSoloId, giveGroup && giveGroup.ids.includes(giveSoloId) ? giveGroup.ids : [giveSoloId]);else setTab('items');
    }
  }, React.createElement("em", null, uiV2 ? giveLeftAll : soloOn ? itemsLeft + soloLeft : itemsLeft, "回"), React.createElement("i", null, "🎁"), React.createElement("b", null, "贈る"), React.createElement("small", {
    "data-assistant-life-today-gain": "give",
    style: {
      whiteSpace: 'normal',
      overflow: 'visible'
    }
  }, !uiV2 ? `道具 ${itemsHave}個` : giveLeftAll <= 0 ? '✓ 今日は贈った' : itemsHave > 0 ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: "whitespace-nowrap"
  }, "🤝💗アップ"), " ", React.createElement("span", {
    className: "whitespace-nowrap"
  }, "道具", itemsHave, "個")) : React.createElement(React.Fragment, null, React.createElement("span", {
    className: "whitespace-nowrap"
  }, "道具0個"), " ", React.createElement("span", {
    className: "whitespace-nowrap"
  }, "買える")))), React.createElement("button", {
    type: "button",
    className: "mhl-tile mhl-beat flex-1",
    "data-assistant-life-today-act": "beat",
    onClick: () => {
      if (beatIds[0]) setRoomId(beatIds[0]);
    },
    disabled: !beatIds.length
  }, React.createElement("i", null, "🎵"), React.createElement("b", {
    style: {
      whiteSpace: 'normal'
    }
  }, React.createElement("span", null, "モンヒロ"), React.createElement("span", null, "ビート")), React.createElement("small", null, beatIds.length ? `${beatIds.length}人 ・ 券なし` : 'いまはだれも')));
  const icons = React.createElement("div", {
    className: "mhl-icons",
    role: "tablist",
    "data-assistant-life-icons": true
  }, (uiV2 ? assistantLifeUiV2Tabs() : [['house', '🏡', '家'], ['where', '📋', '居場所'], ['friends', '🤝', '友情'], ['items', '🎒', '道具'], ...(typeof alfEnabled === 'function' && alfEnabled() ? [['visit', '🏘', 'フレンド']] : [])]).map(([k, ic, label]) => React.createElement("button", {
    key: k,
    type: "button",
    role: "tab",
    "aria-selected": tab === k,
    "data-assistant-life-icon": k,
    "data-long": label.length >= 4 ? '1' : undefined,
    className: tab === k ? 'on' : '',
    onClick: () => {
      if (uiV2) {
        setMapFocusPlace(null);
        setMapFocusAssistantId(null);
        setGiftOpen(false);
      }
      setTab(k);
      setRoomId(null);
    }
  }, React.createElement("i", null, ic), label)));
  const header = React.createElement("div", {
    className: "mhl-hdr",
    style: {
      paddingTop: land ? 6 : 'calc(8px + env(safe-area-inset-top))'
    }
  }, React.createElement("div", {
    className: "flex flex-wrap items-start gap-x-2"
  }, React.createElement("button", {
    type: "button",
    "data-assistant-life-close": true,
    onClick: uiV2 ? backFromUiV2 : close,
    "aria-label": "戻る",
    className: uiV2 ? 'min-h-[44px] min-w-[44px] shrink-0 whitespace-nowrap rounded-xl px-2 text-[13px] font-black text-slate-100 active:bg-white/10' : 'min-h-[36px] shrink-0 whitespace-nowrap px-1 text-[13px] font-black text-slate-100'
  }, "← 戻る"), React.createElement("div", {
    className: "min-w-0 shrink overflow-hidden",
    "data-assistant-life-title": true
  }, React.createElement("p", {
    className: "mhl-en truncate whitespace-nowrap",
    style: land ? {
      letterSpacing: '.06em',
      fontSize: 8
    } : undefined
  }, "ASSISTANT LIFE · ", tab === 'where' ? uiV2 ? 'TOWN' : 'WHERE' : tab === 'friends' ? uiV2 ? 'KIZUNA' : 'FRIENDS' : tab === 'items' ? 'ITEMS' : tab === 'visit' ? 'VISIT' : tab === 'profile' ? 'PROFILE' : 'HOUSE'), React.createElement("p", {
    className: "mhl-ti whitespace-nowrap",
    style: land ? {
      fontSize: 18
    } : undefined
  }, "助手ライフ")), React.createElement("div", {
    className: "min-w-0 flex-1"
  }), !quickRunStrip && React.createElement(AssistantLifeQuickChip, {
    quickRun: quickRun,
    onStop: onQuickRunStop,
    onStart: onQuickRunStart,
    land: land
  }), typeof TimeOfDayClock === 'function' && React.createElement("div", {
    className: "ml-auto shrink-0 self-center",
    "data-assistant-life-clock-box": true
  }, React.createElement(TimeOfDayClock, null))), React.createElement("p", {
    className: "mt-0.5 text-[10px] font-bold text-slate-200",
    "data-assistant-life-clock": true
  }, assistantLifeTodLabel(), " ・ ", React.createElement("span", {
    "data-assistant-life-next-slot": true,
    className: "whitespace-nowrap"
  }, assistantLifeNextSlotText().replace(/みんなが動きます$/, 'みんなが動く'))), (!uiV2 || tab === 'house') && React.createElement("div", {
    className: "mt-1 flex items-center gap-1.5",
    "data-assistant-life-tier": tier.id,
    title: ASSISTANT_LIFE_TIER_NOTES[tier.id]
  }, uiV2 ? React.createElement("button", {
    type: "button",
    className: "mhl-chip",
    "data-assistant-life-tier-help": true,
    "aria-label": "にぎわいの説明",
    onClick: () => setNote(`🎉 にぎわい「${tier.label}」: 今日 🤝 友情Lv の上がり方が ×${tier.mult}。モンヒロビート・モンヒロバトル・MFバトルカード・見守るで遊ぶほど上がります${next ? `(あと ${next.min - play.points} で「${next.label}」×${next.mult})` : ''}。朝4時に戻ります`),
    style: {
      minHeight: 32,
      padding: '0 10px'
    }
  }, "🎉 ", tier.label, " ×", tier.mult, " ", React.createElement("span", {
    "aria-hidden": "true"
  }, "ⓘ")) : React.createElement("span", {
    className: "mhl-chip"
  }, "🎉 ", tier.label, " ×", tier.mult), React.createElement("span", {
    className: "mhl-bar",
    "aria-hidden": "true"
  }, React.createElement("i", {
    style: {
      width: `${next ? Math.min(100, Math.round(100 * (play.points - tier.min) / (next.min - tier.min))) : 100}%`
    }
  })), React.createElement("span", {
    className: "whitespace-nowrap text-[9.5px] font-bold text-slate-200"
  }, next ? `${next.label}まで ${next.min - play.points}` : '1番上')));
  const findBtn = React.createElement("button", {
    type: "button",
    className: "mhl-find",
    "data-assistant-life-find": true,
    onClick: () => {
      if (uiV2) {
        setMapFocusPlace(null);
        setMapFocusAssistantId(null);
      }
      setTab('where');
    }
  }, "📋 みんなの居場所 ›");
  const lifeStatusList = uiV2 ? React.createElement("section", {
    className: "mx-3 mb-2 rounded-2xl border border-white/20 bg-slate-950/85 p-2 text-white",
    "data-assistant-life-v2-status": true
  }, React.createElement("button", {
    type: "button",
    className: "flex min-h-[44px] w-full items-center justify-between gap-2 text-left",
    "aria-expanded": lifeStatusExpanded,
    onClick: () => setLifeStatusExpanded(v => !v)
  }, React.createElement("span", {
    className: "text-[13px] font-black"
  }, "🏡 みんなの今 ", React.createElement("span", {
    className: "text-[10px] font-bold text-slate-300"
  }, "（", ids.length, "人）")), React.createElement("span", {
    className: "text-[11px] font-bold text-amber-200"
  }, lifeStatusExpanded ? '閉じる ▲' : '一覧を見る ▼')), lifeStatusExpanded && React.createElement("div", {
    className: "max-h-[220px] space-y-1 overflow-y-auto overscroll-contain",
    "data-assistant-life-v2-status-list": true
  }, ASSISTANT_LIFE_HOUSE_ORDER.filter(id => metSet.has(id)).map(id => {
    const w = assistantLifeWhereOf(life, id);
    const groupIds = w && w.group && Array.isArray(w.group.ids) ? w.group.ids : [];
    const peers = groupIds.filter(x => x !== id && metSet.has(x));
    const mapPlace = w && (typeof assistantLifeMapOrderNow === 'function' ? assistantLifeMapOrderNow() : ASSISTANT_LIFE_MAP_ORDER).includes(w.place) ? w.place : 'home';
    const place = w ? assistantLifePlaceShow(w.place) : '家';
    const doing = w ? (ASSISTANT_LIFE_DOINGS[w.doing] || {}).label : '';
    return React.createElement("div", {
      key: id,
      "data-assistant-life-v2-status-id": id,
      className: "flex min-h-[44px] w-full items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-1 py-1"
    }, React.createElement("button", {
      type: "button",
      className: "flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2 text-left active:bg-white/15",
      onClick: () => setRoomId(id)
    }, React.createElement("span", {
      className: "min-w-0 shrink-0 text-[12px] font-black"
    }, nameOf(id)), React.createElement("span", {
      className: "min-w-0 truncate text-right text-[10px] text-slate-200"
    }, place, doing ? ` ・ ${doing}` : '', peers.length ? ` ・ ${peers.map(nameOf).join('・')}と一緒` : '')), React.createElement("button", {
      type: "button",
      "aria-label": `${nameOf(id)}の居場所を地図で見る`,
      className: "min-h-[44px] shrink-0 rounded-lg border border-sky-300/50 px-2 text-[11px] font-bold text-sky-100 active:bg-white/15",
      onClick: () => {
        setMapFocusPlace(mapPlace);
        setMapFocusAssistantId(id);
        setTab('where');
      }
    }, "地図 ›"));
  }))) : null;
  const houseView = React.createElement("div", {
    className: "relative pt-1"
  }, uiV2 && typeof AssistantLifeFirstGuide === 'function' && (guideSeen === false || guideOpen) && React.createElement(AssistantLifeFirstGuide, {
    land: land,
    canWatch: !!unwatched.length,
    onClose: markGuideSeen,
    onWatch: () => {
      markGuideSeen();
      if (unwatched[0]) watch(unwatched[0]);
    }
  }), topOn && React.createElement("div", {
    className: "mb-1 flex justify-center",
    "data-assistant-life-top-house": true
  }, React.createElement(AssistantLifeHouseArt, {
    width: houseW,
    land: land,
    look: look,
    rooms: rooms,
    metSet: metSet,
    onOpen: setRoomId,
    diary: diary,
    pop: !!intro,
    onBoard: () => setBoardOpen(true),
    life: life,
    peerSt: peerSt,
    v2: true,
    grid4: true
  })), topOn && typeof AssistantLifeTopStrip === 'function' && React.createElement(AssistantLifeTopStrip, {
    life: life,
    ids: ids,
    evIds: evIds,
    onPlace: (p, id) => {
      setMapFocusPlace(ASSISTANT_LIFE_MAP_ORDER.includes(p) ? p : 'home');
      setMapFocusAssistantId(id);
      setTab('where');
    }
  }), topOn && typeof AssistantLifeDailyCard === 'function' && React.createElement(AssistantLifeDailyCard, {
    key: dailyKey,
    ids: ids,
    nameOf: nameOf,
    land: land,
    life: life,
    onScene: setDailyScene
  }), uiV2 && typeof AssistantLifeBenefitBoard === 'function' && React.createElement(AssistantLifeBenefitBoard, {
    fold: topOn,
    life: life,
    ids: ids,
    nameOf: nameOf,
    land: land,
    onGo: fn => {
      try {
        close();
        fn();
      } catch {}
    },
    watchNow: unwatched.length,
    watchDone: (life.watched || []).length > 0,
    giveLeft: giveLeftAll,
    giveGroupLeft: groupLeft,
    giveSoloLeft: soloOn ? soloLeft : null,
    onWatch: () => {
      if (unwatched[0]) watch(unwatched[0]);
    },
    onGive: () => {
      setGiftItemsOpen(false);
      setGiftOpen(true);
    },
    onRoad: () => setTab('friends'),
    onGuide: () => setGuideOpen(true)
  }), uiV2 && !topOn && typeof AssistantLifeDailyCard === 'function' && React.createElement(AssistantLifeDailyCard, {
    key: dailyKey,
    ids: ids,
    nameOf: nameOf,
    land: land,
    life: life,
    onScene: setDailyScene
  }), uiV2 && typeof AssistantLifePlanBand === 'function' && React.createElement(AssistantLifePlanBand, {
    ids: ids,
    land: land
  }), typeof AssistantMasmonNoteBand === 'function' && React.createElement(AssistantMasmonNoteBand, {
    land: land
  }), React.createElement("div", {
    className: land ? 'mb-1 flex justify-start' : 'mb-1 flex justify-end',
    style: {
      paddingInline: pad
    }
  }, uiV2 ? null : findBtn), !topOn && React.createElement(AssistantLifeHouseArt, {
    width: houseW,
    land: land,
    look: look,
    rooms: rooms,
    metSet: metSet,
    onOpen: setRoomId,
    diary: diary,
    pop: !!intro,
    onBoard: () => setBoardOpen(true),
    life: life,
    peerSt: peerSt,
    v2: uiV2
  }), !topOn && lifeStatusList);
  const itemsBody = React.createElement("div", {
    className: "px-3 pb-3 pt-1",
    "data-assistant-life-items": true
  }, React.createElement("p", {
    className: "inline-block rounded-xl bg-slate-950/85 px-2 py-0.5 text-[13px] font-black text-amber-200"
  }, "🤝 2人に贈る道具 ", React.createElement("span", {
    className: "text-[11px] text-slate-200"
  }, "今日あと ", typeof assistantLifeGiftLeft === 'function' ? assistantLifeGiftLeft(peerSt) : 0, "回")), typeof AssistantLifeItemRow === 'function' && itemInfos.map(x => React.createElement(AssistantLifeItemRow, {
    key: x.kind,
    x: x,
    have: haveOf(x.kind),
    used: usedOf(x.kind),
    action: React.createElement(React.Fragment, null, haveOf(x.kind) <= 0 && (canGive && buyTarget(false) && typeof assistantLifeCanBuy === 'function' && assistantLifeCanBuy(x) ? React.createElement("button", {
      type: "button",
      "data-assistant-life-item-buy": x.kind,
      onClick: () => openBuy(x.kind, false),
      className: "min-h-[44px] shrink-0 rounded-xl border border-violet-300/80 bg-violet-600 px-2 text-[11px] font-black leading-tight text-white active:scale-[.97]"
    }, "🛒 ", x.cost, "P", React.createElement("br", null), "で買って贈る") : typeof AssistantLifeShopButton === 'function' && React.createElement(AssistantLifeShopButton, {
      tab: "item",
      small: true,
      label: `🛒 ${x.cost != null ? `${x.cost}P` : '交換所'}`
    })))
  })), soloOn && soloInfos.length > 0 && React.createElement(React.Fragment, null, React.createElement("p", {
    className: "mt-3 inline-block rounded-xl bg-slate-950/85 px-2 py-0.5 text-[13px] font-black text-pink-200",
    "data-assistant-life-items-solo": true
  }, "💗 1人に贈る道具 ", React.createElement("span", {
    className: "text-[11px] text-slate-200"
  }, "今日あと ", soloLeft, "回")), soloOn && React.createElement("p", {
    className: "mt-1 rounded-xl bg-slate-950/85 px-2 py-1 text-[11px] font-bold leading-snug text-slate-200"
  }, "上の10種類も1人に贈れます(上がるのは仲良し度だけ)。下の4種類は1人用です"), typeof AssistantLifeItemRow === 'function' && soloInfos.map(x => React.createElement(AssistantLifeItemRow, {
    key: x.kind,
    x: x,
    solo: true,
    have: haveOf(x.kind),
    used: typeof assistantLifeSoloReason === 'function' && haveOf(x.kind) > 0 && !!assistantLifeSoloReason(x.kind, peerSt, 1),
    action: React.createElement(React.Fragment, null, haveOf(x.kind) <= 0 && (buyTarget(true) && typeof assistantLifeCanBuy === 'function' && assistantLifeCanBuy(x) ? React.createElement("button", {
      type: "button",
      "data-assistant-life-item-buy": x.kind,
      onClick: () => openBuy(x.kind, true),
      className: "min-h-[44px] shrink-0 rounded-xl border border-violet-300/80 bg-violet-600 px-2 text-[11px] font-black leading-tight text-white active:scale-[.97]"
    }, "🛒 ", x.cost, "P", React.createElement("br", null), "で買って贈る") : typeof AssistantLifeShopButton === 'function' && React.createElement(AssistantLifeShopButton, {
      tab: "item",
      small: true,
      label: `🛒 ${x.cost != null ? `${x.cost}P` : '交換所'}`
    })))
  }))), typeof AssistantLifeItemsHelp === 'function' && React.createElement(AssistantLifeItemsHelp, {
    solo: soloOn
  }), typeof AssistantLifeShopButton === 'function' && React.createElement("div", {
    className: "mt-2"
  }, React.createElement(AssistantLifeShopButton, {
    tab: "item"
  })));
  const tabBody = tab === 'house' ? houseView : tab === 'where' ? null : tab === 'visit' && typeof AssistantLifeFriendPage === 'function' ? React.createElement(AssistantLifeFriendPage, {
    life: life
  }) : tab === 'profile' && typeof AssistantLifeProfilePage === 'function' ? React.createElement(React.Fragment, null, uiV2 && typeof AssistantMasmonNoteBand === 'function' && React.createElement(AssistantMasmonNoteBand, {
    land: land
  }), React.createElement(AssistantLifeProfilePage, {
    metIds: metIds,
    bondLevelOf: bondLevelOf,
    land: land,
    onMasmon: setMasmonId
  })) : tab === 'friends' ? React.createElement("div", {
    className: "px-3 pb-3 pt-1"
  }, uiV2 && typeof AssistantLifeRewardRoad === 'function' && React.createElement(AssistantLifeRewardRoad, {
    ids: ids.filter(partnerOk),
    peerSt: peerSt,
    nameOf: nameOf,
    onRoom: setRoomId
  }), uiV2 && typeof AssistantLifeIntroduceCard === 'function' && React.createElement(AssistantLifeIntroduceCard, {
    ids: ids.filter(partnerOk),
    life: life
  }), typeof AssistantPeerMap === 'function' && React.createElement(AssistantPeerMap, {
    metIds: metIds,
    onReplay: t => playTalk(t, null),
    peerItems: peerItems,
    onUseItem: onUseItem,
    v2: uiV2,
    onGivePair: canGive ? pair => openGive(pair) : null
  })) : itemsBody;
  return React.createElement("div", {
    className: "mhl-root",
    style: {
      zIndex: 9000
    },
    "data-assistant-life-screen": true,
    "data-assistant-life-look": look,
    "data-assistant-life-land": land ? '1' : '0'
  }, React.createElement(AssistantLifeHouseStyle, null), typeof AssistantLifeRelStyle === 'function' && React.createElement(AssistantLifeRelStyle, null), typeof AssistantLifePlanHost === 'function' && React.createElement(AssistantLifePlanHost, {
    ids: ids,
    land: land
  }), typeof AssistantLifeFindCard === 'function' && React.createElement("div", {
    style: {
      position: 'fixed',
      left: 0,
      right: 0,
      bottom: 'calc(78px + env(safe-area-inset-bottom))',
      zIndex: 9100,
      pointerEvents: 'none'
    }
  }, React.createElement("div", {
    style: {
      pointerEvents: 'auto',
      maxWidth: 480,
      margin: '0 auto'
    }
  }, React.createElement(AssistantLifeFindCard, null))), React.createElement("div", {
    className: "mhl-page",
    style: {
      maxWidth: land || tab === 'where' || typedHouse || typedFriends || typedVisit || typedMasmon ? 'none' : 480
    }
  }, React.createElement("div", {
    className: `mhl-sky t-${look}`
  }), React.createElement("div", {
    className: "mhl-wood",
    style: {
      backgroundImage: `url(${ASSISTANT_LIFE_VIEW[look][1]})`
    }
  }), tab === 'where' && typedTown ? React.createElement(AssistantLifeTownTyped, {
    life: life,
    ids: ids,
    land: land,
    tabs: assistantLifeUiV2Tabs().map(([key, icon, label]) => ({
      key,
      icon,
      label
    })),
    tab: tab,
    onTab: k => {
      setMapFocusPlace(null);
      setMapFocusAssistantId(null);
      setGiftOpen(false);
      setTab(k);
      setRoomId(null);
    },
    onBack: backFromUiV2,
    onRoom: id => setRoomId(id),
    onGo: fn => {
      try {
        close();
        fn();
      } catch {}
    },
    onBeat: beat,
    onCard: card,
    initialPlace: mapFocusPlace,
    initialAssistantId: mapFocusAssistantId,
    initialKey: mapFocusKey
  }) : tab === 'where' ? React.createElement(AssistantLifeTownMap, {
    life: life,
    ids: ids,
    land: land,
    onGo: fn => {
      try {
        close();
        fn();
      } catch {}
    },
    initialPlace: uiV2 ? mapFocusPlace : null,
    initialAssistantId: uiV2 ? mapFocusAssistantId : null,
    initialKey: mapFocusKey,
    onBack: () => {
      if (uiV2) {
        setMapFocusPlace(null);
        setMapFocusAssistantId(null);
      }
      setTab('house');
    },
    onPick: id => {
      if (uiV2) {
        setMapFocusPlace(null);
        setMapFocusAssistantId(null);
      }
      setTab('house');
      setRoomId(id);
    },
    onView: uiV2 ? id => setRoomId(id) : null,
    onBeat: beat,
    onCard: card,
    nav: uiV2 ? icons : null,
    list: uiV2 ? null : React.createElement(React.Fragment, null, header, note && React.createElement("p", {
      "data-assistant-life-note": true,
      className: "mx-3 mb-1 rounded-xl border border-sky-300/40 bg-slate-950/90 px-2 py-1.5 text-[11px] font-bold text-sky-100"
    }, note), React.createElement("div", {
      className: "px-3 pb-2"
    }, React.createElement(AssistantLifeScreenBody, {
      metIds: metIds,
      onReplay: playTalk,
      peerItems: peerItems,
      onUseItem: onUseItem,
      embedded: true
    })), React.createElement("div", {
      className: "px-3",
      style: {
        paddingBottom: 'calc(10px + env(safe-area-inset-bottom))'
      }
    }, icons))
  }) : typedMasmon ? React.createElement(AssistantLifeMasmonTyped, {
    ids: ids.filter(id => metSet.has(id)),
    tabs: assistantLifeUiV2Tabs().map(([key, icon, label]) => ({
      key,
      icon,
      label
    })),
    tab: tab,
    onTab: k => {
      setMapFocusPlace(null);
      setMapFocusAssistantId(null);
      setGiftOpen(false);
      setTab(k);
      setRoomId(null);
    },
    onBack: backFromUiV2,
    bondLvOf: id => typeof bondLevelOf === 'function' ? bondLevelOf(id) : null,
    onSheet: id => setMasmonId(id)
  }) : typedVisit ? React.createElement(AssistantLifeVisitTyped, {
    life: life,
    tabs: assistantLifeUiV2Tabs().map(([key, icon, label]) => ({
      key,
      icon,
      label
    })),
    tab: tab,
    onTab: k => {
      setMapFocusPlace(null);
      setMapFocusAssistantId(null);
      setGiftOpen(false);
      setTab(k);
      setRoomId(null);
    },
    onBack: backFromUiV2
  }) : typedFriends ? React.createElement(AssistantLifeFriendsTyped, {
    life: life,
    ids: ids.filter(partnerOk),
    metIds: metIds,
    peerSt: peerSt,
    nameOf: nameOf,
    tabs: assistantLifeUiV2Tabs().map(([key, icon, label]) => ({
      key,
      icon,
      label
    })),
    tab: tab,
    onTab: k => {
      setMapFocusPlace(null);
      setMapFocusAssistantId(null);
      setGiftOpen(false);
      setTab(k);
      setRoomId(null);
    },
    onBack: backFromUiV2,
    unwatched: unwatched,
    onWatch: g => {
      if (g) watch(g);
    },
    onReplay: t => playTalk(t, null),
    peerItems: peerItems,
    onUseItem: onUseItem,
    onGivePair: canGive ? pair => openGive(pair) : null,
    onRoom: setRoomId,
    result: aluResult,
    onResultClose: () => setAluResult(null)
  }) : typedHouse ? React.createElement(AssistantLifeHouseTyped, {
    land: land,
    life: life,
    ids: ids,
    metSet: metSet,
    look: look,
    rooms: rooms,
    diary: diary,
    peerSt: peerSt,
    nameOf: nameOf,
    tabs: assistantLifeUiV2Tabs().map(([key, icon, label]) => ({
      key,
      icon,
      label
    })),
    tab: tab,
    onTab: k => {
      setMapFocusPlace(null);
      setMapFocusAssistantId(null);
      setGiftOpen(false);
      setTab(k);
      setRoomId(null);
    },
    onBack: backFromUiV2,
    unwatched: unwatched,
    onWatch: () => {
      if (guideSeen === false) markGuideSeen();
      if (unwatched[0]) watch(unwatched[0]);
    },
    tier: tier,
    note: note,
    top: quickRunStrip ? React.createElement("div", {
      "data-assistant-life-quick-strip": true
    }, quickRunStrip) : React.createElement(AssistantLifeQuickChip, {
      quickRun: quickRun,
      onStop: onQuickRunStop,
      onStart: onQuickRunStart,
      land: land
    }),
    guideOn: guideSeen === false || guideOpen,
    onGuide: () => setGuideOpen(true),
    onGuideClose: markGuideSeen,
    dailyCard: typeof AssistantLifeDailyCard === 'function' ? React.createElement(AssistantLifeDailyCard, {
      key: dailyKey,
      ids: ids,
      nameOf: nameOf,
      land: land,
      life: life,
      onScene: setDailyScene,
      typed: true
    }) : null,
    planBand: typeof AssistantLifePlanBand === 'function' ? React.createElement(AssistantLifePlanBand, {
      ids: ids,
      land: land,
      typed: true
    }) : null,
    onTalk: () => setCallPicker(true),
    onGive: () => {
      setGiftItemsOpen(false);
      setGiftOpen(true);
    },
    onPlay: () => {
      const solo = Object.keys(life.solo || {}).find(id => !awayFriend(id) && partnerOk(id));
      const id = beatIds[0] || solo || ids.find(partnerOk);
      if (id) setRoomId(id);
    },
    onRoom: setRoomId,
    onBoard: () => setBoardOpen(true),
    onRelView: relView,
    result: aluResult,
    onResultClose: () => setAluResult(null),
    profileList: typeof AssistantLifeProfilePage === 'function' ? React.createElement(AssistantLifeProfilePage, {
      metIds: metIds,
      bondLevelOf: bondLevelOf,
      land: land,
      onMasmon: setMasmonId,
      typed: true
    }) : null
  }) : land ? React.createElement("div", {
    className: "relative z-[2] flex h-full min-h-0",
    style: {
      paddingLeft: 'env(safe-area-inset-left)',
      paddingRight: 'env(safe-area-inset-right)'
    }
  }, React.createElement("div", {
    className: "mhl-body",
    style: {
      flex: '0 0 64%'
    }
  }, tabBody), React.createElement("div", {
    className: "flex min-w-0 flex-1 flex-col gap-1.5 overflow-y-auto bg-gradient-to-b from-[#1a0f2e] to-[#0b1020] px-2.5 pb-2"
  }, header, quickRunStrip && React.createElement("div", {
    className: "shrink-0",
    "data-assistant-life-quick-strip": true
  }, quickRunStrip), note && React.createElement("p", {
    "data-assistant-life-note": true,
    className: "rounded-xl border border-sky-300/40 bg-slate-950/90 px-2 py-1 text-[10.5px] font-bold text-sky-100"
  }, note), tiles, icons)) : React.createElement(React.Fragment, null, header, quickRunStrip && React.createElement("div", {
    className: "relative z-[3] shrink-0",
    "data-assistant-life-quick-strip": true
  }, quickRunStrip), React.createElement("div", {
    className: "mhl-body"
  }, note && React.createElement("p", {
    "data-assistant-life-note": true,
    className: "mx-3 mb-1 rounded-xl border border-sky-300/40 bg-slate-950/90 px-2 py-1.5 text-[11px] font-bold text-sky-100"
  }, note), tabBody), React.createElement("div", {
    className: "relative z-[3] bg-gradient-to-t from-[#0b1020] via-[#0b1020ee] to-transparent px-3 pt-1.5",
    style: {
      paddingBottom: 'calc(10px + env(safe-area-inset-bottom))'
    }
  }, tab === 'house' && React.createElement(React.Fragment, null, React.createElement("p", {
    className: "mb-1 flex justify-between text-[10px] font-black text-slate-200"
  }, "今日やれること", React.createElement("span", {
    className: "font-bold text-slate-400"
  }, "朝4時に戻る")), tiles), React.createElement("div", {
    className: "mt-1.5"
  }, icons))), callPicker && uiV2 && React.createElement("div", {
    className: "absolute inset-0 z-[22] flex items-end justify-center bg-black/60",
    "data-assistant-life-call-picker": true
  }, React.createElement("div", {
    className: "w-full max-w-[480px] rounded-t-2xl border-t-2 border-sky-300 bg-slate-900 p-4",
    style: {
      paddingBottom: 'calc(16px + env(safe-area-inset-bottom))'
    }
  }, React.createElement("div", {
    className: "mb-3 flex items-center justify-between"
  }, React.createElement("b", null, "💬 声をかける助手を選ぶ"), React.createElement("button", {
    type: "button",
    className: "min-h-[44px] px-3",
    onClick: () => setCallPicker(false)
  }, "閉じる")), React.createElement("div", {
    className: "max-h-[46vh] overflow-y-auto"
  }, Object.keys(life.solo || {}).filter(id => !awayFriend(id) && partnerOk(id)).sort((x, y) => (life.solo[y]?.reason === 'lonely') - (life.solo[x]?.reason === 'lonely')).map(id => {
    const lonely = life.solo[id]?.reason === 'lonely';
    const cw = assistantLifeWhereOf(life, id);
    const cd = cw && ASSISTANT_LIFE_DOINGS[cw.doing];
    return React.createElement("button", {
      type: "button",
      key: id,
      "data-assistant-life-call-row": id,
      className: `mb-2 flex min-h-[52px] w-full items-center gap-2 rounded-xl border-2 px-3 py-1.5 text-left ${lonely ? 'border-pink-300 bg-pink-950/60' : 'border-white/15 bg-slate-800'}`,
      onClick: () => {
        setCallPicker(false);
        setRoomId(id);
      }
    }, React.createElement("span", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      className: "block text-[14px] text-white"
    }, nameOf(id)), React.createElement("small", {
      className: `block text-[11.5px] font-bold leading-snug ${lonely ? 'text-pink-200' : 'text-slate-300'}`
    }, (() => {
      const doing = cw && cw.doing === 'sleep' ? '寝ている' : cd ? `ひとりで${cd.label}` : 'ひとりで過ごしている';
      return lonely ? `💭 さみしそう・声をかけよう(${doing})` : doing;
    })())), lonely && React.createElement("span", {
      className: "shrink-0 text-right text-[11px] font-black leading-tight text-amber-200"
    }, "🤝 友情Lv", React.createElement("br", null), "のきっかけ"), React.createElement("span", {
      className: "shrink-0 text-slate-400",
      "aria-hidden": "true"
    }, "›"));
  })), React.createElement("p", {
    className: "mt-1 text-[11px] font-bold leading-snug text-slate-300",
    "data-assistant-life-call-hint": true
  }, "💭 さみしそうな助手は、声をかけると次の時間にだれかの所へ行きます(🤝 友情Lv が育つきっかけ)"))), uiV2 && tab === 'where' && note && !roomId && React.createElement("p", {
    "data-assistant-life-note": true,
    className: "absolute inset-x-3 z-[9] rounded-xl border border-sky-300/40 bg-slate-950/95 px-2 py-1.5 text-[11.5px] font-bold text-sky-100",
    style: {
      bottom: 'calc(44px + env(safe-area-inset-bottom))'
    }
  }, note), giftOpen && uiV2 && !roomId && !give && React.createElement("div", {
    className: "absolute inset-0",
    style: {
      zIndex: 21
    },
    "data-assistant-life-gift-sheet": true
  }, React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    className: "absolute inset-0 bg-[#0b1020]/85",
    onClick: () => setGiftOpen(false)
  }), React.createElement("div", {
    className: "mhl-sheet",
    style: land ? {
      left: 'auto',
      width: '56%',
      top: 0,
      maxHeight: '100%',
      borderRadius: '22px 0 0 22px'
    } : undefined
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2"
  }, React.createElement("p", {
    className: "text-[18px] font-black"
  }, "🎁 贈る"), React.createElement("button", {
    type: "button",
    "data-assistant-life-gift-sheet-close": true,
    "data-mhl-sheet-close": true,
    "aria-label": "閉じる",
    onClick: () => setGiftOpen(false),
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-xl border border-white/20 bg-slate-800 text-[18px] font-black leading-none text-white active:scale-95"
  }, "✕")), typeof AssistantLifeGiveWho === 'function' && React.createElement(AssistantLifeGiveWho, {
    groups: (life.groups || []).map(g => ({
      ...g,
      ids: (g.ids || []).filter(id => metSet.has(id))
    })).filter(g => g.ids.length >= 2 && g.ids.every(partnerOk)),
    soloIds: ASSISTANT_LIFE_HOUSE_ORDER.filter(id => metSet.has(id) && !awayFriend(id) && partnerOk(id)),
    pairLeft: typeof assistantLifeGiftLeft === 'function' ? assistantLifeGiftLeft(peerSt) : 0,
    soloLeft: soloLeft,
    canPair: canGive,
    soloOn: soloOn,
    onPair: g => {
      setGiftOpen(false);
      openGive(g.ids);
    },
    onSolo: id => {
      setGiftOpen(false);
      const g = (life.groups || []).find(x => (x.ids || []).includes(id));
      openGiveSolo(id, g ? g.ids : [id]);
    }
  }), React.createElement("button", {
    type: "button",
    "data-assistant-life-gift-items-toggle": true,
    "aria-expanded": giftItemsOpen,
    onClick: () => setGiftItemsOpen(v => !v),
    className: "mt-3 flex min-h-[44px] w-full items-center justify-between rounded-xl border border-white/20 bg-white/5 px-3 text-left text-[13px] font-black text-white active:scale-[.98]"
  }, React.createElement("span", null, "📦 道具の一覧 ", React.createElement("span", {
    className: "text-[11px] font-bold text-slate-300"
  }, "持っている ", itemsHave, "個・手に入れ方")), React.createElement("span", {
    className: "text-[11px] font-bold text-amber-200"
  }, giftItemsOpen ? '閉じる ▲' : '見る ▼')), giftItemsOpen && React.createElement("div", {
    className: "-mx-3"
  }, itemsBody))), roomId && tab !== 'where' && typeof AssistantMasmonTrainWatchHost === 'function' && React.createElement(AssistantMasmonTrainWatchHost, null), roomId && partnerOk(roomId) && React.createElement(AssistantLifeRoomSheet, {
    key: roomId,
    typed: uiV2 ? {
      tabs: assistantLifeUiV2Tabs().map(([key, icon, label]) => ({
        key,
        icon,
        label
      })),
      tab,
      onTab: k => {
        setMapFocusPlace(null);
        setMapFocusAssistantId(null);
        setGiftOpen(false);
        setTab(k);
        setRoomId(null);
        setFollow(null);
        setFurnBack(null);
      },
      result: aluResult,
      onResultClose: () => setAluResult(null)
    } : null,
    onGoPlace: fn => {
      try {
        close();
        fn();
      } catch {}
    },
    id: roomId,
    uiV2: uiV2,
    returnToMap: uiV2 && tab === 'where',
    openFurn: furnBack === roomId,
    onGiveSolo: soloOn ? openGiveSolo : null,
    canGiveSolo: soloOn && soloLeft > 0,
    life: life,
    peerSt: peerSt,
    bondLevelOf: bondLevelOf,
    diary: diary,
    slot: slot,
    furnItems: furnItems,
    onGiveFurn: onGiveFurn,
    onFurnTalk: (talk, text) => {
      playTalk(talk, {
        ids: [talk.pair[0]],
        place: 'home',
        gift: true
      });
      setNote(text);
    },
    canGive: canGive && itemsLeft > 0,
    land: land,
    onClose: () => {
      setRoomId(null);
      setFollow(null);
      setFurnBack(null);
    },
    onPeek: peek,
    onInvite: invite,
    onWatch: watch,
    onGive: g => openGive(g.ids),
    onBeat: beat,
    onCard: card,
    onMediate: mediate,
    onRelView: relView,
    roomState: rooms[roomId],
    onMasmon: setMasmonId,
    onChat: chatOn ? chat : null,
    follow: follow && follow.id === roomId ? follow : null,
    onFollowDone: () => setFollow(null)
  }), typeof AssistantMasmonNoteHost === 'function' && React.createElement(AssistantMasmonNoteHost, {
    land: land
  }), masmonId && typeof AssistantMasmonSheet === 'function' && React.createElement(AssistantMasmonSheet, {
    id: masmonId,
    land: land,
    bondLv: typeof bondLevelOf === 'function' ? bondLevelOf(masmonId) : null,
    onClose: () => setMasmonId(null)
  }), typeof AssistantLifeTownPersonCard === 'function' && React.createElement(AssistantLifeTownPersonCard, {
    life: life,
    land: land
  }), boardOpen && React.createElement(AssistantLifeDiarySheet, {
    items: diary.items || [],
    land: land,
    uiV2: uiV2,
    canWatch: !!(uiV2 && unwatched[0]),
    onWatch: () => {
      setBoardOpen(false);
      watch(unwatched[0]);
    },
    onScene: relView,
    onClose: () => setBoardOpen(false)
  }), scene && React.createElement(AssistantLifeScene, {
    key: scene.key,
    scene: scene,
    look: look,
    watchLeft: unwatched.length,
    nextSlot: (() => {
      try {
        return `${assistantLifeSlotAt().to % 24}:00`;
      } catch (_) {
        return '';
      }
    })(),
    canGive: canGive && itemsLeft > 0,
    noResult: typedHouse || typedFriends,
    onClose: () => {
      const sc = scene;
      setScene(null);
      const following = !!followAfterRef.current;
      showFollow();
      if ((typedHouse || typedFriends || uiV2 && roomId) && sc && sc.before && !following) setAluResult({
        ids: sc.ids,
        before: sc.before,
        title: sc.resultTitle
      });
    },
    onGive: openGive
  }), dailyScene && typeof AssistantLifeDailySceneView === 'function' && React.createElement(AssistantLifeDailySceneView, {
    plan: dailyScene.plan,
    place: dailyScene.place,
    look: look,
    slotId: dailyScene.slotId,
    slotLabel: dailyScene.slotLabel,
    onClose: () => {
      setDailyScene(null);
      setDailyKey(k => k + 1);
    }
  }), intro && React.createElement("button", {
    type: "button",
    className: "mhl-intro",
    "data-assistant-life-intro": intro,
    onClick: () => setIntro(null),
    "aria-label": "とばす"
  }, intro === 'long' && React.createElement("div", {
    className: "absolute inset-0 grid place-items-center",
    style: {
      animation: 'mhlFade .3s ease-in .9s both'
    }
  }, React.createElement("div", {
    className: "text-center",
    style: {
      animation: 'mhlIntroTitle .5s ease-out both'
    }
  }, React.createElement("p", {
    className: "mhl-en"
  }, "ASSISTANT LIFE"), React.createElement("p", {
    className: "mhl-ti",
    style: {
      fontSize: 30
    }
  }, "助手ライフ"))), React.createElement("div", {
    className: "door",
    style: {
      left: 0,
      animation: `mhlDoorL ${intro === 'long' ? '.5s' : '.35s'} ease-in ${intro === 'long' ? '.35s' : '0s'} both`
    }
  }), React.createElement("div", {
    className: "door",
    style: {
      right: 0,
      animation: `mhlDoorR ${intro === 'long' ? '.5s' : '.35s'} ease-in ${intro === 'long' ? '.35s' : '0s'} both`
    }
  }))), give && React.createElement(AssistantLifeGiftSheet, {
    give: give,
    setGive: setGive,
    life: life,
    peerSt: peerSt,
    haveOf: haveOf,
    nameOf: nameOf,
    onGive: doGive
  }));
}
const ASSISTANT_LIFE_DIARY_CSS = `.alu-diary-row{display:grid;grid-template-columns:38px auto minmax(0,1fr);align-items:center;gap:8px;width:100%;min-height:44px;padding:6px 4px;border-bottom:1px solid #ffffff14;text-align:left;font-size:13px;font-weight:700;line-height:1.4;color:#f1f5f9}
.alu-diary-row:last-child{border-bottom:0}
.alu-diary-t{font-size:11px;font-weight:900;color:#fcd34d;font-variant-numeric:tabular-nums}
.alu-diary-faces{display:flex;min-width:32px}
.alu-diary-tx{min-width:0;overflow-wrap:anywhere}
.alu-diary-row.mhg-tap{margin:4px 0;border:2px solid #7dd3fc66;border-radius:12px;background:#0c4a6e55;padding-right:22px}`;
function AssistantLifeDiaryList({
  items,
  onScene,
  inHouse = false
}) {
  const face = ids => {
    const who = (ids || []).map(pid => typeof assistantById === 'function' ? assistantById(pid) : null).filter(Boolean);
    return React.createElement("span", {
      className: "alu-diary-faces",
      "aria-hidden": "true"
    }, who.slice(0, 2).map((w, k) => React.createElement("span", {
      key: w.id,
      style: {
        marginLeft: k ? -12 : 0
      }
    }, React.createElement(AssistantFace, {
      who: w,
      size: 32,
      accent: w.accent
    }))));
  };
  const body = x => React.createElement(React.Fragment, null, React.createElement("span", {
    className: "alu-diary-t"
  }, x.t), face(x.ids), React.createElement("span", {
    className: "alu-diary-tx"
  }, React.createElement(AssistantLifeChunks, {
    text: String(x.text || '').replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '')
  })));
  return React.createElement("div", {
    "data-assistant-life-diary-list": true
  }, React.createElement("style", null, ASSISTANT_LIFE_DIARY_CSS), items.map((x, i) => x.tid && onScene && typeof assistantLifeRelViewOf === 'function' && assistantLifeRelViewOf(x.tid, x.how) ? React.createElement(TapCard, {
    key: i,
    className: "alu-diary-row",
    markColor: "#7dd3fc",
    "data-assistant-life-diary-scene": inHouse ? undefined : x.tid,
    "data-assistant-life-house-diary-scene": inHouse ? x.tid : undefined,
    "aria-label": `${x.t} の場面を見る`,
    onClick: () => onScene(x.tid, x.how)
  }, body(x)) : React.createElement("div", {
    key: i,
    className: "alu-diary-row"
  }, body(x))));
}
function AssistantLifeDiarySheet({
  items,
  land,
  uiV2,
  canWatch,
  onWatch,
  onScene,
  onClose
}) {
  const list = [...items].reverse();
  return React.createElement("div", {
    className: "absolute inset-0",
    style: {
      zIndex: 25
    },
    "data-assistant-life-diary": true
  }, React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    className: "absolute inset-0 bg-black/60",
    onClick: onClose
  }), React.createElement("div", {
    className: "mhl-sheet",
    style: land ? {
      left: 'auto',
      width: '42%',
      top: 0,
      maxHeight: '100%',
      borderRadius: '22px 0 0 22px'
    } : undefined
  }, React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    "data-assistant-life-diary-close": true,
    "data-mhl-sheet-close": true,
    onClick: onClose,
    className: "absolute right-2 top-2 z-[5] min-h-[44px] min-w-[44px] rounded-xl border border-white/20 bg-slate-800 text-[18px] font-black leading-none text-white active:scale-95"
  }, "✕"), React.createElement("div", {
    className: "flex items-baseline gap-2 pr-12",
    style: {
      minHeight: 34
    }
  }, React.createElement("p", {
    className: "text-[16px] font-black text-white"
  }, "今日あったこと"), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-400",
    "data-assistant-life-diary-count": true
  }, list.length, "件")), list.length ? React.createElement("div", {
    className: "mt-1"
  }, React.createElement(AssistantLifeDiaryList, {
    items: list,
    onScene: onScene
  })) : React.createElement("div", {
    className: "mt-2",
    "data-assistant-life-diary-empty": true
  }, React.createElement("p", {
    className: "text-[13px] font-bold leading-snug text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('見守る・声をかける・贈ると、ここに残ります')), React.createElement("p", {
    className: "mt-0.5 text-[11px] font-bold text-slate-500"
  }, "朝4時に新しい1日"), canWatch && React.createElement("div", {
    className: "mt-3"
  }, React.createElement(PlateButton, {
    tone: "pink",
    wide: true,
    gain: "友情・仲良し度+",
    "data-assistant-life-diary-watch": true,
    onClick: onWatch
  }, "いまいる組を見守る")))));
}
function AssistantLifeSpentMark({
  size = 20
}) {
  const d = Math.max(10, Math.round(size * 0.6));
  return React.createElement("span", {
    "aria-hidden": "true",
    "data-assistant-life-spent-mark": true,
    className: "pointer-events-none absolute z-[1] grid place-items-center rounded-full bg-slate-100 font-black text-slate-900 shadow",
    style: {
      left: -3,
      bottom: 0,
      width: d,
      height: d,
      fontSize: Math.max(7, Math.round(d * 0.72)),
      lineHeight: 1,
      boxShadow: '0 0 0 1px #0b1020'
    }
  }, "済");
}
const ASSISTANT_LIFE_FACILITY_SEL = Object.freeze({
  rhythm: 'main.mh-home-scene [data-home-fac="rhythm"]',
  card: 'main.mh-home-scene [data-home-fac="card"]',
  management: 'main.mh-home-scene [data-home-fac="management"]',
  temple: 'main.mh-home-scene [data-home-fac="temple"]',
  market: 'main.mh-home-scene [data-home-fac="market"]',
  battle: 'main.mh-home-scene [data-home-fac="battle"]',
  life: 'main.mh-home-scene [data-home-fac="life"]'
});
const ASSISTANT_LIFE_BADGE_FACE = 24;
function AssistantLifeHomeFaces(props) {
  const v2 = typeof useHomeV2 === 'function' ? useHomeV2() : true;
  return v2 ? React.createElement(AssistantLifeHomeFacesV2, props) : React.createElement(AssistantLifeHomeFacesV1, props);
}
function AssistantLifeHomeFacesV1({
  metIds
}) {
  const st = useAssistantLifeNow(metIds);
  const [rects, setRects] = React.useState({});
  React.useEffect(() => {
    if (!assistantLifeEnabled()) return undefined;
    const measure = () => {
      const o = {};
      const rot = typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION.active();
      const rectOf = el => rot ? RHYTHM_VIEW_ROTATION.rectOf(el) : el.getBoundingClientRect();
      const vw = rot ? window.innerHeight : window.innerWidth;
      for (const [k, sel] of Object.entries(ASSISTANT_LIFE_FACILITY_SEL)) {
        const el = document.querySelector(sel);
        if (!el || !el.offsetParent) continue;
        const r = rectOf(el);
        o[k] = {
          x: r.left,
          y: r.top,
          w: r.width,
          h: r.height,
          right: r.left + r.width / 2 > vw / 2
        };
      }
      const dk = document.querySelector('.mh-home-dock');
      if (dk && dk.offsetParent) o.__dockTop = rectOf(dk).top;
      setRects(prev => JSON.stringify(prev) === JSON.stringify(o) ? prev : o);
    };
    measure();
    const t = setInterval(measure, 700);
    window.addEventListener('resize', measure);
    return () => {
      clearInterval(t);
      window.removeEventListener('resize', measure);
    };
  }, []);
  if (!assistantLifeEnabled() || !st.loaded || st.open) return null;
  const life = st.life;
  if (!life || life.abs !== assistantLifeSlotAt().abs) return null;
  const ids = (metIds || []).filter(id => ASSISTANT_LIFE_PREFS[id]);
  const by = {};
  for (const id of ASSISTANT_LIFE_HOUSE_ORDER) {
    if (!ids.includes(id)) continue;
    let f = assistantLifeFacilityOf(assistantLifeWhereOf(life, id));
    if (!rects[f]) f = 'life';
    if (!rects[f]) continue;
    (by[f] = by[f] || []).push(id);
  }
  const cardUp = typeof ASSISTANT_LIFE_LINKS.cardInvite === 'function' && assistantLifeHouseCardIds().some(id => (by.card || []).includes(id) && !assistantLifeCardSpent(id));
  const peer = typeof ASSISTANT_PEER_STORE !== 'undefined' ? ASSISTANT_PEER_STORE.state : null;
  const q = peer && peer.quarrel && peer.quarrel.pending;
  const after = new Set(q && q.pair ? String(q.pair).split('-') : []);
  const size = ASSISTANT_LIFE_BADGE_FACE;
  const step = size - 8;
  return React.createElement(React.Fragment, null, Object.entries(by).map(([f, list]) => {
    const r = rects[f];
    const shown = list.slice(0, 3);
    const extra = list.length - shown.length;
    const rowW = size + Math.max(0, shown.length - 1) * step + (extra > 0 ? 22 : 0) + 6;
    const left = r.x + r.w - rowW + 6;
    const top = r.y - 9;
    const names = list.map(id => {
      const who = assistantById(id);
      return who ? who.name : id;
    }).join('・');
    return React.createElement("div", {
      key: f,
      "data-assistant-life-home-faces": f,
      "data-assistant-life-home-faces-ids": list.join(','),
      className: "pointer-events-none fixed",
      style: {
        zIndex: 40,
        left,
        top,
        width: rowW,
        height: size + 2
      }
    }, React.createElement("button", {
      type: "button",
      "data-assistant-life-home-badge": f,
      "aria-label": `${names}がいます。助手ライフを開く`,
      onClick: () => {
        ASSISTANT_LIFE_STORE.set({
          open: true,
          focus: shown[0]
        });
      },
      className: "pointer-events-auto flex items-center rounded-full bg-slate-950/70 px-[3px] shadow active:scale-95",
      style: {
        height: size + 2
      }
    }, shown.map((id, i) => {
      const who = assistantById(id);
      if (!who) return null;
      const w = assistantLifeWhereOf(life, id);
      const lonely = w && w.reason === 'lonely';
      const spent = f === 'card' && !!assistantLifeCardSpent(id);
      return React.createElement("span", {
        key: id,
        "data-assistant-life-home-face": id,
        "data-assistant-life-home-face-spent": spent ? '1' : undefined,
        className: "relative shrink-0 rounded-full",
        style: {
          marginLeft: i ? -8 : 0,
          boxShadow: lonely ? '0 0 0 1.5px #fbbf24,0 0 6px #fbbf24' : after.has(id) ? '0 0 0 1.5px #7dd3fc' : '0 0 0 1.5px #fff'
        }
      }, React.createElement("span", {
        className: "block",
        style: spent ? {
          filter: 'grayscale(.6) brightness(.8)'
        } : undefined
      }, React.createElement(AssistantFace, {
        who: who,
        size: size,
        accent: who.accent
      })), spent && React.createElement(AssistantLifeSpentMark, {
        size: size
      }));
    }), extra > 0 && React.createElement("span", {
      "data-assistant-life-home-faces-extra": extra,
      className: "shrink-0 rounded-full bg-slate-100 px-1 font-black text-slate-900 shadow",
      style: {
        marginLeft: 2,
        fontSize: 9,
        lineHeight: '14px'
      }
    }, "+", extra)));
  }), rects.card && cardUp && React.createElement("span", {
    "data-assistant-life-home-card-up": true,
    className: "pointer-events-none fixed rounded-full bg-amber-300 font-black text-slate-950 shadow",
    style: {
      zIndex: 40,
      left: Math.max(2, rects.card.x - 4),
      top: rects.card.y - 8,
      fontSize: 9,
      lineHeight: '15px',
      padding: '0 5px'
    }
  }, "UP"), rects.life && typeof AssistantLifeFriendHomeBadge === 'function' && React.createElement(AssistantLifeFriendHomeBadge, {
    rect: rects.life,
    dockTop: rects.__dockTop
  }));
}
function AssistantLifeHomeFacesV2({
  metIds
}) {
  const st = useAssistantLifeNow(metIds);
  const [rects, setRects] = React.useState({});
  React.useEffect(() => {
    if (!assistantLifeEnabled()) return undefined;
    const measure = () => {
      const o = {};
      const rot = typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION.active();
      const rectOf = el => rot ? RHYTHM_VIEW_ROTATION.rectOf(el) : el.getBoundingClientRect();
      const vw = rot ? window.innerHeight : window.innerWidth;
      for (const [k, sel] of Object.entries(ASSISTANT_LIFE_FACILITY_SEL)) {
        const el = document.querySelector(sel);
        if (!el || !el.offsetParent) continue;
        const r = rectOf(el);
        o[k] = {
          x: r.left,
          y: r.top,
          w: r.width,
          h: r.height,
          right: r.left + r.width / 2 > vw / 2
        };
        const pic = el.closest('.mh-home-dock-bottom') ? el.querySelector('.mh-home-dock-pic') : null;
        if (pic) {
          const pr = rectOf(pic);
          o[k].p = {
            left: pr.left,
            right: pr.left + pr.width,
            top: pr.top,
            h: pr.height
          };
        }
      }
      const dk = document.querySelector('.mh-home-dock');
      if (dk && dk.offsetParent) o.__dockTop = rectOf(dk).top;
      o.__vw = vw;
      setRects(prev => JSON.stringify(prev) === JSON.stringify(o) ? prev : o);
    };
    measure();
    const t = setInterval(measure, 700);
    window.addEventListener('resize', measure);
    return () => {
      clearInterval(t);
      window.removeEventListener('resize', measure);
    };
  }, []);
  if (!assistantLifeEnabled() || !st.loaded || st.open) return null;
  const life = st.life;
  if (!life || life.abs !== assistantLifeSlotAt().abs) return null;
  const ids = (metIds || []).filter(id => ASSISTANT_LIFE_PREFS[id]);
  const by = {};
  for (const id of ASSISTANT_LIFE_HOUSE_ORDER) {
    if (!ids.includes(id)) continue;
    let f = assistantLifeFacilityOf(assistantLifeWhereOf(life, id));
    if (!rects[f]) f = 'life';
    if (!rects[f]) continue;
    (by[f] = by[f] || []).push(id);
  }
  const cardUp = typeof ASSISTANT_LIFE_LINKS.cardInvite === 'function' && assistantLifeHouseCardIds().some(id => (by.card || []).includes(id) && !assistantLifeCardSpent(id));
  const peer = typeof ASSISTANT_PEER_STORE !== 'undefined' ? ASSISTANT_PEER_STORE.state : null;
  const q = peer && peer.quarrel && peer.quarrel.pending;
  const after = new Set(q && q.pair ? String(q.pair).split('-') : []);
  const size = ASSISTANT_LIFE_BADGE_FACE;
  const step = size - 8;
  return React.createElement(React.Fragment, null, Object.entries(by).map(([f, list]) => {
    const r = rects[f];
    const shown = list.length <= 3 ? list : list.slice(0, 2);
    const extra = list.length - shown.length;
    void step;
    const sp = r.p && (() => {
      const gap = 2,
        vwm = (rects.__vw || 9999) - 3;
      const pics = Object.entries(rects).filter(([k2, x]) => x && x.p && x !== r).map(([k2, x]) => ({
        ...x.p,
        has: !!by[k2]
      }));
      const nextQ = pics.filter(q => q.left >= r.p.right - 1).sort((m, n) => m.left - n.left)[0];
      const prevQ = pics.filter(q => q.right <= r.p.left + 1).sort((m, n) => n.right - m.right)[0];
      const rightRoom = (nextQ ? (nextQ.left - r.p.right) / (nextQ.has ? 2 : 1) : vwm - r.p.right) - gap;
      const leftRoom = (prevQ ? (r.p.left - prevQ.right) / (prevQ.has ? 2 : 1) : r.p.left - 3) - gap;
      const side = rightRoom >= leftRoom ? 'right' : 'left';
      const room = Math.floor(Math.max(rightRoom, leftRoom));
      return {
        ...r.p,
        gap: Math.min(gap, Math.max(-10, room - 18)),
        side,
        size: 20
      };
    })();
    if (sp) {
      const gap = sp.gap,
        sfs = sp.size,
        sstep = Math.round(sfs * 0.65);
      const toRight = sp.side === 'right';
      const sShown = list.length <= 3 ? list : list.slice(0, 2);
      const sExtra = list.length - sShown.length;
      const sNames = list.map(id => {
        const who = assistantById(id);
        return who ? who.name : id;
      }).join('・');
      const sLeft = toRight ? sp.right + gap : sp.left - gap - sfs;
      return React.createElement("div", {
        key: f,
        "data-assistant-life-home-faces": f,
        "data-assistant-life-home-faces-ids": list.join(','),
        "data-assistant-life-home-faces-side": toRight ? 'right' : 'left',
        className: "pointer-events-none fixed",
        style: {
          zIndex: 40,
          left: sLeft,
          top: sp.top,
          width: sfs
        }
      }, React.createElement("span", {
        role: "img",
        "data-assistant-life-home-badge": f,
        "aria-label": `${sNames}がいます`,
        className: "pointer-events-none flex flex-col items-center"
      }, React.createElement("span", {
        "data-assistant-life-home-dot": true,
        "data-assistant-life-home-dot-who": sShown[0],
        "data-assistant-life-home-dot-count": list.length,
        "aria-hidden": "true",
        className: "flex flex-col items-center"
      }, sShown.map((id, i) => {
        const who = assistantById(id);
        if (!who) return null;
        return React.createElement("span", {
          key: id,
          "data-assistant-life-home-dot-face": id,
          className: "block shrink-0 overflow-hidden rounded-full border-2 border-white bg-slate-900",
          style: {
            width: sfs,
            height: sfs,
            marginTop: i ? sstep - sfs : 0
          }
        }, React.createElement(AssistantFace, {
          who: who,
          size: sfs - 4,
          accent: who.accent
        }));
      }), sExtra > 0 && React.createElement("span", {
        "data-assistant-life-home-dot-extra": sExtra,
        className: "shrink-0 rounded-full bg-slate-100 text-center font-black text-slate-900",
        style: {
          marginTop: 2,
          width: sfs,
          fontSize: sfs < 18 ? 10 : 11,
          lineHeight: '16px'
        }
      }, "+", sExtra))));
    }
    const fs = 24,
      fstep = 15;
    const rowW = fs + 4 + Math.max(0, shown.length - 1) * fstep + (extra > 0 ? 26 : 0);
    const left = r.x + r.w - rowW - 1;
    const top = r.y + 1;
    const names = list.map(id => {
      const who = assistantById(id);
      return who ? who.name : id;
    }).join('・');
    return React.createElement("div", {
      key: f,
      "data-assistant-life-home-faces": f,
      "data-assistant-life-home-faces-ids": list.join(','),
      className: "pointer-events-none fixed",
      style: {
        zIndex: 40,
        left,
        top,
        width: rowW,
        height: fs + 4
      }
    }, React.createElement("span", {
      role: "img",
      "data-assistant-life-home-badge": f,
      "aria-label": `${names}がいます`,
      className: "pointer-events-none relative flex items-center justify-end rounded-full",
      style: {
        width: rowW,
        height: fs + 4
      }
    }, React.createElement("span", {
      "data-assistant-life-home-dot": true,
      "data-assistant-life-home-dot-who": shown[0],
      "data-assistant-life-home-dot-count": list.length,
      "aria-hidden": "true",
      className: "flex items-center rounded-full bg-slate-950/70 shadow",
      style: {
        height: fs + 4,
        paddingLeft: 1,
        paddingRight: 1
      }
    }, shown.map((id, i) => {
      const who = assistantById(id);
      if (!who) return null;
      return React.createElement("span", {
        key: id,
        "data-assistant-life-home-dot-face": id,
        className: "block shrink-0 overflow-hidden rounded-full border-2 border-white bg-slate-900",
        style: {
          width: fs,
          height: fs,
          marginLeft: i ? fstep - fs : 0
        }
      }, React.createElement(AssistantFace, {
        who: who,
        size: fs - 4,
        accent: who.accent
      }));
    }), extra > 0 && React.createElement("span", {
      "data-assistant-life-home-dot-extra": extra,
      className: "shrink-0 rounded-full bg-slate-100 px-1 font-black text-slate-900",
      style: {
        marginLeft: 2,
        fontSize: 12,
        lineHeight: "18px"
      }
    }, "+", extra)), React.createElement("span", {
      style: {
        position: 'absolute',
        width: 1,
        height: 1,
        overflow: 'hidden',
        clip: 'rect(0 0 0 0)',
        whiteSpace: 'nowrap'
      }
    }, shown.map((id, i) => {
      const who = assistantById(id);
      if (!who) return null;
      const w = assistantLifeWhereOf(life, id);
      const lonely = w && w.reason === 'lonely';
      const spent = f === 'card' && !!assistantLifeCardSpent(id);
      return React.createElement("span", {
        key: id,
        "data-assistant-life-home-face": id,
        "data-assistant-life-home-face-spent": spent ? '1' : undefined,
        className: "relative shrink-0 rounded-full",
        style: {
          marginLeft: i ? -8 : 0,
          boxShadow: lonely ? '0 0 0 1.5px #fbbf24,0 0 6px #fbbf24' : after.has(id) ? '0 0 0 1.5px #7dd3fc' : '0 0 0 1.5px #fff'
        }
      }, React.createElement("span", {
        className: "block",
        style: spent ? {
          filter: 'grayscale(.6) brightness(.8)'
        } : undefined
      }, React.createElement(AssistantFace, {
        who: who,
        size: size,
        accent: who.accent
      })), spent && React.createElement(AssistantLifeSpentMark, {
        size: size
      }));
    }), extra > 0 && React.createElement("span", {
      "data-assistant-life-home-faces-extra": extra,
      className: "shrink-0 rounded-full bg-slate-100 px-1 font-black text-slate-900 shadow",
      style: {
        marginLeft: 2,
        fontSize: 9,
        lineHeight: '14px'
      }
    }, "+", extra))));
  }), rects.card && cardUp && React.createElement("span", {
    "data-assistant-life-home-card-up": true,
    className: "pointer-events-none fixed rounded-full bg-amber-300 font-black text-slate-950 shadow",
    style: {
      zIndex: 40,
      left: rects.card.x + 4,
      top: rects.card.y + 4,
      fontSize: 11,
      lineHeight: 1.35,
      padding: '2px 7px',
      border: '1px solid #fff3c4'
    }
  }, "UP"), rects.life && typeof AssistantLifeFriendHomeBadge === 'function' && React.createElement(AssistantLifeFriendHomeBadge, {
    rect: rects.life,
    dockTop: rects.__dockTop
  }));
}
