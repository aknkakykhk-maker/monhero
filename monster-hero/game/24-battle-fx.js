const BATTLE_LOG_TONE_STYLE = Object.freeze({
  turn: 'border-indigo-400/40 bg-indigo-950/60 text-indigo-200 text-center tracking-[0.18em]',
  card: 'border-violet-400/30 bg-violet-950/40 text-violet-100',
  enemy: 'border-red-500/30 bg-red-950/40 text-red-200',
  crit: 'border-amber-300/40 bg-amber-950/40 text-amber-200',
  damage: 'border-white/10 bg-slate-900/70 text-slate-100',
  miss: 'border-cyan-400/30 bg-cyan-950/40 text-cyan-200',
  guard: 'border-emerald-400/30 bg-emerald-950/40 text-emerald-200',
  heal: 'border-emerald-400/30 bg-emerald-950/40 text-emerald-200',
  down: 'border-rose-500/40 bg-rose-950/50 text-rose-200',
  default: 'border-white/10 bg-slate-900/70 text-slate-300'
});
const PANDORA_CLONE_REACH = .5;
const PANDORA_CLONE_LIFT = 6;
const attackAimVars = (dx, dy, {
  spread = 56
} = {}) => {
  const aimOf = (vx, vy) => ({
    len: Math.max(24, Math.hypot(vx, vy)),
    rot: Math.atan2(vx, -vy) * 180 / Math.PI
  });
  const main = aimOf(dx, dy);
  const cloneY = dy * PANDORA_CLONE_REACH - PANDORA_CLONE_LIFT;
  const left = aimOf(dx - (dx * PANDORA_CLONE_REACH - spread), dy - cloneY);
  const right = aimOf(dx - (dx * PANDORA_CLONE_REACH + spread), dy - cloneY);
  const px = v => `${Math.round(v)}px`;
  const deg = v => `${Math.round(v * 10) / 10}deg`;
  return {
    '--atk-dx': px(dx),
    '--atk-dy': px(dy),
    '--atk-len': px(main.len),
    '--atk-rot': deg(main.rot),
    '--atk-side': String(dx > 12 ? 1 : dx < -12 ? -1 : 0),
    '--pd-l-x': px(dx * PANDORA_CLONE_REACH - spread),
    '--pd-r-x': px(dx * PANDORA_CLONE_REACH + spread),
    '--pd-y': px(dy * PANDORA_CLONE_REACH),
    '--pd-l-len': px(left.len / .95),
    '--pd-l-rot': deg(left.rot),
    '--pd-r-len': px(right.len / .95),
    '--pd-r-rot': deg(right.rot)
  };
};
const attackAimCenter = el => {
  const parent = el.offsetParent;
  if (!parent) {
    const r = el.getBoundingClientRect();
    return {
      x: r.left + r.width / 2,
      y: r.top + r.height / 2
    };
  }
  const pr = parent.getBoundingClientRect();
  return {
    x: pr.left + parent.clientLeft - parent.scrollLeft + el.offsetLeft + el.offsetWidth / 2,
    y: pr.top + parent.clientTop - parent.scrollTop + el.offsetTop + el.offsetHeight / 2
  };
};
const measureAttackAim = slotIndex => {
  if (typeof document === 'undefined' || slotIndex == null) return null;
  const slot = document.querySelector(`[data-slot-index="${slotIndex}"]`);
  const enemy = document.querySelector('[data-attack-target]');
  if (!slot || !enemy) return null;
  const from = attackAimCenter(slot.querySelector('[data-tactics-attack-image]') || slot);
  const to = attackAimCenter(enemy);
  const dx = Math.round(to.x - from.x);
  const dy = Math.round(to.y - from.y);
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || Math.hypot(dx, dy) < 24) return null;
  return {
    slotIndex,
    dx,
    dy
  };
};
const ATTACK_TARGET_OWN_IMPACT = Object.freeze(['waterBurst', 'miaSongNotes', 'pandoraDualThunder', 'arkHolyRain']);
const ATTACK_TARGET_SLASHES = Object.freeze({
  zan: [{
    angle: '-32deg',
    delay: '80ms'
  }, {
    angle: '24deg',
    delay: '124ms'
  }, {
    angle: '-6deg',
    delay: '168ms'
  }],
  eiki: [{
    angle: '28deg',
    delay: '110ms'
  }, {
    angle: '-4deg',
    delay: '158ms'
  }, {
    angle: '-38deg',
    delay: '206ms'
  }, {
    angle: '64deg',
    delay: '254ms'
  }]
});
const themedAttackKindOf = (anim, baseId) => anim && anim.charge !== true && !anim.zanCombo && !anim.twinBlade && (!anim.motion || anim.motion === 'default') ? skillAttackThemeOf(baseId, anim.skillName, anim.charge === false) || DEFAULT_ATTACK_THEMES[baseId] || null : null;
const THEMED_ATTACK_BITS = Object.freeze({
  stomp: {
    hit: [{
      x: -34,
      y: 10
    }, {
      x: -22,
      y: -16
    }, {
      x: 0,
      y: -24
    }, {
      x: 22,
      y: -16
    }, {
      x: 34,
      y: 10
    }, {
      x: 0,
      y: 18
    }],
    hit2: [{
      x: -30,
      y: -22
    }, {
      x: -8,
      y: -36
    }, {
      x: 18,
      y: -30
    }, {
      x: 34,
      y: -4
    }, {
      x: -26,
      y: 16
    }, {
      x: 22,
      y: 20
    }]
  },
  rocks: {
    hit: [{
      x: -64,
      y: -36,
      a: 20
    }, {
      x: -40,
      y: -70,
      a: -40,
      s: 1.3
    }, {
      x: -6,
      y: -84,
      a: 60
    }, {
      x: 30,
      y: -74,
      a: -20,
      s: 1.4
    }, {
      x: 64,
      y: -34,
      a: 45
    }, {
      x: -58,
      y: 14,
      a: -60,
      s: .8
    }, {
      x: 56,
      y: 18,
      a: 30,
      s: 1.1
    }, {
      x: 4,
      y: 34,
      a: 90,
      s: .8
    }]
  },
  claw: {
    hit: [{
      x: -12,
      a: 28,
      d: 235
    }, {
      x: 0,
      a: 28,
      d: 245
    }, {
      x: 12,
      a: 28,
      d: 255
    }, {
      x: -12,
      a: -28,
      d: 295
    }, {
      x: 0,
      a: -28,
      d: 305
    }, {
      x: 12,
      a: -28,
      d: 315
    }, {
      x: -12,
      a: 62,
      d: 355
    }, {
      x: 0,
      a: 62,
      d: 365
    }, {
      x: 12,
      a: 62,
      d: 375
    }],
    hit2: [{
      x: -34,
      y: -20
    }, {
      x: -14,
      y: -40
    }, {
      x: 16,
      y: -38
    }, {
      x: 36,
      y: -14
    }, {
      x: -28,
      y: 18
    }, {
      x: 26,
      y: 22
    }]
  },
  punch: {
    hit: [{
      x: -10,
      y: -8,
      d: 186,
      s: .7
    }, {
      x: -22,
      y: -20,
      d: 196,
      s: .4
    }, {
      x: 6,
      y: 0,
      d: 314,
      s: 1.7
    }, {
      x: 30,
      y: -22,
      d: 330,
      s: .8
    }, {
      x: -24,
      y: -28,
      d: 340,
      s: .7
    }, {
      x: 22,
      y: 24,
      d: 350,
      s: .6
    }]
  },
  magic: {
    fly: [{
      x: -10,
      y: -40,
      d: 120
    }, {
      x: 12,
      y: -56,
      d: 175
    }, {
      x: -4,
      y: -30,
      d: 230
    }],
    hit: [{
      x: -26,
      y: -18
    }, {
      x: 24,
      y: -22
    }, {
      x: -20,
      y: 20
    }, {
      x: 26,
      y: 16
    }, {
      x: 0,
      y: -30
    }]
  },
  crush: {
    hit: [{
      a: -20
    }, {
      a: 35
    }, {
      a: 150
    }, {
      a: 205
    }]
  },
  petals: {
    fly: [{
      x: -22,
      y: -30,
      d: 60
    }, {
      x: 16,
      y: -48,
      d: 100
    }, {
      x: -10,
      y: -60,
      d: 140
    }, {
      x: 24,
      y: -24,
      d: 180
    }, {
      x: -26,
      y: -44,
      d: 220
    }, {
      x: 8,
      y: -36,
      d: 250
    }, {
      x: -4,
      y: -52,
      d: 280
    }]
  },
  vine: {
    hit: [{
      x: -22,
      y: -14
    }, {
      x: 20,
      y: -18
    }, {
      x: -14,
      y: 16
    }, {
      x: 18,
      y: 12
    }]
  },
  fire: {
    fly: [{
      x: -8,
      y: -6,
      d: 130
    }, {
      x: 10,
      y: 6,
      d: 170
    }, {
      x: -12,
      y: 10,
      d: 210
    }, {
      x: 6,
      y: -10,
      d: 250
    }, {
      x: -4,
      y: 4,
      d: 290
    }, {
      x: 12,
      y: -4,
      d: 330
    }],
    hit: [{
      x: -30,
      y: -26,
      d: 230
    }, {
      x: 26,
      y: -30,
      d: 280
    }, {
      x: -22,
      y: 22,
      d: 330
    }, {
      x: 30,
      y: 14,
      d: 380
    }]
  }
});
const THEMED_ATTACK_LINE_KINDS = Object.freeze(['beam', 'vine', 'stomp', 'fire', 'claw']);
const ThemedAttackBits = ({
  list
}) => (list || []).map((b, i) => React.createElement("i", {
  key: i,
  className: "thm-atk__bit",
  style: {
    '--bx': `${b.x || 0}px`,
    '--by': `${b.y || 0}px`,
    '--ba': `${b.a || 0}deg`,
    '--bs': b.s || 1,
    ...(b.d != null ? {
      animationDelay: `${b.d}ms`
    } : {})
  }
}));
const SKFX_RING = (n, r, d0, dStep, extra = {}) => Array.from({
  length: n
}, (_, i) => {
  const a = Math.PI * 2 * i / n;
  return {
    x: Math.round(Math.cos(a) * r),
    y: Math.round(Math.sin(a) * r),
    d: d0 + i * dStep,
    ...extra
  };
});
const SKFX_SPREAD = (n, w, d0, dStep, extra = {}) => Array.from({
  length: n
}, (_, i) => ({
  x: Math.round(((i + .5) / n - .5) * w + i * 37 % 11 - 5),
  y: i * 23 % 17 - 8,
  d: d0 + i * 7 % n * dStep,
  ...extra
}));
const SKILL_FX_SPECS = Object.freeze({
  ygHeadbutt: {
    body: 'bash',
    hit: 250,
    c1: '#fef9c3',
    c2: '#facc15',
    bits: [{
      x: -26,
      y: -18
    }, {
      x: 24,
      y: -22
    }, {
      x: -30,
      y: 12
    }, {
      x: 30,
      y: 10
    }, {
      x: 0,
      y: -32
    }],
    burst: 'star'
  },
  ygAirDive: {
    body: 'dive',
    hit: 470,
    c1: '#ffedd5',
    c2: '#fb923c',
    bits: [{
      x: -40,
      y: 6
    }, {
      x: -26,
      y: -24
    }, {
      x: 0,
      y: -34
    }, {
      x: 26,
      y: -24
    }, {
      x: 40,
      y: 6
    }, {
      x: -18,
      y: 20
    }, {
      x: 18,
      y: 20
    }],
    burst: 'star'
  },
  ygGreenLight: {
    body: 'cast',
    line: 'beam',
    hit: 210,
    c1: '#dcfce7',
    c2: '#4ade80',
    bits: [{
      x: -24,
      y: -16
    }, {
      x: 22,
      y: -20
    }, {
      x: -18,
      y: 18
    }, {
      x: 22,
      y: 14
    }]
  },
  ygTongue: {
    body: 'lick',
    line: 'tongue',
    hit: 270,
    c1: '#fce7f3',
    c2: '#f472b6',
    bits: [{
      x: -20,
      y: -14,
      s: 1.2
    }, {
      x: 18,
      y: -18
    }, {
      x: 0,
      y: 16
    }],
    burst: 'heart'
  },
  ygRoll: {
    body: 'roll',
    hit: 400,
    c1: '#fef3c7',
    c2: '#d97706',
    bits: [{
      x: -44,
      y: 10,
      s: 1.3
    }, {
      x: -30,
      y: -20
    }, {
      x: 0,
      y: -30,
      s: 1.2
    }, {
      x: 30,
      y: -20
    }, {
      x: 44,
      y: 10,
      s: 1.3
    }, {
      x: 0,
      y: 22
    }],
    burst: 'dust'
  },
  ygMoonDrop: {
    body: 'flip',
    hit: 540,
    c1: '#e0f2fe',
    c2: '#38bdf8',
    fx: {
      path: 'rise',
      shape: 'water',
      dur: 270,
      items: SKFX_SPREAD(10, 120, 520, 5)
    },
    bits: [{
      x: -36,
      y: -10
    }, {
      x: 36,
      y: -10
    }, {
      x: -20,
      y: -30
    }, {
      x: 20,
      y: -30
    }]
  },
  ygCandy: {
    body: 'toss',
    hit: 460,
    c1: '#fdf4ff',
    c2: '#e879f9',
    fx: {
      path: 'lob',
      shape: 'candy',
      dur: 300,
      items: [{
        x: -10,
        y: 0,
        d: 160,
        h: 330
      }, {
        x: 8,
        y: -6,
        d: 200,
        h: 190
      }, {
        x: -4,
        y: 8,
        d: 240,
        h: 50
      }, {
        x: 12,
        y: 4,
        d: 280,
        h: 120
      }]
    },
    bits: [{
      x: -34,
      y: -20,
      h: 330
    }, {
      x: 30,
      y: -26,
      h: 190
    }, {
      x: -26,
      y: 22,
      h: 50
    }, {
      x: 30,
      y: 18,
      h: 120
    }, {
      x: 0,
      y: -36,
      h: 270
    }],
    burst: 'candy'
  },
  ygStrawberry: {
    body: 'cast',
    hit: 330,
    c1: '#ffe4e6',
    c2: '#f43f5e',
    fx: {
      path: 'rise',
      shape: 'berry',
      dur: 400,
      items: SKFX_SPREAD(9, 110, 290, 15)
    },
    bits: [{
      x: -30,
      y: -24
    }, {
      x: 28,
      y: -28
    }, {
      x: -36,
      y: 10
    }, {
      x: 36,
      y: 8
    }]
  },
  ygCakeCut: {
    body: 'slash',
    over: 'slash',
    hit: 330,
    c1: '#fff7ed',
    c2: '#fda4af',
    bits: [{
      x: -8,
      y: -40
    }, {
      x: 8,
      y: -20
    }, {
      x: -8,
      y: 0
    }, {
      x: 8,
      y: 20
    }, {
      x: -8,
      y: 40
    }],
    burst: 'cream'
  },
  ygShadow: {
    body: 'cast',
    over: 'shadow',
    hit: 520,
    c1: '#ede9fe',
    c2: '#6d28d9',
    fx: {
      path: 'shot',
      shape: 'ghost',
      dur: 360,
      items: [{
        x: -30,
        y: -20,
        d: 150
      }, {
        x: 24,
        y: -34,
        d: 200
      }, {
        x: -12,
        y: 22,
        d: 250
      }, {
        x: 30,
        y: 10,
        d: 300
      }, {
        x: 0,
        y: -8,
        d: 350
      }]
    },
    bits: [{
      x: -30,
      y: -24
    }, {
      x: 30,
      y: -24
    }, {
      x: -30,
      y: 20
    }, {
      x: 30,
      y: 20
    }]
  },
  ygStarBomb: {
    body: 'gather',
    over: 'boom',
    hit: 420,
    c1: '#fef9c3',
    c2: '#fde047',
    fx: {
      path: 'shot',
      shape: 'star',
      dur: 300,
      items: [{
        x: -14,
        y: -10,
        d: 120
      }, {
        x: 12,
        y: -18,
        d: 170
      }, {
        x: 0,
        y: 8,
        d: 220
      }]
    },
    bits: [{
      x: -30,
      y: -22
    }, {
      x: 28,
      y: -26
    }, {
      x: -34,
      y: 12
    }, {
      x: 32,
      y: 14
    }, {
      x: 0,
      y: -36
    }, {
      x: 0,
      y: 28
    }],
    burst: 'star'
  },
  ygWonderBlaze: {
    body: 'cast',
    over: 'tornado',
    hit: 430,
    c1: '#ecfccb',
    c2: '#84cc16',
    fx: {
      path: 'shot',
      shape: 'flame',
      dur: 280,
      items: [{
        x: -8,
        y: -12,
        d: 140
      }, {
        x: 10,
        y: 0,
        d: 180
      }, {
        x: -4,
        y: 12,
        d: 220
      }, {
        x: 6,
        y: -6,
        d: 260
      }]
    },
    bits: [{
      x: -24,
      y: -24
    }, {
      x: 24,
      y: -24
    }, {
      x: -26,
      y: 16
    }, {
      x: 26,
      y: 16
    }]
  },
  ygManyWing: {
    body: 'spin',
    over: 'bloom',
    hit: 560,
    c1: '#f0fdf4',
    c2: '#22c55e',
    fx: {
      path: 'orbit',
      shape: 'leaf',
      dur: 460,
      items: SKFX_RING(8, 34, 80, 18)
    },
    bits: [{
      x: -26,
      y: -18
    }, {
      x: 26,
      y: -18
    }, {
      x: -20,
      y: 20
    }, {
      x: 20,
      y: 20
    }, {
      x: 0,
      y: -30
    }],
    burst: 'leaf'
  },
  ygRiceShower: {
    body: 'float',
    over: 'bloom',
    hit: 520,
    c1: '#fffbeb',
    c2: '#fde68a',
    fx: {
      path: 'fall',
      shape: 'rice',
      dur: 340,
      items: SKFX_SPREAD(26, 140, 200, 10)
    },
    bits: [{
      x: -22,
      y: -14
    }, {
      x: 22,
      y: -14
    }, {
      x: 0,
      y: 18
    }],
    burst: 'petal'
  },
  ygMeteor: {
    body: 'cast',
    over: 'boom',
    hit: 470,
    hit2: 640,
    c1: '#ffedd5',
    c2: '#f97316',
    fx: {
      path: 'fall',
      shape: 'meteor',
      dur: 280,
      items: [{
        x: -34,
        y: -6,
        d: 190,
        s: 1.1
      }, {
        x: 20,
        y: 4,
        d: 280,
        s: 1.4
      }, {
        x: -6,
        y: 10,
        d: 360,
        s: 1.8
      }]
    },
    bits: [{
      x: -40,
      y: -20,
      s: 1.2
    }, {
      x: 36,
      y: -26
    }, {
      x: -30,
      y: 18
    }, {
      x: 38,
      y: 16,
      s: 1.2
    }, {
      x: 0,
      y: -40
    }]
  },
  ygPapillon: {
    body: 'float',
    over: 'aurora',
    hit: 620,
    c1: '#e0e7ff',
    c2: '#818cf8',
    fx: {
      path: 'orbit',
      shape: 'butterfly',
      dur: 520,
      items: SKFX_RING(6, 40, 60, 30, {}).map((b, i) => ({
        ...b,
        h: 220 + i * 22
      }))
    },
    bits: [{
      x: -30,
      y: -20,
      h: 230
    }, {
      x: 30,
      y: -20,
      h: 270
    }, {
      x: -28,
      y: 18,
      h: 300
    }, {
      x: 28,
      y: 18,
      h: 250
    }],
    burst: 'butterfly'
  },
  ygHeavyRain: {
    body: 'cast',
    over: 'wave',
    hit: 440,
    c1: '#dbeafe',
    c2: '#3b82f6',
    fx: {
      path: 'fall',
      shape: 'drop',
      dur: 220,
      items: SKFX_SPREAD(30, 150, 160, 16)
    },
    bits: [{
      x: -30,
      y: 14
    }, {
      x: -10,
      y: 20
    }, {
      x: 10,
      y: 20
    }, {
      x: 30,
      y: 14
    }],
    burst: 'water'
  },
  ygEternalArc: {
    body: 'gather',
    line: 'arc',
    over: 'xslash',
    hit: 330,
    hit2: 520,
    c1: '#fef3c7',
    c2: '#f59e0b',
    bits: [{
      x: -36,
      y: -10
    }, {
      x: 36,
      y: -10
    }, {
      x: -24,
      y: -30
    }, {
      x: 24,
      y: -30
    }, {
      x: 0,
      y: 30
    }]
  },
  ygAurora: {
    body: 'float',
    line: 'ray',
    over: 'aurora',
    hit: 600,
    c1: '#ccfbf1',
    c2: '#2dd4bf',
    bits: [{
      x: -30,
      y: -24,
      h: 160
    }, {
      x: 30,
      y: -24,
      h: 200
    }, {
      x: -30,
      y: 20,
      h: 280
    }, {
      x: 30,
      y: 20,
      h: 120
    }],
    burst: 'fruit'
  },
  ygCosmo: {
    body: 'gather',
    over: 'boom',
    hit: 700,
    c1: '#fae8ff',
    c2: '#c084fc',
    fx: {
      path: 'orbit',
      shape: 'fruit',
      dur: 560,
      items: SKFX_RING(7, 38, 60, 26, {}).map((b, i) => ({
        ...b,
        h: [0, 40, 90, 140, 200, 270, 320][i],
        s: 1.1
      }))
    },
    bits: [{
      x: -44,
      y: -20,
      h: 0
    }, {
      x: 42,
      y: -24,
      h: 90
    }, {
      x: -38,
      y: 22,
      h: 200
    }, {
      x: 40,
      y: 18,
      h: 270
    }, {
      x: 0,
      y: -44,
      h: 40
    }, {
      x: 0,
      y: 36,
      h: 140
    }],
    burst: 'fruit'
  }
});
const SKM_COLOR = Object.freeze({
  fire: ['#ffedd5', '#f97316'],
  blue: ['#e0f2fe', '#38bdf8'],
  ice: ['#f0f9ff', '#7dd3fc'],
  thunder: ['#fef9c3', '#facc15'],
  holy: ['#fffbeb', '#fbbf24'],
  dark: ['#ede9fe', '#6d28d9'],
  plant: ['#dcfce7', '#22c55e'],
  pink: ['#fce7f3', '#ec4899'],
  rock: ['#f5f5f4', '#a8a29e'],
  wind: ['#f0fdfa', '#2dd4bf'],
  psy: ['#fae8ff', '#c026d3'],
  blood: ['#fee2e2', '#dc2626'],
  sakura: ['#fdf2f8', '#f9a8d4'],
  white: ['#ffffff', '#94a3b8'],
  mocchi: ['#ffe4ef', '#f472b6'],
  gold: ['#fef3c7', '#f59e0b'],
  gas: ['#ecfccb', '#84cc16'],
  cosmic: ['#e0e7ff', '#8b5cf6'],
  sky: ['#e0f2fe', '#0ea5e9'],
  red: ['#ffe4e6', '#e11d48']
});
const skmFx = (path, shape, n = 3, o = {}) => {
  const dur = o.dur ?? (path === 'orbit' ? 480 : path === 'lob' ? 320 : 300);
  const start = o.start ?? (path === 'orbit' ? 60 : path === 'fall' || path === 'rise' ? 220 : 140);
  const step = o.step ?? (path === 'fall' || path === 'rise' ? 14 : path === 'orbit' ? 22 : 50);
  const hueOf = i => Array.isArray(o.h) ? o.h[i % o.h.length] : o.h ?? 0;
  const items = path === 'orbit' ? SKFX_RING(n, o.r ?? 36, start, step) : path === 'fall' || path === 'rise' ? SKFX_SPREAD(n, o.w ?? 110, start, step) : Array.from({
    length: n
  }, (_, i) => ({
    x: (i % 3 - 1) * 12 + i * 5 % 7 - 3,
    y: (i * 7 % 5 - 2) * 7,
    d: start + i * step
  }));
  return {
    path,
    shape,
    dur,
    items: items.map((b, i) => ({
      ...b,
      h: hueOf(i),
      ...(o.s ? {
        s: o.s
      } : {})
    }))
  };
};
const skm = (body, o = {}) => ({
  body,
  ...o
});
const SKM_SIG = 'sig';
const SKILL_MOTION_SETS_BASE = {
  Mocchi: {
    normal: [SKM_SIG, skm('bash', {
      c: 'mocchi',
      burst: 'star'
    }), skm('jump', {
      c: 'mocchi',
      burst: 'dust'
    }), skm('roll', {
      c: 'mocchi',
      burst: 'dust'
    }), skm('jab', {
      c: 'mocchi',
      over: 'fist'
    }), skm('cast', {
      c: 'sakura',
      fx: skmFx('orbit', 'sakura', 8, {
        h: 330
      }),
      burst: 'petal'
    }), skm('kick', {
      c: 'mocchi',
      burst: 'star'
    }), skm('cast', {
      c: 'sakura',
      fx: skmFx('fall', 'sakura', 16, {
        h: 330
      }),
      over: 'bloom',
      burst: 'petal'
    }), skm('flip', {
      c: 'mocchi',
      over: 'boom',
      burst: 'star'
    })],
    unique: [SKM_SIG, skm('cast', {
      c: 'mocchi',
      line: 'ray',
      over: 'boom'
    }), skm('cast', {
      c: 'mocchi',
      line: 'ray',
      over: 'wave'
    }), skm('hop', {
      c: 'mocchi',
      line: 'ray',
      over: 'boom',
      burst: 'star'
    }), skm('cast', {
      c: 'mocchi',
      line: 'ray',
      over: 'pillar'
    }), skm('float', {
      c: 'gold',
      line: 'ray',
      over: 'pillar',
      burst: 'star'
    }), skm('cast', {
      c: 'sky',
      line: 'ray',
      over: 'boom'
    }), skm('warp', {
      c: 'white',
      line: 'ray',
      over: 'xslash'
    }), skm('dash', {
      c: 'white',
      line: 'ray',
      over: 'boom',
      fx: skmFx('orbit', 'spark', 8, {
        h: 200
      })
    })]
  },
  Suezo: {
    normal: [skm('spin', {
      c: 'gold',
      burst: 'dust'
    }), skm('toss', {
      c: 'blue',
      fx: skmFx('lob', 'water', 2)
    }), skm('warp', {
      c: 'psy',
      burst: 'spark'
    }), skm('lick', {
      c: 'pink',
      line: 'tongue',
      burst: 'heart'
    }), skm('cast', {
      c: 'pink',
      fx: skmFx('shot', 'heart', 3),
      burst: 'heart'
    }), skm('bash', {
      c: 'white',
      over: 'bite'
    }), skm('lick', {
      c: 'pink',
      line: 'tongue',
      fx: skmFx('shot', 'heart', 2, {
        start: 260
      }),
      burst: 'heart'
    }), skm('toss', {
      c: 'gas',
      fx: skmFx('lob', 'gas', 3, {
        h: 90
      }),
      over: 'gas'
    }), skm('lick', {
      c: 'red',
      line: 'whip',
      over: 'fist'
    })],
    unique: [skm('cast', {
      c: 'psy',
      over: 'eye',
      fx: skmFx('orbit', 'orb', 6, {
        h: 290
      })
    }), SKM_SIG, skm('jump', {
      c: 'white',
      over: 'bite',
      burst: 'dust'
    }), skm('cast', {
      c: 'cosmic',
      fx: skmFx('shot', 'ring', 3, {
        h: 250
      }),
      over: 'wave'
    }), skm('hop', {
      c: 'pink',
      fx: skmFx('shot', 'note', 5, {
        h: [330, 280, 200, 50, 160]
      }),
      over: 'wave'
    }), skm('cast', {
      c: 'red',
      line: 'ray',
      over: 'boom'
    }), skm('jump', {
      c: 'red',
      over: 'bite',
      burst: 'star'
    }), skm('hop', {
      c: 'pink',
      fx: skmFx('orbit', 'note', 8, {
        h: [330, 280, 200, 50, 160]
      }),
      over: 'wave'
    }), skm('warp', {
      c: 'red',
      line: 'ray',
      over: 'boom'
    })]
  },
  Golem: {
    normal: [skm('jab', {
      c: 'rock',
      burst: 'star'
    }), SKM_SIG, skm('kick', {
      c: 'rock',
      burst: 'rock'
    }), skm('bash', {
      c: 'rock',
      over: 'slash'
    }), skm('jump', {
      c: 'rock',
      burst: 'dust'
    }), skm('jab', {
      c: 'gold',
      over: 'boom'
    }), skm('bash', {
      c: 'rock',
      over: 'fist',
      burst: 'rock'
    }), skm('kick', {
      c: 'rock',
      over: 'boom',
      burst: 'rock'
    }), skm('float', {
      c: 'rock',
      fx: skmFx('rise', 'rock', 10),
      burst: 'rock'
    })],
    unique: [skm('jab', {
      c: 'gold',
      over: 'wave'
    }), skm('jump', {
      c: 'rock',
      over: 'boom',
      burst: 'dust'
    }), skm('spin', {
      c: 'wind',
      over: 'tornado'
    }), skm('spin', {
      c: 'rock',
      burst: 'dust',
      over: 'wave'
    }), skm('cast', {
      c: 'rock',
      fx: skmFx('fall', 'rock', 8, {
        s: 1.6
      }),
      burst: 'rock'
    }), skm('cast', {
      c: 'fire',
      fx: skmFx('fall', 'meteor', 3, {
        s: 1.4
      }),
      over: 'boom'
    }), skm('spin', {
      c: 'wind',
      over: 'tornado',
      fx: skmFx('rise', 'rock', 10)
    }), skm('spin', {
      c: 'rock',
      over: 'boom',
      burst: 'rock'
    }), skm('float', {
      c: 'cosmic',
      fx: skmFx('orbit', 'star', 10, {
        h: 260
      }),
      over: 'boom',
      burst: 'star'
    })]
  },
  Tiger: {
    normal: [skm('bash', {
      c: 'blue',
      burst: 'star'
    }), SKM_SIG, skm('dash', {
      c: 'blue'
    }), skm('jab', {
      c: 'blue',
      over: 'claw'
    }), skm('warp', {
      c: 'dark',
      over: 'shadow'
    }), skm('flip', {
      c: 'blue',
      burst: 'star'
    }), skm('dash', {
      c: 'thunder',
      over: 'boom'
    }), skm('bash', {
      c: 'fire',
      fx: skmFx('shot', 'fire', 3, {
        h: 20
      }),
      over: 'boom'
    }), skm('jab', {
      c: 'blue',
      over: 'claw',
      burst: 'spark'
    })],
    unique: [skm('cast', {
      c: 'thunder',
      over: 'thunder'
    }), skm('cast', {
      c: 'ice',
      fx: skmFx('shot', 'ice', 3),
      burst: 'snow'
    }), skm('cast', {
      c: 'thunder',
      line: 'bolt',
      over: 'thunder'
    }), skm('cast', {
      c: 'ice',
      fx: skmFx('fall', 'snow', 18),
      over: 'ice'
    }), skm('dash', {
      c: 'white',
      over: 'slash'
    }), skm('cast', {
      c: 'thunder',
      over: 'thunder',
      fx: skmFx('orbit', 'bolt', 6)
    }), skm('cast', {
      c: 'white',
      line: 'ray',
      fx: skmFx('orbit', 'spark', 8, {
        h: 190
      })
    }), skm('jump', {
      c: 'thunder',
      over: 'pillar',
      burst: 'spark'
    }), skm('dash', {
      c: 'ice',
      over: 'thunder',
      fx: skmFx('rise', 'ice', 8)
    })]
  },
  Ham: {
    normal: [SKM_SIG, skm('kick', {
      c: 'gold',
      burst: 'star'
    }), skm('spin', {
      c: 'gold',
      over: 'fist'
    }), skm('jab', {
      c: 'gold',
      over: 'fist'
    }), skm('kick', {
      c: 'gold',
      over: 'boom'
    }), skm('spin', {
      c: 'gold',
      over: 'slash',
      burst: 'star'
    }), skm('jump', {
      c: 'fire',
      over: 'fist',
      fx: skmFx('rise', 'fire', 8, {
        h: 20
      })
    }), skm('kick', {
      c: 'gold',
      over: 'boom',
      burst: 'star'
    }), skm('kick', {
      c: 'fire',
      over: 'pillar',
      fx: skmFx('rise', 'fire', 10, {
        h: 20
      })
    })],
    unique: [skm('shake', {
      c: 'gas',
      over: 'gas'
    }), skm('dash', {
      c: 'white',
      over: 'xslash'
    }), skm('shake', {
      c: 'gas',
      over: 'gas',
      fx: skmFx('shot', 'gas', 4, {
        h: 90
      })
    }), skm('jab', {
      c: 'dark',
      over: 'wave'
    }), skm('shake', {
      c: 'pink',
      fx: skmFx('orbit', 'note', 6, {
        h: [330, 50, 200]
      }),
      burst: 'star'
    }), skm('shake', {
      c: 'gas',
      over: 'tornado',
      fx: skmFx('shot', 'gas', 5, {
        h: 90
      })
    }), skm('warp', {
      c: 'dark',
      over: 'boom'
    }), skm('jab', {
      c: 'gold',
      over: 'fist',
      burst: 'star',
      fx: skmFx('shot', 'star', 4)
    }), skm('jab', {
      c: 'holy',
      over: 'boom',
      burst: 'star'
    })]
  },
  Pixie: {
    normal: [skm('bash', {
      c: 'pink',
      burst: 'star'
    }), skm('cast', {
      c: 'white',
      line: 'ray'
    }), skm('cast', {
      c: 'thunder',
      over: 'thunder'
    }), skm('kick', {
      c: 'pink',
      burst: 'star'
    }), skm('cast', {
      c: 'plant',
      fx: skmFx('orbit', 'orb', 6, {
        h: 140
      }),
      over: 'pillar'
    }), skm('cast', {
      c: 'thunder',
      line: 'bolt'
    }), skm('cast', {
      c: 'white',
      line: 'ray',
      over: 'boom'
    }), skm('cast', {
      c: 'pink',
      fx: skmFx('shot', 'heart', 3)
    }), skm('warp', {
      c: 'pink',
      over: 'boom',
      burst: 'heart'
    })],
    unique: [SKM_SIG, skm('cast', {
      c: 'white',
      line: 'ray',
      over: 'pillar'
    }), skm('cast', {
      c: 'thunder',
      over: 'thunder',
      burst: 'spark'
    }), skm('float', {
      c: 'fire',
      over: 'boom',
      burst: 'star'
    }), skm('cast', {
      c: 'thunder',
      line: 'bolt',
      over: 'thunder'
    }), skm('cast', {
      c: 'cosmic',
      fx: skmFx('orbit', 'star', 8, {
        h: 260
      }),
      over: 'boom'
    }), skm('cast', {
      c: 'white',
      line: 'ray',
      over: 'boom',
      burst: 'star'
    }), skm('hop', {
      c: 'fire',
      over: 'boom',
      fx: skmFx('orbit', 'orb', 8, {
        h: 30
      })
    }), skm('float', {
      c: 'fire',
      fx: skmFx('fall', 'meteor', 3, {
        s: 1.3
      }),
      over: 'boom'
    })]
  },
  Mia: {
    normal: [SKM_SIG, skm('hop', {
      c: 'pink',
      fx: skmFx('shot', 'note', 4, {
        h: [330, 280, 200, 50]
      }),
      line: 'ray'
    }), skm('hop', {
      c: 'thunder',
      line: 'bolt',
      over: 'thunder'
    }), skm('kick', {
      c: 'pink',
      fx: skmFx('orbit', 'note', 5, {
        h: [330, 280, 200, 50, 160]
      })
    }), skm('hop', {
      c: 'plant',
      fx: skmFx('orbit', 'note', 6, {
        h: 140
      }),
      over: 'pillar'
    }), skm('hop', {
      c: 'thunder',
      over: 'thunder',
      burst: 'spark'
    }), skm('hop', {
      c: 'pink',
      fx: skmFx('shot', 'note', 7, {
        h: [330, 280, 200, 50, 160, 20, 300]
      }),
      over: 'wave'
    }), skm('hop', {
      c: 'pink',
      fx: skmFx('shot', 'heart', 3)
    }), skm('hop', {
      c: 'pink',
      fx: skmFx('orbit', 'heart', 6),
      over: 'boom',
      burst: 'heart'
    })],
    unique: [SKM_SIG, skm('hop', {
      c: 'pink',
      fx: skmFx('fall', 'note', 14, {
        h: [330, 280, 200, 50]
      }),
      over: 'wave'
    }), skm('hop', {
      c: 'thunder',
      over: 'thunder',
      burst: 'spark'
    }), skm('jump', {
      c: 'fire',
      over: 'boom',
      fx: skmFx('orbit', 'note', 6, {
        h: [330, 50, 200]
      })
    }), skm('hop', {
      c: 'thunder',
      line: 'bolt',
      over: 'thunder'
    }), skm('hop', {
      c: 'cosmic',
      fx: skmFx('orbit', 'star', 8, {
        h: 260
      }),
      over: 'wave'
    }), skm('hop', {
      c: 'pink',
      fx: skmFx('orbit', 'note', 10, {
        h: [330, 280, 200, 50, 160]
      }),
      over: 'pillar'
    }), skm('hop', {
      c: 'pink',
      over: 'wave',
      fx: skmFx('shot', 'ring', 3, {
        h: 320
      })
    }), skm('float', {
      c: 'holy',
      fx: skmFx('fall', 'meteor', 3),
      over: 'boom',
      burst: 'star'
    })]
  },
  Pandora: {
    normal: [skm('bash', {
      c: 'psy',
      burst: 'star'
    }), skm('cast', {
      c: 'holy',
      line: 'ray'
    }), SKM_SIG, skm('kick', {
      c: 'white',
      fx: skmFx('orbit', 'feather', 6),
      burst: 'star'
    }), skm('warp', {
      c: 'dark',
      over: 'shadow'
    }), skm('cast', {
      c: 'holy',
      line: 'bolt',
      over: 'cross'
    }), skm('cast', {
      c: 'dark',
      line: 'ray',
      over: 'boom'
    }), skm('cast', {
      c: 'dark',
      fx: skmFx('shot', 'heart', 3),
      burst: 'heart'
    }), skm('warp', {
      c: 'psy',
      fx: skmFx('orbit', 'heart', 6),
      over: 'boom'
    })],
    unique: [SKM_SIG, skm('gather', {
      c: 'holy',
      line: 'ray',
      over: 'pillar',
      fx: skmFx('orbit', 'feather', 10, {
        h: 50,
        dur: 420,
        start: 40,
        step: 16
      }),
      burst: 'star',
      hit: 560
    }), skm('gather', {
      c: 'dark',
      over: 'thunder',
      fx: skmFx('rise', 'orb', 12, {
        h: 275,
        w: 130
      }),
      burst: 'spark',
      hit2: true,
      hit: 560
    }), skm('float', {
      c: 'psy',
      over: 'boom',
      fx: skmFx('orbit', 'orb', 8, {
        h: [270, 48],
        dur: 440,
        start: 40,
        step: 20
      }),
      burst: 'star',
      hit2: true,
      hit: 600
    }), skm('warp', {
      c: 'dark',
      line: 'bolt',
      over: 'thunder',
      fx: skmFx('fall', 'bolt', 8, {
        h: 275,
        w: 120
      }),
      burst: 'spark',
      hit2: true
    }), skm('spin', {
      c: 'cosmic',
      fx: skmFx('orbit', 'star', 14, {
        h: 270,
        dur: 460,
        start: 40,
        step: 14
      }),
      over: 'aurora',
      burst: 'star',
      hit2: true
    }), skm('gather', {
      c: 'holy',
      line: 'ray',
      over: 'cross',
      form: 'slash',
      fx: skmFx('orbit', 'cross', 8, {
        h: [50, 275],
        dur: 420,
        start: 40,
        step: 18
      }),
      burst: 'star',
      hit2: true,
      hit: 600
    }), skm('gather', {
      c: 'cosmic',
      fx: skmFx('orbit', 'orb', 12, {
        h: [270, 48],
        dur: 420,
        start: 40,
        step: 14
      }),
      over: 'eclipse',
      burst: 'star',
      hit: 600
    }), skm('split', {
      c: 'cosmic',
      twin: true,
      line: 'bolt',
      over: 'twinThunder',
      burst: 'spark',
      hit: 700
    })]
  },
  Monol: {
    normal: [SKM_SIG, skm('toss', {
      c: 'white',
      fx: skmFx('shot', 'needle', 3)
    }), skm('float', {
      c: 'rock',
      over: 'boom',
      burst: 'dust'
    }), skm('shake', {
      c: 'rock',
      fx: skmFx('shot', 'rock', 5)
    }), skm('bash', {
      c: 'white',
      over: 'bite'
    }), skm('jab', {
      c: 'rock',
      burst: 'star'
    }), skm('float', {
      c: 'rock',
      over: 'boom',
      fx: skmFx('rise', 'dust', 10)
    }), skm('cast', {
      c: 'white',
      fx: skmFx('shot', 'needle', 7, {
        step: 30
      })
    }), skm('jab', {
      c: 'rock',
      over: 'boom',
      burst: 'star'
    })],
    unique: [skm('cast', {
      c: 'red',
      line: 'ray'
    }), skm('shake', {
      c: 'white',
      over: 'wave'
    }), skm('cast', {
      c: 'plant',
      line: 'ray'
    }), skm('cast', {
      c: 'psy',
      line: 'ray',
      over: 'eye'
    }), skm('shake', {
      c: 'sky',
      over: 'wave',
      burst: 'spark'
    }), skm('cast', {
      c: 'gold',
      fx: skmFx('shot', 'ring', 3, {
        h: 45
      })
    }), skm('cast', {
      c: 'blue',
      line: 'ray',
      over: 'boom'
    }), skm('cast', {
      c: 'cosmic',
      fx: skmFx('orbit', 'orb', 8, {
        h: [0, 60, 120, 180, 240, 300]
      }),
      over: 'pillar'
    }), skm('float', {
      c: 'cosmic',
      line: 'ray',
      over: 'boom',
      fx: skmFx('orbit', 'spark', 8, {
        h: [0, 60, 120, 180, 240, 300]
      })
    })]
  },
  Oboro: {
    normal: [skm('bash', {
      c: 'plant',
      burst: 'leaf'
    }), skm('jab', {
      c: 'plant',
      burst: 'leaf'
    }), skm('cast', {
      c: 'plant',
      line: 'whip',
      fx: skmFx('rise', 'leaf', 8)
    }), skm('jab', {
      c: 'plant',
      over: 'slash'
    }), skm('jump', {
      c: 'plant',
      over: 'bite'
    }), skm('shake', {
      c: 'plant',
      fx: skmFx('orbit', 'leaf', 8),
      over: 'pillar'
    }), skm('spin', {
      c: 'plant',
      burst: 'leaf'
    }), skm('jump', {
      c: 'plant',
      over: 'bite',
      burst: 'star'
    }), skm('spin', {
      c: 'plant',
      over: 'xslash',
      burst: 'leaf'
    })],
    unique: [skm('cast', {
      c: 'plant',
      fx: skmFx('shot', 'seed', 3)
    }), skm('cast', {
      c: 'plant',
      fx: skmFx('shot', 'leaf', 4),
      over: 'slash'
    }), SKM_SIG, skm('cast', {
      c: 'gold',
      fx: skmFx('fall', 'spark', 18, {
        h: 45
      })
    }), skm('cast', {
      c: 'plant',
      fx: skmFx('shot', 'seed', 9, {
        step: 25
      })
    }), skm('cast', {
      c: 'pink',
      line: 'ray',
      over: 'bloom'
    }), skm('cast', {
      c: 'sakura',
      fx: skmFx('orbit', 'sakura', 10, {
        h: 330
      }),
      over: 'bloom'
    }), skm('cast', {
      c: 'sky',
      fx: skmFx('orbit', 'sakura', 10, {
        h: 210
      }),
      over: 'boom'
    }), skm('cast', {
      c: 'plant',
      fx: skmFx('fall', 'star', 12, {
        h: 50
      }),
      over: 'pillar'
    })]
  },
  Zan: {
    normal: [SKM_SIG, skm('warp', {
      c: 'blue',
      over: 'slash'
    }), skm('flip', {
      c: 'blue',
      burst: 'star'
    }), skm('kick', {
      c: 'blue',
      over: 'slash'
    }), skm('dash', {
      c: 'white',
      fx: skmFx('shot', 'blade', 3)
    }), skm('flip', {
      c: 'blue',
      over: 'boom'
    }), skm('dash', {
      c: 'blue',
      over: 'xslash'
    }), skm('flip', {
      c: 'blue',
      over: 'claw'
    }), skm('spin', {
      c: 'blue',
      over: 'xslash',
      burst: 'spark'
    })],
    unique: [skm('dash', {
      c: 'dark',
      over: 'slash'
    }), skm('dash', {
      c: 'blue',
      fx: skmFx('shot', 'blade', 5, {
        step: 35
      })
    }), skm('jump', {
      c: 'fire',
      fx: skmFx('fall', 'meteor', 2),
      over: 'boom'
    }), SKM_SIG, skm('jump', {
      c: 'blue',
      over: 'pillar'
    }), skm('cast', {
      c: 'sky',
      fx: skmFx('shot', 'orb', 6, {
        h: 200,
        step: 35
      })
    }), skm('warp', {
      c: 'dark',
      over: 'shadow'
    }), skm('dash', {
      c: 'blue',
      over: 'pillar',
      fx: skmFx('orbit', 'blade', 6)
    }), skm('dash', {
      c: 'blood',
      over: 'xslash',
      burst: 'spark'
    })]
  },
  Eiki: {
    normal: [SKM_SIG, skm('dash', {
      c: 'sakura',
      over: 'slash',
      burst: 'sakura'
    }), skm('cast', {
      c: 'sakura',
      fx: skmFx('shot', 'sakura', 6, {
        h: 330,
        step: 30
      }),
      over: 'slash'
    }), skm('warp', {
      c: 'sakura',
      over: 'xslash',
      burst: 'sakura'
    }), skm('flip', {
      c: 'sakura',
      fx: skmFx('orbit', 'sakura', 8, {
        h: 330
      }),
      over: 'slash'
    }), skm('spin', {
      c: 'sakura',
      over: 'tornado',
      fx: skmFx('orbit', 'sakura', 8, {
        h: 330
      })
    }), skm('dash', {
      c: 'sakura',
      over: 'claw',
      fx: skmFx('fall', 'sakura', 14, {
        h: 330
      })
    }), skm('dash', {
      c: 'sakura',
      over: 'claw',
      burst: 'sakura'
    }), skm('dash', {
      c: 'blood',
      over: 'claw',
      fx: skmFx('orbit', 'sakura', 10, {
        h: 350
      }),
      burst: 'sakura'
    })],
    unique: [skm('warp', {
      c: 'blood',
      over: 'slash',
      burst: 'sakura'
    }), skm('dash', {
      c: 'ice',
      over: 'ice',
      burst: 'snow'
    }), skm('flip', {
      c: 'sakura',
      over: 'xslash',
      fx: skmFx('fall', 'sakura', 12, {
        h: 330
      })
    }), skm('spin', {
      c: 'blood',
      over: 'claw',
      fx: skmFx('fall', 'snow', 16)
    }), skm('dash', {
      c: 'ice',
      over: 'xslash',
      burst: 'snow'
    }), skm('spin', {
      c: 'ice',
      over: 'tornado',
      fx: skmFx('orbit', 'snow', 10)
    }), skm('dash', {
      c: 'blood',
      over: 'claw',
      fx: skmFx('orbit', 'sakura', 12, {
        h: [350, 330]
      })
    }), skm('warp', {
      c: 'sakura',
      over: 'xslash',
      fx: skmFx('orbit', 'sakura', 12, {
        h: [330, 200]
      }),
      burst: 'sakura'
    }), SKM_SIG]
  },
  KenshiMocchi: {
    normal: [skm('dash', {
      c: 'white',
      over: 'slash'
    }), skm('jump', {
      c: 'white',
      over: 'slash'
    }), skm('dash', {
      c: 'sky',
      over: 'slash',
      burst: 'spark'
    }), skm('flip', {
      c: 'white',
      over: 'slash'
    }), SKM_SIG, skm('spin', {
      c: 'dark',
      fx: skmFx('orbit', 'sakura', 10, {
        h: 280
      }),
      over: 'xslash'
    }), skm('spin', {
      c: 'white',
      over: 'claw'
    }), skm('jump', {
      c: 'sakura',
      over: 'xslash',
      fx: skmFx('fall', 'sakura', 12, {
        h: 330
      })
    }), skm('dash', {
      c: 'fire',
      over: 'boom',
      burst: 'spark'
    })],
    unique: [skm('dash', {
      c: 'plant',
      over: 'slash',
      burst: 'spark'
    }), skm('dash', {
      c: 'sky',
      over: 'claw'
    }), skm('dash', {
      c: 'red',
      line: 'ray',
      over: 'boom'
    }), skm('spin', {
      c: 'white',
      over: 'xslash'
    }), skm('spin', {
      c: 'dark',
      over: 'tornado',
      burst: 'spark'
    }), skm('dash', {
      c: 'dark',
      over: 'claw',
      burst: 'spark'
    }), skm('warp', {
      c: 'dark',
      over: 'xslash',
      fx: skmFx('orbit', 'blade', 6)
    }), skm('dash', {
      c: 'cosmic',
      over: 'xslash',
      fx: skmFx('orbit', 'spark', 8, {
        h: 270
      }),
      burst: 'star'
    }), SKM_SIG]
  },
  Ark: {
    normal: [skm('cast', {
      c: 'holy',
      over: 'eye'
    }), skm('dash', {
      c: 'holy',
      over: 'slash'
    }), skm('cast', {
      c: 'holy',
      over: 'sword'
    }), skm('cast', {
      c: 'holy',
      fx: skmFx('fall', 'star', 14, {
        h: 50
      })
    }), skm('float', {
      c: 'holy',
      over: 'boom',
      burst: 'star'
    }), skm('cast', {
      c: 'holy',
      over: 'wave'
    }), skm('cast', {
      c: 'white',
      fx: skmFx('fall', 'feather', 12),
      over: 'pillar'
    }), SKM_SIG, skm('cast', {
      c: 'sky',
      fx: skmFx('shot', 'needle', 6, {
        step: 30
      }),
      line: 'whip'
    })],
    unique: [skm('cast', {
      c: 'holy',
      fx: skmFx('orbit', 'ring', 5, {
        h: 45
      })
    }), skm('cast', {
      c: 'holy',
      over: 'pillar'
    }), skm('cast', {
      c: 'holy',
      over: 'eye',
      burst: 'star'
    }), skm('hop', {
      c: 'holy',
      over: 'wave',
      fx: skmFx('fall', 'star', 12, {
        h: 50
      })
    }), skm('cast', {
      c: 'holy',
      over: 'sword',
      fx: skmFx('fall', 'feather', 10)
    }), SKM_SIG, skm('float', {
      c: 'holy',
      over: 'cross',
      burst: 'star'
    }), skm('cast', {
      c: 'white',
      fx: skmFx('orbit', 'feather', 10),
      over: 'pillar'
    }), skm('cast', {
      c: 'holy',
      over: 'cross',
      fx: skmFx('fall', 'sword', 5)
    })]
  },
  Snegurochka: {
    normal: [skm('dash', {
      c: 'ice',
      over: 'slash',
      burst: 'snow'
    }), skm('cast', {
      c: 'blue',
      line: 'whip'
    }), skm('cast', {
      c: 'blue',
      over: 'wave',
      fx: skmFx('shot', 'water', 5)
    }), SKM_SIG, skm('dash', {
      c: 'ice',
      over: 'xslash',
      burst: 'snow'
    }), skm('cast', {
      c: 'blue',
      line: 'whip',
      over: 'boom'
    }), skm('jump', {
      c: 'blue',
      over: 'boom',
      fx: skmFx('rise', 'water', 12)
    }), skm('cast', {
      c: 'blood',
      over: 'gas'
    }), skm('hop', {
      c: 'holy',
      over: 'wave',
      fx: skmFx('fall', 'star', 10, {
        h: 50
      })
    })],
    unique: [skm('cast', {
      c: 'ice',
      fx: skmFx('shot', 'ice', 3)
    }), skm('cast', {
      c: 'blue',
      fx: skmFx('shot', 'water', 2, {
        step: 150
      }),
      hit2: true
    }), skm('cast', {
      c: 'ice',
      over: 'ice'
    }), skm('cast', {
      c: 'pink',
      fx: skmFx('shot', 'heart', 3),
      burst: 'star'
    }), skm('cast', {
      c: 'ice',
      fx: skmFx('shot', 'ice', 7, {
        step: 30
      }),
      over: 'boom'
    }), SKM_SIG, skm('cast', {
      c: 'ice',
      fx: skmFx('fall', 'snow', 18),
      over: 'wave'
    }), skm('cast', {
      c: 'blue',
      fx: skmFx('orbit', 'bubble', 8),
      over: 'wave'
    }), skm('cast', {
      c: 'holy',
      fx: skmFx('fall', 'snow', 14),
      over: 'pillar',
      burst: 'star'
    })]
  }
};
const skmRecolor = (set, color) => ({
  normal: set.normal.map(sp => sp === SKM_SIG ? sp : {
    ...sp,
    c: color
  }),
  unique: set.unique.map(sp => sp === SKM_SIG ? sp : {
    ...sp,
    c: color
  })
});
const skmWithSig = (set, kind, index, replacement) => ({
  normal: set.normal.map((sp, i) => kind === 'normal' && i === index ? SKM_SIG : sp === SKM_SIG ? replacement : sp),
  unique: set.unique.map((sp, i) => kind === 'unique' && i === index ? SKM_SIG : sp === SKM_SIG ? replacement : sp)
});
const SKILL_MOTION_SETS_MAIN = Object.freeze({
  ...SKILL_MOTION_SETS_BASE,
  Mitarashi: {
    normal: SKILL_MOTION_SETS_BASE.Mocchi.normal.map((sp, i) => i === 5 ? skm('cast', {
      c: 'fire',
      fx: skmFx('orbit', 'fire', 8, {
        h: 20
      }),
      burst: 'spark'
    }) : i === 7 ? skm('cast', {
      c: 'fire',
      fx: skmFx('fall', 'fire', 14, {
        h: 20
      }),
      over: 'bloom'
    }) : sp),
    unique: SKILL_MOTION_SETS_BASE.Mocchi.unique.map((sp, i) => sp === SKM_SIG ? sp : i === 5 ? skm('float', {
      c: 'fire',
      line: 'ray',
      over: 'pillar',
      fx: skmFx('rise', 'fire', 10, {
        h: 20
      })
    }) : i === 6 ? skm('cast', {
      c: 'sky',
      line: 'ray',
      over: 'boom',
      fx: skmFx('orbit', 'fire', 8, {
        h: 205
      })
    }) : {
      ...sp,
      c: sp.c === 'mocchi' ? 'fire' : sp.c
    })
  },
  Plant: skmWithSig(SKILL_MOTION_SETS_BASE.Oboro, 'normal', 2, skm('cast', {
    c: 'plant',
    fx: skmFx('orbit', 'petal', 8)
  })),
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? {
    Floriel: {
      normal: [...SKILL_MOTION_SETS_BASE.Ark.normal.slice(0, 8), skm('float', {
        c: 'sky',
        fx: skmFx('fall', 'sakura', 16, {
          h: 50
        }),
        over: 'bloom',
        burst: 'petal'
      })],
      unique: [...SKILL_MOTION_SETS_BASE.Ark.unique.slice(0, 6), SKILL_MOTION_SETS_BASE.Ark.unique[8], skm('dash', {
        c: 'sakura',
        fx: skmFx('orbit', 'sakura', 10),
        over: 'sword',
        line: 'slash'
      }), skm('float', {
        c: 'ice',
        fx: skmFx('orbit', 'ring', 6),
        over: 'bloom',
        burst: 'petal'
      })]
    }
  } : {}),
  Iblis: skmRecolor(SKILL_MOTION_SETS_BASE.Ark, 'dark'),
  Undine: {
    normal: SKILL_MOTION_SETS_BASE.Snegurochka.normal.map((sp, i) => i === 8 ? skm('cast', {
      c: 'blue',
      fx: skmFx('rise', 'water', 14),
      over: 'pillar'
    }) : sp),
    unique: SKILL_MOTION_SETS_BASE.Snegurochka.unique.map((sp, i) => i === 3 ? skm('cast', {
      c: 'blue',
      fx: skmFx('shot', 'heart', 3),
      burst: 'bubble'
    }) : i === 8 ? skm('float', {
      c: 'blue',
      fx: skmFx('fall', 'water', 16),
      over: 'boom'
    }) : sp)
  }
});
const SKM_GHOST = Object.freeze({
  normal: [skm('jump', {
    c: 'pink',
    over: 'fist',
    burst: 'star'
  }), skm('cast', {
    c: 'cosmic',
    line: 'ray',
    burst: 'spark'
  }), skm('float', {
    c: 'white',
    fx: skmFx('fall', 'feather', 12),
    burst: 'dust'
  }), skm('warp', {
    c: 'psy',
    over: 'eye',
    burst: 'star'
  }), skm('dash', {
    c: 'dark',
    burst: 'dust'
  }), skm('toss', {
    c: 'red',
    fx: skmFx('shot', 'blade', 5),
    burst: 'spark'
  }), skm('cast', {
    c: 'gold',
    fx: skmFx('orbit', 'star', 8, {
      h: 45
    }),
    burst: 'star'
  }), skm('jab', {
    c: 'dark',
    over: 'fist',
    burst: 'dust'
  }), skm('spin', {
    c: 'psy',
    over: 'xslash',
    burst: 'star'
  })],
  unique: [skm('toss', {
    c: 'red',
    fx: skmFx('shot', 'blade', 8, {
      step: 35
    }),
    over: 'slash',
    burst: 'spark'
  }), skm('cast', {
    c: 'dark',
    line: 'ray',
    over: 'boom',
    fx: skmFx('orbit', 'ghost', 6)
  }), skm('float', {
    c: 'white',
    fx: skmFx('fall', 'meteor', 3, {
      s: 1.6
    }),
    over: 'boom',
    burst: 'dust'
  }), skm('warp', {
    c: 'dark',
    fx: skmFx('shot', 'ghost', 5),
    over: 'eye',
    burst: 'star'
  }), skm('shake', {
    c: 'gold',
    fx: skmFx('shot', 'star', 7, {
      h: [45, 0, 45]
    }),
    over: 'pillar',
    burst: 'star'
  }), skm('cast', {
    c: 'psy',
    fx: skmFx('orbit', 'orb', 8, {
      h: [280, 45, 190, 330]
    }),
    over: 'aurora',
    burst: 'spark'
  }), skm('toss', {
    c: 'gold',
    fx: skmFx('shot', 'blade', 5, {
      h: 45
    }),
    over: 'cross',
    burst: 'star'
  }), skm('hop', {
    c: 'gold',
    fx: skmFx('lob', 'ring', 3, {
      s: 1.4,
      h: 45
    }),
    over: 'boom',
    burst: 'star'
  }), skm('gather', {
    c: 'cosmic',
    fx: skmFx('orbit', 'ghost', 10),
    over: 'eclipse',
    burst: 'star'
  })]
});
const SKM_SPOOKY = Object.freeze({
  normal: SKM_GHOST.normal.map((sp, i) => i === 2 ? sp : i === 5 ? skm('toss', {
    c: 'dark',
    fx: skmFx('shot', 'blade', 5, {
      h: 270
    }),
    over: 'cross',
    burst: 'spark'
  }) : i === 6 ? skm('cast', {
    c: 'plant',
    fx: skmFx('orbit', 'leaf', 8),
    burst: 'leaf'
  }) : i === 8 ? skm('spin', {
    c: 'plant',
    fx: skmFx('rise', 'leaf', 10),
    over: 'tornado',
    burst: 'leaf'
  }) : {
    ...sp,
    c: 'fire'
  }),
  unique: SKM_GHOST.unique.map((sp, i) => i === 5 ? skm('spin', {
    c: 'psy',
    fx: skmFx('orbit', 'orb', 8, {
      h: [30, 280, 120, 330]
    }),
    over: 'aurora',
    burst: 'spark'
  }) : i === 1 ? skm('cast', {
    c: 'fire',
    line: 'ray',
    over: 'boom',
    fx: skmFx('orbit', 'flame', 6)
  }) : i === 8 ? skm('gather', {
    c: 'fire',
    fx: skmFx('orbit', 'flame', 10),
    over: 'eclipse',
    burst: 'star'
  }) : i === 7 ? sp : {
    ...sp,
    c: sp.c === 'gold' ? 'gold' : 'fire'
  })
});
const SKM_MELODY = Object.freeze({
  normal: [skm('bash', {
    c: 'pink',
    burst: 'heart',
    over: 'fist'
  }), skm('parasol', {
    c: 'pink',
    over: 'boom',
    burst: 'note'
  }), skm('cast', {
    c: 'pink',
    line: 'ray',
    fx: skmFx('shot', 'note', 4, {
      h: [330, 200]
    }),
    burst: 'note'
  }), skm('lick', {
    c: 'sky',
    line: 'tongue',
    fx: skmFx('rise', 'water', 8),
    burst: 'water'
  }), skm('roll', {
    c: 'pink',
    fx: skmFx('fall', 'petal', 10),
    burst: 'dust'
  }), skm('flip', {
    c: 'sky',
    fx: skmFx('fall', 'note', 8, {
      h: [330, 50, 200]
    }),
    burst: 'note'
  }), skm('toss', {
    c: 'psy',
    fx: skmFx('lob', 'candy', 5, {
      h: [330, 50, 190, 280]
    }),
    over: 'boom',
    burst: 'candy'
  }), skm('toss', {
    c: 'red',
    fx: skmFx('lob', 'cookie', 4),
    over: 'bloom',
    burst: 'berry'
  }), skm('parasol', {
    c: 'pink',
    fx: skmFx('orbit', 'heart', 8),
    over: 'rainbow',
    burst: 'heart'
  })],
  unique: [skm('cast', {
    c: 'pink',
    fx: skmFx('shot', 'heart', 6, {
      step: 40
    }),
    over: 'bloom',
    burst: 'heart'
  }), skm('spin', {
    c: 'sky',
    fx: skmFx('orbit', 'note', 8, {
      h: [330, 200, 50]
    }),
    over: 'aurora',
    burst: 'note'
  }), skm('float', {
    c: 'pink',
    fx: skmFx('orbit', 'ribbon', 8),
    over: 'bloom',
    burst: 'ribbon'
  }), skm('cast', {
    c: 'gold',
    fx: skmFx('fall', 'cake', 3, {
      s: 1.6
    }),
    over: 'boom',
    burst: 'cookie',
    form: 'rubble'
  }), skm('gather', {
    c: 'pink',
    fx: skmFx('orbit', 'heart', 10),
    over: 'bloom',
    burst: 'petal'
  }), skm('parasol', {
    c: 'psy',
    fx: skmFx('fall', 'candy', 22, {
      h: [330, 50, 190, 280, 120]
    }),
    over: 'wave',
    burst: 'candy',
    form: 'psy'
  }), skm('float', {
    c: 'sky',
    line: 'arc',
    over: 'rainbow',
    burst: 'star',
    form: 'light'
  }), skm('cast', {
    c: 'pink',
    line: 'ray',
    fx: skmFx('orbit', 'note', 10, {
      h: [330, 280, 200, 50]
    }),
    over: 'aurora',
    burst: 'note',
    form: 'psy'
  }), skm('gather', {
    c: 'gold',
    fx: skmFx('orbit', 'cookie', 12),
    over: 'rainbow',
    burst: 'candy',
    form: 'bloom'
  })]
});
const SKM_KUROMY = Object.freeze({
  normal: [skm('gallop', {
    c: 'cosmic',
    burst: 'star',
    over: 'fist'
  }), skm('jump', {
    c: 'cosmic',
    over: 'boom',
    burst: 'dust'
  }), skm('cast', {
    c: 'dark',
    line: 'ray',
    fx: skmFx('shot', 'bnote', 4),
    burst: 'bnote'
  }), skm('jab', {
    c: 'cosmic',
    over: 'fist',
    burst: 'star'
  }), skm('roll', {
    c: 'ice',
    fx: skmFx('fall', 'snow', 12),
    over: 'ice',
    burst: 'snow'
  }), skm('gallop', {
    c: 'dark',
    fx: skmFx('shot', 'skull', 5, {
      step: 40
    }),
    over: 'xslash',
    burst: 'skull'
  }), skm('toss', {
    c: 'gas',
    fx: skmFx('lob', 'rakkyo', 4),
    over: 'boom',
    burst: 'rakkyo'
  }), skm('cast', {
    c: 'red',
    fx: skmFx('rise', 'berry', 9),
    burst: 'berry'
  }), skm('cast', {
    c: 'dark',
    fx: skmFx('orbit', 'skull', 6),
    over: 'nightmare',
    burst: 'bnote'
  })],
  unique: [skm('toss', {
    c: 'pink',
    fx: skmFx('lob', 'skull', 3, {
      s: 1.4
    }),
    over: 'boom',
    burst: 'skull',
    form: 'void'
  }), skm('gallop', {
    c: 'dark',
    fx: skmFx('shot', 'skull', 5, {
      step: 35
    }),
    over: 'cross',
    burst: 'skull'
  }), skm('float', {
    c: 'cosmic',
    fx: skmFx('orbit', 'bnote', 8),
    over: 'bite',
    burst: 'bnote'
  }), skm('cast', {
    c: 'dark',
    fx: skmFx('fall', 'book', 3, {
      s: 1.5
    }),
    over: 'boom',
    burst: 'bnote',
    form: 'rubble'
  }), skm('gather', {
    c: 'dark',
    fx: skmFx('orbit', 'bnote', 10),
    over: 'eclipse',
    burst: 'bnote'
  }), skm('cast', {
    c: 'gas',
    fx: skmFx('fall', 'rakkyo', 22),
    over: 'wave',
    burst: 'rakkyo',
    form: 'thorn'
  }), skm('gather', {
    c: 'psy',
    line: 'arc',
    over: 'nightmare',
    burst: 'skull'
  }), skm('float', {
    c: 'dark',
    line: 'ray',
    over: 'aurora',
    burst: 'bnote',
    form: 'psy'
  }), skm('gather', {
    c: 'dark',
    fx: skmFx('orbit', 'skull', 10),
    over: 'nightmare',
    burst: 'bnote'
  })]
});
const SKM_ILLUMINE = Object.freeze({
  normal: [skm('cast', {
    c: 'psy',
    line: 'bolt',
    burst: 'spark'
  }), skm('slash', {
    c: 'gas',
    fx: skmFx('shot', 'blade', 2),
    over: 'slash',
    burst: 'dust'
  }), skm('bash', {
    c: 'cosmic',
    over: 'fist',
    burst: 'star'
  }), skm('jab', {
    c: 'dark',
    over: 'fist',
    burst: 'spark'
  }), skm('toss', {
    c: 'gold',
    fx: skmFx('lob', 'star', 3, {
      s: 1.3
    }),
    over: 'boom',
    burst: 'star'
  }), skm('warp', {
    c: 'dark',
    over: 'claw',
    burst: 'dust'
  }), skm('cast', {
    c: 'sky',
    fx: skmFx('shot', 'needle', 5, {
      step: 40
    }),
    burst: 'spark'
  }), skm('spin', {
    c: 'psy',
    fx: skmFx('orbit', 'blade', 6),
    over: 'xslash',
    burst: 'spark'
  }), skm('slash', {
    c: 'dark',
    fx: skmFx('fall', 'sword', 1, {
      s: 1.6
    }),
    over: 'sword',
    burst: 'dust'
  })],
  unique: [skm('cast', {
    c: 'ice',
    fx: skmFx('fall', 'ice', 8),
    over: 'ice',
    burst: 'snow'
  }), skm('cast', {
    c: 'psy',
    fx: skmFx('orbit', 'fire', 6),
    over: 'boom',
    burst: 'star',
    form: 'fire'
  }), skm('gather', {
    c: 'gold',
    line: 'ray',
    over: 'pillar',
    burst: 'star'
  }), skm('float', {
    c: 'dark',
    fx: skmFx('orbit', 'note', 8),
    over: 'shadow',
    burst: 'bnote'
  }), skm('warp', {
    c: 'cosmic',
    fx: skmFx('shot', 'blade', 4, {
      step: 35
    }),
    over: 'claw',
    burst: 'spark'
  }), skm('gather', {
    c: 'blood',
    fx: skmFx('orbit', 'flame', 8),
    over: 'eclipse',
    burst: 'star',
    form: 'fire'
  }), skm('float', {
    c: 'cosmic',
    line: 'arc',
    over: 'aurora',
    burst: 'star'
  }), skm('float', {
    c: 'psy',
    line: 'ray',
    over: 'aurora',
    burst: 'spark',
    form: 'light'
  }), skm('gather', {
    c: 'dark',
    fx: skmFx('orbit', 'blade', 10),
    over: 'nightmare',
    burst: 'dust',
    form: 'void'
  })]
});
const SKM_DREAMY = Object.freeze({
  normal: [{
    ...SKM_ILLUMINE.normal[0],
    c: 'pink'
  }, {
    ...SKM_ILLUMINE.normal[1],
    c: 'pink'
  }, skm('bash', {
    c: 'pink',
    over: 'fist',
    burst: 'heart'
  }), {
    ...SKM_ILLUMINE.normal[3],
    c: 'sakura'
  }, {
    ...SKM_ILLUMINE.normal[4],
    c: 'sky'
  }, skm('jab', {
    c: 'pink',
    over: 'claw',
    burst: 'heart'
  }), skm('cast', {
    c: 'pink',
    fx: skmFx('shot', 'heart', 5, {
      step: 40
    }),
    burst: 'heart'
  }), skm('spin', {
    c: 'sky',
    fx: skmFx('orbit', 'star', 6),
    over: 'bloom',
    burst: 'star'
  }), skm('slash', {
    c: 'sakura',
    fx: skmFx('fall', 'sword', 1, {
      s: 1.6
    }),
    over: 'sword',
    burst: 'sakura'
  })],
  unique: [skm('toss', {
    c: 'pink',
    fx: skmFx('lob', 'candy', 3, {
      s: 1.4
    }),
    over: 'boom',
    burst: 'candy',
    form: 'bloom'
  }), {
    ...SKM_ILLUMINE.unique[0],
    c: 'sky'
  }, {
    ...SKM_ILLUMINE.unique[1],
    c: 'pink'
  }, {
    ...SKM_ILLUMINE.unique[2],
    c: 'sakura'
  }, skm('float', {
    c: 'cosmic',
    fx: skmFx('orbit', 'note', 8),
    over: 'aurora',
    burst: 'note'
  }), {
    ...SKM_ILLUMINE.unique[4],
    c: 'pink'
  }, {
    ...SKM_ILLUMINE.unique[5],
    c: 'red'
  }, skm('float', {
    c: 'sakura',
    fx: skmFx('fall', 'candy', 14),
    over: 'rainbow',
    burst: 'candy',
    form: 'bloom'
  }), skm('gather', {
    c: 'pink',
    fx: skmFx('orbit', 'heart', 10),
    over: 'rainbow',
    burst: 'heart',
    form: 'bloom'
  })]
});
const SKM_KYUBI = Object.freeze({
  normal: [skm('slash', {
    c: 'fire',
    over: 'claw',
    burst: 'dust'
  }), skm('cast', {
    c: 'fire',
    fx: skmFx('shot', 'spark', 4),
    burst: 'spark'
  }), skm('cast', {
    c: 'blue',
    fx: skmFx('orbit', 'fire', 5),
    burst: 'star',
    form: 'fire',
    tint: true
  }), skm('kick', {
    c: 'red',
    over: 'fist',
    burst: 'dust'
  }), skm('toss', {
    c: 'fire',
    fx: skmFx('lob', 'orb', 1, {
      s: 1.4
    }),
    over: 'boom',
    burst: 'spark'
  }), skm('jump', {
    c: 'gold',
    fx: skmFx('fall', 'orb', 1, {
      s: 1.6
    }),
    over: 'boom',
    burst: 'star'
  }), skm('roll', {
    c: ['#fed7aa', '#dc2626'],
    fx: skmFx('orbit', 'flame', 8),
    over: 'boom',
    burst: 'spark',
    form: 'fire'
  }), skm('dash', {
    c: 'holy',
    line: 'ray',
    over: 'xslash',
    burst: 'star',
    form: 'light'
  }), skm('gather', {
    c: 'psy',
    fx: skmFx('orbit', 'orb', 9),
    over: 'eye',
    burst: 'star'
  })],
  unique: [skm('hop', {
    c: 'pink',
    fx: skmFx('shot', 'heart', 4),
    burst: 'heart'
  }), skm('lick', {
    c: 'pink',
    line: 'tongue',
    burst: 'heart'
  }), skm('cast', {
    c: 'blue',
    fx: skmFx('orbit', 'fire', 9),
    over: 'pillar',
    burst: 'star',
    form: 'fire',
    tint: true
  }), skm('gather', {
    c: 'blue',
    fx: skmFx('fall', 'flame', 10, {
      s: 1.6
    }),
    over: 'pillar',
    burst: 'spark',
    form: 'fire',
    tint: true
  }), skm('spin', {
    c: 'wind',
    over: 'tornado',
    burst: 'leaf'
  }), skm('warp', {
    c: 'fire',
    over: 'shadow',
    burst: 'dust'
  }), skm('gather', {
    c: 'blood',
    fx: skmFx('orbit', 'flame', 9),
    over: 'eclipse',
    burst: 'spark',
    form: 'fire'
  }), skm('float', {
    c: 'cosmic',
    fx: skmFx('fall', 'star', 12),
    over: 'aurora',
    burst: 'star',
    form: 'light'
  }), skm('cast', {
    c: 'sky',
    fx: skmFx('orbit', 'bubble', 10),
    over: 'boom',
    burst: 'bubble'
  })]
});
const SKM_ORIHIME = Object.freeze({
  normal: SKM_KYUBI.normal.map((m, i) => ({
    ...m,
    c: ['sky', 'pink', 'cosmic', 'pink', 'gold', 'gold', 'pink', 'cosmic', 'psy'][i]
  })),
  unique: [skm('hop', {
    c: 'pink',
    fx: skmFx('shot', 'heart', 6),
    over: 'bloom',
    burst: 'heart'
  }), {
    ...SKM_KYUBI.unique[1],
    c: 'sakura'
  }, skm('cast', {
    c: 'cosmic',
    fx: skmFx('orbit', 'star', 9),
    over: 'pillar',
    burst: 'star',
    form: 'light'
  }), {
    ...SKM_KYUBI.unique[5],
    c: 'cosmic'
  }, {
    ...SKM_KYUBI.unique[3],
    c: 'cosmic'
  }, {
    ...SKM_KYUBI.unique[4],
    c: 'sky'
  }, {
    ...SKM_KYUBI.unique[8],
    c: 'pink'
  }, {
    ...SKM_KYUBI.unique[6],
    c: 'psy',
    tint: true
  }, {
    ...SKM_KYUBI.unique[7],
    c: 'sky'
  }]
});
const SKILL_MOTION_SETS = Object.freeze({
  ...SKILL_MOTION_SETS_MAIN,
  Yaobikuni: skmRecolor(SKILL_MOTION_SETS_MAIN.Undine, 'red'),
  Ghost: SKM_GHOST,
  Spooky: SKM_SPOOKY,
  Melody: SKM_MELODY,
  Kuromy: SKM_KUROMY,
  Illumine: SKM_ILLUMINE,
  Dreamy: SKM_DREAMY,
  Kyubi: SKM_KYUBI,
  Orihime: SKM_ORIHIME
});
const SKM_BODY_TIMING = Object.freeze({
  bash: [.48, 560],
  dive: [.62, 760],
  roll: [.5, 780],
  flip: [.62, 840],
  toss: [.6, 720],
  cast: [.55, 700],
  slash: [.46, 720],
  lick: [.42, 640],
  kick: [.44, 620],
  spin: [.54, 780],
  jump: [.58, 760],
  float: [.58, 820],
  dash: [.26, 620],
  shake: [.5, 720],
  hop: [.5, 720],
  warp: [.5, 760],
  jab: [.4, 620],
  gather: [.55, 900],
  split: [.6, 1100],
  parasol: [.56, 860],
  gallop: [.6, 820]
});
const SKM_PROJECTILE_BODIES = Object.freeze(['cast', 'toss', 'shake', 'hop']);
const SKM_OVER_TAIL = Object.freeze({
  thunder: 220,
  xslash: 300,
  claw: 220,
  pillar: 300,
  tornado: 320,
  ice: 440,
  bite: 180,
  boom: 460,
  wave: 560,
  bloom: 360,
  gas: 480,
  cross: 360,
  sword: 180,
  eye: 260,
  fist: 160,
  slash: 220,
  aurora: 320,
  shadow: 200,
  eclipse: 460,
  twinThunder: 420,
  rainbow: 400,
  nightmare: 400
});
const SKM_MAX_MS = 1200;
const skmArrival = fx => {
  if (!fx || !fx.items.length) return null;
  const at = b => (b.d || 0) + (fx.path === 'rise' ? fx.dur * .25 : fx.path === 'orbit' ? fx.dur * .92 : fx.dur);
  const times = fx.items.map(at);
  return {
    first: Math.round(Math.min(...times)),
    last: Math.round(Math.max(...times))
  };
};
const UNIQUE_FX_EXCLUDE = Object.freeze(['Pandora-u7', 'Pandora-u8']);
const skmBoostFx = fx => {
  if (!fx || !fx.items || !fx.items.length) return fx;
  const extra = fx.items.slice(0, 12).map((b, i) => ({
    ...b,
    x: -(b.x || 0) * .7 + (i % 2 ? 9 : -9),
    y: -(b.y || 0) * .6 - 6,
    d: (b.d || 0) + 26 + i % 3 * 8,
    s: (b.s || 1) * 1.2
  }));
  return {
    ...fx,
    items: fx.items.concat(extra)
  };
};
const SKM_UNIQUE_BITS = Object.freeze([{
  x: -34,
  y: -22,
  s: 1.3
}, {
  x: 32,
  y: -26,
  s: 1.3
}, {
  x: -36,
  y: 18,
  s: 1.2
}, {
  x: 34,
  y: 16,
  s: 1.2
}, {
  x: 0,
  y: -40,
  s: 1.4
}, {
  x: -16,
  y: 26,
  s: 1.1
}, {
  x: 18,
  y: 28,
  s: 1.1
}, {
  x: -44,
  y: -2,
  s: 1.1
}, {
  x: 44,
  y: 0,
  s: 1.1
}, {
  x: 0,
  y: -14,
  s: 1.5
}]);
const SKM_FORM_OF_COLOR = Object.freeze({
  fire: 'fire',
  red: 'fire',
  ice: 'ice',
  thunder: 'bolt',
  blue: 'water',
  sky: 'water',
  holy: 'light',
  gold: 'light',
  white: 'light',
  dark: 'void',
  plant: 'thorn',
  gas: 'thorn',
  rock: 'rubble',
  wind: 'slash',
  psy: 'psy',
  cosmic: 'psy',
  pink: 'bloom',
  mocchi: 'bloom',
  sakura: 'bloom',
  blood: 'rend'
});
const skmFormOf = c => typeof c === 'string' && SKM_FORM_OF_COLOR[c] || 'burst';
const SKM_FORM_OVERRIDE = Object.freeze({
  'Mocchi-u5': 'bloom',
  'Mocchi-u7': 'psy',
  'Mitarashi-u7': 'fire',
  'Mitarashi-u8': 'rubble',
  'Ham-u1': 'bolt',
  'Ham-u7': 'rubble',
  'Golem-u0': 'rubble',
  'Tiger-u4': 'bolt',
  'Tiger-u6': 'ice',
  'Pixie-u1': 'psy',
  'Pixie-u6': 'bolt',
  'Suezo-u2': 'rend',
  'Monol-u1': 'void',
  'Monol-u5': 'rubble',
  'Oboro-u3': 'bloom',
  'Plant-u3': 'bloom',
  'KenshiMocchi-u3': 'slash',
  'Snegurochka-u8': 'ice',
  'Ark-u0': 'psy',
  'Ark-u2': 'bolt',
  'Ark-u3': 'bloom',
  'Ark-u4': 'slash',
  'Ark-u6': 'psy',
  'Floriel-u0': 'bloom',
  'Floriel-u2': 'ice',
  'Floriel-u3': 'psy',
  'Floriel-u4': 'ice',
  'Floriel-u6': 'bloom'
});
const skmNormalize = (sp0, isUnique = false) => {
  const sp = isUnique ? {
    ...sp0,
    fx: skmBoostFx(sp0.fx),
    hit2: sp0.hit2 ?? true,
    bits: sp0.bits || SKM_UNIQUE_BITS,
    burst: sp0.burst || 'star'
  } : sp0;
  const [ratio, bodyMs] = SKM_BODY_TIMING[sp.body] || [.5, 700];
  const [c1, c2] = Array.isArray(sp.c) ? sp.c : SKM_COLOR[sp.c] || SKM_COLOR.white;
  const tail = Math.max(sp.over ? SKM_OVER_TAIL[sp.over] || 260 : 200, sp.hit2 ? 380 : 0);
  const arrival = skmArrival(sp.fx);
  let hit;
  let ms;
  if (sp.hit != null) {
    hit = sp.hit;
    ms = sp.ms ?? Math.max(bodyMs, hit + tail + 80);
  } else if (SKM_PROJECTILE_BODIES.includes(sp.body) && arrival) {
    hit = arrival.first;
    ms = sp.ms ?? Math.max(bodyMs, hit + tail + 80, arrival.last + 160);
  } else {
    ms = sp.ms ?? Math.max(bodyMs, Math.round((tail + 80) / (1 - ratio)), arrival ? arrival.last + 160 : 0);
    hit = Math.round(ratio * ms);
  }
  if (isUnique) ms += 100;
  ms = Math.min(SKM_MAX_MS, Math.round(ms));
  const bits = sp.bits || [{
    x: -28,
    y: -20
  }, {
    x: 26,
    y: -24
  }, {
    x: -30,
    y: 16
  }, {
    x: 30,
    y: 14
  }, {
    x: 0,
    y: -34
  }];
  return {
    body: sp.body,
    line: sp.line,
    fx: sp.fx,
    over: sp.over,
    burst: sp.burst,
    twin: sp.twin === true,
    bits,
    c1,
    c2,
    form: sp.form || skmFormOf(sp.c),
    tint: sp.tint === true,
    hit: Math.round(hit),
    ...(sp.hit2 ? {
      hit2: Math.round(hit + 180)
    } : {}),
    ms
  };
};
const SKILL_FX_SPEC_CACHE = {};
const YG_UNIQUE_KINDS = Object.freeze(['ygStarBomb', 'ygWonderBlaze', 'ygManyWing', 'ygRiceShower', 'ygMeteor', 'ygPapillon', 'ygHeavyRain', 'ygEternalArc', 'ygAurora', 'ygCosmo']);
const YG_UNIQUE_FORM = Object.freeze({
  ygStarBomb: 'psy',
  ygWonderBlaze: 'fire',
  ygManyWing: 'thorn',
  ygRiceShower: 'light',
  ygMeteor: 'rubble',
  ygPapillon: 'bloom',
  ygHeavyRain: 'water',
  ygEternalArc: 'slash',
  ygAurora: 'light',
  ygCosmo: 'psy'
});
const skillFxStaticOf = kind => {
  const base = SKILL_FX_SPECS[kind];
  const spec = {
    ...base,
    ms: THEMED_ATTACK_MS[kind] || 600
  };
  if (!YG_UNIQUE_KINDS.includes(kind)) return spec;
  const extraBits = SKM_UNIQUE_BITS.slice(0, 5).map((b, i) => ({
    ...b,
    h: base.bits && base.bits[i] && base.bits[i].h || 0
  }));
  return {
    ...spec,
    fx: skmBoostFx(base.fx),
    hit2: base.hit2 ?? Math.round(base.hit + 180),
    bits: (base.bits || []).concat(extraBits),
    burst: base.burst || 'star',
    form: YG_UNIQUE_FORM[kind] || 'burst'
  };
};
const skillFxSpecOf = kind => {
  if (!kind) return null;
  if (SKILL_FX_SPECS[kind]) return skillFxStaticOf(kind);
  if (SKILL_FX_SPEC_CACHE[kind]) return SKILL_FX_SPEC_CACHE[kind];
  const m = /^([A-Za-z]+)-([nu])(\d)$/.exec(String(kind));
  const sp = m && SKILL_MOTION_SETS[m[1]] && SKILL_MOTION_SETS[m[1]][m[2] === 'u' ? 'unique' : 'normal'][Number(m[3])];
  if (!sp || sp === SKM_SIG) return null;
  const norm = skmNormalize(sp, m[2] === 'u' && !UNIQUE_FX_EXCLUDE.includes(kind));
  SKILL_FX_SPEC_CACHE[kind] = SKM_FORM_OVERRIDE[kind] ? {
    ...norm,
    form: SKM_FORM_OVERRIDE[kind]
  } : norm;
  return SKILL_FX_SPEC_CACHE[kind];
};
const SKFX_MIC_KIND = kind => /^Mia-/.test(String(kind));
const SkillFxMotion = ({
  kind,
  image,
  lunge = false
}) => {
  const spec = skillFxSpecOf(kind);
  if (!spec) return null;
  const ms = spec.ms || 600;
  const hex = String(spec.c2).replace('#', '');
  const c3 = hex.length === 6 ? `rgba(${parseInt(hex.slice(0, 2), 16)},${parseInt(hex.slice(2, 4), 16)},${parseInt(hex.slice(4, 6), 16)},0)` : 'rgba(255,255,255,0)';
  const vars = {
    '--thm-ms': `${ms}ms`,
    '--hit-at': `${spec.hit}ms`,
    '--c1': spec.c1,
    '--c2': spec.c2,
    '--c3': c3
  };
  if (spec.hit2) vars['--hit-at2'] = `${spec.hit2}ms`;
  const fx = spec.fx;
  const uex = (lunge || spec.uex === true) && !UNIQUE_FX_EXCLUDE.includes(kind);
  const impactOnly = !uex && spec.impact === true;
  return React.createElement("span", {
    className: `thm-atk skfx skfx--${kind} skfx-body--${spec.body}${lunge ? ' thm-atk--lunge' : ''}${uex ? ' uex' : ''}`,
    style: vars,
    "data-skill-fx": kind
  }, uex && React.createElement(UniqueFxExtras, {
    image: image,
    ghost: !spec.twin
  }), spec.twin && ['dark', 'light'].map(side => React.createElement("span", {
    key: side,
    className: `skfx-twin skfx-twin--${side}`,
    "aria-hidden": "true"
  }, React.cloneElement(image, {
    alt: ''
  }))), React.createElement("span", {
    className: "thm-atk__monster"
  }, image), SKFX_MIC_KIND(kind) && React.createElement("span", {
    className: "skfx-mic",
    "aria-hidden": "true"
  }, React.createElement("i", {
    className: "mia-song-notes__mic-body"
  }), React.createElement("i", {
    className: "mia-song-notes__mic-clip"
  }), React.createElement("i", {
    className: "mia-song-notes__mic-pole mia-song-notes__mic-pole--upper"
  }), React.createElement("i", {
    className: "mia-song-notes__mic-pole"
  }), React.createElement("i", {
    className: "mia-song-notes__mic-joint"
  }), React.createElement("i", {
    className: "mia-song-notes__mic-base"
  })), spec.line && React.createElement("span", {
    className: `thm-atk__line skfx-line skfx-line--${spec.line}`,
    "aria-hidden": "true"
  }, React.createElement("i", null)), fx && React.createElement("span", {
    className: "thm-atk__flys skfx-layer",
    "aria-hidden": "true"
  }, fx.items.map((b, i) => React.createElement("i", {
    key: i,
    className: `skfx-p skfx-p--${fx.shape} skfx-path--${fx.path}`,
    style: {
      '--px': `${b.x || 0}px`,
      '--py': `${b.y || 0}px`,
      '--ps': b.s || 1,
      '--ph': b.h ?? 0,
      animationDelay: `${b.d || 0}ms`,
      animationDuration: `${fx.dur}ms`
    }
  }))), spec.over && React.createElement("span", {
    className: `thm-atk__hit skfx-over skfx-over--${spec.over}`,
    "aria-hidden": "true"
  }, React.createElement("i", null), React.createElement("i", null), React.createElement("i", null)), React.createElement("span", {
    className: "thm-atk__hit",
    "aria-hidden": "true"
  }, React.createElement("i", {
    className: "thm-atk__core"
  }), React.createElement("i", {
    className: "thm-atk__ring"
  }), (spec.bits || []).map((b, i) => React.createElement("i", {
    key: i,
    className: `thm-atk__bit${spec.burst ? ` skfx-bit skfx-p--${spec.burst}` : ''}`,
    style: {
      '--bx': `${b.x || 0}px`,
      '--by': `${b.y || 0}px`,
      '--bs': b.s || 1,
      '--ph': b.h ?? 0
    }
  }))), spec.hit2 && React.createElement("span", {
    className: "thm-atk__hit thm-atk__hit--2",
    "aria-hidden": "true"
  }, React.createElement("i", {
    className: "thm-atk__core"
  }), React.createElement("i", {
    className: "thm-atk__ring"
  })), (uex || impactOnly) && React.createElement(UniqueFxImpact, {
    form: spec.form || 'burst',
    tint: spec.tint ? [spec.c1, spec.c2] : null,
    offset: (spec.hit || 0) - 240
  }));
};
const UniqueFxExtras = ({
  image,
  ghost = true
}) => React.createElement(React.Fragment, null, React.createElement("span", {
  className: "uex-aura",
  "aria-hidden": "true"
}, React.createElement("i", null), React.createElement("i", null), React.createElement("i", null)), ghost && [1, 2].map(n => React.createElement("span", {
  key: n,
  className: `uex-ghost uex-ghost--${n}`,
  "aria-hidden": "true"
}, React.cloneElement(image, {
  alt: ''
}))));
const UNIQUE_IMPACT_FORMS = Object.freeze({
  fire: [{
    t: 'col',
    w: 60,
    h: 300,
    d: 240,
    flame: true
  }, {
    t: 'col',
    w: 44,
    h: 240,
    d: 290,
    flame: true,
    x: -46
  }, {
    t: 'col',
    w: 44,
    h: 240,
    d: 290,
    flame: true,
    x: 46
  }, {
    t: 'bits',
    n: 10,
    shape: 'flame',
    dist: 100,
    d: 300,
    rise: true
  }, {
    t: 'ring',
    d: 260,
    r: 3,
    flat: .45
  }],
  ice: [{
    t: 'spike',
    w: 36,
    h: 210,
    d: 240
  }, {
    t: 'spike',
    w: 28,
    h: 160,
    d: 280,
    x: -46
  }, {
    t: 'spike',
    w: 28,
    h: 160,
    d: 280,
    x: 46
  }, {
    t: 'spike',
    w: 20,
    h: 110,
    d: 320,
    x: -80
  }, {
    t: 'spike',
    w: 20,
    h: 110,
    d: 320,
    x: 80
  }, {
    t: 'bits',
    n: 10,
    shape: 'spark',
    dist: 100,
    d: 340
  }, {
    t: 'ring',
    d: 260,
    r: 3,
    flat: .45
  }],
  bolt: [{
    t: 'bolt',
    w: 84,
    h: 440,
    d: 240
  }, {
    t: 'bolt',
    w: 56,
    h: 380,
    d: 300,
    x: -62
  }, {
    t: 'bolt',
    w: 56,
    h: 380,
    d: 330,
    x: 66
  }, {
    t: 'ring',
    d: 280,
    r: 3
  }, {
    t: 'bits',
    n: 8,
    shape: 'spark',
    dist: 100,
    d: 300
  }],
  water: [{
    t: 'col',
    w: 56,
    h: 300,
    d: 240,
    water: true
  }, {
    t: 'wave',
    d: 300
  }, {
    t: 'bits',
    n: 12,
    shape: 'drop',
    dist: 110,
    d: 300
  }, {
    t: 'ring',
    d: 260,
    r: 3.2,
    flat: .45
  }],
  void: [{
    t: 'bits',
    n: 14,
    shape: 'spark',
    dist: 130,
    d: 160,
    in: true
  }, {
    t: 'ring',
    d: 200,
    r: 3.4,
    flat: .5,
    void: true
  }, {
    t: 'bits',
    n: 10,
    shape: 'spark',
    dist: 120,
    d: 480
  }],
  thorn: [{
    t: 'spike',
    w: 24,
    h: 170,
    d: 240,
    x: -42,
    thorn: true
  }, {
    t: 'spike',
    w: 28,
    h: 210,
    d: 270,
    thorn: true
  }, {
    t: 'spike',
    w: 24,
    h: 170,
    d: 300,
    x: 42,
    thorn: true
  }, {
    t: 'bits',
    n: 10,
    shape: 'leaf',
    dist: 110,
    d: 340
  }, {
    t: 'ring',
    d: 260,
    r: 2.8,
    flat: .45
  }],
  rubble: [{
    t: 'fall',
    n: 6,
    shape: 'rock',
    d: 200
  }, {
    t: 'ring',
    d: 420,
    r: 3.8,
    flat: .4
  }, {
    t: 'bits',
    n: 10,
    shape: 'dust',
    dist: 110,
    d: 420
  }],
  slash: [{
    t: 'blade',
    a: -60,
    len: 300,
    w: 8,
    d: 240
  }, {
    t: 'blade',
    a: -60,
    len: 300,
    w: 8,
    d: 290,
    x: -22
  }, {
    t: 'blade',
    a: -60,
    len: 300,
    w: 8,
    d: 340,
    x: 22
  }, {
    t: 'bits',
    n: 8,
    shape: 'spark',
    dist: 90,
    d: 340
  }],
  psy: [{
    t: 'ring',
    d: 240,
    r: 3.2,
    flat: .45,
    rune: true
  }, {
    t: 'ring',
    d: 340,
    r: 4
  }, {
    t: 'bits',
    n: 12,
    shape: 'star',
    dist: 120,
    d: 300
  }],
  bloom: [{
    t: 'bits',
    n: 14,
    shape: 'petal',
    dist: 130,
    d: 260,
    spin: 1
  }, {
    t: 'bits',
    n: 8,
    shape: 'heart',
    dist: 90,
    d: 320
  }, {
    t: 'ring',
    d: 280,
    r: 3
  }],
  rend: [{
    t: 'blade',
    a: -50,
    len: 300,
    w: 10,
    d: 240
  }, {
    t: 'blade',
    a: -50,
    len: 300,
    w: 10,
    d: 300,
    x: 30
  }, {
    t: 'blade',
    a: -50,
    len: 300,
    w: 10,
    d: 360,
    x: -30
  }, {
    t: 'bits',
    n: 12,
    shape: 'drop',
    dist: 110,
    d: 340
  }],
  burst: [{
    t: 'ring',
    d: 260,
    r: 3.2
  }, {
    t: 'bits',
    n: 10,
    shape: 'star',
    dist: 110,
    d: 300
  }]
});
const UNIQUE_IMPACT_PALETTE = Object.freeze({
  fire: ['#fef3c7', '#f97316'],
  ice: ['#e0f2fe', '#38bdf8'],
  bolt: ['#fef9c3', '#facc15'],
  water: ['#e0f2fe', '#3b82f6'],
  void: ['#ede9fe', '#6d28d9'],
  thorn: ['#bbf7d0', '#16a34a'],
  rubble: ['#e7d7c1', '#a8865f'],
  bloom: ['#fce7f3', '#ec4899'],
  rend: ['#fee2e2', '#dc2626'],
  psy: ['#fae8ff', '#c026d3']
});
const UniqueFxImpact = ({
  form = 'light',
  offset = 0,
  tint = null
}) => {
  const parts = UNIQUE_IMPACT_FORMS[form];
  const pal = tint || UNIQUE_IMPACT_PALETTE[form];
  return React.createElement("span", {
    className: "thm-atk__hit uex-impact",
    "aria-hidden": "true",
    "data-impact-form": form,
    "data-impact-tint": tint ? '1' : undefined,
    style: {
      '--spm-c1': pal ? pal[0] : 'var(--c1, #fff)',
      '--spm-c2': pal ? pal[1] : 'var(--c2, #c026d3)'
    }
  }, form === 'light' && React.createElement(React.Fragment, null, React.createElement("i", {
    className: "uex-pillar"
  }), React.createElement("i", {
    className: "uex-crack"
  })), React.createElement("i", {
    className: "uex-flash"
  }), parts && React.createElement(SpecialFinish, {
    parts: parts,
    offset: Math.max(0, offset)
  }));
};
const ThemedAttackMotion = ({
  kind,
  image,
  lunge = false
}) => {
  if (skillFxSpecOf(kind)) return React.createElement(SkillFxMotion, {
    kind: kind,
    image: image,
    lunge: lunge
  });
  const bits = THEMED_ATTACK_BITS[kind] || {};
  const ms = THEMED_ATTACK_MS[kind];
  const px = v => `${v || 0}px`;
  return React.createElement("span", {
    className: `thm-atk thm-atk--${kind}${lunge ? ' thm-atk--lunge uex' : ''}`,
    style: ms ? {
      '--thm-ms': `${ms}ms`
    } : undefined
  }, lunge && React.createElement(UniqueFxExtras, {
    image: image,
    ghost: kind !== 'claw'
  }), kind === 'magic' && React.createElement("span", {
    className: "thm-atk__circle",
    "aria-hidden": "true"
  }, React.createElement("i", null), React.createElement("i", null)), kind === 'claw' && [1, 2].map(n => React.createElement("span", {
    key: n,
    className: `thm-atk__ghost thm-atk__ghost--${n}`,
    "aria-hidden": "true"
  }, image)), React.createElement("span", {
    className: "thm-atk__monster"
  }, image), THEMED_ATTACK_LINE_KINDS.includes(kind) && React.createElement("span", {
    className: "thm-atk__line",
    "aria-hidden": "true"
  }, React.createElement("i", null)), bits.fly && React.createElement("span", {
    className: "thm-atk__flys",
    "aria-hidden": "true"
  }, bits.fly.map((b, i) => React.createElement("i", {
    key: i,
    className: "thm-atk__fly",
    style: {
      '--fx': px(b.x),
      '--fy': px(b.y),
      animationDelay: `${b.d}ms`
    }
  }))), React.createElement("span", {
    className: "thm-atk__hit",
    "aria-hidden": "true"
  }, React.createElement("i", {
    className: "thm-atk__core"
  }), React.createElement("i", {
    className: "thm-atk__ring"
  }), React.createElement(ThemedAttackBits, {
    list: bits.hit
  })), bits.hit2 && React.createElement("span", {
    className: "thm-atk__hit thm-atk__hit--2",
    "aria-hidden": "true"
  }, React.createElement("i", {
    className: "thm-atk__core"
  }), React.createElement("i", {
    className: "thm-atk__ring"
  }), React.createElement(ThemedAttackBits, {
    list: bits.hit2
  })), lunge && React.createElement(UniqueFxImpact, {
    form: "none"
  }));
};
const TACTICS_EX_CUTIN_MS = 1600;
const TACTICS_EX_CUTIN_THEME = Object.freeze({
  coverAll: {
    c1: '#ddd6fe',
    c2: '#7c3aed',
    motif: 'shield'
  },
  allIn: {
    c1: '#fed7aa',
    c2: '#dc2626',
    motif: 'flame'
  },
  statBoost: {
    c1: '#fef08a',
    c2: '#f59e0b',
    motif: 'rise'
  },
  weaponChange: {
    c1: '#cffafe',
    c2: '#0891b2',
    motif: 'blade'
  },
  heal: {
    c1: '#bbf7d0',
    c2: '#10b981',
    motif: 'rise'
  },
  partyGuard: {
    c1: '#bbf7d0',
    c2: '#15803d',
    motif: 'shield'
  },
  comboBurst: {
    c1: '#fbcfe8',
    c2: '#db2777',
    motif: 'rise'
  },
  distMatch: {
    c1: '#fecdd3',
    c2: '#e11d48',
    motif: 'blade'
  },
  dodgeCombo: {
    c1: '#fecaca',
    c2: '#b91c1c',
    motif: 'blade'
  },
  multiBuff: {
    c1: '#fde68a',
    c2: '#b45309',
    motif: 'flame'
  },
  stage: {
    c1: '#fbcfe8',
    c2: '#be185d',
    motif: 'note'
  },
  present: {
    c1: '#fecaca',
    c2: '#16a34a',
    motif: 'petal'
  },
  lifeSpring: {
    c1: '#bae6fd',
    c2: '#0284c7',
    motif: 'drop'
  },
  timeStop: {
    c1: '#e0f2fe',
    c2: '#475569',
    motif: 'ring'
  },
  pandoraBox: {
    c1: '#fae8ff',
    c2: '#7e22ce',
    motif: 'wing'
  },
  thunder: {
    c1: '#fef9c3',
    c2: '#eab308',
    motif: 'spark'
  },
  partyBoost: {
    c1: '#d9f99d',
    c2: '#16a34a',
    motif: 'petal'
  },
  damageBack: {
    c1: '#e9d5ff',
    c2: '#6d28d9',
    motif: 'ring'
  },
  psychoLock: {
    c1: '#fbcfe8',
    c2: '#7c3aed',
    motif: 'ring'
  },
  counter: {
    c1: '#fed7aa',
    c2: '#ea580c',
    motif: 'fist'
  },
  avoidCharge: {
    c1: '#e9d5ff',
    c2: '#6d28d9',
    motif: 'blade'
  },
  trickConfuse: {
    c1: '#fed7aa',
    c2: '#9333ea',
    motif: 'rise'
  },
  kitsunebi: {
    c1: '#93c5fd',
    c2: '#1d4ed8',
    motif: 'rise'
  },
  hoshiai: {
    c1: '#e0f2fe',
    c2: '#6366f1',
    motif: 'rise'
  },
  kogare: {
    c1: '#fbcfe8',
    c2: '#7c3aed',
    motif: 'rise'
  },
  cookieBox: {
    c1: '#fce7f3',
    c2: '#ec4899',
    motif: 'rise'
  },
  nightmareKey: {
    c1: '#f5d0fe',
    c2: '#3b0764',
    motif: 'blade'
  },
  default: {
    c1: '#f5d0fe',
    c2: '#c026d3',
    motif: 'rise'
  }
});
const tacticsExCutinTheme = effect => TACTICS_EX_CUTIN_THEME[effect] || TACTICS_EX_CUTIN_THEME.default;
const battleCutinThemeOf = cutin => cutin && cutin.theme || tacticsExCutinTheme(cutin && cutin.effect);
const TacticsExCutin = ({
  cutin
}) => {
  if (!cutin) return null;
  const t = battleCutinThemeOf(cutin);
  const variant = cutin.variant || 'ex';
  return ReactDOM.createPortal(React.createElement("div", {
    key: cutin.key,
    "data-tactics-ex-cutin": cutin.effect || 'default',
    "data-battle-cutin": variant,
    className: `ex-cutin ex-cutin--${variant}`,
    style: {
      '--ex-c1': t.c1,
      '--ex-c2': t.c2,
      ...(cutin.ms ? {
        '--cut-ms': `${cutin.ms}ms`
      } : {})
    },
    "aria-hidden": "true"
  }, React.createElement("div", {
    className: "ex-cutin__shade"
  }), React.createElement("div", {
    className: "ex-cutin__rays"
  }), React.createElement("div", {
    className: `ex-cutin__motif ex-cutin__motif--${t.motif}`
  }, [0, 1, 2, 3, 4, 5].map(i => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }))), React.createElement("div", {
    className: "ex-cutin__band"
  }, React.createElement("div", {
    className: "ex-cutin__lines"
  }), React.createElement("div", {
    className: "ex-cutin__art"
  }, cutin.icon ? React.createElement("span", {
    className: "ex-cutin__icon"
  }, isImageIconValue(cutin.icon) ? cardIconNode(cutin.icon, variant === 'assist' ? 96 : 120, cutin.cardId) : React.createElement("span", {
    className: "ex-cutin__emoji"
  }, cutin.icon)) : React.createElement(DyedMonsterImage, {
    baseId: cutin.monId,
    src: cutin.imgUrl,
    alt: "",
    masuColors: cutin.colors,
    draggable: false,
    className: "w-full h-full object-contain"
  })), React.createElement("div", {
    className: "ex-cutin__text"
  }, React.createElement("div", {
    className: "ex-cutin__tag"
  }, cutin.tag || 'EX SKILL'), React.createElement("div", {
    className: "ex-cutin__name",
    style: {
      fontSize: `${Math.max(15, Math.min(30, Math.floor(165 / Math.max(1, String(cutin.exName || '').length))))}px`
    }
  }, cutin.exName), React.createElement("div", {
    className: "ex-cutin__sub"
  }, (() => {
    const t = `${cutin.monName}${cutin.styleLabel ? ` ／ ${cutin.styleLabel}` : ''}`;
    return typeof jaWrap === 'function' ? jaWrap(t) : t;
  })()), cutin.note ? React.createElement("div", {
    "data-ex-cutin-note": true,
    className: "ex-cutin__note"
  }, cutin.note) : null)), React.createElement("div", {
    className: "ex-cutin__flash"
  })), document.body);
};
const HAM_COUNTER_FX_MS = Object.freeze({
  cross: 900,
  full: 1900,
  revenge: 2500
});
const HamCounterFx = ({
  fx,
  onSkip
}) => {
  if (!fx) return null;
  const big = fx.tier !== 'cross';
  const rings = fx.tier === 'revenge' ? 6 : fx.tier === 'full' ? 3 : 0;
  return ReactDOM.createPortal(React.createElement("div", {
    key: fx.key,
    "data-ham-counter-fx": fx.tier,
    className: `ham-cfx ham-cfx--${fx.tier}`,
    style: {
      '--cfx-ms': `${fx.ms}ms`
    },
    "aria-hidden": big ? undefined : 'true',
    role: big ? 'button' : undefined,
    "aria-label": big ? `${fx.name}の演出をとばす` : undefined,
    onPointerDown: big ? e => {
      e.preventDefault();
      e.stopPropagation();
      if (onSkip) onSkip();
    } : undefined
  }, big && React.createElement("div", {
    className: "ham-cfx__shade"
  }), big && React.createElement("div", {
    className: "ham-cfx__rays"
  }), [...Array(rings)].map((_, i) => React.createElement("i", {
    key: i,
    className: "ham-cfx__ring",
    style: {
      '--i': i
    }
  })), React.createElement("div", {
    className: "ham-cfx__fist"
  }, "🥊"), big && React.createElement("div", {
    className: "ham-cfx__band"
  }, React.createElement("div", {
    className: "ham-cfx__art"
  }, fx.imgUrl ? React.createElement(DyedMonsterImage, {
    baseId: fx.monId,
    src: fx.imgUrl,
    alt: "",
    masuColors: fx.colors,
    draggable: false,
    className: "w-full h-full object-contain"
  }) : React.createElement("span", {
    className: "ham-cfx__emoji"
  }, "🐹")), React.createElement("div", {
    className: "ham-cfx__text"
  }, React.createElement("div", {
    className: "ham-cfx__tag"
  }, fx.tier === 'revenge' ? 'REVENGE COUNTER' : 'FULL COUNTER'), React.createElement("div", {
    className: "ham-cfx__sub"
  }, fx.monName, " ／ 攻撃を回避"))), big && React.createElement("div", {
    "data-ham-counter-name": true,
    className: "ham-cfx__title"
  }, fx.name), big && React.createElement("div", {
    className: "ham-cfx__mult"
  }, "×", fx.mult), fx.tier === 'revenge' && React.createElement("div", {
    className: "ham-cfx__flash"
  }), big && React.createElement("div", {
    className: "ham-cfx__skip"
  }, "タップでとばす")), document.body);
};
const ExDescText = ({
  text
}) => {
  const lines = String(text || '').split('\n').filter(l => l.trim() !== '');
  if (!lines.length) return null;
  const isBullet = l => /^[・　]/.test(l);
  const lead = isBullet(lines[0]) ? null : lines[0];
  const rest = lead ? lines.slice(1) : lines;
  return React.createElement(React.Fragment, null, lead ? React.createElement("p", {
    className: "ex-desc__lead"
  }, lead) : null, rest.length ? React.createElement("ul", {
    className: "ex-desc__list"
  }, rest.map((l, i) => {
    if (/^　/.test(l)) return React.createElement("li", {
      key: i,
      className: "ex-desc__sub"
    }, l.replace(/^[　\s]+/, ''));
    const body = l.replace(/^・/, '');
    const m = /^([^：]{1,12})：(.*)$/.exec(body);
    return React.createElement("li", {
      key: i,
      className: "ex-desc__item"
    }, m ? React.createElement(React.Fragment, null, React.createElement("b", {
      className: "text-fuchsia-200"
    }, m[1]), "：", m[2]) : body);
  })) : null);
};
const GUARD_BARRIER_TIERS = Object.freeze(['bronze', 'bronze', 'silver', 'silver', 'gold', 'gold', 'crystal', 'crystal', 'rainbow']);
const guardBarrierTierOf = level => GUARD_BARRIER_TIERS[Math.max(0, Math.min(GUARD_BARRIER_TIERS.length - 1, Math.floor(Number(level) || 0)))];
const GuardBarrier = ({
  tier = 'bronze',
  state = 'idle'
}) => React.createElement("span", {
  "data-guard-barrier": state,
  "data-guard-tier": tier,
  className: `guard-barrier guard-barrier--${tier} guard-barrier--${state}`,
  "aria-hidden": "true"
}, React.createElement("svg", {
  className: "guard-barrier__svg",
  viewBox: "0 0 100 100",
  preserveAspectRatio: "none"
}, React.createElement("polygon", {
  className: "guard-barrier__hex",
  points: "25,3 75,3 98,50 75,97 25,97 2,50"
}), React.createElement("polygon", {
  className: "guard-barrier__hex2",
  points: "31,13 69,13 88,50 69,87 31,87 12,50"
})), React.createElement("i", {
  className: "guard-barrier__ring"
}), state === 'block' && [0, 1, 2, 3, 4, 5].map(k => React.createElement("i", {
  key: k,
  className: "guard-barrier__spark",
  style: {
    '--k': k
  }
})), state === 'break' && [0, 1, 2, 3, 4, 5, 6, 7].map(k => React.createElement("i", {
  key: k,
  className: "guard-barrier__shard",
  style: {
    '--k': k
  }
})));
const SPECIAL_MOVE_MON_COLOR = Object.freeze({
  Mocchi: 'mocchi',
  Suezo: 'psy',
  Golem: 'gold',
  Tiger: 'thunder',
  Ham: 'gold',
  Pixie: 'psy',
  Mia: 'pink',
  Pandora: 'thunder',
  Monol: 'dark',
  Oboro: 'sky',
  Plant: 'plant',
  Zan: 'blood',
  Eiki: 'sakura',
  KenshiMocchi: 'cosmic',
  Mitarashi: 'fire',
  Ark: 'holy',
  Iblis: 'dark',
  Snegurochka: 'ice',
  Undine: 'blue',
  Yaobikuni: 'sky',
  Yggdrasil: 'plant',
  MelWhip: 'pink'
});
const specialMoveColorOf = (monId, skillName) => {
  const pick = c => Array.isArray(c) ? c : SKM_COLOR[c] || null;
  const staticKind = typeof SKILL_ATTACK_THEMES !== 'undefined' ? SKILL_ATTACK_THEMES[skillName] : null;
  if (staticKind && SKILL_FX_SPECS[staticKind] && SKILL_FX_SPECS[staticKind].c1) return [SKILL_FX_SPECS[staticKind].c1, SKILL_FX_SPECS[staticKind].c2];
  let hit = null;
  try {
    hit = typeof skillMotionSlotOf === 'function' ? skillMotionSlotOf(monId, skillName, true) : null;
  } catch (e) {
    hit = null;
  }
  const own = hit && hit.spec && hit.spec !== 'sig' ? pick(hit.spec.c) : null;
  return own || pick(SPECIAL_MOVE_MON_COLOR[monId]) || SKM_COLOR.gold;
};
const SPECIAL_FINISH = Object.freeze({
  zan: [{
    t: 'blade',
    a: -38,
    len: 300,
    w: 9,
    d: 260
  }, {
    t: 'blade',
    a: 38,
    len: 300,
    w: 9,
    d: 350
  }, {
    t: 'blade',
    a: 90,
    len: 240,
    w: 6,
    d: 450
  }, {
    t: 'ring',
    d: 450,
    r: 3.4
  }],
  sakura: [{
    t: 'bits',
    n: 16,
    shape: 'petal',
    dist: 130,
    d: 300,
    spin: 1
  }, {
    t: 'bits',
    n: 10,
    shape: 'petal',
    dist: 80,
    d: 380,
    spin: -1
  }, {
    t: 'ring',
    d: 300,
    r: 3
  }],
  kenshi: [{
    t: 'blade',
    a: -40,
    len: 340,
    w: 8,
    d: 240
  }, {
    t: 'blade',
    a: 40,
    len: 340,
    w: 8,
    d: 320
  }, {
    t: 'col',
    w: 34,
    h: 420,
    d: 420,
    sky: true
  }, {
    t: 'ring',
    d: 420,
    r: 3.6
  }],
  mia: [{
    t: 'bits',
    n: 10,
    shape: 'note',
    dist: 150,
    d: 260
  }, {
    t: 'col',
    w: 120,
    h: 420,
    d: 240,
    sky: true,
    soft: true
  }, {
    t: 'ring',
    d: 300,
    r: 3
  }],
  ark: [{
    t: 'blade',
    a: 0,
    len: 320,
    w: 10,
    d: 280
  }, {
    t: 'col',
    w: 26,
    h: 460,
    d: 280,
    sky: true
  }, {
    t: 'bits',
    n: 10,
    shape: 'feather',
    dist: 120,
    d: 340,
    fall: true
  }],
  iblis: [{
    t: 'col',
    w: 40,
    h: 300,
    d: 260,
    flame: true,
    x: -60
  }, {
    t: 'col',
    w: 46,
    h: 360,
    d: 300,
    flame: true
  }, {
    t: 'col',
    w: 40,
    h: 300,
    d: 340,
    flame: true,
    x: 60
  }, {
    t: 'bits',
    n: 10,
    shape: 'spark',
    dist: 110,
    d: 360
  }, {
    t: 'ring',
    d: 300,
    r: 3.2
  }],
  tide: [{
    t: 'wave',
    d: 240
  }, {
    t: 'bits',
    n: 12,
    shape: 'drop',
    dist: 140,
    d: 340
  }, {
    t: 'ring',
    d: 340,
    r: 3.2,
    flat: .45
  }],
  pandora: [{
    t: 'blade',
    a: -62,
    len: 380,
    w: 9,
    d: 240
  }, {
    t: 'blade',
    a: 62,
    len: 380,
    w: 9,
    d: 300
  }, {
    t: 'ring',
    d: 360,
    r: 3.8
  }, {
    t: 'bits',
    n: 12,
    shape: 'spark',
    dist: 120,
    d: 360
  }],
  stomp: [{
    t: 'ring',
    d: 300,
    r: 4.2,
    flat: .38
  }, {
    t: 'bits',
    n: 12,
    shape: 'dust',
    dist: 120,
    d: 300
  }, {
    t: 'bits',
    n: 8,
    shape: 'star',
    dist: 100,
    d: 340
  }],
  beam: [{
    t: 'blade',
    a: 0,
    len: 360,
    w: 8,
    d: 200
  }, {
    t: 'blade',
    a: 90,
    len: 360,
    w: 8,
    d: 200
  }, {
    t: 'blade',
    a: 45,
    len: 240,
    w: 5,
    d: 230
  }, {
    t: 'blade',
    a: -45,
    len: 240,
    w: 5,
    d: 230
  }, {
    t: 'ring',
    d: 200,
    r: 3
  }],
  rocks: [{
    t: 'fall',
    n: 7,
    shape: 'rock',
    d: 200
  }, {
    t: 'ring',
    d: 420,
    r: 3.8,
    flat: .4
  }, {
    t: 'bits',
    n: 10,
    shape: 'dust',
    dist: 110,
    d: 420
  }],
  claw: [{
    t: 'blade',
    a: -58,
    len: 330,
    w: 8,
    d: 240,
    x: -30
  }, {
    t: 'blade',
    a: -58,
    len: 330,
    w: 8,
    d: 300
  }, {
    t: 'blade',
    a: -58,
    len: 330,
    w: 8,
    d: 360,
    x: 30
  }, {
    t: 'ring',
    d: 300,
    r: 3
  }],
  punch: [{
    t: 'bits',
    n: 8,
    shape: 'star',
    dist: 130,
    d: 300
  }, {
    t: 'ring',
    d: 300,
    r: 4
  }, {
    t: 'blade',
    a: 0,
    len: 260,
    w: 7,
    d: 300
  }, {
    t: 'blade',
    a: 90,
    len: 260,
    w: 7,
    d: 300
  }],
  magic: [{
    t: 'ring',
    d: 240,
    r: 2.8,
    flat: .4,
    rune: true
  }, {
    t: 'col',
    w: 70,
    h: 420,
    d: 300,
    soft: true
  }, {
    t: 'bits',
    n: 10,
    shape: 'spark',
    dist: 90,
    d: 360,
    rise: true
  }],
  crush: [{
    t: 'fall',
    n: 1,
    shape: 'slab',
    d: 180
  }, {
    t: 'ring',
    d: 430,
    r: 4.2,
    flat: .4
  }, {
    t: 'bits',
    n: 12,
    shape: 'dust',
    dist: 130,
    d: 430
  }],
  petals: [{
    t: 'bits',
    n: 18,
    shape: 'petal',
    dist: 140,
    d: 260,
    spin: 1
  }, {
    t: 'bits',
    n: 12,
    shape: 'petal',
    dist: 90,
    d: 320,
    spin: -1
  }],
  vine: [{
    t: 'blade',
    a: -20,
    len: 300,
    w: 12,
    d: 220,
    vine: true
  }, {
    t: 'blade',
    a: 200,
    len: 300,
    w: 12,
    d: 260,
    vine: true
  }, {
    t: 'blade',
    a: 75,
    len: 300,
    w: 12,
    d: 300,
    vine: true
  }, {
    t: 'bits',
    n: 10,
    shape: 'leaf',
    dist: 120,
    d: 380
  }],
  fire: [{
    t: 'col',
    w: 70,
    h: 440,
    d: 240,
    flame: true
  }, {
    t: 'bits',
    n: 12,
    shape: 'flame',
    dist: 110,
    d: 300,
    rise: true
  }, {
    t: 'ring',
    d: 260,
    r: 3.2,
    flat: .45
  }],
  ygStarBomb: [{
    t: 'bits',
    n: 14,
    shape: 'star',
    dist: 140,
    d: 300
  }, {
    t: 'blade',
    a: 0,
    len: 300,
    w: 8,
    d: 300
  }, {
    t: 'blade',
    a: 90,
    len: 300,
    w: 8,
    d: 300
  }, {
    t: 'ring',
    d: 300,
    r: 4
  }],
  ygWonderBlaze: [{
    t: 'col',
    w: 56,
    h: 380,
    d: 260,
    flame: true,
    x: -52
  }, {
    t: 'col',
    w: 66,
    h: 440,
    d: 240,
    flame: true
  }, {
    t: 'col',
    w: 56,
    h: 380,
    d: 280,
    flame: true,
    x: 52
  }, {
    t: 'bits',
    n: 12,
    shape: 'flame',
    dist: 110,
    d: 320,
    rise: true
  }],
  ygManyWing: [{
    t: 'bits',
    n: 18,
    shape: 'leaf',
    dist: 140,
    d: 280,
    spin: 1
  }, {
    t: 'bits',
    n: 10,
    shape: 'leaf',
    dist: 80,
    d: 340,
    spin: -1
  }, {
    t: 'ring',
    d: 300,
    r: 3.2
  }],
  ygRiceShower: [{
    t: 'bits',
    n: 14,
    shape: 'spark',
    dist: 110,
    d: 260,
    fall: true
  }, {
    t: 'col',
    w: 130,
    h: 420,
    d: 240,
    sky: true,
    soft: true
  }, {
    t: 'ring',
    d: 320,
    r: 3
  }],
  ygMeteor: [{
    t: 'fall',
    n: 5,
    shape: 'rock',
    d: 200
  }, {
    t: 'ring',
    d: 420,
    r: 4,
    flat: .4
  }, {
    t: 'bits',
    n: 12,
    shape: 'flame',
    dist: 120,
    d: 420
  }, {
    t: 'bits',
    n: 8,
    shape: 'dust',
    dist: 110,
    d: 430
  }],
  ygPapillon: [{
    t: 'bits',
    n: 18,
    shape: 'petal',
    dist: 140,
    d: 260,
    spin: 1
  }, {
    t: 'bits',
    n: 12,
    shape: 'petal',
    dist: 90,
    d: 320,
    spin: -1
  }, {
    t: 'ring',
    d: 280,
    r: 3.4
  }],
  ygHeavyRain: [{
    t: 'wave',
    d: 240
  }, {
    t: 'bits',
    n: 16,
    shape: 'drop',
    dist: 130,
    d: 260,
    fall: true
  }, {
    t: 'ring',
    d: 340,
    r: 3.6,
    flat: .45
  }],
  ygEternalArc: [{
    t: 'blade',
    a: -28,
    len: 400,
    w: 9,
    d: 240
  }, {
    t: 'blade',
    a: 28,
    len: 400,
    w: 9,
    d: 320
  }, {
    t: 'ring',
    d: 360,
    r: 4,
    flat: .5
  }, {
    t: 'bits',
    n: 10,
    shape: 'spark',
    dist: 120,
    d: 360
  }],
  ygAurora: [{
    t: 'col',
    w: 110,
    h: 440,
    d: 240,
    sky: true,
    soft: true
  }, {
    t: 'col',
    w: 60,
    h: 380,
    d: 300,
    sky: true,
    x: -70
  }, {
    t: 'col',
    w: 60,
    h: 380,
    d: 340,
    sky: true,
    x: 70
  }, {
    t: 'bits',
    n: 10,
    shape: 'spark',
    dist: 90,
    d: 380,
    rise: true
  }],
  ygCosmo: [{
    t: 'ring',
    d: 240,
    r: 3.4,
    flat: .45,
    rune: true
  }, {
    t: 'bits',
    n: 14,
    shape: 'star',
    dist: 140,
    d: 300
  }, {
    t: 'bits',
    n: 8,
    shape: 'star',
    dist: 80,
    d: 380
  }]
});
const specialFinishKindOf = (ownerId, skillName, anim) => {
  if (!anim || anim.charge === true) return null;
  if (anim.zanCombo) return anim.sakura ? 'sakura' : 'zan';
  if (anim.twinBlade || anim.motion === 'kenshiTwinBlade') return 'kenshi';
  switch (anim.motion) {
    case 'miaSongNotes':
      return 'mia';
    case 'arkHolyRain':
      return ownerId === 'Iblis' ? 'iblis' : 'ark';
    case 'waterBurst':
      return 'tide';
    case 'pandoraDualThunder':
      return 'pandora';
    default:
      break;
  }
  let own = null;
  try {
    own = typeof skillAttackThemeOf === 'function' ? skillAttackThemeOf(ownerId, skillName, true) : null;
  } catch (e) {
    own = null;
  }
  if (own) return SPECIAL_FINISH[own] ? own : null;
  const k = typeof DEFAULT_ATTACK_THEMES !== 'undefined' ? DEFAULT_ATTACK_THEMES[ownerId] : null;
  return k && SPECIAL_FINISH[k] ? k : null;
};
const SpecialFinish = ({
  kind,
  parts: partsProp = null,
  offset = 0
}) => {
  const parts = partsProp || SPECIAL_FINISH[kind];
  if (!parts) return null;
  return React.createElement("div", {
    "data-special-finish": kind,
    className: "spm__finish",
    "aria-hidden": "true"
  }, parts.map((p, pi) => {
    const base = {
      '--d': `${(p.d || 0) + offset}ms`,
      '--x': `${p.x || 0}px`
    };
    if (p.t === 'blade') return React.createElement("i", {
      key: pi,
      className: `fin-blade${p.vine ? ' fin-blade--vine' : ''}`,
      style: {
        ...base,
        '--a': `${p.a || 0}deg`,
        '--len': `${p.len || 260}px`,
        '--w': `${p.w || 8}px`
      }
    });
    if (p.t === 'ring') return React.createElement("i", {
      key: pi,
      className: `fin-ring${p.flat ? ' fin-ring--flat' : ''}${p.rune ? ' fin-ring--rune' : ''}${p.void ? ' fin-ring--void' : ''}`,
      style: {
        ...base,
        '--r': p.r || 3,
        '--flat': p.flat || 1
      }
    });
    if (p.t === 'col') return React.createElement("i", {
      key: pi,
      className: `fin-col${p.flame ? ' fin-col--flame' : ''}${p.sky ? ' fin-col--sky' : ''}${p.soft ? ' fin-col--soft' : ''}${p.water ? ' fin-col--water' : ''}`,
      style: {
        ...base,
        '--w': `${p.w || 40}px`,
        '--h': `${p.h || 360}px`
      }
    });
    if (p.t === 'wave') return React.createElement("i", {
      key: pi,
      className: "fin-wave",
      style: base
    });
    if (p.t === 'spike') return React.createElement("i", {
      key: pi,
      className: `fin-spike${p.thorn ? ' fin-spike--thorn' : ''}`,
      style: {
        ...base,
        '--w': `${p.w || 30}px`,
        '--h': `${p.h || 160}px`
      }
    });
    if (p.t === 'bolt') return React.createElement("i", {
      key: pi,
      className: "fin-bolt",
      style: {
        ...base,
        '--w': `${p.w || 40}px`,
        '--h': `${p.h || 360}px`
      }
    });
    if (p.t === 'fall') return React.createElement(React.Fragment, {
      key: pi
    }, Array.from({
      length: p.n || 4
    }, (_, i) => React.createElement("i", {
      key: i,
      className: `fin-fall fin-shape--${p.shape || 'rock'}`,
      style: {
        ...base,
        '--d': `${(p.d || 0) + offset + i * 36}ms`,
        '--x': `${(i % 4 - 1.5) * 34}px`,
        '--s': 1 + i % 3 * .25
      }
    })));
    return React.createElement(React.Fragment, {
      key: pi
    }, Array.from({
      length: p.n || 8
    }, (_, i) => {
      const ang = 360 / (p.n || 8) * i + (pi % 2 ? 11 : 0);
      return React.createElement("i", {
        key: i,
        className: `fin-bit fin-shape--${p.shape || 'spark'}${p.rise ? ' fin-bit--rise' : ''}${p.fall ? ' fin-bit--fall' : ''}${p.in ? ' fin-bit--in' : ''}`,
        style: {
          '--d': `${(p.d || 0) + offset + i * 14}ms`,
          '--a': `${ang}deg`,
          '--dist': `${p.dist || 110}px`,
          '--spin': p.spin || 0,
          '--i': i
        }
      });
    }));
  }));
};
const specialMoveFormOf = (monId, skillName) => {
  const staticKind = typeof SKILL_ATTACK_THEMES !== 'undefined' ? SKILL_ATTACK_THEMES[skillName] : null;
  if (staticKind && YG_UNIQUE_FORM[staticKind]) return YG_UNIQUE_FORM[staticKind];
  let hit = null;
  try {
    hit = typeof skillMotionSlotOf === 'function' ? skillMotionSlotOf(monId, skillName, true) : null;
  } catch (e) {
    hit = null;
  }
  if (hit && hit.spec && hit.spec !== 'sig') return SKM_FORM_OVERRIDE[`${hit.monId}-u${hit.index}`] || hit.spec.form || skmFormOf(hit.spec.c);
  return skmFormOf(SPECIAL_MOVE_MON_COLOR[monId]);
};
const SpecialMoveFx = ({
  slotSkill,
  attackAnim,
  mon = null,
  ownerId = null,
  compact = false
}) => {
  const [pos, setPos] = React.useState(null);
  const slotIndex = slotSkill ? slotSkill.slotIndex : null;
  React.useLayoutEffect(() => {
    if (compact || typeof document === 'undefined' || slotIndex == null) {
      setPos(null);
      return;
    }
    const slotEl = document.querySelector(`[data-slot-index="${slotIndex}"]`);
    const enemyEl = document.querySelector('[data-attack-target]');
    const mid = el => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: r.left + r.width / 2,
        y: r.top + r.height / 2
      };
    };
    setPos({
      from: mid(slotEl),
      to: mid(enemyEl)
    });
  }, [slotIndex, compact]);
  if (!slotSkill || slotSkill.type !== 'unique') return null;
  const lookupName = slotSkill.sig ? null : slotSkill.name;
  const [c1, c2] = specialMoveColorOf(ownerId || mon && mon.id, lookupName);
  const form = specialMoveFormOf(ownerId || mon && mon.id, lookupName);
  const phase = attackAnim && attackAnim.charge === true ? 'charge' : 'release';
  const name = String(slotSkill.name || '');
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const from = pos && pos.from || {
    x: vw / 2,
    y: vh * 0.72
  };
  const to = pos && pos.to || {
    x: vw / 2,
    y: vh * 0.3
  };
  const enemyBarEl = !compact && typeof document !== 'undefined' ? document.querySelector('[data-enemy-bar]') : null;
  const bandTop = enemyBarEl ? enemyBarEl.getBoundingClientRect().bottom + 10 : vh * 0.14;
  const style = compact ? {
    '--spm-c1': c1,
    '--spm-c2': c2,
    '--spm-fx': '50%',
    '--spm-fy': '72%',
    '--spm-tx': '50%',
    '--spm-ty': '24%'
  } : {
    '--spm-c1': c1,
    '--spm-c2': c2,
    '--spm-fx': `${Math.round(from.x)}px`,
    '--spm-fy': `${Math.round(from.y)}px`,
    '--spm-tx': `${Math.round(to.x)}px`,
    '--spm-ty': `${Math.round(to.y)}px`,
    '--spm-by': `${Math.round(bandTop)}px`
  };
  const body = React.createElement("div", {
    "data-special-move-fx": phase,
    "data-special-form": form,
    className: `spm spm--${phase} spm--form-${form}${compact ? ' spm--compact' : ''}`,
    style: style,
    "aria-hidden": "true"
  }, React.createElement("div", {
    className: "spm__shade"
  }), phase === 'charge' && React.createElement("div", {
    className: "spm__gather"
  }, [0, 1, 2].map(i => React.createElement("i", {
    key: `r${i}`,
    className: "spm__ring",
    style: {
      '--i': i
    }
  })), Array.from({
    length: 12
  }, (_, i) => React.createElement("i", {
    key: `p${i}`,
    className: "spm__spark",
    style: {
      '--a': `${i * 30}deg`,
      '--i': i % 4
    }
  }))), React.createElement("div", {
    className: "spm__band"
  }, mon && mon.imgUrl && React.createElement("span", {
    className: "spm__face"
  }, React.createElement(DyedMonsterImage, {
    baseId: mon.id,
    src: mon.imgUrl,
    alt: "",
    masuColors: mon.colors,
    draggable: false,
    className: "w-full h-full object-contain"
  })), React.createElement("span", {
    className: "spm__text"
  }, React.createElement("span", {
    className: "spm__tag"
  }, "必殺技"), React.createElement("span", {
    className: "spm__name",
    style: {
      fontSize: `${Math.max(14, Math.min(26, Math.floor(200 / Math.max(1, name.length))))}px`
    }
  }, name))), phase === 'release' && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "spm__flash"
  }), React.createElement("div", {
    className: "spm__shock"
  }, React.createElement("i", null), React.createElement("i", null), React.createElement("b", null)), React.createElement(SpecialFinish, {
    kind: specialFinishKindOf(ownerId || mon && mon.id, lookupName, attackAnim)
  })));
  return compact ? body : ReactDOM.createPortal(body, document.body);
};
const AttackTargetFx = ({
  anim,
  attackerId
}) => {
  if (!anim || anim.charge === true || anim.twinBlade) return null;
  if (themedAttackKindOf(anim, attackerId)) return null;
  if (anim.zanCombo) {
    const kind = anim.sakura ? 'eiki' : 'zan';
    return React.createElement("span", {
      className: `atk-target-fx atk-target-fx--${kind}`,
      "aria-hidden": "true"
    }, ATTACK_TARGET_SLASHES[kind].map((slash, index) => React.createElement("i", {
      key: index,
      className: "atk-target-fx__slash",
      style: {
        '--atk-slash-angle': slash.angle,
        animationDelay: slash.delay
      }
    })), React.createElement("i", {
      className: "atk-target-fx__bloom"
    }));
  }
  if (ATTACK_TARGET_OWN_IMPACT.includes(anim.motion)) return null;
  return React.createElement("span", {
    className: `atk-target-fx atk-target-fx--hit${anim.charge === false ? ' atk-target-fx--special' : ''}`,
    "aria-hidden": "true"
  }, React.createElement("i", {
    className: "atk-target-fx__core"
  }), React.createElement("i", {
    className: "atk-target-fx__ring"
  }), [0, 45, 90, 135, 180, 225, 270, 315].map(deg => React.createElement("i", {
    key: deg,
    className: "atk-target-fx__ray",
    style: {
      '--atk-ray-angle': `${deg}deg`
    }
  })));
};
const MONSTER_IDLE_RIGS = Object.freeze({
  Mocchi: {
    body: 'jelly',
    bodyMask: null,
    parts: []
  },
  Suezo: {
    body: 'hop',
    bodyMask: null,
    parts: []
  },
  Golem: {
    body: 'heavy',
    bodyMask: IDLE_GOLEM_BODY_MASK,
    parts: [{
      mask: IDLE_GOLEM_ARM_L_MASK,
      origin: '22% 43%',
      anim: 'swing',
      amp: -4,
      dur: 3000,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_GOLEM_ARM_R_MASK,
      origin: '77% 43%',
      anim: 'swing',
      amp: 4,
      dur: 3000,
      delay: 1500,
      layer: 'back'
    }]
  },
  Tiger: {
    body: 'breathe',
    bodyMask: IDLE_TIGER_BODY_MASK,
    parts: [{
      mask: IDLE_TIGER_TAIL_MASK,
      origin: '67.8% 53%',
      anim: 'wag',
      amp: 7,
      dur: 1100,
      delay: 0,
      layer: 'back'
    }]
  },
  Ham: {
    body: 'breathe',
    bodyMask: IDLE_HAM_BODY_MASK,
    parts: [{
      mask: IDLE_HAM_EAR_L_MASK,
      origin: '40% 32.5%',
      anim: 'twitch',
      amp: -9,
      dur: 3200,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_HAM_EAR_R_MASK,
      origin: '59.5% 33%',
      anim: 'twitch',
      amp: 9,
      dur: 3200,
      delay: 1300,
      layer: 'back'
    }]
  },
  Pixie: {
    body: 'hover',
    bodyMask: IDLE_PIXIE_BODY_MASK,
    parts: [{
      mask: IDLE_PIXIE_WING_L_MASK,
      origin: '41.8% 41.5%',
      anim: 'flapL',
      amp: 12,
      dur: 900,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_PIXIE_WING_R_MASK,
      origin: '58.2% 42.3%',
      anim: 'flapR',
      amp: 12,
      dur: 900,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_PIXIE_TAIL_MASK,
      origin: '57.8% 67.5%',
      anim: 'wag',
      amp: 7,
      dur: 1600,
      delay: 0,
      layer: 'back'
    }]
  },
  Mia: {
    body: 'hover',
    bodyMask: IDLE_MIA_BODY_MASK,
    parts: [{
      mask: IDLE_MIA_WING_L_MASK,
      origin: '44.3% 38.1%',
      anim: 'flapL',
      amp: 16,
      dur: 1300,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_MIA_WING_R_MASK,
      origin: '55.7% 38.1%',
      anim: 'flapR',
      amp: 16,
      dur: 1300,
      delay: 0,
      layer: 'back'
    }]
  },
  Pandora: {
    body: 'hover',
    bodyMask: IDLE_PANDORA_BODY_MASK,
    parts: [{
      mask: IDLE_PANDORA_WING_L_MASK,
      origin: '39% 34%',
      anim: 'flapL',
      amp: 12,
      dur: 1200,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_PANDORA_WING_R_MASK,
      origin: '61.7% 36%',
      anim: 'flapR',
      amp: 12,
      dur: 1200,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_PANDORA_TAIL_L_MASK,
      origin: '40.1% 61.2%',
      anim: 'swing',
      amp: 7,
      dur: 2000,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_PANDORA_TAIL_R_MASK,
      origin: '61.7% 63%',
      anim: 'swing',
      amp: -7,
      dur: 2200,
      delay: 400,
      layer: 'back'
    }]
  },
  Monol: {
    body: 'drift',
    bodyMask: null,
    parts: []
  },
  Oboro: {
    body: 'sway',
    bodyMask: IDLE_OBORO_BODY_MASK,
    parts: [{
      mask: IDLE_OBORO_FLOWER_T_MASK,
      origin: '49.5% 54.5%',
      anim: 'swing',
      amp: 5,
      dur: 2600,
      delay: 0,
      layer: 'front'
    }, {
      mask: IDLE_OBORO_FLOWER_L_MASK,
      origin: '41% 57%',
      anim: 'swing',
      amp: -6,
      dur: 2300,
      delay: 500,
      layer: 'front'
    }, {
      mask: IDLE_OBORO_FLOWER_R_MASK,
      origin: '59% 57%',
      anim: 'swing',
      amp: 6,
      dur: 2500,
      delay: 900,
      layer: 'front'
    }]
  },
  Plant: {
    body: 'sway',
    bodyMask: IDLE_PLANT_BODY_MASK,
    parts: [{
      mask: IDLE_PLANT_FLOWER_T_MASK,
      origin: '49.5% 55.5%',
      anim: 'swing',
      amp: 5,
      dur: 2600,
      delay: 0,
      layer: 'front'
    }, {
      mask: IDLE_PLANT_FLOWER_L_MASK,
      origin: '44% 57.5%',
      anim: 'swing',
      amp: -6,
      dur: 2300,
      delay: 500,
      layer: 'front'
    }, {
      mask: IDLE_PLANT_FLOWER_R_MASK,
      origin: '56% 57.5%',
      anim: 'swing',
      amp: 6,
      dur: 2500,
      delay: 900,
      layer: 'front'
    }]
  },
  Zan: {
    body: 'hover',
    bodyMask: IDLE_ZAN_BODY_MASK,
    parts: [{
      mask: IDLE_ZAN_BLADE_L_MASK,
      origin: '30% 29.5%',
      anim: 'swing',
      amp: -5,
      dur: 1800,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_ZAN_BLADE_R_MASK,
      origin: '70% 29.5%',
      anim: 'swing',
      amp: 5,
      dur: 1800,
      delay: 0,
      layer: 'back'
    }]
  },
  Mitarashi: {
    body: 'breathe',
    bodyMask: IDLE_MITARASHI_BODY_MASK,
    parts: [{
      mask: IDLE_MITARASHI_WING_L_MASK,
      origin: '28% 41.5%',
      anim: 'flapL',
      amp: 9,
      dur: 1400,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_MITARASHI_WING_R_MASK,
      origin: '72% 41.5%',
      anim: 'flapR',
      amp: 9,
      dur: 1400,
      delay: 0,
      layer: 'back'
    }]
  },
  Ark: {
    body: 'glide',
    bodyMask: IDLE_ARK_BODY_MASK,
    parts: [{
      mask: IDLE_ARK_CROWN_MASK,
      origin: '50% 24%',
      anim: 'bob',
      amp: -2.2,
      dur: 1800,
      delay: 0,
      layer: 'front'
    }, {
      mask: IDLE_ARK_HALO_MASK,
      origin: '50% 30%',
      anim: 'bob',
      amp: -1.4,
      dur: 1800,
      delay: 300,
      layer: 'front'
    }]
  },
  Iblis: {
    body: 'hover',
    bodyMask: IDLE_IBLIS_BODY_MASK,
    parts: [{
      mask: IDLE_IBLIS_WING_L_MASK,
      origin: '24% 56%',
      anim: 'flapL',
      amp: 6,
      dur: 1400,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_IBLIS_WING_R_MASK,
      origin: '74% 57%',
      anim: 'flapR',
      amp: 6,
      dur: 1400,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_IBLIS_ORB_MASK,
      origin: '48% 8%',
      anim: 'bob',
      amp: -3,
      dur: 1900,
      delay: 0,
      layer: 'front'
    }]
  },
  Snegurochka: {
    body: 'swim',
    bodyMask: IDLE_SNEGUROCHKA_BODY_MASK,
    parts: [{
      mask: IDLE_SNEGUROCHKA_FIN_MASK,
      origin: '58.5% 80%',
      anim: 'swing',
      amp: 3,
      dur: 1500,
      delay: 0,
      layer: 'front'
    }]
  },
  Undine: {
    body: 'swim',
    bodyMask: IDLE_UNDINE_BODY_MASK,
    parts: [{
      mask: IDLE_UNDINE_FIN_MASK,
      origin: '58% 80%',
      anim: 'swing',
      amp: 3,
      dur: 1500,
      delay: 0,
      layer: 'front'
    }]
  },
  Yaobikuni: {
    body: 'swim',
    bodyMask: IDLE_YAOBIKUNI_BODY_MASK,
    parts: [{
      mask: IDLE_YAOBIKUNI_FIN_MASK,
      origin: '60.7% 82%',
      anim: 'swing',
      amp: 3,
      dur: 1500,
      delay: 0,
      layer: 'front'
    }]
  },
  Eiki: {
    body: 'glide',
    bodyMask: null,
    parts: []
  },
  Floriel: {
    body: 'glide',
    bodyMask: null,
    parts: []
  },
  KenshiMocchi: {
    body: 'jelly',
    bodyMask: IDLE_KENSHI_MOCCHI_BODY_MASK,
    parts: [{
      mask: IDLE_KENSHI_MOCCHI_SWORD_L_MASK,
      origin: '29.5% 26%',
      anim: 'swing',
      amp: -4,
      dur: 2400,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_KENSHI_MOCCHI_SWORD_R_MASK,
      origin: '70.5% 26%',
      anim: 'swing',
      amp: 4,
      dur: 2400,
      delay: 1200,
      layer: 'back'
    }]
  },
  Yggdrasil: {
    body: 'breathe',
    bodyMask: IDLE_YGGDRASIL_BODY_MASK,
    parts: [{
      mask: IDLE_YGGDRASIL_LEAF_TOP_MASK,
      origin: '35.9% 7.3%',
      anim: 'swingIn',
      amp: 3,
      dur: 3200,
      delay: 0,
      layer: 'front'
    }, {
      mask: IDLE_YGGDRASIL_LEAF_SIDE_MASK,
      origin: '27.8% 15.8%',
      anim: 'swing',
      amp: -7,
      dur: 2600,
      delay: 700,
      layer: 'front'
    }]
  },
  MelWhip: {
    body: 'sway',
    bodyMask: IDLE_MEL_WHIP_BODY_MASK,
    parts: [{
      mask: IDLE_MEL_WHIP_UMBRELLA_MASK,
      origin: '41.2% 40.5%',
      anim: 'swing',
      amp: 2,
      dur: 3000,
      delay: 0,
      layer: 'back'
    }]
  },
  Ghost: {
    body: 'hover',
    bodyMask: IDLE_GHOST_BODY_MASK,
    parts: [{
      mask: IDLE_GHOST_TAIL_MASK,
      origin: '63.8% 86%',
      anim: 'wag',
      amp: 6,
      dur: 1700,
      delay: 0,
      layer: 'back'
    }]
  },
  Spooky: {
    body: 'hover',
    bodyMask: IDLE_SPOOKY_BODY_MASK,
    parts: [{
      mask: IDLE_SPOOKY_TAIL_MASK,
      origin: '58% 86%',
      anim: 'wag',
      amp: 5,
      dur: 1900,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_SPOOKY_HAT_TIP_MASK,
      origin: '66% 12%',
      anim: 'swing',
      amp: -6,
      dur: 2600,
      delay: 500,
      layer: 'front'
    }]
  },
  Melody: {
    body: 'breathe',
    bodyMask: IDLE_MELODY_BODY_MASK,
    parts: [{
      mask: IDLE_MELODY_TAIL_MASK,
      origin: '81.8% 79.5%',
      anim: 'wag',
      amp: 8,
      dur: 1800,
      delay: 0,
      layer: 'back'
    }]
  },
  Kuromy: {
    body: 'breathe',
    bodyMask: IDLE_KUROMY_BODY_MASK,
    parts: [{
      mask: IDLE_KUROMY_TAIL_MASK,
      origin: '65.9% 53.4%',
      anim: 'wag',
      amp: 7,
      dur: 1700,
      delay: 0,
      layer: 'back'
    }]
  },
  Illumine: {
    body: 'hover',
    bodyMask: IDLE_ILLUMINE_BODY_MASK,
    parts: [{
      mask: IDLE_ILLUMINE_HAIR_L_MASK,
      origin: '17.1% 75%',
      anim: 'swing',
      amp: 5,
      dur: 2800,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_ILLUMINE_HAIR_R_MASK,
      origin: '82.9% 75%',
      anim: 'swing',
      amp: -5,
      dur: 2800,
      delay: 600,
      layer: 'back'
    }]
  },
  Dreamy: {
    body: 'breathe',
    bodyMask: IDLE_DREAMY_BODY_MASK,
    parts: [{
      mask: IDLE_DREAMY_BEADS_L_MASK,
      origin: '20% 35%',
      anim: 'swing',
      amp: 2.5,
      dur: 2400,
      delay: 0,
      layer: 'back'
    }, {
      mask: IDLE_DREAMY_BEADS_R_MASK,
      origin: '79.3% 34%',
      anim: 'swing',
      amp: -2.5,
      dur: 2400,
      delay: 500,
      layer: 'back'
    }]
  },
  Dino: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  Gali: {
    body: 'sway',
    bodyMask: null,
    parts: []
  },
  Naga: {
    body: 'sway',
    bodyMask: null,
    parts: []
  },
  Dragon: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  Henger: {
    body: 'heavy',
    bodyMask: null,
    parts: []
  },
  Durahan: {
    body: 'heavy',
    bodyMask: null,
    parts: []
  },
  Arrowhead: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  Zilla: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  Phoenix: {
    body: 'glide',
    bodyMask: null,
    parts: []
  },
  Joker: {
    body: 'sway',
    bodyMask: null,
    parts: []
  },
  Jell: {
    body: 'jelly',
    bodyMask: null,
    parts: []
  },
  Mew: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  Metalner: {
    body: 'drift',
    bodyMask: null,
    parts: []
  },
  Worm: {
    body: 'jelly',
    bodyMask: null,
    parts: []
  },
  Centaur: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  Colorpandora: {
    body: 'hop',
    bodyMask: null,
    parts: []
  },
  HamLiger: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  Melonbo: {
    body: 'hop',
    bodyMask: null,
    parts: []
  },
  LavenderKeel: {
    body: 'drift',
    bodyMask: null,
    parts: []
  },
  VirgiaHapi: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  Angel: {
    body: 'drift',
    bodyMask: null,
    parts: []
  },
  HitotsumeOuji: {
    body: 'sway',
    bodyMask: null,
    parts: []
  },
  Tsunomaru: {
    body: 'hop',
    bodyMask: null,
    parts: []
  },
  Bazula: {
    body: 'sway',
    bodyMask: null,
    parts: []
  },
  NachtFalter: {
    body: 'drift',
    bodyMask: null,
    parts: []
  },
  Katchusaur: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  YoroiMocchi: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  ParPurin: {
    body: 'jelly',
    bodyMask: null,
    parts: []
  },
  DarkHenger: {
    body: 'drift',
    bodyMask: null,
    parts: []
  },
  MamaNyaa: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  Hinekuresou: {
    body: 'sway',
    bodyMask: null,
    parts: []
  },
  Corone: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  Jihad: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  Gentle: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  Vesuvios: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  MooHybrid: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  Baron: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  Aquarius: {
    body: 'sway',
    bodyMask: null,
    parts: []
  },
  Plumler: {
    body: 'hop',
    bodyMask: null,
    parts: []
  },
  StrikeReaper: {
    body: 'sway',
    bodyMask: null,
    parts: []
  },
  DarkHam: {
    body: 'hop',
    bodyMask: null,
    parts: []
  },
  HellFat: {
    body: 'jelly',
    bodyMask: null,
    parts: []
  },
  UrokoGel: {
    body: 'jelly',
    bodyMask: null,
    parts: []
  },
  WakakusaKenzai: {
    body: 'sway',
    bodyMask: null,
    parts: []
  },
  Garant: {
    body: 'heavy',
    bodyMask: null,
    parts: []
  },
  MimiNyaa: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  BenihimeSou: {
    body: 'sway',
    bodyMask: null,
    parts: []
  },
  MurasakiChu: {
    body: 'jelly',
    bodyMask: null,
    parts: []
  },
  ArmorDragon: {
    body: 'heavy',
    bodyMask: null,
    parts: []
  },
  Kermadix: {
    body: 'heavy',
    bodyMask: null,
    parts: []
  },
  Gigalon: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  BlueMountainHybrid: {
    body: 'heavy',
    bodyMask: null,
    parts: []
  },
  MagnaBeetle: {
    body: 'heavy',
    bodyMask: null,
    parts: []
  },
  GinGiLiger: {
    body: 'breathe',
    bodyMask: null,
    parts: []
  },
  Ankylox: {
    body: 'heavy',
    bodyMask: null,
    parts: []
  },
  Soborobent: {
    body: 'drift',
    bodyMask: null,
    parts: []
  },
  Kyubi: {
    body: 'sway',
    bodyMask: null,
    parts: []
  },
  Orihime: {
    body: 'drift',
    bodyMask: null,
    parts: []
  }
});
const MONSTER_IDLE_MASK_STYLE = url => ({
  WebkitMaskImage: `url(${url})`,
  maskImage: `url(${url})`,
  WebkitMaskSize: 'contain',
  maskSize: 'contain',
  WebkitMaskPosition: 'center',
  maskPosition: 'center',
  WebkitMaskRepeat: 'no-repeat',
  maskRepeat: 'no-repeat'
});
const MonsterIdleArt = ({
  baseId,
  image,
  fill = false,
  own = false
}) => {
  const rig = monsterIdleRigOf(baseId);
  const fillClass = fill ? ' mon-idle--fill' : '';
  const ownAttr = own ? 'true' : undefined;
  if (!rig || !image) return image || null;
  if (!rig.parts.length) {
    return React.createElement("span", {
      className: `mon-idle mon-idle--${rig.body}${fillClass}`,
      "data-monster-idle": baseId,
      "data-idle-own": ownAttr
    }, image);
  }
  const className = String(image.props.className || '').split(/\s+/).filter(c => c && !/^drop-shadow/.test(c)).join(' ');
  const layer = (url, extra) => React.cloneElement(image, {
    alt: extra ? '' : image.props.alt,
    className,
    style: {
      ...(image.props.style || {}),
      ...MONSTER_IDLE_MASK_STYLE(url),
      ...(extra || {})
    }
  });
  const artScale = typeof monsterArtScaleOf === 'function' ? monsterArtScaleOf(baseId, image.props.src, image.props.className, monsterArtFitStyle(baseId, image.props.style)) : null;
  const originOf = origin => {
    if (!artScale) return origin;
    const m = /^\s*(-?[\d.]+)%\s+(-?[\d.]+)%\s*$/.exec(String(origin || ''));
    if (!m) return origin;
    const x = 50 + artScale.scale * (Number(m[1]) - 50) + (artScale.tx || 0) * 100,
      y = 50 + artScale.scale * (Number(m[2]) - 50) + artScale.ty * 100;
    return `${x.toFixed(2)}% ${y.toFixed(2)}%`;
  };
  const partNode = (part, index) => React.createElement("span", {
    key: index,
    className: `mon-idle__part mon-idle__part--${part.anim} mon-idle__part--${part.layer}`,
    "aria-hidden": "true",
    style: {
      transformOrigin: originOf(part.origin),
      animationDuration: `${part.dur}ms`,
      animationDelay: `${part.delay}ms`,
      '--idle-amp': `${part.amp}deg`,
      '--idle-bob': `${part.amp}%`
    }
  }, layer(part.mask, {
    display: 'block'
  }));
  return React.createElement("span", {
    className: `mon-idle mon-idle--${rig.body} mon-idle--rig${fillClass}`,
    "data-monster-idle": baseId,
    "data-idle-own": ownAttr
  }, rig.parts.filter(p => p.layer === 'back').map(partNode), React.createElement("span", {
    className: "mon-idle__body"
  }, layer(rig.bodyMask, null)), rig.parts.filter(p => p.layer !== 'back').map(partNode));
};
const monsterIdleRigOf = monsterId => monsterId && Object.prototype.hasOwnProperty.call(MONSTER_IDLE_RIGS, monsterId) ? MONSTER_IDLE_RIGS[monsterId] : null;
const withMonsterIdleArt = (monsterId, image, {
  enabled = true,
  fill = false,
  own = false
} = {}) => enabled && monsterIdleRigOf(monsterId) ? React.createElement(MonsterIdleArt, {
  baseId: monsterId,
  image: image,
  fill: fill,
  own: own
}) : image;
const MONSTER_IDLE_OFF_MOTIONS = Object.freeze(['pandoraDualThunder']);
const monsterIdleAllowedDuring = anim => !anim || !MONSTER_IDLE_OFF_MOTIONS.includes(anim.motion);
const EIKI_SAKURA_PETALS = Object.freeze([{
  left: '2%',
  top: '66%',
  delay: '0ms',
  flowX: '68px',
  flowY: '-38px',
  burstX: '86px',
  burstY: '-54px',
  trailX: '112px',
  trailY: '-68px',
  spin: '310deg',
  size: '7px'
}, {
  left: '8%',
  top: '54%',
  delay: '18ms',
  flowX: '62px',
  flowY: '-24px',
  burstX: '76px',
  burstY: '-42px',
  trailX: '104px',
  trailY: '-52px',
  spin: '-280deg',
  size: '9px'
}, {
  left: '14%',
  top: '74%',
  delay: '36ms',
  flowX: '74px',
  flowY: '-44px',
  burstX: '96px',
  burstY: '-30px',
  trailX: '122px',
  trailY: '-42px',
  spin: '360deg',
  size: '6px'
}, {
  left: '22%',
  top: '42%',
  delay: '8ms',
  flowX: '70px',
  flowY: '-18px',
  burstX: '92px',
  burstY: '-34px',
  trailX: '118px',
  trailY: '-48px',
  spin: '-330deg',
  size: '8px'
}, {
  left: '30%',
  top: '64%',
  delay: '54ms',
  flowX: '64px',
  flowY: '-34px',
  burstX: '82px',
  burstY: '-60px',
  trailX: '108px',
  trailY: '-76px',
  spin: '390deg',
  size: '10px'
}, {
  left: '38%',
  top: '36%',
  delay: '26ms',
  flowX: '72px',
  flowY: '-20px',
  burstX: '98px',
  burstY: '-10px',
  trailX: '124px',
  trailY: '-24px',
  spin: '-300deg',
  size: '7px'
}, {
  left: '46%',
  top: '70%',
  delay: '70ms',
  flowX: '66px',
  flowY: '-42px',
  burstX: '88px',
  burstY: '-66px',
  trailX: '116px',
  trailY: '-80px',
  spin: '340deg',
  size: '8px'
}, {
  left: '54%',
  top: '48%',
  delay: '12ms',
  flowX: '58px',
  flowY: '-26px',
  burstX: '80px',
  burstY: '-12px',
  trailX: '106px',
  trailY: '-28px',
  spin: '-370deg',
  size: '9px'
}, {
  left: '62%',
  top: '62%',
  delay: '44ms',
  flowX: '70px',
  flowY: '-36px',
  burstX: '94px',
  burstY: '-48px',
  trailX: '120px',
  trailY: '-62px',
  spin: '320deg',
  size: '6px'
}, {
  left: '70%',
  top: '34%',
  delay: '62ms',
  flowX: '60px',
  flowY: '-16px',
  burstX: '78px',
  burstY: '-38px',
  trailX: '102px',
  trailY: '-50px',
  spin: '-350deg',
  size: '8px'
}, {
  left: '78%',
  top: '72%',
  delay: '22ms',
  flowX: '66px',
  flowY: '-40px',
  burstX: '92px',
  burstY: '-22px',
  trailX: '116px',
  trailY: '-38px',
  spin: '380deg',
  size: '9px'
}, {
  left: '86%',
  top: '50%',
  delay: '48ms',
  flowX: '56px',
  flowY: '-28px',
  burstX: '74px',
  burstY: '-50px',
  trailX: '98px',
  trailY: '-64px',
  spin: '-320deg',
  size: '7px'
}]);
const EikiSakuraPetals = () => React.createElement("span", {
  className: "eiki-sakura",
  "aria-hidden": "true"
}, EIKI_SAKURA_PETALS.map((petal, index) => React.createElement("span", {
  key: index,
  className: "eiki-sakura__petal",
  style: {
    left: petal.left,
    top: petal.top,
    width: petal.size,
    height: `${parseFloat(petal.size) * 1.45}px`,
    animationDelay: petal.delay,
    '--eiki-petal-flow-x': petal.flowX,
    '--eiki-petal-flow-y': petal.flowY,
    '--eiki-petal-burst-x': petal.burstX,
    '--eiki-petal-burst-y': petal.burstY,
    '--eiki-petal-trail-x': petal.trailX,
    '--eiki-petal-trail-y': petal.trailY,
    '--eiki-petal-spin-mid': `${parseFloat(petal.spin) * .55}deg`,
    '--eiki-petal-spin-burst': `${parseFloat(petal.spin) * .8}deg`,
    '--eiki-petal-spin': petal.spin
  }
})));
const KENSHI_TWIN_SLASHES = Object.freeze([{
  angle: '-38deg',
  delay: '135ms',
  color: 'rgba(139,92,246,.98)',
  origin: '90% 50%',
  sweepX: '-18px'
}, {
  angle: '38deg',
  delay: '315ms',
  color: 'rgba(34,211,238,.98)',
  origin: '10% 50%',
  sweepX: '18px'
}]);
const KENSHI_TWIN_SPEED_LINES = Object.freeze([{
  left: '8%',
  top: '72%',
  delay: '35ms',
  angle: '-20deg',
  travelX: '-38px',
  travelY: '-118px',
  width: '74px'
}, {
  left: '26%',
  top: '82%',
  delay: '70ms',
  angle: '-14deg',
  travelX: '20px',
  travelY: '-138px',
  width: '92px'
}, {
  left: '68%',
  top: '78%',
  delay: '238ms',
  angle: '18deg',
  travelX: '-18px',
  travelY: '-132px',
  width: '88px'
}, {
  left: '82%',
  top: '66%',
  delay: '270ms',
  angle: '24deg',
  travelX: '34px',
  travelY: '-116px',
  width: '68px'
}]);
const KENSHI_TWIN_SHARDS = Object.freeze([{
  x: '-76px',
  y: '-42px',
  angle: '-34deg',
  delay: '0ms'
}, {
  x: '-54px',
  y: '38px',
  angle: '24deg',
  delay: '12ms'
}, {
  x: '-18px',
  y: '-70px',
  angle: '-8deg',
  delay: '22ms'
}, {
  x: '28px',
  y: '-62px',
  angle: '18deg',
  delay: '8ms'
}, {
  x: '60px',
  y: '-28px',
  angle: '36deg',
  delay: '18ms'
}, {
  x: '72px',
  y: '34px',
  angle: '52deg',
  delay: '28ms'
}]);
const KenshiTwinSlash = () => React.createElement("span", {
  className: "kenshi-twin-slash",
  "aria-hidden": "true"
}, KENSHI_TWIN_SLASHES.map((blade, index) => React.createElement("span", {
  key: `blade-${index}`,
  className: "kenshi-twin-slash__blade",
  style: {
    '--kenshi-slash-angle': blade.angle,
    '--kenshi-slash-delay': blade.delay,
    '--kenshi-slash-color': blade.color,
    '--kenshi-slash-origin': blade.origin,
    '--kenshi-slash-sweep-x': blade.sweepX
  }
})), KENSHI_TWIN_SPEED_LINES.map((line, index) => React.createElement("span", {
  key: `speed-${index}`,
  className: "kenshi-twin-slash__speed",
  style: {
    left: line.left,
    top: line.top,
    width: line.width,
    '--kenshi-speed-delay': line.delay,
    '--kenshi-speed-angle': line.angle,
    '--kenshi-speed-x': line.travelX,
    '--kenshi-speed-y': line.travelY
  }
})), React.createElement("span", {
  className: "kenshi-twin-slash__impact"
}, React.createElement("span", {
  className: "kenshi-twin-slash__impact-core"
}), React.createElement("span", {
  className: "kenshi-twin-slash__impact-ring"
})), KENSHI_TWIN_SHARDS.map((shard, index) => React.createElement("span", {
  key: `shard-${index}`,
  className: "kenshi-twin-slash__shard",
  style: {
    '--kenshi-shard-x': shard.x,
    '--kenshi-shard-y': shard.y,
    '--kenshi-shard-angle': shard.angle,
    '--kenshi-shard-delay': shard.delay
  }
})));
const ARK_HOLY_RAYS = Object.freeze([{
  left: '18%',
  delay: '180ms',
  tilt: '-5deg',
  scale: '.88'
}, {
  left: '34%',
  delay: '255ms',
  tilt: '3deg',
  scale: '1.00'
}, {
  left: '50%',
  delay: '330ms',
  tilt: '-2deg',
  scale: '1.18'
}, {
  left: '66%',
  delay: '405ms',
  tilt: '4deg',
  scale: '1.00'
}, {
  left: '82%',
  delay: '480ms',
  tilt: '-4deg',
  scale: '.88'
}]);
const ARK_HOLY_SPARKLES = Object.freeze([{
  x: '-78px',
  y: '-38px',
  delay: '500ms',
  size: '7px'
}, {
  x: '-58px',
  y: '-72px',
  delay: '530ms',
  size: '5px'
}, {
  x: '-30px',
  y: '-88px',
  delay: '555ms',
  size: '8px'
}, {
  x: '10px',
  y: '-92px',
  delay: '520ms',
  size: '6px'
}, {
  x: '44px',
  y: '-76px',
  delay: '570ms',
  size: '8px'
}, {
  x: '76px',
  y: '-42px',
  delay: '545ms',
  size: '5px'
}, {
  x: '-62px',
  y: '18px',
  delay: '590ms',
  size: '6px'
}, {
  x: '64px',
  y: '20px',
  delay: '605ms',
  size: '7px'
}]);
const ArkHolyRainMotion = ({
  image,
  charging = false,
  empowered = false,
  compact = false
}) => React.createElement("span", {
  className: `ark-holy-rain${charging ? ' ark-holy-rain--charging' : ''}${empowered ? ' ark-holy-rain--empowered' : ''}${compact ? ' ark-holy-rain--compact' : ''}`
}, React.createElement("span", {
  className: "ark-holy-rain__sky",
  "aria-hidden": "true"
}, React.createElement("i", null), React.createElement("i", null)), React.createElement("span", {
  className: "ark-holy-rain__monster"
}, image), React.createElement("span", {
  className: "ark-holy-rain__rays",
  "aria-hidden": "true"
}, ARK_HOLY_RAYS.map((ray, index) => React.createElement("i", {
  key: `ray-${index}`,
  className: "ark-holy-rain__ray",
  style: {
    left: ray.left,
    animationDelay: ray.delay,
    '--ark-ray-tilt': ray.tilt,
    '--ark-ray-scale': ray.scale
  }
}))), React.createElement("span", {
  className: "ark-holy-rain__impact",
  "aria-hidden": "true"
}, React.createElement("i", {
  className: "ark-holy-rain__impact-core"
}), React.createElement("i", {
  className: "ark-holy-rain__impact-ring"
})), React.createElement("span", {
  className: "ark-holy-rain__sparkles",
  "aria-hidden": "true"
}, ARK_HOLY_SPARKLES.map((spark, index) => React.createElement("i", {
  key: `spark-${index}`,
  className: "ark-holy-rain__spark",
  style: {
    width: spark.size,
    height: spark.size,
    animationDelay: spark.delay,
    '--ark-spark-x': spark.x,
    '--ark-spark-y': spark.y
  }
}))));
const WATER_BURST_SHOTS = Object.freeze([{
  left: '17%',
  delay: '120ms',
  x: '24px',
  y: '-8px',
  angle: '-10deg'
}, {
  left: '50%',
  delay: '240ms',
  x: '0px',
  y: '6px',
  angle: '2deg'
}, {
  left: '83%',
  delay: '360ms',
  x: '-24px',
  y: '-4px',
  angle: '10deg'
}]);
const WATER_BURST_SPLASH_DROPS = Object.freeze([{
  x: '-74px',
  y: '-34px',
  angle: '-28deg',
  delay: '0ms'
}, {
  x: '-54px',
  y: '-66px',
  angle: '-48deg',
  delay: '18ms'
}, {
  x: '-24px',
  y: '-78px',
  angle: '-72deg',
  delay: '8ms'
}, {
  x: '16px',
  y: '-82px',
  angle: '72deg',
  delay: '22ms'
}, {
  x: '50px',
  y: '-62px',
  angle: '48deg',
  delay: '10ms'
}, {
  x: '76px',
  y: '-30px',
  angle: '26deg',
  delay: '28ms'
}, {
  x: '-60px',
  y: '18px',
  angle: '14deg',
  delay: '34ms'
}, {
  x: '62px',
  y: '20px',
  angle: '-14deg',
  delay: '38ms'
}]);
const WaterBurstMotion = ({
  image,
  lunge = false,
  charging = false,
  compact = false
}) => React.createElement("span", {
  className: `water-burst-motion${lunge ? ' water-burst-motion--lunge' : ''}${charging ? ' water-burst-motion--charging' : ''}${compact ? ' water-burst-motion--compact' : ''}`
}, React.createElement("span", {
  className: "water-burst-motion__wake",
  "aria-hidden": "true"
}, React.createElement("i", null), React.createElement("i", null), React.createElement("i", null)), React.createElement("span", {
  className: "water-burst-motion__monster"
}, image), React.createElement("span", {
  className: "water-burst-motion__shots",
  "aria-hidden": "true"
}, WATER_BURST_SHOTS.map((shot, index) => React.createElement("i", {
  key: `shot-${index}`,
  className: "water-burst-motion__shot",
  style: {
    left: shot.left,
    animationDelay: shot.delay,
    '--water-shot-x': shot.x,
    '--water-shot-y': shot.y,
    '--water-shot-angle': shot.angle
  }
}))), React.createElement("span", {
  className: "water-burst-motion__impact",
  "aria-hidden": "true"
}, React.createElement("i", {
  className: "water-burst-motion__impact-core"
}), React.createElement("i", {
  className: "water-burst-motion__impact-ring"
}), WATER_BURST_SPLASH_DROPS.map((drop, index) => React.createElement("i", {
  key: `drop-${index}`,
  className: "water-burst-motion__drop",
  style: {
    '--water-drop-x': drop.x,
    '--water-drop-y': drop.y,
    '--water-drop-angle': drop.angle,
    '--water-drop-delay': drop.delay
  }
}))));
const MIA_SONG_NOTES = Object.freeze([{
  glyph: '♪',
  left: '40%',
  delay: '70ms',
  x: '-26px',
  y: '-34px',
  size: '26px',
  spin: '-18deg',
  color: '#f9a8d4'
}, {
  glyph: '♬',
  left: '56%',
  delay: '140ms',
  x: '24px',
  y: '-48px',
  size: '33px',
  spin: '14deg',
  color: '#c4b5fd'
}, {
  glyph: '♫',
  left: '46%',
  delay: '210ms',
  x: '-18px',
  y: '-40px',
  size: '24px',
  spin: '-12deg',
  color: '#fda4af'
}, {
  glyph: '♩',
  left: '60%',
  delay: '280ms',
  x: '30px',
  y: '-56px',
  size: '29px',
  spin: '20deg',
  color: '#a5f3fc'
}, {
  glyph: '♪',
  left: '50%',
  delay: '340ms',
  x: '-10px',
  y: '-30px',
  size: '22px',
  spin: '10deg',
  color: '#fde68a'
}]);
const MIA_SONG_SPARKLES = Object.freeze([{
  x: '-70px',
  y: '-30px',
  delay: '0ms',
  size: '8px'
}, {
  x: '-46px',
  y: '-64px',
  delay: '22ms',
  size: '6px'
}, {
  x: '-14px',
  y: '-78px',
  delay: '12ms',
  size: '9px'
}, {
  x: '26px',
  y: '-72px',
  delay: '30ms',
  size: '7px'
}, {
  x: '58px',
  y: '-44px',
  delay: '18ms',
  size: '9px'
}, {
  x: '72px',
  y: '6px',
  delay: '36ms',
  size: '6px'
}, {
  x: '-62px',
  y: '14px',
  delay: '28ms',
  size: '7px'
}, {
  x: '4px',
  y: '22px',
  delay: '42ms',
  size: '6px'
}]);
const MiaSongNotesMotion = ({
  image,
  lunge = false,
  charging = false,
  compact = false
}) => React.createElement("span", {
  className: `mia-song-notes${lunge ? ' mia-song-notes--lunge' : ''}${charging ? ' mia-song-notes--charging' : ''}${compact ? ' mia-song-notes--compact' : ''}`
}, React.createElement("span", {
  className: "mia-song-notes__stage",
  "aria-hidden": "true"
}, React.createElement("i", null), React.createElement("i", null)), React.createElement("span", {
  className: "mia-song-notes__monster"
}, image), React.createElement("span", {
  className: "mia-song-notes__mic",
  "aria-hidden": "true"
}, React.createElement("i", {
  className: "mia-song-notes__mic-body"
}), React.createElement("i", {
  className: "mia-song-notes__mic-clip"
}), React.createElement("i", {
  className: "mia-song-notes__mic-pole mia-song-notes__mic-pole--upper"
}), React.createElement("i", {
  className: "mia-song-notes__mic-pole"
}), React.createElement("i", {
  className: "mia-song-notes__mic-joint"
}), React.createElement("i", {
  className: "mia-song-notes__mic-base"
})), React.createElement("span", {
  className: "mia-song-notes__waves",
  "aria-hidden": "true"
}, React.createElement("i", null), React.createElement("i", null), React.createElement("i", null)), React.createElement("span", {
  className: "mia-song-notes__notes",
  "aria-hidden": "true"
}, MIA_SONG_NOTES.map((note, index) => React.createElement("i", {
  key: `note-${index}`,
  className: "mia-song-notes__note",
  style: {
    left: note.left,
    animationDelay: note.delay,
    fontSize: note.size,
    color: note.color,
    '--mia-note-x': note.x,
    '--mia-note-y': note.y,
    '--mia-note-spin': note.spin
  }
}, note.glyph))), React.createElement("span", {
  className: "mia-song-notes__impact",
  "aria-hidden": "true"
}, React.createElement("i", {
  className: "mia-song-notes__impact-core"
}), React.createElement("i", {
  className: "mia-song-notes__impact-ring"
}), React.createElement("i", {
  className: "mia-song-notes__impact-ring mia-song-notes__impact-ring--late"
}), MIA_SONG_SPARKLES.map((spark, index) => React.createElement("i", {
  key: `spark-${index}`,
  className: "mia-song-notes__spark",
  style: {
    width: spark.size,
    height: spark.size,
    '--mia-spark-x': spark.x,
    '--mia-spark-y': spark.y,
    '--mia-spark-delay': spark.delay
  }
}))));
const PandoraDualThunder = ({
  image,
  compact = false
}) => React.createElement("span", {
  className: `pandora-dual-thunder${compact ? ' pandora-dual-thunder--compact' : ''}`,
  "aria-hidden": "true"
}, React.createElement("span", {
  className: "pandora-dual-center"
}, React.cloneElement(image, {
  alt: ''
})), ['left', 'right'].map(side => React.createElement("span", {
  key: side,
  className: `pandora-dual-clone pandora-dual-clone--${side}`
}, React.cloneElement(image, {
  alt: ''
}), React.createElement("i", {
  className: "pandora-dual-orb"
}), React.createElement("i", {
  className: "pandora-dual-bolt"
}))), React.createElement("span", {
  className: "pandora-dual-strike"
}, React.createElement("i", {
  className: "pandora-dual-strike__bolt"
}), React.createElement("i", {
  className: "pandora-dual-strike__flash"
}), React.createElement("i", {
  className: "pandora-dual-strike__ring"
})));
const skillMotionListsOf = (mon, {
  draft = false
} = {}) => {
  const hasSet = typeof SKILL_MOTION_SETS !== 'undefined' && !!SKILL_MOTION_SETS[mon?.id];
  if (!mon || typeof SKILL_ATTACK_THEME_MONSTERS === 'undefined' || !SKILL_ATTACK_THEME_MONSTERS.includes(mon.id) && !hasSet) return null;
  const normal = typeof HERO_ATK_NAMES !== 'undefined' && Array.isArray(HERO_ATK_NAMES[mon.id]) ? HERO_ATK_NAMES[mon.id] : [];
  const unique = Array.isArray(mon.unique?.names) ? mon.unique.names : draft && Array.isArray(mon.draftUniqueNames) ? mon.draftUniqueNames : [];
  const lists = [['normal', '通常技', normal], ['unique', '固有技', unique]].filter(([,, names]) => names.length);
  return lists.length ? lists : null;
};
const SkillMotionPicker = ({
  lists,
  playingName = null,
  disabled = false,
  onPlay
}) => {
  if (!lists) return null;
  return React.createElement("div", {
    "data-skill-motion-picker": true,
    className: "mx-auto mt-2 w-full max-w-md space-y-1.5"
  }, lists.map(([kind, label, names]) => React.createElement("div", {
    key: kind,
    className: "flex items-center gap-1.5 min-w-0"
  }, React.createElement("div", {
    className: "shrink-0 w-9 text-[9px] font-black leading-tight text-cyan-300/80"
  }, label), React.createElement("div", {
    className: "flex-1 min-w-0 flex gap-1.5 overflow-x-auto mh-scroll pb-0.5"
  }, names.map((name, lvl) => React.createElement("button", {
    key: name,
    type: "button",
    "data-skill-motion": name,
    "data-monster-check-skill-motion": name,
    disabled: disabled,
    onClick: () => {
      Audio_.se.tap();
      if (!disabled) onPlay(kind, name);
    },
    className: `shrink-0 min-h-[44px] rounded-xl border px-2.5 text-[10px] font-black leading-tight whitespace-nowrap active:scale-95 disabled:opacity-45 ${playingName === name ? 'border-cyan-200 bg-cyan-700 text-white' : kind === 'unique' ? 'border-amber-400/40 bg-amber-950/40 text-amber-100' : 'border-red-400/40 bg-red-950/40 text-red-100'}`
  }, React.createElement("span", {
    className: "block"
  }, name), React.createElement("span", {
    className: "block text-[8px] font-mono text-slate-400"
  }, "Lv.", lvl)))))));
};
const BattleAttackMotionPreview = ({
  image,
  anim,
  compact = false,
  baseId = null
}) => {
  const aimVars = compact ? attackAimVars(0, -70, {
    spread: 30
  }) : attackAimVars(0, -120);
  const themedKind = themedAttackKindOf(anim, baseId);
  if (themedKind) {
    return React.createElement("div", {
      className: "relative h-full w-full flex items-center justify-center",
      style: {
        isolation: 'isolate',
        ...aimVars
      }
    }, React.createElement(ThemedAttackMotion, {
      kind: themedKind,
      image: image,
      lunge: anim?.charge === false
    }));
  }
  if (anim?.motion === 'arkHolyRain') {
    return React.createElement("div", {
      className: "relative h-full w-full flex items-center justify-center",
      style: {
        isolation: 'isolate',
        ...aimVars
      }
    }, React.createElement(ArkHolyRainMotion, {
      image: image,
      charging: anim?.charge === true,
      empowered: anim?.charge === false,
      compact: compact
    }));
  }
  if (anim?.motion === 'waterBurst') {
    return React.createElement("div", {
      className: "relative h-full w-full flex items-center justify-center",
      style: {
        isolation: 'isolate',
        ...aimVars
      }
    }, React.createElement(WaterBurstMotion, {
      image: image,
      lunge: anim?.charge === false,
      charging: anim?.charge === true,
      compact: compact
    }));
  }
  if (anim?.motion === 'miaSongNotes') {
    return React.createElement("div", {
      className: "relative h-full w-full flex items-center justify-center",
      style: {
        isolation: 'isolate',
        ...aimVars
      }
    }, React.createElement(MiaSongNotesMotion, {
      image: image,
      lunge: anim?.charge === false,
      charging: anim?.charge === true,
      compact: compact
    }));
  }
  if (anim?.motion === 'pandoraDualThunder') {
    return React.createElement("div", {
      className: "relative h-full w-full flex items-center justify-center",
      style: {
        isolation: 'isolate',
        ...attackAimVars(0, -56, {
          spread: 26
        })
      }
    }, React.createElement("span", {
      style: compact ? undefined : {
        display: 'block',
        transform: 'scale(2.15)',
        transformOrigin: 'center'
      }
    }, React.createElement(PandoraDualThunder, {
      image: image,
      compact: compact
    })));
  }
  return React.createElement("div", {
    className: "relative h-full w-full",
    style: {
      isolation: 'isolate',
      ...aimVars
    }
  }, React.createElement("div", {
    className: "relative h-full w-full",
    style: {
      animation: attackMotionAnimation(anim)
    }
  }, image, anim?.sakura && React.createElement(EikiSakuraPetals, null), anim?.twinBlade && React.createElement(KenshiTwinSlash, null)), React.createElement("span", {
    className: "atk-target-fx-anchor",
    "aria-hidden": "true"
  }, React.createElement(AttackTargetFx, {
    anim: anim
  })));
};
const TapRippleLayer = ({
  spawnRef
}) => {
  const [ripples, setRipples] = useState([]);
  useEffect(() => {
    const timers = new Set();
    spawnRef.current = (x, y) => {
      const id = Date.now() + Math.random();
      setRipples(prev => [...prev, {
        id,
        x,
        y
      }]);
      const timer = setTimeout(() => {
        timers.delete(timer);
        setRipples(prev => prev.filter(r => r.id !== id));
      }, 650);
      timers.add(timer);
    };
    return () => {
      spawnRef.current = null;
      timers.forEach(clearTimeout);
    };
  }, [spawnRef]);
  return React.createElement("div", {
    style: {
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      zIndex: 2147483647,
      overflow: 'hidden'
    }
  }, ripples.map(r => React.createElement("span", {
    key: r.id,
    style: {
      position: 'absolute',
      left: r.x,
      top: r.y,
      width: '48px',
      height: '48px',
      marginLeft: '-24px',
      marginTop: '-24px',
      borderRadius: '9999px',
      border: '2px solid rgba(255,255,255,0.9)',
      boxShadow: '0 0 10px rgba(255,255,255,0.6)',
      transformOrigin: 'center',
      animation: 'mhRipple 550ms ease-out forwards'
    }
  })));
};
