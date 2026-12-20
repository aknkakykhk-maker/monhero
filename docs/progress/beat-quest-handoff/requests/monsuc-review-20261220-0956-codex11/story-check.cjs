// node story-check.cjs /path/to/main  •  80b0cc6e の MsxEvent 表示対象と台本を比較
const path = require('node:path');
const dir = path.resolve(process.argv[2] || '.', 'monster-hero/data');
const read = name => require(path.join(dir, 'monhero-success-script-' + name + '.js'));
const scripts = read('engine');
['common', ...scripts.ASSTS].forEach(read);
for (const bond of [1, 4, 12]) {
  for (const assistants of [['mua', 'atsu', 'kiki'], scripts.ASSTS]) {
    const rows = [];
    for (const aid of assistants) {
      for (const ep of [1, 2, 3, 4, 'special']) {
        const id = scripts.SCENE.story(aid, ep);
        const scene = scripts.event(id, { aid, bond });
        if (!scene.lines.length) throw new Error('台本なし ' + id);
        const fifth = scene.lines.slice(4).map(row => row.id);
        const closing = scene.after.map(row => row.id);
        rows.push({ id, fifth, closing, choices: scene.choices.length });
      }
    }
    const ids = test => rows.filter(test).map(row => row.id);
    console.log(JSON.stringify({
      bond, scripts: assistants.length, scenes: rows.length,
      fifth: ids(row => row.fifth.length), closing: ids(row => row.closing.length),
      fallbackChoices: ids(row => !row.choices)
    }));
  }
}
