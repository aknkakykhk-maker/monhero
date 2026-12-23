// マルチの検査で、プレイヤーごとに保存場所(ブラウザの入れ物)を分ける部品(2026-12-22)。
//
//   const { separatePlayers } = require('./separate-players');
//   const context = separatePlayers(browser, { viewport: … });   // browser.newContext(…) の代わり
//   await context.addInitScript(FAKE_WS); const A = await context.newPage(), B = await context.newPage();
//
// 本当のプレイヤーは別々の端末にいる。1つの入れ物で2人を開くと、1人が保存しただけで
// 「ほかの画面でゲームが進んでいます」の窓がもう1人に出て、ボタンを押せなくなる
// (#10555 で rhythm-multi-layout-check が落ち、組の公開が1時間以上遅れた)。
// 入れ物をまたぐと BroadcastChannel は届かないので、同じ名前の口をここで中継する(送った本人のほかの口にも届く。送った口には返さない=本物と同じ)。
// わざと同じ端末の2つのタブを試す検査(card-shop-two-tabs-browser-check など)では使わない。
const RELAY_CHANNEL = () => {
  const open = new Set();
  const give = (name, text, from) => { for (const ch of [...open]) if (ch !== from && ch.name === name && ch.onmessage) ch.onmessage({ data: JSON.parse(text) }); };
  window.__relayDeliver = (name, text) => give(name, text, null);
  window.BroadcastChannel = class {
    constructor(name) { this.name = name; this.onmessage = null; open.add(this); }
    postMessage(data) {
      const text = JSON.stringify(data === undefined ? null : data);
      setTimeout(() => give(this.name, text, this), 0);
      window.__relaySend(this.name, text);
    }
    close() { open.delete(this); }
  };
};

function separatePlayers(browser, options) {
  const inits = [], routes = [], players = new Set();
  return {
    addInitScript: async (...args) => { inits.push(args); },
    route: async (...args) => { routes.push(args); },
    newPage: async () => {
      const context = await browser.newContext(options);
      let page = null;
      await context.exposeFunction('__relaySend', (name, text) => {
        for (const p of players) if (p !== page && !p.isClosed()) p.evaluate(([n, t]) => window.__relayDeliver && window.__relayDeliver(n, t), [name, text]).catch(() => {});
      });
      await context.addInitScript(RELAY_CHANNEL);
      for (const args of inits) await context.addInitScript(...args);
      for (const args of routes) await context.route(...args);
      page = await context.newPage();
      players.add(page);
      page.on('close', () => { players.delete(page); context.close().catch(() => {}); });
      return page;
    },
    pages: () => [...players],
    newCDPSession: (page) => page.context().newCDPSession(page),
    close: async () => { for (const p of [...players]) await p.context().close().catch(() => {}); },
  };
}

module.exports = { separatePlayers };
