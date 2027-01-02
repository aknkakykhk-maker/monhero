const put = (c) => ev((c) => { let s = document.getElementById('vv'); if (!s) { s = document.createElement('style'); s.id = 'vv'; document.head.append(s); } s.textContent = c; }, c);
await fresh(5); const one = async (n, css) => { await put(css); await until('ally'); await calm(); await T(1500); await stage(n, () => done(0.9), 3200); };
await one('捨て', ''); const P = '[data-beat-quest-battle] :is(.bqp-sky,.bqp-near,.bqbr):not(#a){animation:none!important}', H = '[data-beat-quest-battle] .bqp-field:not(#a){visibility:hidden!important}';
for (const k of [1, 2]) { await one('今' + k, ''); await one('裏を止める' + k, P); await one('裏を隠す' + k, H); }
