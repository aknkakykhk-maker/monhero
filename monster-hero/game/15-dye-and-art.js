const MOO_IMG = "";
const RANGE_LABELS = ["零", "近", "中", "遠"];
const rangeAttackDamageMultiplier = (card, attackStartDist) => {
  if (!card || card.type !== 'range_atk') return card?.mult || card?.baseMult || 1.0;
  return attackStartDist === card.rangeIdx ? card.mult : card.mult * 0.4;
};
const MASU_COLOR_TARGET = {
  red: {
    h: 355,
    s: 0.8,
    vMin: 0.35,
    vMax: 0.95
  },
  orange: {
    h: 28,
    s: 0.85,
    vMin: 0.4,
    vMax: 0.98
  },
  yellow: {
    h: 48,
    s: 0.85,
    vMin: 0.45,
    vMax: 1.0
  },
  lime: {
    h: 78,
    s: 0.75,
    vMin: 0.4,
    vMax: 0.95
  },
  green: {
    h: 135,
    s: 0.65,
    vMin: 0.35,
    vMax: 0.9
  },
  teal: {
    h: 168,
    s: 0.6,
    vMin: 0.3,
    vMax: 0.85
  },
  cyan: {
    h: 190,
    s: 0.7,
    vMin: 0.35,
    vMax: 0.95
  },
  sky: {
    h: 200,
    s: 0.75,
    vMin: 0.4,
    vMax: 0.98
  },
  blue: {
    h: 220,
    s: 0.75,
    vMin: 0.35,
    vMax: 0.95
  },
  purple: {
    h: 265,
    s: 0.65,
    vMin: 0.3,
    vMax: 0.9
  },
  magenta: {
    h: 300,
    s: 0.65,
    vMin: 0.35,
    vMax: 0.95
  },
  pink: {
    h: 330,
    s: 0.65,
    vMin: 0.4,
    vMax: 0.98
  },
  black: {
    h: 0,
    s: 0,
    vMin: 0.06,
    vMax: 0.32
  },
  white: {
    h: 0,
    s: 0,
    vMin: 0.78,
    vMax: 1.0
  },
  gray: {
    h: 0,
    s: 0,
    vMin: 0.5,
    vMax: 0.82
  }
};
['red', 'orange', 'yellow', 'lime', 'green', 'teal', 'cyan', 'sky', 'blue', 'purple', 'magenta', 'pink'].forEach(k => {
  const t = MASU_COLOR_TARGET[k];
  MASU_COLOR_TARGET[k + '_light'] = {
    h: t.h,
    s: t.s * 0.45,
    vMin: Math.min(0.6, t.vMin + 0.2),
    vMax: 1.0
  };
});
const MASU_COLOR_LABELS = {
  red: '赤',
  orange: '橙',
  yellow: '黄',
  lime: '黄緑',
  green: '緑',
  teal: '青緑',
  cyan: 'シアン',
  sky: '空色',
  blue: '青',
  purple: '紫',
  magenta: 'マゼンタ',
  pink: 'ピンク',
  black: '黒',
  white: '白',
  gray: '薄灰',
  red_light: '薄赤',
  orange_light: '薄橙',
  yellow_light: '薄黄',
  lime_light: '薄黄緑',
  green_light: '薄緑',
  teal_light: '薄青緑',
  cyan_light: '薄水色',
  sky_light: '薄空色',
  blue_light: '薄青',
  purple_light: '薄紫',
  magenta_light: '薄マゼンタ',
  pink_light: '薄ピンク'
};
const MASU_COLOR_SWATCH = {
  red: '#ef4444',
  orange: '#f97316',
  yellow: '#eab308',
  lime: '#84cc16',
  green: '#22c55e',
  teal: '#14b8a6',
  cyan: '#06b6d4',
  sky: '#38bdf8',
  blue: '#3b82f6',
  purple: '#a855f7',
  magenta: '#d946ef',
  pink: '#ec4899',
  black: '#1f2937',
  white: '#f8fafc',
  gray: '#cbd5e1',
  red_light: '#fca5a5',
  orange_light: '#fdba74',
  yellow_light: '#fde047',
  lime_light: '#bef264',
  green_light: '#86efac',
  teal_light: '#5eead4',
  cyan_light: '#67e8f9',
  sky_light: '#7dd3fc',
  blue_light: '#93c5fd',
  purple_light: '#d8b4fe',
  magenta_light: '#f0abfc',
  pink_light: '#f9a8d4'
};
const _encodeCustomColorId = (h, s, v) => `custom:${Math.round(h)}:${Math.round(s * 100)}:${Math.round(v * 100)}`;
const MASU_COLOR_ALPHA_MIN = 10;
const MASU_COLOR_ALPHA_MAX = 100;
const _clampColorAlpha = pct => Math.max(MASU_COLOR_ALPHA_MIN, Math.min(MASU_COLOR_ALPHA_MAX, Math.round(Number.isFinite(Number(pct)) ? Number(pct) : MASU_COLOR_ALPHA_MAX)));
const splitColorAlpha = colorId => {
  if (typeof colorId !== 'string') return {
    base: colorId,
    alpha: MASU_COLOR_ALPHA_MAX
  };
  const at = colorId.lastIndexOf('@');
  if (at < 0) return {
    base: colorId,
    alpha: MASU_COLOR_ALPHA_MAX
  };
  const pct = Number(colorId.slice(at + 1));
  if (!Number.isFinite(pct)) return {
    base: colorId,
    alpha: MASU_COLOR_ALPHA_MAX
  };
  return {
    base: colorId.slice(0, at),
    alpha: _clampColorAlpha(pct)
  };
};
const withColorAlpha = (colorId, pct) => {
  if (typeof colorId !== 'string' || !colorId) return colorId;
  const {
    base
  } = splitColorAlpha(colorId);
  const alpha = _clampColorAlpha(pct);
  return alpha >= MASU_COLOR_ALPHA_MAX ? base : `${base}@${alpha}`;
};
const colorAlphaOf = colorId => splitColorAlpha(colorId).alpha;
const _parseCustomColorId = rawColorId => {
  const colorId = splitColorAlpha(rawColorId).base;
  if (typeof colorId !== 'string' || !colorId.startsWith('custom:')) return null;
  const parts = colorId.slice(7).split(':').map(Number);
  if (parts.length !== 3 || parts.some(n => !Number.isFinite(n))) return null;
  const [h, s, v] = parts;
  return {
    h: Math.max(0, Math.min(360, h)),
    s: Math.max(0, Math.min(1, s / 100)),
    v: Math.max(0, Math.min(1, v / 100))
  };
};
const _resolveColorTarget = rawColorId => {
  const colorId = splitColorAlpha(rawColorId).base;
  if (MASU_COLOR_TARGET[colorId]) return MASU_COLOR_TARGET[colorId];
  const custom = _parseCustomColorId(colorId);
  if (!custom) return null;
  const vMin = Math.max(0.05, custom.v - 0.32);
  const vMax = Math.min(1.0, Math.max(custom.v + 0.24, vMin + 0.2));
  return {
    h: custom.h,
    s: custom.s,
    vMin,
    vMax
  };
};
const getColorSwatchHex = rawColorId => {
  const colorId = splitColorAlpha(rawColorId).base;
  if (MASU_COLOR_SWATCH[colorId]) return MASU_COLOR_SWATCH[colorId];
  const custom = _parseCustomColorId(colorId);
  if (!custom) return '#64748b';
  const [r, g, b] = _hsvToRgb(custom.h, custom.s, Math.max(0.35, custom.v));
  return `rgb(${r},${g},${b})`;
};
const UNDINE_EYE_BOXES = [[0.370, 0.152, 0.438, 0.196], [0.498, 0.152, 0.567, 0.196]];
const MOCCHI_EYE_BOXES = [[0.333, 0.183, 0.392, 0.245], [0.603, 0.183, 0.663, 0.245]];
const UNDINE_SKIN_PART_BOXES = [[0.315, 0.095, 0.685, 0.238], [0.255, 0.135, 0.375, 0.198], [0.625, 0.135, 0.745, 0.198], [0.435, 0.225, 0.565, 0.315], [0.320, 0.275, 0.440, 0.325], [0.295, 0.315, 0.415, 0.375], [0.265, 0.365, 0.385, 0.425], [0.235, 0.415, 0.355, 0.475], [0.220, 0.465, 0.320, 0.540], [0.560, 0.275, 0.680, 0.325], [0.585, 0.315, 0.705, 0.375], [0.615, 0.365, 0.735, 0.425], [0.645, 0.415, 0.765, 0.475], [0.680, 0.465, 0.780, 0.540], [0.330, 0.475, 0.670, 0.620], [0.285, 0.600, 0.715, 0.790], [0.000, 0.770, 0.535, 1.000], [0.465, 0.770, 1.000, 1.000]];
const YAOBIKUNI_EYE_BOXES = [[0.378, 0.146, 0.444, 0.192], [0.500, 0.146, 0.568, 0.192]];
const YAOBIKUNI_FACE_BOX = [[0.345, 0.0, 0.655, 0.208], [0.315, 0.145, 0.375, 0.205], [0.625, 0.145, 0.685, 0.205]];
const OBORO_FLOWER_BOXES = [[0.31, 0.06, 0.71, 0.455], [0.04, 0.24, 0.40, 0.575], [0.60, 0.24, 0.96, 0.575]];
const OBORO_BODY_BOX = [0.28, 0.6, 0.72, 0.9];
const MONSTER_FACE_CROP = {
  Mocchi: [0.244, 0.002, 0.739, 0.497],
  Suezo: [0.2, 0.164, 0.802, 0.766],
  Golem: [0.356, 0.02, 0.628, 0.292],
  Tiger: [0.222, 0.034, 0.759, 0.572],
  Ham: [0.358, 0.203, 0.662, 0.508],
  Pixie: [0.347, 0.084, 0.641, 0.378],
  Mia: [0.293, 0.078, 0.7, 0.35],
  Pandora: [0.239, 0.045, 0.726, 0.37],
  Monol: [0, 0, 1, 1],
  Oboro: [0.1, 0.07, 0.9, 0.87],
  Plant: [0.095, 0.12, 0.903, 0.928],
  Zan: [0.292, 0.022, 0.709, 0.439],
  Eiki: [0.351, 0, 0.645, 0.247],
  KenshiMocchi: [0.237, 0.008, 0.764, 0.534],
  Mitarashi: [0.2, 0.04, 0.8, 0.64],
  Ark: [0.266, 0.158, 0.734, 0.627],
  Iblis: [0.228, 0.072, 0.725, 0.568],
  Snegurochka: [0.364, 0.084, 0.641, 0.361],
  Undine: [0.25, 0, 0.75, 0.333],
  Yaobikuni: [0.272, 0, 0.729, 0.304],
  Yggdrasil: [0.279, 0.138, 0.73, 0.511],
  MelWhip: [0.348, 0.194, 0.749, 0.472],
  Melody: [0.343, 0.177, 0.678, 0.447],
  Kuromy: [0.297, 0.209, 0.844, 0.548],
  Ghost: [0.005, 0, 0.995, 0.665],
  Spooky: [0.06, 0, 0.815, 0.635],
  Illumine: [0.221, 0.006, 0.758, 0.47],
  Dreamy: [0.138, 0, 0.809, 0.469],
  Kyubi: [0.334, 0.061, 0.726, 0.398],
  Orihime: [0.364, 0.058, 0.75, 0.392],
  Floriel: [0.336, 0.156, 0.664, 0.484]
};
const MASU_COLOR_REGION_HUES = {
  Mia: [{
    hue: 0,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 120,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 240,
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Mocchi: [{
    hue: 332,
    sMin: 0.06,
    noEdgeGuard: true,
    notBbox: MOCCHI_EYE_BOXES
  }, {
    hue: 90,
    sMin: 0.2,
    noEdgeGuard: true,
    notBbox: MOCCHI_EYE_BOXES
  }, {
    hue: [35, 12],
    sMin: 0.22,
    vMin: 0.3,
    noEdgeGuard: true,
    notBbox: MOCCHI_EYE_BOXES
  }],
  Suezo: [{
    hue: 45,
    sMin: 0.3,
    vMin: 0.55
  }, {
    hue: 45,
    sMin: 0.3,
    vMax: 0.55
  }, {
    posBbox: [[0.2799, 0.4901, 0.2922, 0.4935], [0.2773, 0.4935, 0.293, 0.497], [0.7078, 0.4935, 0.7236, 0.497], [0.2764, 0.497, 0.293, 0.5004], [0.7061, 0.497, 0.7262, 0.5004], [0.2773, 0.5004, 0.2939, 0.5039], [0.7044, 0.5004, 0.727, 0.5039], [0.2816, 0.5039, 0.2956, 0.5073], [0.7035, 0.5039, 0.7244, 0.5073], [0.2825, 0.5073, 0.2991, 0.5108], [0.7009, 0.5073, 0.7201, 0.5108], [0.2833, 0.5108, 0.3025, 0.5142], [0.6983, 0.5108, 0.7184, 0.5142], [0.2833, 0.5142, 0.306, 0.5177], [0.6949, 0.5142, 0.7167, 0.5177], [0.2842, 0.5177, 0.3094, 0.5211], [0.6914, 0.5177, 0.715, 0.5211], [0.2859, 0.5211, 0.3137, 0.5246], [0.688, 0.5211, 0.7132, 0.5246], [0.2885, 0.5246, 0.3181, 0.528], [0.6837, 0.5246, 0.7106, 0.528], [0.2937, 0.528, 0.3224, 0.5315], [0.6802, 0.528, 0.7063, 0.5315], [0.298, 0.5315, 0.3258, 0.5349], [0.6759, 0.5315, 0.7003, 0.5349], [0.3032, 0.5349, 0.331, 0.5384], [0.6716, 0.5349, 0.6951, 0.5384], [0.3049, 0.5384, 0.3362, 0.5418], [0.6673, 0.5384, 0.6925, 0.5418], [0.3066, 0.5418, 0.3431, 0.5453], [0.6621, 0.5418, 0.6899, 0.5453], [0.3092, 0.5453, 0.3465, 0.5487], [0.6569, 0.5453, 0.6882, 0.5487], [0.3109, 0.5487, 0.3517, 0.5522], [0.6509, 0.5487, 0.6865, 0.5522], [0.3135, 0.5522, 0.3578, 0.5557], [0.6448, 0.5522, 0.6848, 0.5557], [0.3161, 0.5557, 0.3647, 0.5591], [0.6388, 0.5557, 0.6822, 0.5591], [0.3187, 0.5591, 0.3716, 0.5626], [0.6319, 0.5591, 0.6796, 0.5626], [0.3213, 0.5626, 0.3793, 0.566], [0.6233, 0.5626, 0.677, 0.566], [0.3239, 0.566, 0.388, 0.5695], [0.6146, 0.566, 0.6753, 0.5695], [0.3265, 0.5695, 0.3974, 0.5729], [0.6034, 0.5695, 0.6718, 0.5729], [0.329, 0.5729, 0.4112, 0.5764], [0.5922, 0.5729, 0.6692, 0.5764], [0.3325, 0.5764, 0.4225, 0.5798], [0.5827, 0.5764, 0.6666, 0.5798], [0.3351, 0.5798, 0.438, 0.5833], [0.5646, 0.5798, 0.6632, 0.5833], [0.3385, 0.5833, 0.4673, 0.5867], [0.5447, 0.5833, 0.6606, 0.5867], [0.342, 0.5867, 0.5553, 0.5902], [0.5102, 0.5867, 0.6571, 0.5902], [0.3454, 0.5902, 0.6511, 0.5936], [0.5232, 0.5902, 0.6537, 0.5936], [0.3498, 0.5936, 0.6502, 0.5971], [0.3506, 0.5971, 0.6459, 0.6005], [0.6362, 0.5971, 0.6459, 0.6005], [0.3541, 0.6005, 0.6442, 0.604], [0.6328, 0.6005, 0.6425, 0.604], [0.3584, 0.604, 0.639, 0.6074], [0.6284, 0.604, 0.6382, 0.6074], [0.3636, 0.6074, 0.6347, 0.6109], [0.3679, 0.6109, 0.6304, 0.6143], [0.3713, 0.6143, 0.6261, 0.6178], [0.3782, 0.6178, 0.6209, 0.6212], [0.3843, 0.6212, 0.6157, 0.6247], [0.3894, 0.6247, 0.6097, 0.6281], [0.3955, 0.6281, 0.6037, 0.6316], [0.5663, 0.6281, 0.6054, 0.6316], [0.4024, 0.6316, 0.57, 0.635], [0.5594, 0.6316, 0.5968, 0.635], [0.4093, 0.635, 0.5614, 0.6385], [0.5508, 0.635, 0.5898, 0.6385], [0.4145, 0.6385, 0.5519, 0.6419], [0.5016, 0.6385, 0.5829, 0.6419], [0.4222, 0.6419, 0.5105, 0.6454], [0.5025, 0.6419, 0.5778, 0.6454], [0.4326, 0.6454, 0.5597, 0.6488], [0.5085, 0.6454, 0.5691, 0.6488], [0.4412, 0.6488, 0.5571, 0.6523], [0.543, 0.6488, 0.5597, 0.6523], [0.4533, 0.6523, 0.545, 0.6557], [0.5292, 0.6523, 0.5484, 0.6557], [0.4636, 0.6557, 0.5286, 0.6592], [0.4964, 0.6557, 0.5346, 0.6592]],
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Golem: [{
    hue: 0,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 120,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 240,
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Tiger: [{
    hue: 235,
    sMin: 0.1,
    vMin: 0.3
  }, {
    white: true,
    sMax: 0.16,
    vMin: 0.55,
    bbox: [0.05, 0.20, 0.63, 1.0]
  }, {
    hue: 38,
    sMin: 0.15
  }],
  Ham: [25, {
    white: true,
    sMax: 0.35,
    vMin: 0.7
  }, 355],
  Pixie: [{
    hue: 0,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 120,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 240,
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Monol: [{
    band: [0, 1 / 3]
  }, {
    band: [1 / 3, 2 / 3]
  }, {
    band: [2 / 3, 1]
  }],
  Oboro: [[{
    hue: [232, 200],
    sMin: 0.02,
    bbox: OBORO_FLOWER_BOXES,
    noEdgeGuard: true
  }, {
    hue: [50, 100, 150],
    sMin: 0.02,
    vMin: 0.5,
    bbox: OBORO_FLOWER_BOXES,
    noEdgeGuard: true
  }, {
    white: true,
    sMax: 0.4,
    vMin: 0.75,
    bbox: OBORO_FLOWER_BOXES
  }], {
    hue: 200,
    sMin: 0.02,
    notBbox: OBORO_FLOWER_BOXES,
    noEdgeGuard: true
  }, {
    white: true,
    sMax: 0.55,
    vMin: 0.9,
    bbox: OBORO_BODY_BOX
  }],
  Plant: [[{
    hue: 350,
    sMin: 0.48,
    vMin: 0.72,
    bbox: [[0.12, 0.00, 0.88, 0.43], [0.08, 0.17, 0.38, 0.46], [0.62, 0.17, 0.92, 0.46]],
    noEdgeGuard: true
  }, {
    white: true,
    sMax: 0.16,
    vMin: 0.82,
    bbox: [[0.12, 0.00, 0.88, 0.43], [0.08, 0.17, 0.38, 0.46], [0.62, 0.17, 0.92, 0.46]],
    noEdgeGuard: true
  }, {
    hue: 48,
    sMin: 0.45,
    vMin: 0.72,
    bbox: [[0.12, 0.00, 0.88, 0.43], [0.08, 0.17, 0.38, 0.46], [0.62, 0.17, 0.92, 0.46]],
    noEdgeGuard: true
  }], {
    hue: [108, 158],
    sMin: 0.35,
    vMin: 0.28,
    bbox: [0.08, 0.26, 0.92, 0.76],
    noEdgeGuard: true
  }, {
    posBbox: [[0.35, 0.49, 0.65, 0.80], [0.28, 0.69, 0.44, 0.91], [0.56, 0.69, 0.72, 0.91]],
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Zan: [{
    hue: 230,
    sMin: 0.04,
    noEdgeGuard: true
  }, {
    hue: 2,
    sMin: 0.4,
    noEdgeGuard: true
  }, {
    posBbox: [[0.0, 0.30, 0.30, 0.88], [0.70, 0.30, 1.0, 0.88]],
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Eiki: [{
    hue: 0,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 120,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 240,
    noAAGuard: true,
    noEdgeGuard: true
  }],
  KenshiMocchi: [{
    hue: 0,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 120,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 240,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 60,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 300,
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Yggdrasil: [{
    hue: 0,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 120,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 240,
    noAAGuard: true,
    noEdgeGuard: true
  }],
  MelWhip: [{
    hue: 0,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 120,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 240,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 60,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 300,
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Ghost: [{
    hue: 0,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 120,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 240,
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Spooky: [{
    hue: 0,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 120,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 240,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 60,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 300,
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Melody: [{
    hue: 0,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 120,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 240,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 60,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 300,
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Kuromy: [{
    hue: 0,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 120,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 240,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 60,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 300,
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Illumine: [{
    hue: 0,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 120,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 240,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 60,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 300,
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Dreamy: [{
    hue: 0,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 120,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 240,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 60,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 300,
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Kyubi: [{
    hue: 0,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 120,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 240,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 60,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 300,
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Orihime: [{
    hue: 0,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 120,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 240,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 60,
    noAAGuard: true,
    noEdgeGuard: true
  }, {
    hue: 300,
    noAAGuard: true,
    noEdgeGuard: true
  }],
  Mitarashi: [{
    hue: 0,
    sMin: 0.3
  }, {
    hue: 38,
    sMin: 0.25,
    bbox: [[0.15, 0.0, 0.85, 0.265], [0.0, 0.265, 0.29, 1.0], [0.71, 0.265, 1.0, 1.0], [0.29, 0.40, 0.71, 1.0]]
  }, {
    hue: 38,
    sMin: 0.25,
    bbox: [0.29, 0.265, 0.71, 0.40],
    noEdgeGuard: true
  }],
  Ark: [{
    hue: 200,
    sMin: 0.10,
    noEdgeGuard: true
  }, {
    white: true,
    sMax: 0.2,
    vMin: 0.7,
    noEdgeGuard: true
  }, {
    hue: [45, 30],
    sMin: 0.15,
    vMin: 0.4,
    noEdgeGuard: true
  }],
  Iblis: [{
    white: true,
    sMax: 0.20,
    vMin: 0.80,
    bbox: [0.24, 0.14, 0.76, 0.82]
  }, {
    hue: 272,
    sMin: 0.18,
    vMin: 0.15,
    bbox: [0.16, 0.13, 0.84, 0.82]
  }, {
    white: true,
    sMax: 0.55,
    vMin: 0.05,
    vMax: 0.34,
    bbox: [[0.02, 0.42, 0.34, 0.80], [0.64, 0.42, 0.98, 0.80]]
  }],
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? {
    Floriel: [{
      hue: 0,
      noAAGuard: true,
      noEdgeGuard: true
    }, {
      hue: 120,
      noAAGuard: true,
      noEdgeGuard: true
    }, {
      hue: 240,
      noAAGuard: true,
      noEdgeGuard: true
    }, {
      hue: 60,
      noAAGuard: true,
      noEdgeGuard: true
    }, {
      hue: 300,
      noAAGuard: true,
      noEdgeGuard: true
    }, {
      hue: 180,
      noAAGuard: true,
      noEdgeGuard: true
    }, {
      hue: 30,
      noAAGuard: true,
      noEdgeGuard: true
    }]
  } : {}),
  Undine: [{
    hue: 218,
    sMin: 0.45,
    bbox: [[0.0, 0.0, 1.0, 0.30], [0.0, 0.30, 0.455, 0.38], [0.545, 0.30, 1.0, 0.38], [0.0, 0.38, 0.355, 0.50], [0.645, 0.38, 1.0, 0.50], [0.0, 0.50, 0.36, 0.62], [0.70, 0.50, 1.0, 0.62], [0.0, 0.62, 0.30, 0.70], [0.78, 0.62, 1.0, 0.70]],
    notBbox: UNDINE_EYE_BOXES,
    noEdgeGuard: true
  }, [{
    hue: 200,
    sMin: 0.025,
    sMax: 0.44,
    vMin: 0.58,
    bbox: [[0.315, 0.095, 0.685, 0.285], [0.265, 0.275, 0.435, 0.540], [0.565, 0.275, 0.735, 0.540], [0.285, 0.475, 0.715, 0.790]],
    noEdgeGuard: true,
    noAAGuard: true
  }, {
    hue: 200,
    sMin: 0.20,
    bbox: UNDINE_SKIN_PART_BOXES,
    notBbox: UNDINE_EYE_BOXES,
    noEdgeGuard: true,
    noAAGuard: true
  }, {
    white: true,
    sMax: 0.80,
    vMin: 0.62,
    bbox: [[0.220, 0.335, 0.365, 0.540], [0.635, 0.335, 0.780, 0.540]],
    noEdgeGuard: true,
    noAAGuard: true
  }, {
    hue: 200,
    sMin: 0.12,
    bbox: [[0.285, 0.700, 0.715, 0.790], [0.0, 0.770, 1.0, 1.0]],
    noEdgeGuard: true,
    noAAGuard: true
  }], [{
    white: true,
    sMax: 0.30,
    vMin: 0.80,
    bbox: [0.375, 0.255, 0.625, 0.520],
    noEdgeGuard: true
  }, {
    hue: 216,
    sMin: 0.22,
    sMax: 0.60,
    vMin: 0.80,
    bbox: [0.395, 0.272, 0.605, 0.500],
    noEdgeGuard: true
  }]],
  Yaobikuni: [[{
    hue: [86, 77],
    sMin: 0.30,
    notBbox: YAOBIKUNI_EYE_BOXES,
    noEdgeGuard: true
  }, {
    hue: [86, 77],
    sMin: 0.035,
    bbox: [[0.20, 0.475, 0.37, 0.66], [0.63, 0.475, 0.80, 0.66]],
    noEdgeGuard: true
  }, {
    white: true,
    sMax: 0.35,
    vMin: 0.72,
    bbox: [[0.20, 0.475, 0.37, 0.66], [0.63, 0.475, 0.80, 0.66]],
    noEdgeGuard: true
  }], {
    hue: 341,
    sMin: 0.16,
    notBbox: YAOBIKUNI_FACE_BOX,
    noEdgeGuard: true
  }, [{
    hue: 22,
    sMin: 0.015,
    sMax: 0.38,
    vMin: 0.58,
    bbox: [[0.315, 0.095, 0.685, 0.235], [0.39, 0.205, 0.61, 0.47], [0.315, 0.285, 0.415, 0.365], [0.585, 0.285, 0.685, 0.365], [0.285, 0.345, 0.405, 0.425], [0.595, 0.345, 0.715, 0.425], [0.265, 0.405, 0.385, 0.495], [0.615, 0.405, 0.735, 0.495], [0.245, 0.475, 0.365, 0.565], [0.635, 0.475, 0.755, 0.565], [0.235, 0.545, 0.345, 0.625], [0.655, 0.545, 0.765, 0.625]],
    noEdgeGuard: true
  }]],
  Snegurochka: [{
    hue: 181,
    sMin: 0.60,
    noEdgeGuard: true
  }, {
    hue: 355,
    sMin: 0.35,
    noEdgeGuard: true
  }, [{
    hue: 195,
    sMin: 0.05,
    sMax: 0.60,
    vMin: 0.55,
    noEdgeGuard: true
  }, {
    white: true,
    sMax: 0.05,
    vMin: 0.55,
    bbox: [0.18, 0.55, 0.84, 0.98],
    noEdgeGuard: true
  }]]
};
const MASU_COLOR_EXCLUDE = {
  Iblis: [{
    bbox: [0.63, 0.27, 0.88, 0.61],
    hue: [235, 278],
    sMin: 0.06,
    sMax: 0.24,
    vMin: 0.84
  }]
};
const _isExcludedDyePixel = (baseId, hh, ss, vv, nx, ny) => {
  const rules = MASU_COLOR_EXCLUDE[baseId];
  if (!rules) return false;
  return rules.some(rule => {
    if (rule.bbox && !_bboxMatches(rule.bbox, nx, ny)) return false;
    if (rule.hue && !(hh >= rule.hue[0] && hh <= rule.hue[1])) return false;
    if (rule.sMin !== undefined && ss < rule.sMin) return false;
    if (rule.sMax !== undefined && ss > rule.sMax) return false;
    if (rule.vMin !== undefined && vv < rule.vMin) return false;
    if (rule.vMax !== undefined && vv > rule.vMax) return false;
    return true;
  });
};
const MASU_COLOR_SMOOTH = {
  Tiger: {
    radius: 3,
    iterations: 1
  },
  Mia: {
    radius: 1,
    iterations: 0
  },
  Undine: {
    radius: 1,
    iterations: 0
  }
};
const _getSmoothParams = (baseId, w) => {
  const base = MASU_COLOR_SMOOTH[baseId] || {
    radius: 2,
    iterations: 1
  };
  const scale = w ? w / 160 : 1;
  return {
    radius: Math.max(1, Math.round(base.radius * scale)),
    iterations: base.iterations
  };
};
const MASU_COLOR_REGION_SIZE_OVERRIDES = {};
const _resolveRegionDefsForSize = (baseId, defs, w) => {
  const overrides = MASU_COLOR_REGION_SIZE_OVERRIDES[baseId] && MASU_COLOR_REGION_SIZE_OVERRIDES[baseId][w];
  if (!overrides) return defs;
  return defs.map((def, idx) => overrides[idx] && def && typeof def === 'object' ? {
    ...def,
    ...overrides[idx]
  } : def);
};
const dyeRegionCount = baseId => {
  const hues = MASU_COLOR_REGION_HUES[baseId];
  return hues && hues.length > 0 ? hues.length : 1;
};
const _rgbToHsv = (r, g, b) => {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    v = max,
    d = max - min;
  const s = max === 0 ? 0 : d / max;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = (g - b) / d % 6;else if (max === g) h = (b - r) / d + 2;else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, s, v];
};
const _hueDist = (a, b) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};
const _hsvToRgb = (h, s, v) => {
  const c = v * s,
    x = c * (1 - Math.abs(h / 60 % 2 - 1)),
    m = v - c;
  let r, g, b;
  if (h < 60) [r, g, b] = [c, x, 0];else if (h < 120) [r, g, b] = [x, c, 0];else if (h < 180) [r, g, b] = [0, c, x];else if (h < 240) [r, g, b] = [0, x, c];else if (h < 300) [r, g, b] = [x, 0, c];else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
};
const _bboxMatches = (bbox, nx, ny) => {
  const boxes = Array.isArray(bbox[0]) ? bbox : [bbox];
  return boxes.some(([x0, y0, x1, y1]) => nx >= x0 && nx <= x1 && ny >= y0 && ny <= y1);
};
const _defAtoms = def => Array.isArray(def) ? def : [def];
const _defExcluded = (def, nx, ny) => !!(def && typeof def === 'object' && def.notBbox && _bboxMatches(def.notBbox, nx, ny));
const _classifyDyePixel = (hh, ss, vv, nx, ny, regionDefs) => {
  for (let idx = 0; idx < regionDefs.length; idx++) {
    for (const def of _defAtoms(regionDefs[idx])) {
      if (_defExcluded(def, nx, ny)) continue;
      if (def && typeof def === 'object' && def.band) {
        const [y0, y1] = def.band;
        if (ny >= y0 && ny < y1) return idx;
      }
      if (def && typeof def === 'object' && def.posBbox && _bboxMatches(def.posBbox, nx, ny)) return idx;
    }
  }
  for (let idx = 0; idx < regionDefs.length; idx++) {
    for (const def of _defAtoms(regionDefs[idx])) {
      if (def && typeof def === 'object' && def.white) {
        if (_defExcluded(def, nx, ny)) continue;
        if (def.bbox && !_bboxMatches(def.bbox, nx, ny)) continue;
        if (ss <= (def.sMax ?? 0.18) && vv >= (def.vMin ?? 0.55) && vv <= (def.vMax ?? 1)) return idx;
      }
    }
  }
  if (vv < 0.12) return -1;
  let best = -1,
    bestD = 999;
  regionDefs.forEach((rawDef, idx) => {
    for (const def of _defAtoms(rawDef)) {
      if (def && typeof def === 'object' && (def.white || def.band)) continue;
      if (def && typeof def === 'object' && def.posBbox && def.hue === undefined) continue;
      if (_defExcluded(def, nx, ny)) continue;
      if (def && typeof def === 'object' && def.bbox && !_bboxMatches(def.bbox, nx, ny)) continue;
      const hue = typeof def === 'number' ? def : def.hue;
      const vMin = def && typeof def === 'object' ? def.vMin : undefined;
      const vMax = def && typeof def === 'object' ? def.vMax : undefined;
      const sMin = def && typeof def === 'object' && def.sMin !== undefined ? def.sMin : 0.18;
      const sMax = def && typeof def === 'object' ? def.sMax : undefined;
      if (vMin !== undefined && vv < vMin) continue;
      if (vMax !== undefined && vv > vMax) continue;
      if (ss < sMin) continue;
      if (sMax !== undefined && ss > sMax) continue;
      const d = Array.isArray(hue) ? Math.min(...hue.map(h => _hueDist(hh, h))) : _hueDist(hh, hue);
      if (d < bestD) {
        bestD = d;
        best = idx;
      }
    }
  });
  const MAX_HUE_MATCH_DIST = 60;
  return bestD <= MAX_HUE_MATCH_DIST ? best : -1;
};
const MASK_ANALYSIS_MAX_SIZE = 384;
const MASK_EXACT_ANALYSIS_MAX_SIZE = 768;
const MASK_EXACT_WEIGHTED_IDS = Object.freeze({
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? {
    Floriel: true
  } : {})
});
const MASK_EXACT_WEIGHTED_MAX_SIZE = 1024;
const _weightedExactMaskShares = (mask, o, regionCount) => {
  const a = mask[o + 3];
  if (!a) return [];
  const p = _exactDyeMaskRegion(mask, o);
  if (p < 0 || p >= regionCount) return [];
  if (a === 255) return [[p, 1]];
  if (a >= 143) {
    const t = 255 - a,
      sub = Math.floor((t - 1) / 16) + 1,
      wgt = t - (sub - 1) * 16;
    const k = sub - 1;
    return k >= 0 && k < regionCount && k !== p ? [[p, 1 - wgt / 32], [k, wgt / 32]] : [[p, 1]];
  }
  if (a >= 65 && a <= 95) return [[p, (a - 64) / 32]];
  return [[p, a / 255]];
};
const MASK_HIRES_BASE_IDS = {
  Mocchi: true,
  Ark: true,
  Ham: true,
  Zan: true,
  Undine: true,
  Yaobikuni: true,
  Monol: true
};
const MASK_HIRES_MAX_SIZE = 768;
const _buildHiResMaskUrls = (smoothed, regionDefs, src, w, h, natW, natH) => {
  const map = new Int8Array(smoothed);
  for (let pass = 0; pass < 2; pass++) {
    const next = new Int8Array(map);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (map[i] >= 0) continue;
      if (src[i * 4 + 3] >= 200) continue;
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const nv = map[ny * w + nx];
        if (nv >= 0) {
          next[i] = nv;
          break;
        }
      }
    }
    map.set(next);
  }
  const scale = Math.min(1, MASK_HIRES_MAX_SIZE / Math.max(natW, natH));
  const outW = Math.max(1, Math.round(natW * scale)),
    outH = Math.max(1, Math.round(natH * scale));
  const small = document.createElement('canvas');
  small.width = w;
  small.height = h;
  const smallCtx = small.getContext('2d');
  if (!smallCtx) return null;
  const outCtxs = [],
    outCanvases = [],
    outDatas = [];
  for (let idx = 0; idx < regionDefs.length; idx++) {
    const sd = smallCtx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) if (map[i] === idx) sd.data[i * 4 + 3] = 255;
    smallCtx.putImageData(sd, 0, 0);
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const outCtx = out.getContext('2d');
    if (!outCtx) return null;
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';
    outCtx.drawImage(small, 0, 0, w, h, 0, 0, outW, outH);
    outCanvases.push(out);
    outCtxs.push(outCtx);
    outDatas.push(outCtx.getImageData(0, 0, outW, outH));
  }
  const posRegions = [];
  regionDefs.forEach((rawDef, idx) => {
    for (const def of _defAtoms(rawDef)) {
      if (def && typeof def === 'object' && (def.band || def.posBbox)) posRegions.push([idx, def]);
    }
  });
  if (posRegions.length) {
    for (let y = 0; y < outH; y++) {
      const ny = y / outH;
      for (let x = 0; x < outW; x++) {
        const nx = x / outW;
        let hit = -1;
        for (const [idx, def] of posRegions) {
          if (_defExcluded(def, nx, ny)) continue;
          if (def.band) {
            const [y0, y1] = def.band;
            if (ny >= y0 && ny < y1) {
              hit = idx;
              break;
            }
          }
          if (def.posBbox && _bboxMatches(def.posBbox, nx, ny)) {
            hit = idx;
            break;
          }
        }
        if (hit < 0) continue;
        const o = (y * outW + x) * 4 + 3;
        for (let idx = 0; idx < outDatas.length; idx++) outDatas[idx].data[o] = idx === hit ? 255 : 0;
        for (const [idx, def] of posRegions) {
          if (idx === hit || !def.band) continue;
          const [y0, y1] = def.band;
          const e = 2 / outH;
          if (ny >= y0 - e && ny < y1 + e) outDatas[idx].data[o] = 255;
        }
      }
    }
  }
  return outCanvases.map((canvas, idx) => {
    outCtxs[idx].putImageData(outDatas[idx], 0, 0);
    return canvas.toDataURL();
  });
};
const PANDORA_EXACT_REGION_SIZE = [256, 384];
const PANDORA_EXACT_REGION_2BIT = "/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////wAAwP8AAPz//////////////////////////////////////////////////////////////////////////wMAAAAMAAAA/P///////////////////////////////////////////////////////////////////////z8AAAAADAAAAMD///////////////////////////////////////////////////////////////////////8DAAAAAD8AAAAA8P////////////////////////////////////////////////////////////////////8/AAAAAAAPAAAAAMD/////////////////////////////////////////////////////////////////////PwAAAAAAAwAAAAAA/P///////////////////////////////////////////////////////////////////w8AAAAAADMAAAAAAPD///////////////////////////////////////////////////////////////////8PAAAAAAAPAAAAAAAA////////////////////////////////////////////////////////////////////DwAAAAAAAwAAAAAAAPz//////////////////////////////////////////////////////////////////w8AAAAAAAMAAAAAAADw//////////////////////////////////////////////////////////////////8DAAAAAAADAAAAAAAAwP//////////////////////////////////////////////////////////////////AwAAAAAAAwAAAAAAAAD//////////////////////////////////////////////////////////////////wAAAAAAAAMAAAAAAAAA/P////////////////////////////////////////////////////////////////8AAAAAAAADAAAAAAAAAPD///////////////////////////////////////////////////////////////8/AAAAAAAAAwAAAAAAAADA////////////////////////////////////////////////////////////////DwAAAAAAAAMAAAAAAAAAwP///////////////////////////////////////////////////////////////w8AAAAAAAADAAAAAAAAAAD///////////////////////////////////////////////////////////////8AAAAAAAAAAwAAAAAAAAAA/P////////////////////////////////////////////////////////////8/AAAAAAAAwAMAAAAAAAAAAPz/////////////////////////////////////////////////////////////DwAAAAAAAMADAAAAAAAAAADw/////////////////////////////////////////////////////////////wMAAAAAAADAAwAAAAAAAAAAwP////////////////////////////////////////////////////////////8AAAAAAAAAwAMAAAAAAAAAAMD///////////////////////////////////////////////////////////8/AAAAAAAAAMADAAAAAAAAAAAA////////////////////////////////////////////////////////////DwAAAAAAAADAAAAAAAAAAAAAAP///////////////////////////////////////////////////////////wMAAAAAAAAAwAAAAAAAAAAAAAD8//////////////////////////////////////////////////////////8AAAAAAAAAAMAAAAAAAAAAAAAA/P////////////////////////////////////////////////////////8/AAAAAAAAAADAAAAAAAAAAAAAAPD/////////////////////////////////////////////////////////AwAAAAAAAAAAwAAAAAAAAAAAAADw////////////////////////////////////////////////////////PwAAAAAAAAAAAMAAAAAAAAAAAAAAwP//////////////////////////////////////////////////////PwAAAAAAAAAAAADAAAAAAAAAAAAAAMD//////////////////////////////////////////////////////z8AAAAAAAAAAAAAwAAAAAAAAAAAAAAA//////////////////////////////////////////////////////8PAAAAAAAAAAAAAMAAAAAwAAAAAAAAAP//////////////////////////////////////////////////////DwAAAAAAAAADAADAAAAAMAAAAAAAAAD//////////////////////////////////////////////////////wMAAAAAAAAAAwAAwAAAAPAAAAAAAAAA/P////////////////////////////////////////////////////8DAAAAAAAAwAMAAMAAAADwAAAAAAAAAPz/////////////////////////////////////////////////////AwAAAAAAAMADAADAAAAA8AAAAAAAAAD8/////////////////////////////////////////////////////wAAAAAAAADAAwAAwAAAAPADAAAAAAAA8P////////////////////////////////////////////////////8AAAAAAAAA8AMAAMAAAADwAwAAAAAAAPD/////////////////////////////////////////////////////AAAAAAAAAPADAADAAAAA/AMAAAAAAADw////////////////////////////////////////////////////PwAAAAAAAAD8AwAAwAAAAPwPMAAAAAAA8P///////////////////////////////////////////////////z8AAAAAAAAA/AMAAMAAAAD8DzAAAAAAAMD///////////////////////////////////////////////////8/AAAAAAAAAPwDAADAAAAA/A8wAAAAAADA////////////////////////////////////////////////////PwAAAAAAAAD/AwAAwAAAAPw/8AAAAAAAwP///////////////////////////////////////////////////z8AAAAAAMAA/wMAAMAAAAD/P/AAAAAAAMD///////////////////////////////////////////////////8PAAAAAADAAP8PAADAAAAA/z/wAAAAAADA////////////////////////////////////////////////////D8AAAAAAwMD/DwAAwAAAAP8/8AMAAAAAAP///////////////////////////////////////////////////w8AAAAAAPDA/w8AAMAAAAD/P/ADAAAAAAD///////////////////////////////////////////////////8PAAAAAADwwP8/AADAAADA/z/wAwAAAAAA////////////////////////////////////////////////////DzAAAAAA8MD/P8AAwADAwP//8A8AAAAAAP///////////////////////////////////////////////////w8wAAAAAPzw/z/AAMAAAPD///wPAAAAAAD///////////////////////////////////////////////////8PAAAAAAD88///wAPAAADw///8DwwAAAAA/P//////////////////////////////////////////////////DwwAAAAA/PP//8ADwAAw/P///D8MAAAAAPz//////////////////////////////////////////////////w8MAAAAAP/z///DD8ADMPz///w/DAAAAAD8//////////////////////////////////////////////////8DAAAAAAD/8///ww8AAzz/////PwwAAAAA/P//////////////////////////////////////////////////AwAAAAAA/////88/AAMM//////8MAAAAAPz//////////////////////////////////////////////////8MAAAAAAP////8P/wADz///////AAAAAADw//////////////////////////////////////////////////8DAAwAAAD/////P/8Aw////////wMAADAA8P//////////////////////////////////////////////////AwAPAAAA////////A8P///////8DAADwAPD//////////////////////////////////////////////////wPADwAAAP///////z/z////////AAAA8A/A//////////////////////////////////////////////////8D/A8AAAD//////////////////wAAAPD/wP//////////////////////////////////////////////////w/8PAAAA/P///////////////z8AAADw/8D//////////////////////////////////////////////////wD/DwAAAPz///////////////8/AAAA8D8A//////////////////////////////////////////////////8A/A8AAAD8////////////////DwAAAPwDAP//////////////////////////////////////////////////AMAPAAAA8P///////////////w8AAAD8AAD8////////////////////////////////////////////////PwAADwAAAPD///////////////8DAAAADAAA/P///////////////////////////////////////////////z8AAAwAAADw////////////////AAAAAAAAAPD///////////////////////////////////////////////8PAAAAAAAwwP///////////////wADAAAAwADA////////////////////////////////////////////////AwAAAAAAwMD//////////////z/wAAAAAMAPAP///////////////////////////////////////////////wMAAAAAAAAD//////////////8PPAAAAADAPwD8//////////////////////////////////////////////8AMAAAAAAAD///////////////8z8AAAAAwP8P8P////////////////////////////////////////////8/APwAAAAAAPz8//////////////8PAAAAAMD/////////////////////////////////////////////////D8D/AAAAAADw////////////////AwAAAADA/////////////////////////////////////////////////wP//wAAAAAA8P///////////////wAAAAAAwP////////////////////////////////////////////////////8AAAAAAPD//////////////z8MAAAAAPD/////////////////////////////////////////////////////AAAAAADA////////////////DwAAAADw/////////////////////////////////////////////////////wDAAAAAAP///////////////wMAAAAA8P////////////////////////////////////////////////////8DwAAAAAD8//////////////8AAADAAPz/////////////////////////////////////////////////////A8AAAAAA8P//////////////AAAAwAD8/////////////////////////////////////////////////////w/AAwAAAAD/////////////PwAAAMAA//////////////////////////////////////////////////////8PwAMAAAAA/P///////////w8AAADwAP//////////////////////////////////////////////////////P8ADAAAAAMD///////////8DAAAA8MD////////////////////////////////////////////////////////ADwAAAAAA/P//////////AAAADDzA////////////////////////////////////////////////////////wA8AAAAAAAD/////////DwAAAAA88P///////////////////////////////////////////////////////w8PMAAAwAAA8P///////wMAAAADD/z///////////////////////////////////////////////////////8/P/AAAAAAAAD8/////z8AAAAAAw///////////////////////////////////////////////////////////z/wAAAAAwAA/P////8AAAAAwMDz////////////////////////////////////////////////////////////wAMAAA8AAPz/////AAAAAMDw/////////////////////////////////////////////////////////////8MPAAw8MAD8////PwDAAAAA8P/////////////////////////////////////////////////////////////DPwA8/MAA/P///z8M8AAAAPz/////////////////////////////////////////////////////////////D/8A8PPDw/////8/DzwAAAP//////////////////////////////////////////////////////////////z//A/D//////////8M/A8Dz/////////////////////////////////////////////////////////////////w/A/////////////wPw/P//////////////////////////////////////////////////////////////////wP////////////8A/////////////////////////////////////////////////////////////////////wP/////////////wP///////////////////////////////////////////////////////////////////////P//////////P/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////X1/////7++6v///////////////////////////////////////////////////////////////////////1dVVf////+rqqr+//////////////////////////////////////////////////////////////////////9VVVX///+vqqqq6v////////////////////////////////////////////////////////////////////9f1VVVVf//q6qqqur/////////////////////////////////////////////////////////////////1f//f/1fdVf9/6qqqqqq//+r+v///////////////////////////////////////////////////////////1X3/1VXVX1V/7+qqquqqv7/r/7///////////////////////////////////////////////////////////9VVf91VVVVV9Wvqqqqqqr+q6r+////////////////////////////////////////////////////////////VdVVXVVVVfVVq6qqqqqq/qqq/v///////////////////////////////////////////////////////////1VVVVVVVVXVVauqqqqqqquqqv7///////////////////////////////////////////////////////////9VVVVVVVVV/92q/qqqquqqqur6//////////////////////////////////////////////////////////9fVVVVVVVV1dXfu+urqqqqqqquqv//////////////////////////////////////////////////////////V1VVVVVVVdVV/a+qq6qqqqvqqqr//////////////////////////////////////////////////////////1dVVVVVVVXVVf2vqquqqqqrrqqq//////////////////////////////////////////////////////////9fVVXVVVVV1Vf9v+qrqqqq6qqq6v//////////////////////////////////////////////////////////X19VVVVVVVVX96vrqqqqqqqqquv///////////////////////////////////////////////////////////9fVVVVVVVVd12r/qqqqqqqqur7/////////////////////////////////////////////////////////////1VVVVVVVVVfq6qqqqqqqqr6////////////////////////////////////////////////////////////////VVVVVVXVV+uqqqqqqqv6/////////////////////////////////////////////////////////////////1VVVVVVVVevqqqqqqqq/v/////////////////////////////////////////////////////////////////fV1VVVV1Xr6qqqqrqrv///////////////////////////////////////////////////////////////////19VVdVdVa+rqqqq6v////////////////////////////////////////////////////////////////////9fVVVd1dWvq6qqqvr/////////////////////////////////////////////////////////////////////f1V1VdX1r6qqqqr+/////////////////////////////////////////////////////////////////////39VVVVV9a+qqqqq+///////////////////////////////////////////////////////////////////////VVVVVfWvqqqqqv7//////////////////////////////////////////////////////////////////////1VVVVX9r66qqqr+//////////////////////////////////////////////////////////////////////9VV1VX/a+uqqqq/v//////////////////////////////////////////////////////////////////////V1X9df2/vqqqqv7//////////////////////////////////////////////////////////////////////13VVXX9v67q/7/+/////////////////////////////////////////////////////////////////////3/VXVVV/b+uqqqq/v////////////////////////////////////////////////////////////////////9fVVVVVf2/qqqqqvr/////////////////////////////////////////////////////////////////////X1VVdVX9v6qqqqrq/////////////////////////////////////////////////////////////////////39dXdVf/b+qq666+v////////////////////////////////////////////////////////////////////////3/X/2/+v///////////////////////////////////////////////////////////////////////////////1/9v/r///////////////////////////////////////////////////////////////////////////////9//b/6//////////////////////////////////////////////////////////////////////////////////2//v////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9/Vf////////////////////////////////////+v+v//////////////////////////////////////////X1XV////////////////////////////////////q+r//////////////////////////////////////////19VVf///////////////////////////////////6qq//////////////////////////////////////////9XVVX1///////f////////////////+////////6qqqv//////////////////////////////////////////V1VV1f//////X///////////////v+r//////6+qqqrq////////////////////////////////////////f1VVVVX//////1f1/////////////6uq//////+rqqqqqv///////////////////////////////////////19VVVVV/f////9XVf///////////7+qqv//////q6qqqqr///////////////////////////////////////9fVVVVVfX/////VVXV//////////+qqqr+/////6uqqqqq////////////////////////////////////////V1VVVVXV////f1VVVfX///////+rqqqq+v///7+qqqqqqv///////////////////////////////////////1dVVVVVVf///39VVVVV9f////+rqqqqqqr///+vqqqqqqr///////////////////////////////////////9VVVVVVVX///9fdVVVVVVV9auqqqqqqquq/v//q6qqqqrq////////////////////////////////////////V1VVVVVV////VVVXVVVVVdWqqqqqqrqqqvr//6uqqqqq6v///////////////////////////////////////1dVVVVVVf//f1VVf1VVVVXVqqqqqqqqqqqq//+rqqqq+vv////////////////////////////////////////fV1VVVVX//19VVVddVVVV1aqqqqquqqqqqv7/q6qqrv7//////////////////////////////////////////39VVVXV//9XVdVV1VdVVdWqqqq6qqqqqqr6/6uqqv7/////////////////////////////////////////////VVVV9f//VVV1VVXXX1XVqqq6qqqrqqqq6v+vqqr+/////////////////////////////////////////////1dVVf3/X1VVXVXVVVX9/6uuqqqqqqqqqqr//6qq/v////////////////////////////////////////////9/VVX9/1VVVVdVVVVVXdWqqqqqqqqqqqqq/v+rqv///////////////////////////////////////////////1VV//9VVdVVVXVVVV3Vqqqqqqqqqqqqqv7/q6r///////////////////////////////////////////////9X1f//X1V1VVVVVVVVtaqqqqqqqqqqqvr6/6uq////////////////////////////////////////////////VdX//39VVVVVXVVVV7Wqqqqqqqqqqqqqqv+/+v///////////////////////////////////////////////1f1////VV1VVVVVVVf1qqqqqqqqqqqqqqr+////////////////////////////////////////////////////////1VdXVVVXVVVV1a+qqqqqqqqqqqqq+v//////////////////////////////////////////////////////V1Vff1VVVVVVVdW7qqqqqqqqqqqqqur//////////////////////////////////////////////////////1fVdf9V1VVV1VXVqqqqqqqqqqqqqqr6//////////////////////////////////////////////////////9VddV9X3VVVdVV1aqqqqqqqqqqquqq+v////////////////////////////////////////////////////9fVV1VXX11VVVVVdWqqqqqqqqqqqqqqv7/////////////////////////////////////////////////////V1VXVdX19V9VVVXVqqqqq6qqrqqqqqr+/////////////////////////////////////////////////////1XVVVV1Vd//VXVV1aqqqquqqqqqq6qr+v///////////////////////////////////////////////////39VdVVVXVX1XV/1f9Wqrqqqqqq6uqq6qqr///////////////////////////////////////////////////9/VV1VVVVVVV191d/fqq6qquqququqqqqq/v///////////////////////////////////////////////////1dXVVVVVVVXVf9f/aqqqqqrq6qqqqqqrvr////////////////////////////////////////////////////fVVXVVVVVV1VVXbWqqqqqqqqqqqqqqqrq////////////////////////////////////////////////////9V9VdVVV1VVVVV2Vqqqqqqqqqqqqqqqqqv//////////////////////////////////////////////////f9V/VVVVVdVVVVVVlaqqrqqqrqqquqqqqqv+/////////////////////////////////////////////////1/V31VVVVVVVVVVVZWqqq6qqqqqqqqqqqqu/v////////////////////////////////////////////////9XVVVXV1VVdVVVVVeVqqqqqqqqqqqqqqqqqvr/////////////////////////////////////////////////VXVVXX9VVVVVVVVXtaqqqqqquqqqqqqqqqr+/////////////////////////////////////////////////1VdVVX/VVVdVVVVV7Wqqqqqqqqqqqqqqqqq6v////////////////////////////////////////////////9VV1XVfV1VXVVVVVW1qqqqqqqqqqqqrqqqqur/////////////////////////////////////////////////V1VVVV3VVVdVVdVVpaqqqqqq6qqqqqqqqqr6/////////////////////////////////////////////////19VVVVVVV9XVVXVVaWqqqqqqqqqqqqqqqqq/v////////////////////////////////////////////////9/VVXVVVV/VVVV1VWlqqq6qqqqqqqqqqqqqv////////////////////////////////////////////////////dVdVVVV/9XVdVV9a+quqqqqquqqqrqqu7/////////////////////////////////////////////////////X1VVVV1/9VV1VbWqqrqqqqqqqqq6qur//////////////////////////////////////////////////////99VVVXVf1VddVVVqqqqqqqqqqrqqqrq//////////////////////////////////////////////////////9f1XVVVVVV9XVVVauqqqqqqqqqqqqq6v//////////////////////////////////////////////////////X3XXV1VdVfX3/1Wrqqqqqqquqqqqqvr//////////////////////////////////////////////////////39V1V9VVVV19V99q6qqqqqqqqq/qqr/////////////////////////////////////////////////////////V9X/VVVVVf9f/auqqqqqqq76v6r+/////////////////////////////////////////////////////////3/V/1dVVVVVVdWrqqqqqqqq6r+q+v//////////////////////////////////////////////////////////3/9/1V9VVVVV/7+qquqrqvq/qv7/////////////////////////////////////////////////////////////////VVVVVf2/qur/q6r/r+r//////////////////////////////////////////////////////////////////1VVVVX1/6r6/6///6////////////////////////////////////////////////////////////////////9fVfVV1f///////////////////////////////////////////////////////////////////////////////1f9VdX//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9X/////f9X//////////////////////////////////////////////////////////////////////////39VVX3VV1XV////////////////////////////////////////////////////////////////////////////VVVVVVVV1f///////////////////////////////////////////////////////////////////////////1dVVVVVVfX///////////////////////////////////////////////////////////////////////////9XVVVVVVX9////////////////////////////////////////////////////////////////////////////X1VVVVVV/////////////////////////////////////////////////////////////////////////////19VVVVVVf3///////////////////////////////////////////////////////////////////////////9Xf1VVVVX1////////////////////////////////////////////////////////////////////////////13VVVVVV9f///////////////////////////////////////////////////////////////////////////1d/VVVVVff///////////////////////////////////////////////////////////////////////////9f33/1V///////////////////////////////////////////////////////////////////////////////X3X9/////////////////////////////////////////////////////////////////////////////////9dV/f////////////////////////////////////////////////////////////////////////////////9f3f3/////////////////////////////////////////////////////////////////////////////////f13//////////////////////////////////////////////////////////////////////////////////39d//////////////////////////////////////////////////////////////////////////////////9ff/3/////////////////////////////////////////////////////////////////////////////////X3/9/////////////////////////////////////////////////////////////////////////////////19//f////////////////////////////////////////////////////////////////////////////////9ff/3/////////////////////////////////////////////////////////////////////////////////X3/9//////////////////////////////////////////////////////////////////////////////////9//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+r//////////////////////////////////////////////////////////////////////////////////7/q/////////////////////////////////////////////////////////9f///////////////////////+v6v////////////////////////////////////////////////////////9X9f9/Vf3/////////////////q+r/////////////////////////////////////////////////////////V/VVVVX9////////////q6qqqqrq/////////////////////////////////////////////////////////1ddVVVV/f///////////6uqqqqq6v////////////////////////////////////////////////////////9XX1VVVf3///////////+rqqqqqur/////////////////////////////////////////////////////////X11VVVX9////////////q6qqqqrq/////////////////////////////////////////////////////////1ddVVX1/////////////6uqqqqq6v////////////////////////////////////////////////////////9XVf/1//////////////+rqqqqqur/////////////////////////////////////////////////////////V9X//////////////////////6rq/////////////////////////////////////////////////////////1/1//////////////////////+qqv////////////////////////////////////////////////////////9f1f//////////////////////qqr/////////////////////////////////////////////////////////f93//////////////////////6qq/////////////////////////////////////////////////////////1f1//////////////////////+q6v////////////////////////////////////////////////////////9V9///////////////////////qur/////////////////////////////////////////////////////////Vdf//////////////////////6rq////////////////////////////////////////////////////////f1XV//9V9f////////////////+qqv///////////////////////////////////////////////////////39V1f9XVVX///////////+qqv7/qqr+////////////////////////////////////////////////////////VdX/VVVV//////////+vqqrq/6qq/v////////////////////////////////////////////////////////VVV1VVVf3/////////r6qqqv7qqv///////////////////////////////////////////////////////3/VVVVV1V/9/////////6+qqqq66ur///////////////////////////////////////////////////////9/1dVd1f////////////+rqqqqqurq////////////////////////////////////////////////////////f9VVVf3/////////////6/+vqqrq6v/////////////////////////////////////////////////////////XdXX9/////////////////6uq6ur/////////////////////////////////////////////////////////19fV//////////////////+/qurq/////////////////////////////////////////////////////////9dX3////////////////////6rq+v/////////////////////////////////////////////////////////fddX///9//////////////7+q6vr//////////////////////////////////////////////////////////91V////f/3//////+////+vqur+//////////////////////////////////////////////////////////91Vf///1/9//////+v////q6rq/v//////////////////////////////////////////////////////////VVX1//9V9f//////q/7//6qq6v///////////////////////////////////////////////////////////1VVVVVVVdX//////6qq/6uqqur////////////////////////////////////////////////////////////VVVVVVVXV/////7+qqqqqqqrq////////////////////////////////////////////////////////////1VVVVVVVVf////+/qqqqqqq66v///////////////////////////////////////////////////////////9VVVVVVVVX/////r6qqqqqqqur///////////////////////////////////////////////////////////9VV1VVVVVV/f///6+qqqqqqqrq////////////////////////////////////////////////////////////VVVVVVVVVf3///+rqqqqqqqq6v///////////////////////////////////////////////////////////1VVVVVVVVX9////q6qqqqqqqur///////////////////////////////////////////////////////////9VX1VVVVVV/f///6uqqqqqqqrq////////////////////////////////////////////////////////////VXdVVVVVVf3///+rqqqqqqqq6v///////////////////////////////////////////////////////////1VXVVVVVVX/////q6qqqqqqqur///////////////////////////////////////////////////////////9VVVdVVVVV/f///6+qqqqqqqrq////////////////////////////////////////////////////////////VVVdVVVVdf3///+7qqqqqqqu6v///////////////////////////////////////////////////////////1VV1VVVVV/9////q6qqqrqqrur///////////////////////////////////////////////////////////9VVVX1/39V/f///6u6quqqqq7q////////////////////////////////////////////////////////////VVVVVVVVVf3///+rqqqqqqqu6v///////////////////////////////////////////////////////////1VVVVVVVVX9////qqqqqqqqrvr///////////////////////////////////////////////////////////9fV1VVVVVV/f///6qqqqqqqq7+/////////////////////////////////////////////////////////////1dVVVVVVf3///+qqqqqqqr+//////////////////////////////////////////////////////////////9fVVVVVVX9////qqqqqqqq/v//////////////////////////////////////////////////////////////X1VVVVVV/f///6qqqqqqqv7//////////////////////////////////////////////////////////////19VVVVVVf3///+qqqqqqqr+//////////////////////////////////////////////////////////////9fVVVVVVX9////qqqqqqqq/v//////////////////////////////////////////////////////////////X1VVVVVV/f///6qqqqqqqv///////////////////////////////////////////////////////////////39VVVVVVf////+rqqqqqur/////////////////////////////////////////////////////////////////V1VVVdX/////r6qqqqr6/////////////////////////////////////////////////////////////////39VVVX9/////7+qqqqq////////////////////////////////////////////////////////////////////fVX9////////q6qq+v//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////";
let _pandoraExactRegionBytes = null;
const _getPandoraExactRegion = (nx, ny) => {
  if (!_pandoraExactRegionBytes) {
    const raw = atob(PANDORA_EXACT_REGION_2BIT);
    _pandoraExactRegionBytes = Uint8Array.from(raw, ch => ch.charCodeAt(0));
  }
  const [w, h] = PANDORA_EXACT_REGION_SIZE;
  const x = Math.min(w - 1, Math.max(0, Math.floor(nx * w)));
  const y = Math.min(h - 1, Math.max(0, Math.floor(ny * h)));
  const i = y * w + x;
  const region = _pandoraExactRegionBytes[i >> 2] >> (i & 3) * 2 & 3;
  return region < 3 ? region : -1;
};
const MIA_EXACT_REGION_SIZE = [256, 384];
const MIA_EXACT_REGION_2BIT = "/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////z8AAPD//////////////////////////////////////////////////////////////////////////////w8AAAAAwP///////////////////////////////////////////////////////////////////////////w8AAAAAAADA//////////////////////////////////////////////////////////////////////////8AAAAAAAAAAPD///////////////////////////////////////////////////////////////////////8PAAAAAAAAAAAA////////////////////////////////////////////////////////////////////////AAAAAAAAAAAAAPD/////////////////////////////////////////////////////////////////////DwAAAAAAAAAAAADA/////////////////////////////////////////////////////////////////////wAAAAAAAAAAAAAAAPz//////////////////////////////////////////////////////////////////z8AAAAAAAAAAAAAAADw//////////////////////////////////////////////////////////////////8DAAAAAAAAAAAAAAAAAP//////////////////////////////////////////////////////////////////AAAAAAAAAAAAAAAAAAD8////////////////////////////////////////////////////////////////PwAAAAAAAAAAAAAAAAAA8P///////////////////////////////////////////////////////////////w8AAAAAAAAAAAAAAAAAAPz///////////////////////////////////////////////////////////////8DAAAAAAAAAAAAAAAAAAD8//////////////////////////////////////////////////////////////8/AAAAAAAAAAAAAAAAAAAA/P//////////////////////////////////////////////////////////////PwAAAAAAAAAAAAAAAAAAAPz//////////////////////////////////////////////////////////////w8AAAAAAAAAAAAAAAAAAAD///////////////////////////////////////////////////////////////8DAAAAAAAAAAAAAAAAAAAA////////////////////////////////////////////////////////////////AAAAAAAAAAAAAAAAAAAAAP//////////////////////////////////////////////////////////////PwAAAAAAAAAAAAAAAAAAAAD//////////////////////////////////////////////////////////////z8AAAAAAAAAAAAAAAAAAAAA//////////////////////////////////////////////////////////////8PAAAAAAAAAAAAAAAAAAAAwP//////////////////////////////////////////////////////////////AwAAAAAAAAAAAAAAAAAAAMD//////////////////////////////////////////////////////////////wMAAAAAAAAAAAAAAAAAAADA//////////////////////////////////////////////////////////////8AAAAAAAAAAAAAAAAAAAAAwP//8P//////////////////////////////////////////////////////////AAAAAAAAAAAAAAAAAAAAAMD/P/D/////////////////////////////////////////////////////////PwAAAAAAAAAAAAAAAAAAAADA/w/A/////////////////////////////////////////////////////////z8AAAAAAAAAAAAAAAAAAAAAwP8DAP////////////////////////////////////////////////////////8PAAAAAAAAAAAAAAAAAAAAAMD/AwD/////////////////////////////////////////////////////////DwAAAAAAAAAAAAAAAAAAAADA/wAA/P///////////////////////////////////////////////////////wMAAAAAAAAAAAAAAAAAAAAAwD8AAPz///////////////////////////////////////////////////////8DAAAAAAAAAAAAAAAAAAAAAMAPAADw////////////////////////////////////////////////////////AwAAAAAAAAAAAAAAAAAAAADAAwAA8P///////////////////////////////////////////////////////wAAAAAAAAAAAAAAAAAAAAAAwAMAAPD///////////////////////////////////////////////////////8AAAAAAAAAAAAAAAAAAAAAAMAAAADA////////////////////////////////////////////////////////AAAAAAAAAAAAAAAAAAAAAAAAAAAAwP//////////////////////////////////////////////////////PwAAAAAAAAAAAAAAAAAAAAAAAAAAAMD//////////////////////////////////////////////////////z8AAAAAAAAAAAAAAAAAAAAAAAAAAAAA//////////////////////////////////////////////////////8/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAP//////////////////////////////////////////////////////PwAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//////////////////////////////////////////////////////w8AAAAAAAAAAAAAAAAAAAAAAAAAAAAA//////////////////////////////////////////////////////8PAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPz/////////////////////////////////////////////////////DwAAAAAAAAAAAAAAAAAAAAADAAAAAAD8/////////////////////////////////////////////////////w8AAAAAADwAAAAAAAAAAAAAAwAAAAAA/P////////////////////////////////////////////////////8PAAAAAAA8AAAAAwAAAAAAAAMAAAAAAPz/////////////////////////////////////////////////////DwAAAAAAPAAAAAMAAAAAAAAPAAAAAAD8/////////////////////////////////////////////////////w8AAAAAADwAAAADAAAAAAwADwAAAAAA/P////////////////////////////////////////////////////8PAAAAAAA/AAwADwAAAAAMAD8AAAAAAPz/////////////////////////////////////////////////////DwAAAAAA/wAMAA8AAAAAPwA/AAAAAAD8/////////////////////////////////////////////////////w8AAAAAAP8APAAPAAAAwD8APwAAAAAA/P////////////////////////////////////////////////////8PAAAAwAD/Az8APwAAwPD/AP8AAAAAAPz/////////////////////////////////////////////////////DwAAAMDD/wP/wD8AAPD8/wP/AAAAAAD8/////////////////////////////////////////////////////w8AAADAw/8P/8M/AAD8//8//wMAAAAA/P////////////////////////////////////////////////////8PAAAAwM//P//PPwww//////8DAAAAAPz/////////////////////////////////////////////////////DwAAAMD///////8//P//////DwAAAAD8/////////////////////////////////////////////////////w8AAADA////////P////////w8AAAAA/P////////////////////////////////////////////////////8PAAAAwPz///////////////8/AAAAAPz/////////////////////////////////////////////////////DwAAAMD8////////////////PwAAAAD8/////////////////////////////////////////////////////z8AAADA/P///////////////w8AAAAA//////////////////////////////////////////////////////8/AAAAAPz///////////////8PAAAAAP//////////////////////////////////////////////////////PwAAAAD8////////////////DwAAAAD//////////////////////////////////////////////////////z8AAAAA8P///////////////w8AAAAA////////////////////////////////////////////////////////AAAAAPD///////////////8PAAAAAP///////////////////////////////////////////////////////wAAAADw////////////////DwAAAMD///////////////////////////////////////////////////////8AAAAA8P///////////////w8AAADA////////////////////////////////////////////////////////AwAAAMD///////////////8DAAAA8P///////////////////////////////////////////////////////wMAAADA////////////////AwAAAPD///////////////////////////////////////////////////////8DAAAAwP///////////////wMAAAD8////////////////////////////////////////////////////////DwAAAMD///////////////8DAAAA/P///////////////////////////////////////////////////////w8AAAAA////////////////AAAAAPz///////////////////////////////////////////////////////8/AAAAAP///////////////wAAAAD/////////////////////////////////////////////////////////PwAAAAD///////////////8AAAAA//////////////////////////////////////////////////////////8AMAAA/P////////////8/AAAAAP//////////////////////////////////////////////////////////ADAAAPz/////////////PwAAAMD//////////////////////////////////////////////////////////wMwAADw/////////////w8AAADA//////////////////////////////////////////////////////////8D8AAMwP////////////8PPAAA8P//////////////////////////////////////////////////////////D/AAPMD/////////////AzwADPD//////////////////////////////////////////////////////////z/wAD/A/////////////wA/AAz8//////////////////////////////////////////////////////////8/8AP/wP/////////////APwAP/P////////////////////////////////////////////////////////////AD/8P/////////////wD/AD//////////////////////////////////////////////////////////////zA//P//////////////A/8A//////////////////////////////////////////////////////////////8w//P//////////////8P/zP//////////////////////////////////////////////////////////////8//////////////////z///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////f//////////////////////////////////////////////////////////////////////////////////X/X//3/V/////////////////////////////////////////////////////////////////////////////1XV//9fVf///////////////////////////////////////////////////////////////////////////39VVf//VVX9//////////////////////////////////////////////////////////////////////////9fVVX1f1VV9f//////////////////////////////////////////////////////////////////////////V1VVVVdVVdX//////////////////////////////////////////////////////////////////////////1VVVVVXVVVV/////////////////////////////////////////////////////////////////////////39VVVXVV1VVVf3///////////////////////////////////////////////////////////////////////9/VVVV9V9VVVX9////////////////////////////////////////////////////////////////////////X1VVVf1/VVVV9f///////////////////////////////////////////////////////////////////////1dVVVX//1VVVdX///////////////////////////////////////////////////////////////////////9VVVVV//9VVVXV////////////////////////////////////////////////////////////////////////VVVVVf9/VVVVVf//////////////////////////////////////////////////////////////////////f1VVVamqqmpVVVX9/////////////////////////////////////////////////////////////////////39VVVWpqqpqVVVV/f////////////////////////////////////////////////////////////////////9fVVVVqaqqalVVVfX/////////////////////////////////////////////////////////////////////V1VVVamqqmpVVVXV/////////////////////////////////////////////////////////////////////1dVVVWpqqrqVVVV1f////////////////////////////////////////////////////////////////////9VVVVVqaqq6lVVVVX/////////////////////////////////////////////////////////////////////VVVVVamqqupVVVVV////////////////////////////////////////////////////////////////////f1VVVVWpqqrqVVVVVf3//////////////////////////////////////////////////////////////////39VVVVVqaqq6lVVVVX9//////////////////////////////////////////////////////////////////9fVVVVVamqqupVVVVV9f//////////////////////////////////////////////////////////////////V1VVVVWrqqqqVVVVVfX//////////////////////////////////////////////////////////////////1dVVVVVq6qqqlVVVVXV//////////////////////////////////////////////////////////////////9VVVVVVf3///9VVVVVVf//////////////////////////////////////////////////////////////////VVVVVVX/////VVVVVVX/////////////////////////////////////////////////////////////////f1VVVVVV/////1VVVVVV/f///////////////////////////////////////////////////////////////39VVVVVVf////9VVVVVVf3///////////////////////////////////////////////////////////////9fVVVVVVX/////VVVVVVX1////////////////////////////////////////////////////////////////X1VVVVVV/////1VVVVVV9f///////////////////////////////////////////////////////////////1dVVVVVVf////9VVVVVVdX///////////////////////////////////////////////////////////////9XVVVVVVX/////VVVVVVXV////////////////////////////////////////////////////////////////VVVVVVVV/////1VVVVVVVf///////////////////////////////////////////////////////////////1VVVVVVVf////9VVVVVVVX//////////////////////////////////////////////////////////////39VVVVVVVX/////VVVVVVVV/f////////////////////////////////////////////////////////////9/VVVV1f//////////V1VVVfX/////////////////////////////////////////////////////////////X1VVVdX//////////1dVVVX1/////////////////////////////////////////////////////////////19VVVXV//////////9XVVVV1f////////////////////////////////////////////////////////////9XVVVV1f//////////X1VVVdX/////////////////////////////////////////////////////////////V1VVVfX//////////19VVVVV/////////////////////////////////////////////////////////////1VVVVX1//////////9fVVVVVf////////////////////////////////////////////////////////////9VVVVV9f//////////f1VVVVX9//////////////////////////////////////////////////////////9/VVVVVf3//////////39VVVVV/f//////////////////////////////////////////////////////////f1VVVVX9////////////VVVVVfX//////////////////////////////////////////////////////////19VVVVV/////////////1VVVVX1//////////////////////////////////////////////////////////9XVVVVVf////////////9XVVVV1f//////////////////////////////////////////////////////////V1VVVdX/////////////V1VVVdX//////////////////////////////////////////////////////////1VVVVXV/////////////19VVVVV//////////////////////////////////////////////////////////9VVVVV9f////////////9fVVVVVf3///////////////////////////////////////////////////////9/VVVVVfX/////////////f1VVVVX9////////////////////////////////////////////////////////X1VVVVX9/////////////39VVVVV9f///////////////////////////////////////////////////////19VVVVV/f//////////////VVVVVdX///////////////////////////////////////////////////////9XVVVVVf///////////////1VVVVXV////////////////////////////////////////////////////////VVVVVdX///////////////9XVVVVVf///////////////////////////////////////////////////////1VVVVXV////////////////V1VVVVX9/////////////////////////////////////////////////////39VVVVV9f///////////////19VVVVV/f////////////////////////////////////////////////////9/VVVVVfX///////////////9fVVVVVfX/////////////////////////////////////////////////////X1VVVVX9////////////////f1VVVVXV/////////////////////////////////////////////////////1dVVVVV/f///////////////39VVVVV1f////////////////////////////////////////////////////9XVVVVVf//////////////////VVVVVVX/////////////////////////////////////////////////////VVVVVVX//////////////////1dVVVVV/f///////////////////////////////////////////////////1VVVVXV//////////////////9XVVVVVf3//////////////////////////////////////////////////39VVVVV1f//////////////////X1VVVVX1//////////////////////////////////////////////////9/VVVVVfX//////////////////19VVVVV7f//////////////////////////////////////////////////r1VVVVX1/////////////////+9/VVVVVer//////////////////////////////////////////////////6t6VVVV/av6/////////////6/qf1VVVa2u///////////////////////////////////////////////////7q1pVVf+rqvr//////////6uqqv9VVaWqr////////////////////////////////////////////////////vqqqqr/qqqqqvr/////r6qquqr/qqqqrr/+////////////////////////////////////////////////v/7++quq/6quqqqqqqqqqqqqqvqq/6u6rr7+/v///////////////////////////////////////////////9+6/vrr7/+qrqqqqquqqqqqqqr6qv7r+rr+rvf///////////////////////////////////////////////9fqb/+++v/qq+qq6qrqqrqquqq+qv+7/v6/mrV////////////////////////////////////////////////V5Wq//77v6qvqq+qq6qq6qrqqvqr/u/7+6pW1f///////////////////////////////////////////////1VVrar++7/qr+qv6qvqq+qr6qv6r/q//6tqVVX///////////////////////////////////////////////9VVVWtqv6/+q/qr+qv6qvqq/qr+q/6v6p6VVVV/f//////////////////////////////////////////////VVVVVVX9r/qv+q/qr+qr+q/6r/q/+v9VVVVVVf///////////////////////////////////////////////1dVVVVV/a/+r/qv+q/6r/qv+q/6//r/VVVVVdX///////////////////////////////////////////////9/VVVVVf+v/6/+r/qv+q/6r/q/+v/q/1dVVVX1/////////////////////////////////////////////////1VVVVX/r+q//q/+r/qv+r/6v/qr+v9XVVVV//////////////////////////////////////////////////9/VVVV/1eqqv+v/r/+v/6//v+q6tX/V1VV/f///////////////////////////////////////////////////39V9f9XVauqqv6//r/+v66qqlXV/19V/f//////////////////////////////////////////////////////////V1VVraqqqqqqqqqq6lVVVf///////////////////////////////////////////////////////////////1VVVVVVvaqqqqr6VVVVVVX///////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVVVVVV////////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVVVVVf3//////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVVVVVX9/////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVVVVV/f////////////////////////////////////////////////////////////9/VVVVVVVVVVVVVVVVVVVVVf3/////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVVVVVX1/////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVVVVV9f////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVVVVVfX/////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVVVVVVX1/////////////////////////////////////////////////////////////19VVVVVVVVVVVVVVVVVVVVV1f////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVVVVVdX/////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVVXV/////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVVVVVVVV1f////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVVVVVVVVX/////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVVVV/////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVVVVVVVVf////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVVVVVVVVX/////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVVVVVVVV/f///////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVVVVVVVVf3//////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVVVVVVVX9//////////////////////////////////////////////////////////9/VVVVVVVVVVVVVVVVVVVVVVVV/f//////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVVVVVVVVfX//////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVVVVVVVX1//////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVVVVVVVV9f//////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVVVVVVVVVfX//////////////////////////////////////////////////////////19VVVVVVVVVVVVVVVVVVVVVVVXV//////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVVVVVVVV1f//////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVVVVVdX//////////////////////////////////////////////////////////1dfVVVVVVVVVVVVVVVVVVVVVdXV//////////////////////////////////////////////////////////9XX1VVVVVVVVVVVVVVVVVVVVXVVf//////////////////////////////////////////////////////////11dfVVVVVVVVVVVVVVVVVVV11Vf//////////////////////////////////////////////////////////99XX31VVVVVVVVVVVVVVVVf9dX3////////////////////////////////////////////////////////////V1999VVVVVVVVVVVVfVVX/XV//////////////////////////////////////////////////////////////9XffVVX31VVVVVV1/1VX/19f//////////////////////////////////////////////////////////////X3/1VV991Vf11Vd/9VV/9f////////////////////////////////////////////////////////////////9/9dVffdVX9dVXf/VX/f/////////////////////////////////////////////////////////////////////VX33VV/3VV3/V9////////////////////////////////////////////////////////////////////////3991Vf91Vf/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////v/////+/+v///////////////////////////////////////////////////////////////////////////7+qqqqqqvr/////r/7///+r/v////////////////////////////////////////////////////////////+/qqqqqqr6/////6+qqqqqqvr/////////////////////////////////////////////////////////////r6qqqqqq+v////+vqqqqqqr6/////////////////////////////////////////////////////////////6+qqqqqqvr/////r6qqqqqq+v////////////////////////////////////////////////////////////+vqqqqqqr6/////6+qqqqqqvr/////////////////////////////////////////////////////////////r6qqqqqq+v////+vqqqqqqr6/////////////////////////////////////////////////////////////6+qqqqqqvr/////r6qqqqqq+v////////////////////////////////////////////////////////////+vqqqqqqr6/////6+qqqqqqur/////////////////////////////////////////////////////////////q6qqqqqq+v////+vqqqqqqrq/////////////////////////////////////////////////////////////6uqqqqqqv7/////r6qqqqqq6v////////////////////////////////////////////////////////////+rqqqqqqr+/////6+qqqqqqur/////////////////////////////////////////////////////////////q6qqqqqq/v////+/qqqqqqrq/////////////////////////////////////////////////////////////6uqqqqqqv7/////v6qqqqqq6v////////////////////////////////////////////////////////////+rqqqqqqr+/////7+qqqqqqur/////////////////////////////////////////////////////////////qqqqqqqq/v////+/qqqqqqqq/////////////////////////////////////////////////////////////6qqqqqqqv7/////v6qqqqqq6v3//////////////////////////////////////////////////////////1+qqqqqqqrW/////5eqqqqqqqrV//////////////////////////////////////////////////////////9VqqqqqqqqVv3//3+VqqqqqqqqVf3///////////////////////////////////////////////////////9fVaqqqqqqqlb9//9/laqqqqqqqlX1////////////////////////////////////////////////////////X1WqqqqqqqpW/f//f5WqqqqqqqpV9f///////////////////////////////////////////////////////19VqqqqqqqqVv3//1+VqqqqqqqqVf3///////////////////////////////////////////////////////9/VamqqqqqqlX9//9fVaqqqqqqelX9////////////////////////////////////////////////////////f1WVqqqqqnpV/f//f1WtqqqqqldV/f///////////////////////////////////////////////////////39VVamqqqpWVf3//39VlaqqqmpVVf3/////////////////////////////////////////////////////////VVXVqqrqVVX9//9/VVWrqqpVVVX//////////////////////////////////////////////////////////1VVVVWrWlVV/f//f1VVpepVVVVV//////////////////////////////////////////////////////////9VVVVVVVVVVf3//39VVVVVVVVVVf//////////////////////////////////////////////////////////VVVVVVVVfVX9//9/VX1VVVVVVdX//////////////////////////////////////////////////////////1dVVVV/1X9V/f//f1X/V/1VVVXV//////////////////////////////////////////////////////////9XVVXV1f91Vf3//39VV/3XV1VV1f//////////////////////////////////////////////////////////V1VV1VV/dVX///9/VVf9VVdVVfX//////////////////////////////////////////////////////////19VVdXV/3VV////f1Vd/VdXVVX1//////////////////////////////////////////////////////////9fVVXVff93Vf////9V3d3dVVVV9f//////////////////////////////////////////////////////////X1VVVd93XVX/////VX3d9VVVVfX//////////////////////////////////////////////////////////19VVVXVdVVV/////1VV31dVVVX9//////////////////////////////////////////////////////////9/VVVV1fVVVf////9VVVdXVVVV/f//////////////////////////////////////////////////////////f1VVVfXVVVX/////VdVXX1VVVf3//////////////////////////////////////////////////////////39VVVV11VXV/////1XVV19VVVX9//////////////////////////////////////////////////////////9/VVVVXdVX1f////9VVVVVVVVV/////////////////////////////////////////////////////////////1VVVf31VdX/////V1VdV1VVVf////////////////////////////////////////////////////////////9VVVXVX1XV/////1dV9VVVVVX/////////////////////////////////////////////////////////////VVVV1X9V1f////9XVf9XVVVV/////////////////////////////////////////////////////////////1VVVXXVVfX/////V9VXX1VVVf////////////////////////////////////////////////////////////9VVVX99VX1/////1dVX19VVdX/////////////////////////////////////////////////////////////V1VV1X9V9f////9fVf1XVVXV/////////////////////////////////////////////////////////////1dVVVV/VfX/////X1X9VVVV1f////////////////////////////////////////////////////////////9XVVXV9VX1/////19VV1dVVdX/////////////////////////////////////////////////////////////V1VVdfVV9f////9fVV9fVVXV/////////////////////////////////////////////////////////////1dVVdV/VfX/////X1X9V1VV1f////////////////////////////////////////////////////////////9XVVVVf1X1/////19V/VVVVdX/////////////////////////////////////////////////////////////V1VV1fVV9f////9fVVdXVVXV/////////////////////////////////////////////////////////////1dVVfX/V/X/////X9X/X1VV1f////////////////////////////////////////////////////////////9VVVVVVVX1/////1dVVVVVVdX/////////////////////////////////////////////////////////////VVVVVVVV1f////9XVVVVVVVV/////////////////////////////////////////////////////////////1VVVVVVVdX/////V1VVVVVVVf////////////////////////////////////////////////////////////9VVVVVVVXV/////1VVVVVVVVX/////////////////////////////////////////////////////////////VVVVVVVVVf////9VVVVVVVVV/////////////////////////////////////////////////////////////1VVVVVVVVX/////VVVVVVVVVf////////////////////////////////////////////////////////////9VVVVVVVVV/////1VVVVVVVVX/////////////////////////////////////////////////////////////VVVVVVVVVf///39VVVVVVVVV/////////////////////////////////////////////////////////////1VVVVVVVVX9//9/VVVVVVVVVf////////////////////////////////////////////////////////////9VVVVVVVVV/f//f1VVVVVVVVX/////////////////////////////////////////////////////////////VVVVVVVVVf3//39VVVVVVVXV/////////////////////////////////////////////////////////////1dVVVVVVVX9//9/VVVVVVVV1f////////////////////////////////////////////////////////////9XVVVVVVVV/f//f1VVVVVVVfX/////////////////////////////////////////////////////////////X1VVVVVVVf3//39VVVVVVVX1/////////////////////////////////////////////////////////////19VVVVVVVX9//9/VVVVVVVV/f////////////////////////////////////////////////////////////9/VVVVVVVV/f//f1VVVVVVVf3/////////////////////////////////////////////////////////////f1VVVVVVVf///39VVVVVVVX///////////////////////////////////////////////////////////////9VVVVVVVX/////VVVVVVXV////////////////////////////////////////////////////////////////V1VVVVVV/////1VVVVVV1f///////////////////////////////////////////////////////////////19VVVVVVf////9VVVVVVfX///////////////////////////////////////////////////////////////9/VVVVVdX/////V1VVVVX9/////////////////////////////////////////////////////////////////1VVVVX1/////19VVVXV//////////////////////////////////////////////////////////////////9fVVVV//////9/VVVV9f///////////////////////////////////////////////////////////////////1dV/f///////19V1f//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////";
let _miaExactRegionBytes = null;
const _getMiaExactRegion = (nx, ny) => {
  if (!_miaExactRegionBytes) {
    const raw = atob(MIA_EXACT_REGION_2BIT);
    _miaExactRegionBytes = Uint8Array.from(raw, ch => ch.charCodeAt(0));
  }
  const [w, h] = MIA_EXACT_REGION_SIZE;
  const x = Math.min(w - 1, Math.max(0, Math.floor(nx * w)));
  const y = Math.min(h - 1, Math.max(0, Math.floor(ny * h)));
  const i = y * w + x;
  const region = _miaExactRegionBytes[i >> 2] >> (i & 3) * 2 & 3;
  return region < 3 ? region : -1;
};
const UNDINE_EXACT_REGION_SIZE = [256, 384];
const UNDINE_EXACT_REGION_2BIT = "////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////AwAA////////////////////////////////////////////////////////////////////////////////PwAAAAD/////////////////////////////////////////////////////////////////////////////PwAAAAAAAP///////////////////////////////////////////////////////////////////////////wAAAAAAAADA/////////////////////////////////////////////////////////////////////////wMAAAAAAAAAAPz//////////////////////////////////////////////////////////////////////z8AAAAAAAAAAADA//////////////////////////////////////////////////////////////////////8DAAAAAAAAAAAAAPz/////////////////////////////////////////////////////////////////////AAAAAAAAAAAAAADw////////////////////////////////////////////////////////////////////DwAAAAAAAAAAAAAAAP///////////////////////////////////////////////////////////////////wAAAAAAAAAAAAAAAAD8/////////////////////////////////////////////////////////////////z8AAAAAAAAAAAAAAAAA8P////////////////////////////////////////////////////////////////8PAAAAAAAAAAAAAAAAAMD/////////////////////////////////////////////////////////////////AwAAAAAAAAAAAAAAAAAA/////////////////////////////////////////////////////////////////wAAAAAAAAAAAAAAAAAAAPz//////////////////////////////////////////////////////////////w8AAAAAAAAAAAAAAAAAAADw//////////////////////////////////////////////////////////////8PAAAAAAAAAAAAAAAAAAAAwP//////////////////////////////////////////////////////////////AwAAAAAAAAAAAAAAAAAAAMD//////////////////////////////////////////////////////////////wAAAAAAAAAAAAAAAAAAAAAA/////////////////////////////////////////////////////////////z8AAAAAAAAAAAAAAAAAAAAAAPz///////////////////////////////////////////////////////////8PAAAAAAAAAAAAAAAAAAAAAAD8////////////////////////////////////////////////////////////AwAAAAAAAAAAAAAAAAAAAAAA8P///////////////////////////////////////////////////////////wAAAAAAAAAAAAAAAAAAAAAAAMD///////////////////////////////////////////////////////////8AAAAAAAAAAAAAAAAAAAAAAADA//////////////////////////////////////////////////////////8/AAAAAAAAAAAAAAAAAAAAAAAAAP//////////////////////////////////////////////////////////PwAAAAAAAAAAAAAAAAAAAAAAAAD//////////////////////////////////////////////////////////w8AAAAAAAAAAAAAAAAAAAAAAAAA/P////////////////////////////////////////////////////////8DAAAAAAAAAAAAAAAAAAAAAAAAAPz/////////////////////////////////////////////////////////AwAAAAAAAAAAAAAAAAAAAAAAAAD8/////////////////////////////////////////////////////////wAAAAAAAAAAAAAAAAAAAAAAAAAA8P////////////////////////////////////////////////////////8AAAAAAAAAAAAAAAAAAAAAAAAAAPD/////////////////////////////////////////////////////////AAAAAAAAAAAAABAAAAAAAAAAAADA////////////////////////////////////////////////////////PwAAAAAAAAAAAFVVFQAAAAAAAAAAwP///////////////////////////////////////////////////////z8AAAAAAAAAAEBVVRUAAAAAAAAAAMD///////////////////////////////////////////////////////8/AAAAAAAAQABAVVUVAAAAAAAAAAAA////////////////////////////////////////////////////////DwAAAAAAAEAAQFVVFQAAAAAAAAAAAP///////////////////////////////////////////////////////w8AAAAAAABQAFBVVRUABAAAAAAAAAD///////////////////////////////////////////////////////8PAAAAAAAAUABQVVUVABQAAAAAAAAA////////////////////////////////////////////////////////AwAAAAAAAFQAUFVVVQAUAAAAAAAAAPz//////////////////////////////////////////////////////wMAAAAAAABUAFBVVVUAVAAAAAAAAAD8//////////////////////////////////////////////////////8DAAAAAAAAVQBUVVVVAFQAAAAAAAAA/P//////////////////////////////////////////////////////AwAAAAAAAFUAVFVVVQBVAQAAAAAAAPz//////////////////////////////////////////////////////wMAAAAAAEBVAFRVVVUAVQEAAAAAAAD8//////////////////////////////////////////////////////8AAAAAAABAVQFUVVVVAFUFAAAAAAAA/P//////////////////////////////////////////////////////AAAAAAAAUFUBVFVVVUBVBQAAAAAAAPD//////////////////////////////////////////////////////wAAAAAAEFBVAVRVVVVAVQUAAAAAAADw//////////////////////////////////////////////////////8AAAAAAABQVQVUVVUVUFUVEAAAAAAA8P//////////////////////////////////////////////////////AAAAAAAEVFUFVFVVFVBVFRAAAAAAAPD//////////////////////////////////////////////////////wAAAAAAFFRVFVRVVRVUVRVQAAAAAADw//////////////////////////////////////////////////////8AAAAAABVUVVVUVVUVVVVVUAAAAAAA8P//////////////////////////////////////////////////////AAAAAAAVVVVVVFVVVVVVVVQBAAAAAPD//////////////////////////////////////////////////////wAAAABAFVVVVVVVVVVVVVVUAQAAAADw//////////////////////////////////////////////////////8AAAAAQBVVVVVVVVVVVVVVVQUAAAAA8P//////////////////////////////////////////////////////AAAAAFBVVVVVVVVVVVVVVVUFAAAAAPD//////////////////////////////////////////////////////wAAAABQVVVVVVVVVVVVVVVVBQAAAAD8//////////////////////////////////////////////////////8AAAAAUFVVVVVVVVVVVVVVVRUAAAAA/P//////////////////////////////////////////////////////AAAAAFBVVVVVVVVVVVVVVVUVAAAAAPz//////////////////////////////////////////////////////1UFAABQVdX/VVVVVVVV/19VFQAAAFVVVf3/////////////////////////////////////////////////VVVVFQAAUFX//19VVVVV9f//VxUAAEBVVVX9/////////////////////////////////////////////////1VVVRUAAFD1//9fVVVVVfX//18VAABAVVVV//////////////////////////////////////////////////9XVVUVAABQ/f//f1VVVVX9////FQAAQFVV1f//////////////////////////////////////////////////X1VVFQAAUP///39VVVVV/f///xUAAEBVVdX//////////////////////////////////////////////////39VVRUAAFD9//9/VVVVVf3///8VAABAVVX1////////////////////////////////////////////////////VVUVAABQ/f//f1VVVVX9////BQAAQFVV/f///////////////////////////////////////////////////1dVFQAAUP3//39VVVVV/f//fwUAAEBVVf////////////////////////////////////////////////////9fVRUAAFD1//9/VVVVVf3//38FAABAVfX/////////////////////////////////////////////////////f1UVAABA9f//f1VVVVX1//9fBQAAQFX9//////////////////////////////////////////////////////9XFQAAQNX//19VVVVV9f//VwEAAEBV////////////////////////////////////////////////////////UxUAAEBV//9fVVVVVdX//1UBAABAFf///////////////////////////////////////////////////////wMVAAAAVf3/V1VVVVXV/39VAAAAQAH///////////////////////////////////////////////////////8DAAAAEFTV/1VVVVVVVf1VVRAAAAAA////////////////////////////////////////////////////////AwAAAFBVVVVVVVVVVVVVVVUVAAAAAP///////////////////////////////////////////////////////wMAAABQVVVVVVVVVVVVVVVVBQAAAAD///////////////////////////////////////////////////////8DAAAAQFVVVVVVVVVVVVVVVQUAAAAA////////////////////////////////////////////////////////AwAAAEBVVVVVVVVVVVVVVVUFAAAAAP///////////////////////////////////////////////////////wMAAAAAVVVVVVVVVVVVVVVVAQAAAAD///////////////////////////////////////////////////////8DAAAAAFVVVVVVVVVVVVVVVQEAAAAA/P//////////////////////////////////////////////////////AwAAAABUVVVVVVVVVVVVVVUAAAAAAPz//////////////////////////////////////////////////////wMAAAAAVFVVVVVVVVVVVVVVAAAAAAD8//////////////////////////////////////////////////////8DAAAAAFBVVVVVVVVVVVVVFQAAAAAA/P//////////////////////////////////////////////////////AwAAAABAVVVVVVVVVVVVVQUAAAAAAPz//////////////////////////////////////////////////////wMAAAAAAFRVVVVVVVVVVVUAAAAAAAD8//////////////////////////////////////////////////////8DAAAAAABQVVVVVVVVVVUVAAAAAAAA/P//////////////////////////////////////////////////////AwAAAAAAAFVVVVVVVVVVAQAAAAAAAPz//////////////////////////////////////////////////////wMAAAAAAABQVVVVVVVVFQAAAAAAAADw//////////////////////////////////////////////////////8DAAAAAAAAAFRVVVVVVQAAAAAAAAAA8P//////////////////////////////////////////////////////AwAAAAAAAAAAUFVVVQAAAAAAAAAAAPD//////////////////////////////////////////////////////wMAAAAAAAAAAFBVVRUAAAAAAAAAAADw//////////////////////////////////////////////////////8DAAAAAAAAAABQVVUVAAAAAAAAAAAA8P//////////////////////////////////////////////////////AwAAAAAAAAAAUFVVFQAAAAAAAAAAAPD//////////////////////////////////////////////////////wMAAAAAAAAAAFBVVRUAAAAAAAAAAADw//////////////////////////////////////////////////////8AAAAAAAAAAABQVVUVAAAAAAAAAAAAwP//////////////////////////////////////////////////////AAAAAAAAAAAAVFVVVQAAAAAAAAAAAMD//////////////////////////////////////////////////////wAAAAAAAAAAgFZVVVUKAAAAAAAAAADA//////////////////////////////////////////////////////8AAAAAAAAAAKBWVVVVKQAAAAAAAAAAwP//////////////////////////////////////////////////////AAAAAAAAAACoVlVVVakAAAAAAAAAAAD//////////////////////////////////////////////////////wAAAAAAAABAqlVVVVWqBQAAAAAAAAAA//////////////////////////////////////////////////////8AAAAAAAAAVapWVVVVqlYBAAAAAAAAAP//////////////////////////////////////////////////////AAAAAAAAVJWqVlVVVapaVQAAAAAAAAD//////////////////////////////////////////////////////wAAAAAAQFWlqlZVVZWqWlUFAAAAAAAA//////////////////////////////////////////////////////8AAAAAAFBVpapWVVWVqmpVFQAAAAAAAPz///////////////////////////////////////////////////8/AAAAAABUVamqVlVVpaqqVVUAAAAAAAD8////////////////////////////////////////////////////PwAAAAAAUFWpqlZVVaWqqlVVAAAAAAAA/P///////////////////////////////////////////////////z8AAAAAAFBVqqpaVVWpqqpWVQAAAAAAAPD///////////////////////////////////////////////////8/AAAAAABQVaqqWlVVqaqqVhUAAAAAAADw////////////////////////////////////////////////////PwAAAAAAUJWqqlpVVaqqqloVAAAAAAAA8P///////////////////////////////////////////////////z8AAAAAAECVqqpqVZWqqqpaFQQAAAAAAMD///////////////////////////////////////////////////8/AAAAAEBBpaqqalWVqqqqagUFAAAAAADA////////////////////////////////////////////////////DwAAAAAARaWqqqpVpaqqqmpFBQAAAAAAwP///////////////////////////////////////////////////w8AAAAAAFWlqqqqVamqqqpqVQUAAAAAAAD///////////////////////////////////////////////////8PAAAAAABVqaqqqlWpqqqqqlUBAAAAAAAA////////////////////////////////////////////////////DwAAAAAAVamqqqpWqqqqqqpVAQAAAAAAAPz//////////////////////////////////////////////////wMAAAAAAFWpqqqqlqqqqqqqVQEAAAAAAAD8//////////////////////////////////////////////////8DAAAAAABVqaqqqqqqqqqqqlUBAAAAAAAA8P//////////////////////////////////////////////////AwAAAAAAVKmqqqqqqqqqqqpVAQAAAAAAAPD//////////////////////////////////////////////////wMAAAAQAFSpqqqqqqqqqqqqVQAQAAAAAADA//////////////////////////////////////////////////8AAAAAUABUqaqqqqqqqqqqqlUAFAAAAAAAwP//////////////////////////////////////////////////AAAAAFABUKmqqqqqqqqqqqoVABUAAAAAAAD//////////////////////////////////////////////////wAAAABUBVCpqqqqqqqqqqqqFUAVAAAAAAAA//////////////////////////////////////////////////8AAAAAVBVQqaqqqqqqqqqqqgVQVQAAAAAAAPz///////////////////////////////////////////////8/AAAAAFRVQKWqqqqqqqqqqqoFVFUAAAAAAAD8////////////////////////////////////////////////PwAAAABVVUWlqqqqqqqqqqpqQVVVAAAAAAAA8P///////////////////////////////////////////////z8AAAAAVVVVpaqqqqqqqqqqalVVVQEAAAAAAPD///////////////////////////////////////////////8PAAAAAFVVVaWqqqqqqqqqqmpVVVUBAAAAAADA////////////////////////////////////////////////DwAAAEBVVVWlqqqqqqqqqqpqVVVVAQAAAAAAwP///////////////////////////////////////////////w8AAABAVVVVhaqqqqqqqqqqClVVVQUAAAAAAAD///////////////////////////////////////////////8DAAAAQFVVVaGqqqqqqqqqqgpVVVUFAAAAAAAA/P//////////////////////////////////////////////AwAAAFBVVVWhqqqqqqqqqqoKVFVVBQAAAAAAAPz//////////////////////////////////////////////wMAAABQVVVVoKqqqqqqqqqqClRVVQUAAAAAAADw//////////////////////////////////////////////8AAAAAUFVVVaCqqqqqqqqqqgpUVVUVAAAAAAAAwP//////////////////////////////////////////////AAAAAFRVVRWgqqqqqqqqqqoKUFVVFQAAAAAAAMD//////////////////////////////////////////////wAAAABUVVUVgKqqqqqqqqqqClBVVRUAAAAAAAAA/////////////////////////////////////////////z8AAAAAVFVVFYCqqqqqqqqqqgpQVVVVAAAAAAAAAP////////////////////////////////////////////8/AAAAAFVVVQWAqqqqqqqqqqoCQFVVVQAAAAAAAAD8////////////////////////////////////////////PwAAAABVVVUFgKqqqqqqqqqqAkBVVVUBAAAAAAAA8P///////////////////////////////////////////w8AAABAVVVVAaCqqqqqqqqqqgoAVVVVAQAAAAAAAPD///////////////////////////////////////////8PAAAAQFVVVQGgqqqqqqqqqqoKAFVVVQUAAAAAAADA////////////////////////////////////////////AwAAAFBVVVUBoKqqqqqqqqqqCgBVVVUFAAAAAAAAAP///////////////////////////////////////////wMAAABUVVVVAKCqqqqqqqqqqgoAVFVVFQAAAAAAAAD///////////////////////////////////////////8DAAAAVFVVVQCgqqqqqqqqqqoKAFRVVRUAAAAAAAAA/P//////////////////////////////////////////AAAAAFVVVRUAoKqqqqqqqqqqKgBQVVVVAAAAAAAAAPD//////////////////////////////////////////wAAAEBVVVUVAKiqqqqqqqqqqqoAUFVVVQEAAAAAAADA/////////////////////////////////////////z8AAABAVVVVFQCoqqqqqqqqqqqqAFBVVVUBAAAAAAAAwP////////////////////////////////////////8/AAAAUFVVVQUAqqqqqqqqqqqqqgJQVVVVBQAAAAAAAAD/////////////////////////////////////////PwAAAFBVVVUFAKqqqqqqqqqqqqoCQFVVVQUAAAAAAAAA/P///////////////////////////////////////w8AAABUVVVVBYCqqqqqqqqqqqqqCkBVVVUVAAAAAAAAAPz///////////////////////////////////////8PAAAAVVVVVQGAqqqqqqqqqqqqqipAVVVVFQAAAAAAAADw////////////////////////////////////////AwAAAFVVVVUBoKqqqqqqqqqqqqoqAFVVVVUAAAAAAAAAwP///////////////////////////////////////wMAAEBVVVVVAKCqqqqqqqqqqqqqqgBVVVVVAAAAAAAAAMD///////////////////////////////////////8DAABAVVVVVQCoqqqqqqqqqqqqqqoAVFVVVQEAAAAAAAAA////////////////////////////////////////AAAAUFVVVVUAqKqqqqqqqqqqqqqqAFRVVVUBAAAAAAAAAPz//////////////////////////////////////wAAAFBVVVUVAKqqqqqqqqqqqqqqqgBUVVVVBQAAAAAAAAD8//////////////////////////////////////8AAABUVVVVBQCqqqqqqqqqqqqqqqoAUFVVVQUAAAAAAAAA8P////////////////////////////////////8/AAAAVFVVVQWAqqqqqqqqqqqqqqqqAlBVVVUVAAAAAAAAAPD/////////////////////////////////////PwAwAFVVVVUBgKqqqqqqqqqqqqqqqgJAVVVVFQAAAAAAAADA/////////////////////////////////////w8AAABVVVVVAaCqqqqqqqqqqqqqqqoKAFVVVVUAAAAAAAAAAP////////////////////////////////////8PAAxAVVVVVQCgqqqqqqqqqqqqqqqqCgBVVVVVAAAAAAMAAAD/////////////////////////////////////DwAMQFVVVVUAqKqqqqqqqqqqqqqqqioAVFVVVQAAAAAMAAAA/P///////////////////////////////////wMAD1BVVVUVAKiqqqqqqqqqqqqqqqoqAFRVVVUBAAAAPAAAAPz///////////////////////////////////8DAA9QVVVVBQCoqqqqqqqqqqqqqqqqqgBQVVVVAQAAADwAAADw////////////////////////////////////A8ADUFVVVQUAqKqqqqqqqqqqqqqqqqoAQFVVVQUAAAD8AAAA8P///////////////////////////////////wPAA1RVVVUBAKiqqqqqqqqqqqqqqqqqAkBVVVUFAAAA8AMAAMD///////////////////////////////////8A8ANUVVVVAACqqqqqqqqqqqqqqqqqqgIAVVVVFQAAAPAPAADA////////////////////////////////////APADVVVVVQAAqqqqqqqqqqqqqqqqqqoKAFRVVRUAAADwDwAAAP///////////////////////////////////wDwA1VVVRUAgKqqqqqqqqqqqqqqqqqqCgBUVVUVAAAA8D8AAAD///////////////////////////////////8A/ENVVVUFAICqqqqqqqqqqqqqqqqqqioAUFVVVQAAAPD/AAAA/P////////////////////////////////8/APxDVVVVBQCgqqqqqqqqqqqqqqqqqqoqAEBVVVUAAADA/wMAAPz/////////////////////////////////PwD/U1VVVQEAoKqqqqqqqqqqqqqqqqqqqgBAVVVVAQAAwP8DAAD8/////////////////////////////////z8A/1dVVVUAAKiqqqqqVaqqqqqqqqqqqqoAAFVVVQUAAMD/DwAA8P////////////////////////////////8/AP9XVVUVAACoqqqqalWpqqqqqqqqqqqqAgBUVVUVAADA/w8AAPD/////////////////////////////////P8D/V1VVFQAAqKqqqlZVpaqqqqqqqqqqqgIAVFVVVQAAwP8/AADA/////////////////////////////////z/A/1dVVQUAAKqqqqpVVVWqqqqqqqqqqqoCAFBVVVUBAMD//wAAwP////////////////////////////////8/wP9XVVUFAACqqqpaVVVVqaqqqqqqqqqqCgBQVVVVAQDA//8AAMD/////////////////////////////////P8D/V1VVBQCAqqqqVVVVVZWqqqqqqqqqqgoAUFVVVQUAwP//AwAA/////////////////////////////////z/w/1dVVQUAgKqqalVVVVVVqaqqqqqqqqoqAFBVVVUVAMD//wMAAP////////////////////////////////8P8P9VVVUFAICqqlZVVVVVVZWqqqqqqqqqKgBQVVVVVQDA//8PAAD/////////////////////////////////P/D/VVVVBQCgqmpVVVVVVVVVpaqqqqqqqioAQFVVVVUBwP//DwAA/////////////////////////////////z/0f1VVVQEAoKpWVVVVVVVVVVWqqqqqqqqqAEBVVVVVBcD//z8AAPz///////////////////////////////8/9H9VVVUBAKCqVVVVVVVVVVVVlaqqqqqqqgBAVVVVVQXA//8/AAD8////////////////////////////////f/VfVVVVAQCoqlVVVVVVVVVVVVWVqqqqqqoAQFVVVVUVwP///wAA/P///////////////////////////////3/1X1VVVQAAqKpVVVVVVVVVVVVVVZWqqqqqAABVVVVVFcD///8AAPz///////////////////////////////9/9V9VVVUAAKiqVVVVVVVVVVVVVVVVVamqqgIAVVVVVVXA////AwD8////////////////////////////////f/VXVVUVAACqalVVVVVVVVVVVVVVVVVVqaoCAFRVVVVVwP///wMA8P/////////////////////////////////1V1VVFQAAqmpVVVVVVVVVVVVVVVVVVaWqAgBUVVVVVcH///8DAPD/////////////////////////////////9VdVVQUAAKpqVVVVVVVVVVVVVVVVVVWlqgIAUFVVVVXB////DwDw//////////////////////////////////VVVVUFAACqalVVVVVVVVVVVVVVVVVVpaoCAFBVVVVVxf///w8A8P/////////////////////////////////3VRVVAQAAqmpVVVVVVVVVVVVVVVVVVaWqAgBAFVVVVfX///8PAPD/////////////////////////////////11UVVQAAAKhaVVVVVVVVVVVVVVVVVVWlqgIAQFVUVVX1////PwDw/////////////////////////////////19VBVUAAACgWlVVVVVVVVVVVVVVVVVVpaoAAABVVFVV9f///z8A8P////////////////////////////////9/VQUVAAAAgFpVVVVVVVVVVVVVVVVVVaWqAAAAFFBVVfX///8/APD/////////////////////////////////f1UBBQAAAABaVVVVVVVVVVVVVVVVVVWlKgAAAABQVVX9////PwDw/////////////////////////////////39VAQAAAAAAWFVVVVVVVVVVVVVVVVVVlQoAAAAAUFVV/f////8A8P////////////////////////////////9/VQAAAAAAAFBVVVVVVVVVVVVVVVVVVZUCAAAAAEBVVfz/////APD/////////////////////////////////f1UAAAAAAABQVVVVVVVVVVVVVVVVVVWVAAAAAABAFVX//////wDw/////////////////////////////////38VAAAAAAAAVFVVVVVVVVVVVVVVVVVVFQAAAAAAABVU//////8A8P////////////////////////////////9/FQAAAAAAAFRVVVVVVVVVVVVVVVVVVRUAAAAAAAAUUP//////APz/////////////////////////////////fwUAAAAAAABUVVVVVVVVVVVVVVVVVVUVAAAAAAAAAAD//////wD8/////////////////////////////////38FAAAAwAAAVFVVVVVVVVVVVVVVVVVVFQAAAAAAAADA//////8A/P////////////////////////////////9/BQAAAMADAFRVVVVVVVVVVVVVVVVVVRUAAAAAAAAAwP//////APz/////////////////////////////////fwEAAADAAwBUVVVVVVVVVVVVVVVVVVUVAAAAAAAAAPD//////wD///////////////////////////////////8NAAAAwAMAVFVVVVVVVVVVVVVVVVVVFQAAAAAAAADw//////8A////////////////////////////////////Pw8AAMADAFRVVVVVVVVVVVVVVVVVVRUAAAAAAAAA8P//////AP////////////////////////////////////8PAADADwBUVVVVVVVVVVVVVVVVVVUVAAAAAAAAAPz//////8D/////////////////////////////////////DwAAwA8AVFVVVVVVVVVVVVVVVVVVFQAAAAAAwAD8///////A/////////////////////////////////////w8AAMAPAFRVVVVVVVVVVVVVVVVVVQUAAAAAAMAA//////8/8P////////////////////////////////////8/AADADwBUVVVVVVVVVVVVVVVVVVUFAAAAAADwAP//////P/D/////////////////////////////////////PwAA8D8AVFVVVVVVVVVVVVVVVVVVBQAAAAAA8AD//////z/8/////////////////////////////////////z8AAPA/AFRVVVVVVVVVVVVVVVVVVQUAAAAAAPzA//////8//P////////////////////////////////////8/AADw/wBUVVVVVVVVVVVVVVVVVVUFAAAAAAA/wP//////D////////////////////////////////////////wAA8P8AVFVVVVVVVVVVVVVVVVVVBQAAAAAAP/D//////8////////////////////////////////////////8AAPD/AFRVVVVVVVVVVVVVVVVVVQUAAAAAwD/w///////z////////////////////////////////////////AwDw/wNUVVVVVVVVVVVVVVVVVVUFAAAAAPA//P///////////////////////////////////////////////wMA8P8DVFVVVVVVVVVVVVVVVVVVBQAAAADwD/z///////////////////////////////////////////////8DAMD/D1RVVVVVVVVVVVVVVVVVVQEAAAAA/A//////////////////////////////////////////////////DwDA/z9VVVVVVVVVVVVVVVVVVVUBAAAAAP/D/////////////////////////////////////////////////z8AwP9/VVVVVVVVVVVVVVVVVVVVAQAAAMD/w/////////////////////////////////////////////////8/AMD//1VVVVVVVVVVVVVVVVVVVQEAAADw//D//////////////////////////////////////////////////wDA//9VVVVVVVVVVVVVVVVVVVUBAAAA/P/8//////////////////////////////////////////////////8AwP//V1VVVVVVVVVVVVVVVVVVAQAAAPw/////////////////////////////////////////////////////A8D//19VVVVVVVVVVVVVVVVVVQAAAAD//////////////////////////////////////////////////////w8A//9fVVVVVVVVVVVVVVVVVVUAAADA//////////////////////////////////////////////////////8/AP//X1VVVVVVVVVVVVVVVVVVAAAA8P///////////////////////////////////////////////////////wD//19VVVVVVVVVVVVVVVVVVQAAAPD///////////////////////////////////////////////////////8D/P9fVVVVVVVVVVVVVVVVVVUAAAD8////////////////////////////////////////////////////////D/D/f1VVVVVVVVVVVVVVVVVVAAAA///////////////////////////////////////////////////////////w/39VVVVVVVVVVVVVVVVVFQAAAP//////////////////////////////////////////////////////////z/9/VVVVVVVVVVVVVVVVVRUAAMD/////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVUVAADA/////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVFQAAwP////////////////////////////////////////////////////////////9/VVVVVVVVVVVVVVVVVRUAAPD/////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVUVAADw/////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVFQAA8P//////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVQUAAPD//////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVUFADDw//////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVVBQAw8P//////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVQUA/PD//////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVUFAPzw//////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVVBQD88P//////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVRUA//P//////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVVVVVf/z//////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVVVdX/z///////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVXV/////////////////////////////////////////////////////////////////19VVVVVVVVVVVVVVVVV1f////////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVdX/////////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVVXV/////////////////////////////////////////////////////////////////19VVVVVVVVVVVVVVVVV1f////////////////////////////////////////////////////////////////9/VVVVVVVVVVVVVVVVVdX/////////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVXV/////////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVV1f//////////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVdX//////////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVXV//////////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVV1f//////////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVVX//////////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVVVV//////////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVVVf//////////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVVX//////////////////////////////////////////////////////////////////19VVVVVVVVVVVVVVVVV//////////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVf3/////////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVX9/////////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVV/f//////////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVfX//////////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVX1//////////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVV9f//////////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVdX//////////////////////////////////////////////////////////////////19VVVVVVVVVVVVVVVXV//////////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVV1f//////////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVX//////////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVV////////////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVf3//////////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVVX9//////////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVV9f//////////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVfX//////////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVXV//////////////////////////////////////////////////////////////////9/VVVVVVVVVVVVVVVVVf///////////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVX///////////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVV/f//////////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVf3//////////////////////////////////////////////////////////////////19VVVVVVVVVVVVVVVX1//////////////////////////////////////////////////////////////////9/VVVVVVVVVVVVVVVV9f///////////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVdX///////////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVV////////////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVf///////////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVX9////////////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVV9f///////////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVfX///////////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVXV////////////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVf////////////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVX9////////////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVV/f///////////////////////////////////////////////////////////////////19VVVVVVVVVVVVVVfX///////////////////////////////////////////////////////////////////9/VVVVVVVVVVVVVVXV/////////////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVf////////////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVX9////////////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVV1f////////////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVX9////////////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVf3///////////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVVVVXV////////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVVX1/////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVVVVVVfX/////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVVVV/f///////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVVVVVVdX/////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVVVV/f////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVVVVVVVdX/////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVVVVVVVV/f////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVVVVVVVfX//////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVVVVVVXV////////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVf3///////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVVX1////////////////////////////////////////////////////////////////f1VVVVVVVVVVVVVVVVVV1f///////////////////////////////////////////////////////////////39VVVVVVVVVVVVVVVVVVVX/////////////////////////////////////////////////////////////////VVVVVVVVVVVVVVVVVVVV/f///////////////////////////////////////////////////////////////1VVVVVVVVVVVVVVVVVVVfX///////////////////////////////////////////////////////////////9VVVVVVVVVVVVVVVVVVVXV////////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVV1f///////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVVVVVVX///////////////////////////////////////////////////////////////9XVVVVVVVVVVVVVVVVVVVV/f//////////////////////////////////////////////////////////////V1VVVVVVVVVVVVVVVVVVVfX//////////////////////////////////////////////////////////////1dVVVVVVVVVVVVVVVVVVVX1//////////////////////////////////////////////////////////////9fVVVVVVVVVVVVVVVVVVVV1f//////////////////////////////////////////////////////////////X1VVVVVVVVVVVVVVVVVVVdX//////////////////////////////////////////////////////////////19VVVVVVVX1VVVVVVVVVVVV//////////////////////////////////////////////////////////////9fVVVVVVVV1V9VVVVVVVVVVf//////////////////////////////////////////////////////////////X1VVVVVVVdX/VVVVVVVVVVX9/////////////////////////////////////////////////////////////19VVVVVVVVV/39VVVVVVVVV/f////////////////////////////////////////////////////////////9fVVVVVVVVVf//X1VVVf1VVf3/////////////////////////////////////////////////////////////f1VVVVVVVVX9/////////1/1/////////////////////////////////////////////////////////////39VVVVVVVVV/f//////////9f////////////////////////////////////////////////////////////9/VVVVVVVVVfX///////////f/////////////////////////////////////////////////////////////f1VVVVVVVVX1/////////////////////////////////////////////////////////////////////////39VVVVVVVVV9f////////////////////////////////////////////////////////////////////////9/VVVVVVVVVfX/////////////////////////////////////////////////////////////////////////f1VVVVVVVVXV/////////////////////////////////////////////////////////////////////////39VVVVVVVVV1f//////////////////////////////////////////////////////////////////////////VVVVVVVVVdX//////////////////////////////////////////////////////////////////////////1VVVVVVVVXV//////////////////////////////////////////////////////////////////////////9VVVVVVVVV1f//////////////////////////////////////////////////////////////////////////VVVVVVVVVdX//////////////////////////////////////////////////////////////////////////1VVVVVVVVXV//////////////////////////////////////////////////////////////////////////9XVVVVVVVVVf//////////////////////////////////////////////////////////////////////////V1VVVVVVVVX//////////////////////////////////////////////////////////////////////////1dVVVVVVVVV//////////////////////////////////////////////////////////////////////////9XVVVVVVVV1f//////////////////////////////////////////////////////////////////////////X1VVVVVVVdX//////////////////////////////////////////////////////////////////////////19VVVVVVVXV//////////////////////////////////////////////////////////////////////////9fVVVVVVVV1f//////////////////////////////////////////////////////////////////////////f1VVVVVVVdX//////////////////////////////////////////////////////////////////////////39VVVVVVVXV////////////////////////////////////////////////////////////////////////////VVVVVVVV1f///////////////////////////////////////////////////////////////////////////1VVVVVVVfX///////////////////////////////////////////////////////////////////////////9XVVVVVVX1////////////////////////////////////////////////////////////////////////////V1VVVVVV9f///////////////////////////////////////////////////////////////////////////19VVVVVVfX///////////////////////////////////////////////////////////////////////////9/VVVVVVX9////////////////////////////////////////////////////////////////////////////f1VVVVVV/f////////////////////////////////////////////////////////////////////////////9VVVVVVf3/////////////////////////////////////////////////////////////////////////////V1VVVVX9/////////////////////////////////////////////////////////////////////////////19VVVVV/f////////////////////////////////////////////////////////////////////////////9fVVVVVf3/////////////////////////////////////////////////////////////////////////////f1VVVVX9//////////////////////////////////////////////////////////////////////////////9VVVVV/f//////////////////////////////////////////////////////////////////////////////V1VVVf3//////////////////////////////////////////////////////////////////////////////19VVVX9////////////////////////////////////////////////////////////////////////////////VVVV/f///////////////////////////////////////////////////////////////////////////////1dVVf3///////////////////////////////////////////////////////////////////////////////9fVVX9////////////////////////////////////////////////////////////////////////////////f1VV9f////////////////////////////////////////////////////////////////////////////////9VVfX/////////////////////////////////////////////////////////////////////////////////X1X1/////////////////////////////////////////////////////////////////////////////////39V1f//////////////////////////////////////////////////////////////////////////////////V9X//////////////////////////////////////////////////////////////////////////////////39V////////////////////////////////////////////////////////////////////////////////////V/3//////////////////////////////////////////////////////////////////////////////////3/1////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////";
let _undineExactRegionBytes = null;
const _getUndineExactRegion = (nx, ny) => {
  if (!_undineExactRegionBytes) {
    const raw = atob(UNDINE_EXACT_REGION_2BIT);
    _undineExactRegionBytes = Uint8Array.from(raw, ch => ch.charCodeAt(0));
  }
  const [w, h] = UNDINE_EXACT_REGION_SIZE;
  const x = Math.min(w - 1, Math.max(0, Math.floor(nx * w)));
  const y = Math.min(h - 1, Math.max(0, Math.floor(ny * h)));
  const i = y * w + x;
  const region = _undineExactRegionBytes[i >> 2] >> (i & 3) * 2 & 3;
  return region < 3 ? region : -1;
};
const EXACT_DYE_MASKS = Object.freeze({
  Mocchi: MOCCHI_DYE_MASK,
  Yaobikuni: YAOBIKUNI_DYE_MASK,
  Plant: PLANT_DYE_MASK,
  Eiki: EIKI_DYE_MASK,
  Pandora: PANDORA_DYE_MASK,
  KenshiMocchi: KENSHI_MOCCHI_DYE_MASK,
  Yggdrasil: YGGDRASIL_DYE_MASK,
  MelWhip: MEL_WHIP_DYE_MASK,
  Ghost: GHOST_DYE_MASK,
  Spooky: SPOOKY_DYE_MASK,
  Melody: MELODY_DYE_MASK,
  Kuromy: KUROMY_DYE_MASK,
  Illumine: ILLUMINE_DYE_MASK,
  Dreamy: DREAMY_DYE_MASK,
  Undine: UNDINE_DYE_MASK,
  Tiger: TIGER_DYE_MASK,
  Suezo: SUEZO_DYE_MASK,
  Golem: GOLEM_DYE_MASK,
  Pixie: PIXIE_DYE_MASK,
  Kyubi: KYUBI_DYE_MASK,
  Orihime: ORIHIME_DYE_MASK
});
const EXACT_DYE_MASKS_BY_ART = Object.freeze({
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? {
    Floriel: Object.freeze([[FLORIEL_BASE_IMG, FLORIEL_BASE_DYE_MASK], ['*', FLORIEL_DYE_MASK]])
  } : {})
});
const exactDyeMaskUrlFor = (baseId, imgUrl) => {
  const byArt = EXACT_DYE_MASKS_BY_ART[baseId];
  const plain = u => String(u || '').split('?')[0];
  const hit = byArt && byArt.find(([art]) => art === '*' || art === imgUrl || plain(art) === plain(imgUrl));
  return hit ? hit[1] : EXACT_DYE_MASKS[baseId] || null;
};
const EXACT_DYE_MASK_PLACEMENT = Object.freeze({
  scaleX: 1,
  scaleY: 1,
  x: 0,
  y: 0
});
MASU_COLOR_REGION_HUES.Pandora = [{
  hue: 0,
  noAAGuard: true,
  noEdgeGuard: true
}, {
  hue: 120,
  noAAGuard: true,
  noEdgeGuard: true
}, {
  hue: 240,
  noAAGuard: true,
  noEdgeGuard: true
}, {
  hue: 60,
  noAAGuard: true,
  noEdgeGuard: true
}, {
  hue: 300,
  noAAGuard: true,
  noEdgeGuard: true
}];
const makeDyeMaskEditorTargets = () => Object.values(ALL_PLAYER_MONSTERS).map(monster => ({
  id: String(monster.id).toLowerCase(),
  baseId: monster.id,
  name: monster.name,
  imageUrl: monster.imgUrl,
  maskUrl: exactDyeMaskUrlFor(monster.id, monster.imgUrl),
  hasMask: Array.isArray(MASU_COLOR_REGION_HUES[monster.id]) && MASU_COLOR_REGION_HUES[monster.id].length > 0
}));
const DYE_MASK_DEBUG_PREVIEW_SIZE = Object.freeze({
  width: 256,
  height: 384
});
const _getImageAlphaBounds = url => new Promise((resolve, reject) => {
  const image = new window.Image();
  image.onload = () => {
    try {
      const width = image.naturalWidth || image.width,
        height = image.naturalHeight || image.height;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d', {
        willReadFrequently: true
      });
      if (!context) throw new Error('Canvasを利用できません');
      context.drawImage(image, 0, 0, width, height);
      const pixels = context.getImageData(0, 0, width, height).data;
      let left = width,
        top = height,
        right = -1,
        bottom = -1;
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (pixels[(y * width + x) * 4 + 3] > 0) {
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
      if (right < left || bottom < top) throw new Error('非透明部分がありません');
      resolve({
        left: left / width,
        top: top / height,
        right: (right + 1) / width,
        bottom: (bottom + 1) / height
      });
    } catch (error) {
      reject(error);
    }
  };
  image.onerror = () => reject(new Error('画像を読み込めません'));
  image.src = url;
});
const _calculateDyeMaskAutoFit = async (bodyUrl, maskUrl) => {
  const [body, mask] = await Promise.all([_getImageAlphaBounds(bodyUrl), _getImageAlphaBounds(maskUrl)]);
  const scaleX = (body.right - body.left) / (mask.right - mask.left),
    scaleY = (body.bottom - body.top) / (mask.bottom - mask.top);
  const bodyCenterX = (body.left + body.right) / 2,
    bodyCenterY = (body.top + body.bottom) / 2;
  const maskCenterX = (mask.left + mask.right) / 2,
    maskCenterY = (mask.top + mask.bottom) / 2;
  return {
    x: +((bodyCenterX - (.5 + scaleX * (maskCenterX - .5))) * DYE_MASK_DEBUG_PREVIEW_SIZE.width).toFixed(2),
    y: +((bodyCenterY - (.5 + scaleY * (maskCenterY - .5))) * DYE_MASK_DEBUG_PREVIEW_SIZE.height).toFixed(2),
    scaleX: +(scaleX * 100).toFixed(2),
    scaleY: +(scaleY * 100).toFixed(2)
  };
};
const _loadExactDyeMask = (url, width, height, placement = null) => new Promise(resolve => {
  try {
    const image = new window.Image();
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) {
          resolve(null);
          return;
        }
        context.imageSmoothingEnabled = false;
        const uniformScale = placement?.scalePercent ? placement.scalePercent / 100 : 1;
        const scaleX = placement?.scaleX || uniformScale,
          scaleY = placement?.scaleY || uniformScale;
        const drawWidth = width * scaleX,
          drawHeight = height * scaleY;
        const drawX = (width - drawWidth) / 2 + width * (placement?.x || 0) + (placement?.xPx || 0);
        const drawY = (height - drawHeight) / 2 + height * (placement?.y || 0) + (placement?.yPx || 0);
        context.drawImage(image, drawX, drawY, drawWidth, drawHeight);
        resolve(context.getImageData(0, 0, width, height).data);
      } catch (_) {
        resolve(null);
      }
    };
    image.onerror = () => resolve(null);
    image.src = url;
  } catch (_) {
    resolve(null);
  }
});
const _exactDyeMaskRegion = (pixels, offset) => {
  if (!pixels || pixels[offset + 3] < 20) return -1;
  const r = pixels[offset],
    g = pixels[offset + 1],
    b = pixels[offset + 2];
  if (r > 200 && g < 80 && b < 80) return 0;
  if (g > 200 && r < 80 && b < 80) return 1;
  if (b > 200 && r < 80 && g < 80) return 2;
  if (r > 200 && g > 200 && b < 80) return 3;
  if (r > 200 && g < 80 && b > 200) return 4;
  if (g > 200 && b > 200 && r < 80) return 5;
  if (r > 200 && g >= 96 && g <= 160 && b < 80) return 6;
  return -1;
};
const DYE_REGION_MASK_CACHE_MAX = 32;
const _dyeRegionMaskCache = new Map();
const _dyeRegionMaskCacheGet = key => {
  const hit = _dyeRegionMaskCache.get(key);
  if (hit) {
    _dyeRegionMaskCache.delete(key);
    _dyeRegionMaskCache.set(key, hit);
  }
  return hit || null;
};
const _dyeRegionMaskCacheSet = (key, promise) => {
  _dyeRegionMaskCache.set(key, promise);
  while (_dyeRegionMaskCache.size > DYE_REGION_MASK_CACHE_MAX) _dyeRegionMaskCache.delete(_dyeRegionMaskCache.keys().next().value);
};
const _temporaryDyeMasks = Object.create(null);
const getDyeRegionMasks = (baseId, imgUrl, debugPlacement = null) => {
  debugPlacement = debugPlacement || (_temporaryDyeMasks[baseId] ? {
    maskUrl: _temporaryDyeMasks[baseId]
  } : null);
  const hues = MASU_COLOR_REGION_HUES[baseId];
  if (!hues || hues.length === 0) return null;
  const cacheKey = baseId + '::' + imgUrl + (debugPlacement ? `::debug:${debugPlacement.maskUrl || ''}:${debugPlacement.xPx}:${debugPlacement.yPx}:${debugPlacement.scaleX}:${debugPlacement.scaleY}` : '');
  const cachedMasks = _dyeRegionMaskCacheGet(cacheKey);
  if (cachedMasks) return cachedMasks;
  const promise = new Promise(resolve => {
    try {
      const img = new window.Image();
      img.onload = async () => {
        try {
          const natW = img.naturalWidth || img.width,
            natH = img.naturalHeight || img.height;
          const exactMaskUrl = debugPlacement?.maskUrl || exactDyeMaskUrlFor(baseId, imgUrl);
          const weightedExact = !!(exactMaskUrl && !debugPlacement && MASK_EXACT_WEIGHTED_IDS[baseId] && Math.max(natW, natH) <= MASK_EXACT_WEIGHTED_MAX_SIZE);
          const analysisMax = exactMaskUrl ? weightedExact ? MASK_EXACT_WEIGHTED_MAX_SIZE : MASK_EXACT_ANALYSIS_MAX_SIZE : MASK_ANALYSIS_MAX_SIZE;
          const scale = Math.min(1, analysisMax / Math.max(natW, natH));
          const w = Math.max(1, Math.round(natW * scale)),
            h = Math.max(1, Math.round(natH * scale));
          const regionDefs = _resolveRegionDefsForSize(baseId, hues, natW);
          const srcCanvas = document.createElement('canvas');
          srcCanvas.width = w;
          srcCanvas.height = h;
          const srcCtx = srcCanvas.getContext('2d');
          if (!srcCtx) {
            resolve(null);
            return;
          }
          srcCtx.imageSmoothingEnabled = true;
          srcCtx.imageSmoothingQuality = 'high';
          srcCtx.drawImage(img, 0, 0, w, h);
          const src = srcCtx.getImageData(0, 0, w, h).data;
          const exactMask = exactMaskUrl ? await _loadExactDyeMask(exactMaskUrl, w, h, debugPlacement || EXACT_DYE_MASK_PLACEMENT) : null;
          const aaAlphaThreshold = baseId === 'Mocchi' ? 96 : 200;
          const maskCanvases = regionDefs.map(() => {
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            return c;
          });
          const maskCtxs = maskCanvases.map(c => c.getContext('2d'));
          if (maskCtxs.some(c => !c)) {
            resolve(null);
            return;
          }
          const maskDatas = maskCtxs.map(ctx => ctx.createImageData(w, h));
          if (weightedExact && exactMask && w === natW && h === natH) {
            for (let i = 0; i < w * h; i++) {
              const o = i * 4;
              for (const [k, f] of _weightedExactMaskShares(exactMask, o, regionDefs.length)) {
                const d = maskDatas[k].data;
                d[o + 3] = Math.min(255, d[o + 3] + Math.round(src[o + 3] * f));
              }
            }
            resolve(maskCtxs.map((ctx, idx) => {
              ctx.putImageData(maskDatas[idx], 0, 0);
              return maskCanvases[idx].toDataURL();
            }));
            return;
          }
          const hueMap = new Float32Array(w * h).fill(NaN);
          if (!exactMask) for (let i = 0; i < w * h; i++) {
            const o = i * 4;
            if (src[o + 3] < 20) continue;
            hueMap[i] = _rgbToHsv(src[o], src[o + 1], src[o + 2])[0];
          }
          const hueAt = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? NaN : hueMap[y * w + x];
          const grid = new Int8Array(w * h).fill(-1);
          for (let i = 0; i < w * h; i++) {
            const o = i * 4;
            const r = src[o],
              g = src[o + 1],
              b = src[o + 2],
              a = src[o + 3];
            if (a < 20) continue;
            const x = i % w,
              y = i / w | 0;
            const [hh, ss, vv] = _rgbToHsv(r, g, b);
            if (!exactMask && _isExcludedDyePixel(baseId, hh, ss, vv, x / w, y / h)) continue;
            const region = exactMask ? (() => {
              const reg = _exactDyeMaskRegion(exactMask, o);
              return reg < regionDefs.length ? reg : -1;
            })() : baseId === 'Pandora' ? _getPandoraExactRegion((x + 0.5) / w, (y + 0.5) / h) : baseId === 'Mia' ? _getMiaExactRegion((x + 0.5) / w, (y + 0.5) / h) : baseId === 'Undine' ? _getUndineExactRegion((x + 0.5) / w, (y + 0.5) / h) : _classifyDyePixel(hh, ss, vv, x / w, y / h, regionDefs);
            if (region < 0) continue;
            const def = regionDefs[region];
            const skipAAGuard = !!(def && typeof def === 'object' && def.noAAGuard);
            if (!exactMask && !skipAAGuard && a < aaAlphaThreshold) continue;
            const wantsEdgeGuard = !(def && typeof def === 'object' && (def.noEdgeGuard || def.posBbox || def.band || def.white));
            if (!exactMask && wantsEdgeGuard && ss >= 0.1 && vv >= 0.12) {
              let isColorEdge = false;
              for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
                const nh = hueAt(nx, ny);
                if (!Number.isNaN(nh) && _hueDist(hh, nh) > 35) {
                  isColorEdge = true;
                  break;
                }
              }
              if (isColorEdge) continue;
            }
            grid[i] = region;
          }
          const {
            radius,
            iterations
          } = _getSmoothParams(baseId, w);
          let smoothed = grid;
          for (let iter = 0; !exactMask && iter < iterations; iter++) {
            const next = new Int8Array(smoothed);
            for (let y = 0; y < h; y++) {
              for (let x = 0; x < w; x++) {
                const i = y * w + x;
                if (smoothed[i] < 0) continue;
                const counts = {};
                for (let dy = -radius; dy <= radius; dy++) {
                  for (let dx = -radius; dx <= radius; dx++) {
                    const nx = x + dx,
                      ny = y + dy;
                    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
                    const nv = smoothed[ny * w + nx];
                    if (nv < 0) continue;
                    counts[nv] = (counts[nv] || 0) + 1;
                  }
                }
                let bestK = smoothed[i],
                  bestC = -1;
                for (const k in counts) {
                  if (counts[k] > bestC) {
                    bestC = counts[k];
                    bestK = +k;
                  }
                }
                next[i] = bestK;
              }
            }
            smoothed = next;
          }
          for (let i = 0; i < w * h; i++) {
            const orig = grid[i];
            if (orig < 0) continue;
            const def = regionDefs[orig];
            if (def && typeof def === 'object' && (def.noEdgeGuard || def.posBbox)) smoothed[i] = orig;
          }
          const hiRes = !exactMask && MASK_HIRES_BASE_IDS[baseId] ? _buildHiResMaskUrls(smoothed, regionDefs, src, w, h, natW, natH) : null;
          if (hiRes) {
            resolve(hiRes);
            return;
          }
          for (let i = 0; i < w * h; i++) {
            const best = smoothed[i];
            if (best < 0) continue;
            maskDatas[best].data[i * 4 + 3] = src[i * 4 + 3];
          }
          const urls = maskCtxs.map((ctx, idx) => {
            ctx.putImageData(maskDatas[idx], 0, 0);
            return maskCanvases[idx].toDataURL();
          });
          resolve(urls);
        } catch (e) {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = imgUrl;
    } catch (e) {
      resolve(null);
    }
  });
  _dyeRegionMaskCacheSet(cacheKey, promise);
  return promise;
};
const MASU_COLOR_REGION_DYE = {
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? {
    Floriel: [{
      gloss: 0.3
    }, {
      gloss: 0.3
    }, {
      gloss: 0.3
    }, {}, {}, {}, {}]
  } : {}),
  Ark: [{
    gloss: 1.0,
    sat: 0.45
  }, {
    sat: 0.72
  }, {
    gloss: 0.45,
    sat: 0.85
  }],
  Tiger: {
    gloss: true
  },
  Mocchi: {
    gloss: 0.22
  },
  Yggdrasil: [{
    gloss: 0.9
  }, {
    gloss: 0.93
  }, {
    gloss: 0.72
  }],
  MelWhip: [{
    gloss: 0.9
  }, {
    gloss: 0.9
  }, {}, {}, {
    gloss: 0.7
  }],
  Ghost: [{
    gloss: 0.42
  }, {}, {
    gloss: 0.9
  }],
  Spooky: [{
    gloss: 0.92
  }, {}, {
    gloss: 0.78
  }, {
    gloss: 0.51
  }, {
    gloss: 0.6
  }],
  Melody: [{
    gloss: 0.33
  }, {
    gloss: 0.49
  }, {}, {
    gloss: 0.46
  }, {
    gloss: 0.42
  }],
  Kuromy: [{
    gloss: 0.56
  }, {}, {}, {}, {
    gloss: 0.4
  }],
  Illumine: [{
    gloss: 0.73
  }, {
    gloss: 0.74
  }, {
    gloss: 0.71
  }, {
    gloss: 0.59
  }, {
    gloss: 0.56
  }],
  Dreamy: [{
    gloss: 0.15
  }, {
    gloss: 0.22
  }, {}, {
    gloss: 0.71
  }, {
    gloss: 0.55
  }],
  Kyubi: [{
    gloss: 0.39
  }, {
    gloss: 0.53
  }, {}, {
    gloss: 0.79
  }, {
    gloss: 0.53
  }],
  Orihime: [{
    gloss: 0.51
  }, {
    gloss: 0.25
  }, {
    gloss: 0.44
  }, {
    gloss: 0.55
  }, {
    gloss: 0.49
  }]
};
const _NO_REGION_DYE = {
  gloss: false,
  sat: 1
};
const _regionDyeSettingFor = (baseId, regionIdx) => {
  const v = MASU_COLOR_REGION_DYE[baseId];
  if (!v) return _NO_REGION_DYE;
  const one = Array.isArray(v) ? v[regionIdx || 0] : v;
  if (!one) return _NO_REGION_DYE;
  return {
    gloss: one.gloss || false,
    sat: Number.isFinite(one.sat) ? one.sat : 1
  };
};
const _recolorImageData = (data, colorId, baseId, regionIdx) => {
  const t = _resolveColorTarget(colorId);
  if (!t) return;
  const {
    gloss,
    sat
  } = _regionDyeSettingFor(baseId, regionIdx);
  _recolorPixels(data, t, gloss, sat);
};
const _recolorPixels = (data, t, gloss, sat) => {
  const targetS = Math.max(0, Math.min(1, t.s * sat));
  let satRef = 1;
  if (typeof gloss === 'number') {
    satRef = Math.max(0.05, gloss);
  } else if (gloss) {
    let maxS = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 10) continue;
      const s = _rgbToHsv(data[i], data[i + 1], data[i + 2])[1];
      if (s > maxS) maxS = s;
    }
    satRef = Math.max(maxS, 0.3);
  }
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 10) continue;
    const [, ss, vv] = _rgbToHsv(data[i], data[i + 1], data[i + 2]);
    const newV = t.vMin + (t.vMax - t.vMin) * vv;
    const newS = gloss ? targetS * Math.min(1, ss / satRef) : targetS;
    const [r, g, b] = _hsvToRgb(t.h, newS, newV);
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }
};
const DYE_RECOLOR_CACHE_MAX = 96;
const _dyeRecolorCache = new Map();
const _dyeRecolorCacheGet = key => {
  const hit = _dyeRecolorCache.get(key);
  if (hit) {
    _dyeRecolorCache.delete(key);
    _dyeRecolorCache.set(key, hit);
  }
  return hit || null;
};
const _dyeRecolorCacheSet = (key, promise) => {
  _dyeRecolorCache.set(key, promise);
  while (_dyeRecolorCache.size > DYE_RECOLOR_CACHE_MAX) {
    const oldKey = _dyeRecolorCache.keys().next().value;
    const old = _dyeRecolorCache.get(oldKey);
    _dyeRecolorCache.delete(oldKey);
    _dyeBlobEvict(old);
  }
};
const _dyeBlobRefs = new Map();
const _dyeBlobEvicted = new Set();
const _isDyeBlobUrl = url => typeof url === 'string' && url.startsWith('blob:');
const _dyeBlobRevokeIfUnused = url => {
  if (!_dyeBlobEvicted.has(url) || _dyeBlobRefs.get(url)) return;
  _dyeBlobEvicted.delete(url);
  try {
    window.URL.revokeObjectURL(url);
  } catch (_) {}
};
const _dyeBlobRetain = url => {
  if (_isDyeBlobUrl(url)) _dyeBlobRefs.set(url, (_dyeBlobRefs.get(url) || 0) + 1);
};
const _dyeBlobRelease = url => {
  if (!_isDyeBlobUrl(url)) return;
  const n = (_dyeBlobRefs.get(url) || 0) - 1;
  if (n > 0) {
    _dyeBlobRefs.set(url, n);
    return;
  }
  _dyeBlobRefs.delete(url);
  _dyeBlobRevokeIfUnused(url);
};
const _dyeBlobEvict = promise => {
  Promise.resolve(promise).then(url => {
    if (!_isDyeBlobUrl(url)) return;
    _dyeBlobEvicted.add(url);
    setTimeout(() => _dyeBlobRevokeIfUnused(url), 0);
  }, () => {});
};
let _dyeRecolorWorker = null;
let _dyeRecolorWorkerBroken = false;
let _dyeRecolorSeq = 0;
const _dyeRecolorWaiting = new Map();
const _dyeRecolorWorkerGet = () => {
  if (_dyeRecolorWorker || _dyeRecolorWorkerBroken) return _dyeRecolorWorker;
  try {
    if (typeof window === 'undefined' || typeof window.Worker !== 'function' || typeof window.OffscreenCanvas !== 'function' || typeof window.OffscreenCanvas.prototype.convertToBlob !== 'function' || typeof window.Blob !== 'function' || !window.URL || typeof window.URL.createObjectURL !== 'function') {
      _dyeRecolorWorkerBroken = true;
      return null;
    }
    const code = [`const _rgbToHsv = ${_rgbToHsv.toString()};`, `const _hsvToRgb = ${_hsvToRgb.toString()};`, `const _recolorPixels = ${_recolorPixels.toString()};`, 'self.onmessage = async (e) => {', '  const { id, url, w, h, t, gloss, sat } = e.data;', '  try {', '    const res = await fetch(url);', '    if (!res.ok) throw new Error("load");', '    const bmp = await createImageBitmap(await res.blob());', '    const canvas = new OffscreenCanvas(w, h);', '    const ctx = canvas.getContext("2d");', '    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";', '    ctx.drawImage(bmp, 0, 0, w, h);', '    if (bmp.close) bmp.close();', '    const imgData = ctx.getImageData(0, 0, w, h);', '    _recolorPixels(imgData.data, t, gloss, sat);', '    ctx.putImageData(imgData, 0, 0);', '    const blob = await canvas.convertToBlob({ type: "image/png" });', '    self.postMessage({ id, blob });', '  } catch (err) { self.postMessage({ id, blob: null }); }', '};'].join('\n');
    const url = window.URL.createObjectURL(new window.Blob([code], {
      type: 'text/javascript'
    }));
    const worker = new window.Worker(url);
    worker.onmessage = e => {
      const done = _dyeRecolorWaiting.get(e.data && e.data.id);
      if (!done) return;
      _dyeRecolorWaiting.delete(e.data.id);
      done(e.data.blob || null);
    };
    worker.onerror = () => {
      _dyeRecolorWorkerBroken = true;
      _dyeRecolorWorker = null;
      for (const done of _dyeRecolorWaiting.values()) done(null);
      _dyeRecolorWaiting.clear();
      try {
        worker.terminate();
      } catch (_) {}
    };
    _dyeRecolorWorker = worker;
  } catch (_) {
    _dyeRecolorWorkerBroken = true;
    _dyeRecolorWorker = null;
  }
  return _dyeRecolorWorker;
};
const _recolorInWorker = async (imgUrl, w, h, t, dye) => {
  try {
    if (!t || typeof imgUrl !== 'string' || !imgUrl) return null;
    const worker = _dyeRecolorWorkerGet();
    if (!worker) return null;
    const url = new window.URL(imgUrl, window.location.href).href;
    const id = ++_dyeRecolorSeq;
    const blob = await new Promise(resolve => {
      _dyeRecolorWaiting.set(id, resolve);
      worker.postMessage({
        id,
        url,
        w,
        h,
        t,
        gloss: dye.gloss,
        sat: dye.sat
      });
    });
    return blob ? window.URL.createObjectURL(blob) : null;
  } catch (_) {
    return null;
  }
};
const getRecoloredImage = (imgUrl, rawColorId, baseId, regionIdx) => {
  const colorId = splitColorAlpha(rawColorId).base;
  if (!_resolveColorTarget(colorId)) return null;
  const dye = _regionDyeSettingFor(baseId, regionIdx);
  const cacheKey = baseId + '::' + dye.gloss + '/' + dye.sat + '::' + imgUrl + '::' + colorId;
  const cached = _dyeRecolorCacheGet(cacheKey);
  if (cached) return cached;
  const promise = new Promise(resolve => {
    try {
      const img = new window.Image();
      img.onload = async () => {
        try {
          const natW = img.naturalWidth || img.width;
          const natH = img.naturalHeight || img.height;
          const scale = baseId === 'Mocchi' ? Math.min(1, MASK_ANALYSIS_MAX_SIZE / Math.max(natW, natH)) : 1;
          const w = Math.max(1, Math.round(natW * scale));
          const h = Math.max(1, Math.round(natH * scale));
          const viaWorker = scale === 1 ? await _recolorInWorker(imgUrl, w, h, _resolveColorTarget(colorId), dye) : null;
          if (viaWorker) {
            resolve(viaWorker);
            return;
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, w, h);
          const imgData = ctx.getImageData(0, 0, w, h);
          _recolorImageData(imgData.data, colorId, baseId, regionIdx);
          ctx.putImageData(imgData, 0, 0);
          resolve(canvas.toDataURL());
        } catch (e) {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = imgUrl;
    } catch (e) {
      resolve(null);
    }
  });
  _dyeRecolorCacheSet(cacheKey, promise);
  return promise;
};
const MASU_COLOR_FALLBACK_REGION = {
  Tiger: {
    2: 0
  }
};
const _recoloredKey = (idx, colorId) => idx + '|' + splitColorAlpha(colorId).base;
const MONSTER_ART_CONTAIN_IDS = Object.freeze(['Undine', 'Yaobikuni', 'Mia', 'Pandora', 'Eiki', 'Yggdrasil', 'MelWhip', 'Ghost', 'Spooky', 'Melody', 'Kuromy', 'Illumine', 'Dreamy', 'Kyubi', 'Orihime']);
const monsterArtFitStyle = (baseId, style) => MONSTER_ART_CONTAIN_IDS.includes(baseId) ? {
  ...style,
  objectFit: 'contain'
} : style;
const MONSTER_ART_SCALE_MAX_W = 0.98;
let _monsterArtScaleTable = null;
const monsterArtScaleTable = () => {
  if (_monsterArtScaleTable) return _monsterArtScaleTable;
  const table = {};
  const boxes = typeof ART_CONTENT_BOXES === 'object' && ART_CONTENT_BOXES ? ART_CONTENT_BOXES : null;
  const all = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS : null;
  if (!boxes || !all) return table;
  const drafts = typeof UPCOMING_MONSTER_DRAFTS === 'object' && UPCOMING_MONSTER_DRAFTS ? UPCOMING_MONSTER_DRAFTS : {};
  const lineageMap = typeof MONSTER_LINEAGE_MAP === 'object' && MONSTER_LINEAGE_MAP ? MONSTER_LINEAGE_MAP : {};
  const groups = {};
  for (const [id, mon] of Object.entries({
    ...drafts,
    ...all
  })) {
    if (!mon || !mon.imgUrl) continue;
    const main = (lineageMap[id] || mon.draftLineage || {}).main;
    const box = boxes[String(mon.imgUrl).split('?')[0].replace(/^images\//, '')];
    if (!main || !Array.isArray(box)) continue;
    const [x0, y0, x1, y1, a] = box;
    const wide = a >= 1;
    const iw = wide ? 1 : a,
      ih = wide ? 1 / a : 1;
    const ox = (1 - iw) / 2,
      oy = (1 - ih) / 2;
    (groups[main] = groups[main] || []).push({
      id,
      h: (y1 - y0) * ih,
      w: (x1 - x0) * iw,
      cx: ox + (x0 + x1) / 2 * iw,
      cy: oy + (y0 + y1) / 2 * ih
    });
  }
  for (const list of Object.values(groups)) {
    if (list.length < 2) continue;
    const target = Math.max(...list.map(r => r.h));
    for (const r of list) {
      const scale = Math.min(target / r.h, MONSTER_ART_SCALE_MAX_W / r.w);
      if (!(scale > 1.02)) continue;
      table[r.id] = Object.freeze({
        scale: Math.round(scale * 1000) / 1000,
        tx: Math.round(-(r.cx - 0.5) * scale * 1000) / 1000,
        ty: Math.round(-(r.cy - 0.5) * scale * 1000) / 1000
      });
    }
  }
  _monsterArtScaleTable = table;
  return table;
};
const _artPathOf = url => typeof url === 'string' ? url.split('?')[0] : '';
const monsterArtScaleOf = (baseId, src, className, style) => {
  const table = monsterArtScaleTable();
  const def = baseId && Object.prototype.hasOwnProperty.call(table, baseId) ? table[baseId] : null;
  if (!def) return null;
  const mon = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS && ALL_PLAYER_MONSTERS[baseId] || typeof UPCOMING_MONSTER_DRAFTS === 'object' && UPCOMING_MONSTER_DRAFTS && UPCOMING_MONSTER_DRAFTS[baseId] || null;
  if (!mon || !src || _artPathOf(src) !== _artPathOf(mon.imgUrl)) return null;
  const fit = style && style.objectFit || (/(^|\s)object-contain(\s|$)/.test(className || '') ? 'contain' : '');
  return fit === 'contain' ? def : null;
};
const monsterArtScaleSources = () => [typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS, typeof UPCOMING_MONSTER_DRAFTS === 'object' && UPCOMING_MONSTER_DRAFTS];
const monsterArtIdsByPath = () => {
  const ids = new Map();
  for (const list of monsterArtScaleSources()) {
    if (!list) continue;
    for (const [id, mon] of Object.entries(list)) {
      if (!mon) continue;
      const path = _artPathOf(mon.imgUrl);
      if (!ids.has(path)) ids.set(path, id);
    }
  }
  return ids;
};
const monsterArtScaleBySrc = (src, idsByPath = null) => {
  if (!src) return null;
  const path = _artPathOf(src);
  if (idsByPath) {
    const id = idsByPath.get(path);
    return id === undefined ? null : monsterArtScaleOf(id, src, 'object-contain', null);
  }
  for (const list of monsterArtScaleSources()) {
    if (!list) continue;
    for (const [id, mon] of Object.entries(list)) if (mon && _artPathOf(mon.imgUrl) === path) return monsterArtScaleOf(id, src, 'object-contain', null);
  }
  return null;
};
const monsterArtScaleTransform = (def, base) => {
  if (!def) return base;
  const own = `${def.tx || def.ty ? `translate(${(def.tx * 100).toFixed(1)}%, ${(def.ty * 100).toFixed(1)}%) ` : ''}scale(${def.scale})`;
  return base ? `${base} ${own}` : own;
};
let _monsterArtContainUrls = null;
const monsterArtUrlNeedsContain = url => {
  if (typeof url !== 'string' || !url) return false;
  if (!_monsterArtContainUrls) {
    const urls = new Set();
    const all = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS : {};
    for (const baseId of MONSTER_ART_CONTAIN_IDS) {
      const monster = all[baseId];
      if (!monster) continue;
      const thumb = typeof MONSTER_THUMBS === 'object' && MONSTER_THUMBS ? MONSTER_THUMBS[baseId] : null;
      for (const each of [monster.imgUrl, monster.iconUrl, monster.faceIconUrl, monster.unique && monster.unique.icon, thumb]) {
        if (each) urls.add(each);
      }
    }
    _monsterArtContainUrls = urls;
  }
  return _monsterArtContainUrls.has(url);
};
const monsterSmallIconUrl = base => {
  if (!base) return '';
  const icon = base.iconUrl || base.imgUrl || '';
  if (base.iconUrl && base.iconUrl !== base.imgUrl) return icon;
  const thumb = typeof MONSTER_THUMBS === 'object' && MONSTER_THUMBS ? MONSTER_THUMBS[base.id] : null;
  return thumb || icon;
};
const monsterArtMaskSize = (className, style) => {
  const fit = style?.objectFit || (/(^|\s)object-contain(\s|$)/.test(className || '') ? 'contain' : '') || (/(^|\s)object-cover(\s|$)/.test(className || '') ? 'cover' : '');
  return fit === 'contain' || fit === 'cover' ? fit : '100% 100%';
};
const DYED_BAKE_MAX_SIDE = 768;
const DYED_BAKE_CACHE_MAX = 64;
const _dyedBakeCache = new Map();
const _bakeDyedLayers = (key, src, layers) => {
  const hit = _dyedBakeCache.get(key);
  if (hit) {
    _dyedBakeCache.delete(key);
    _dyedBakeCache.set(key, hit);
    return hit;
  }
  const promise = (async () => {
    try {
      if (typeof document === 'undefined') return null;
      const base = await _loadArtImage(src);
      if (!base) return null;
      const natW = base.naturalWidth || base.width,
        natH = base.naturalHeight || base.height;
      if (!(natW > 0) || !(natH > 0)) return null;
      const scale = Math.min(1, DYED_BAKE_MAX_SIDE / Math.max(natW, natH));
      const w = Math.max(1, Math.round(natW * scale)),
        h = Math.max(1, Math.round(natH * scale));
      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      const layer = document.createElement('canvas');
      layer.width = w;
      layer.height = h;
      const ctx = out.getContext('2d'),
        lctx = layer.getContext('2d');
      if (!ctx || !lctx) return null;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      lctx.imageSmoothingEnabled = true;
      lctx.imageSmoothingQuality = 'high';
      ctx.drawImage(base, 0, 0, w, h);
      for (const l of layers) {
        if (!l) continue;
        _dyeBlobRetain(l.url);
        const [recolored, mask] = await Promise.all([_loadArtImage(l.url), _loadArtImage(l.mask)]).finally(() => _dyeBlobRelease(l.url));
        if (!recolored || !mask) return null;
        lctx.globalCompositeOperation = 'source-over';
        lctx.clearRect(0, 0, w, h);
        lctx.drawImage(recolored, 0, 0, w, h);
        lctx.globalCompositeOperation = 'destination-in';
        lctx.drawImage(mask, 0, 0, w, h);
        lctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = l.alpha / 100;
        ctx.drawImage(layer, 0, 0);
        ctx.globalAlpha = 1;
      }
      const blob = await new Promise(done => {
        try {
          out.toBlob(done, 'image/png');
        } catch (_) {
          done(null);
        }
      });
      return blob && window.URL && typeof window.URL.createObjectURL === 'function' ? window.URL.createObjectURL(blob) : null;
    } catch (e) {
      return null;
    }
  })();
  _dyedBakeCache.set(key, promise);
  while (_dyedBakeCache.size > DYED_BAKE_CACHE_MAX) {
    const oldKey = _dyedBakeCache.keys().next().value;
    const old = _dyedBakeCache.get(oldKey);
    _dyedBakeCache.delete(oldKey);
    _dyeBlobEvict(old);
  }
  promise.then(url => {
    if (!url && _dyedBakeCache.get(key) === promise) _dyedBakeCache.delete(key);
  });
  return promise;
};
const MONSTER_BEFORE_ARTS = Object.freeze({
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? {
    Floriel: Object.freeze([FLORIEL_BASE_IMG])
  } : {})
});
const _plainArtUrl = u => String(u || '').split('?')[0];
const MONSTER_BEFORE_REGION_COUNT = Object.freeze({
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? {
    Floriel: 5
  } : {})
});
const monsterHasBeforeForm = baseId => !!(baseId && MONSTER_BEFORE_ARTS[baseId]);
const monsterBeforeArtUrl = baseId => (monsterHasBeforeForm(baseId) ? MONSTER_BEFORE_ARTS[baseId][0] : '') || '';
const isMonsterBeforeArt = (baseId, src) => {
  const arts = baseId && src ? MONSTER_BEFORE_ARTS[baseId] : null;
  return !!(arts && arts.some(a => _plainArtUrl(a) === _plainArtUrl(src)));
};
const MONSUC_DYE_REGION_MAX = 6;
const monsucDyeRegionCount = baseId => Math.min(MONSUC_DYE_REGION_MAX, dyeRegionCount(baseId));
const dyeRegionCountForArt = (baseId, src) => {
  const all = dyeRegionCount(baseId);
  const before = isMonsterBeforeArt(baseId, src) ? MONSTER_BEFORE_REGION_COUNT[baseId] : null;
  return Number.isInteger(before) && before > 0 && before < all ? before : all;
};
const normalizeMasuColorsBefore = value => Array.isArray(value) ? value.slice(0, 8).map(c => typeof c === 'string' && c ? c : null) : [];
const withMonsterBeforeColors = (colors, before) => {
  const arr = Array.isArray(colors) ? colors.slice() : [];
  try {
    Object.defineProperty(arr, 'colorsBefore', {
      value: normalizeMasuColorsBefore(before),
      enumerable: false
    });
  } catch (_) {}
  return arr;
};
const _dyeColorsForArt = (baseId, src, masuColors) => isMonsterBeforeArt(baseId, src) ? normalizeMasuColorsBefore(masuColors && masuColors.colorsBefore) : masuColors;
const _dyedColorsOf = (baseId, masuColors, src) => {
  const rawColors = (src !== undefined ? _dyeColorsForArt(baseId, src, masuColors) : masuColors) || [];
  const hues = MASU_COLOR_REGION_HUES[baseId];
  const fallbackMap = MASU_COLOR_FALLBACK_REGION[baseId];
  return fallbackMap && hues ? hues.map((_, idx) => rawColors[idx] || (fallbackMap[idx] !== undefined ? rawColors[fallbackMap[idx]] : rawColors[idx])) : rawColors;
};
const _dyedBakeOf = (baseId, src, colors, masks, recolored) => {
  const hues = MASU_COLOR_REGION_HUES[baseId] || [];
  if (!hues.length || !masks || !colors.some(Boolean)) return {
    layers: null,
    key: ''
  };
  const layers = hues.map((_, idx) => {
    const url = colors[idx] && masks[idx] && recolored[_recoloredKey(idx, colors[idx])];
    return url ? {
      url,
      mask: masks[idx],
      alpha: colorAlphaOf(colors[idx])
    } : null;
  });
  const ready = hues.every((_, idx) => !colors[idx] || !masks[idx] || Object.prototype.hasOwnProperty.call(recolored, _recoloredKey(idx, colors[idx])));
  return {
    layers,
    key: ready ? [baseId, src, ...layers.map(l => l ? `${l.url}#${l.alpha}` : '-')].join('|') : ''
  };
};
const MONSTER_BATTLE_ART_SCALE = Object.freeze({
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? {
    Floriel: Object.freeze({
      scale: 1.45,
      tx: 0,
      ty: 0.05
    })
  } : {})
});
const monsterBattleArtScaleOf = (baseId, src) => {
  const def = baseId && Object.prototype.hasOwnProperty.call(MONSTER_BATTLE_ART_SCALE, baseId) ? MONSTER_BATTLE_ART_SCALE[baseId] : null;
  const base = def && typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[baseId] : null;
  return def && base && src && String(src).split('?')[0] === String(base.imgUrl || '').split('?')[0] ? def : null;
};
const monsterBattleArtUrl = (baseId, src) => {
  const table = typeof MONSTER_BATTLE_ART === 'object' && MONSTER_BATTLE_ART ? MONSTER_BATTLE_ART : null;
  if (table && typeof isMonsterBeforeArt === 'function' && isMonsterBeforeArt(baseId, src) && table[`${baseId}:before`]) return table[`${baseId}:before`];
  const art = table ? table[baseId] : null;
  const base = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[baseId] : null;
  return art && base && src && base.imgUrl === src ? art : src;
};
const monsterBattleFormSrc = (baseId, imgUrl, attacking) => !attacking && typeof monsterHasBeforeForm === 'function' && monsterHasBeforeForm(baseId) ? monsterBeforeArtUrl(baseId) || imgUrl : imgUrl;
const DyedMonsterImage = ({
  baseId,
  src,
  masuColors,
  alt,
  className,
  style: flashlessStyle,
  draggable,
  debugMaskPlacement = null,
  battleArt = false,
  formFlash = false
}) => {
  const givenStyle = formFlash ? {
    ...(flashlessStyle || {}),
    animation: 'mhFormFlash 320ms ease-out'
  } : flashlessStyle;
  const artScale = debugMaskPlacement ? null : monsterArtScaleOf(baseId, src, className, monsterArtFitStyle(baseId, givenStyle));
  const shownScale = !debugMaskPlacement && battleArt && monsterBattleArtScaleOf(baseId, src) || artScale;
  const rawStyle = shownScale ? {
    ...(givenStyle || {}),
    transform: monsterArtScaleTransform(shownScale, givenStyle && givenStyle.transform)
  } : givenStyle;
  const style = monsterArtFitStyle(baseId, rawStyle);
  const maskSize = monsterArtMaskSize(className, style);
  const hues = MASU_COLOR_REGION_HUES[baseId];
  const [masks, setMasks] = useState(null);
  const [recolored, setRecolored] = useState({});
  const heldDyeUrlsRef = useRef([]);
  const holdDyeUrls = urls => {
    urls.forEach(_dyeBlobRetain);
    heldDyeUrlsRef.current.forEach(_dyeBlobRelease);
    heldDyeUrlsRef.current = urls;
  };
  useEffect(() => () => holdDyeUrls([]), []);
  const colors = _dyedColorsOf(baseId, masuColors, src);
  const colorKey = colors.join('|');
  useEffect(() => {
    if (!hues || hues.length === 0 || !colors.some(Boolean)) {
      setMasks(null);
      return;
    }
    let cancelled = false;
    Promise.resolve(getDyeRegionMasks(baseId, src, debugMaskPlacement)).then(urls => {
      if (!cancelled) setMasks(urls);
    });
    return () => {
      cancelled = true;
    };
  }, [baseId, src, colorKey, debugMaskPlacement?.maskUrl, debugMaskPlacement?.xPx, debugMaskPlacement?.yPx, debugMaskPlacement?.scaleX, debugMaskPlacement?.scaleY]);
  useEffect(() => {
    const wanted = colors.map((c, idx) => [idx, c]).filter(([, c]) => c);
    if (wanted.length === 0) {
      holdDyeUrls([]);
      setRecolored(prev => Object.keys(prev).length === 0 ? prev : {});
      return;
    }
    let cancelled = false;
    Promise.all(wanted.map(([idx, c]) => Promise.resolve(getRecoloredImage(src, c, baseId, idx)).then(url => [_recoloredKey(idx, c), url]))).then(entries => {
      if (cancelled) return;
      holdDyeUrls(entries.map(([, url]) => url));
      const next = Object.fromEntries(entries);
      setRecolored(prev => {
        const keys = Object.keys(next);
        return keys.length === Object.keys(prev).length && keys.every(k => prev[k] === next[k]) ? prev : next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [baseId, src, colorKey]);
  const {
    layers: bakeLayers,
    key: bakeKey
  } = debugMaskPlacement ? {
    layers: null,
    key: ''
  } : _dyedBakeOf(baseId, src, colors, masks, recolored);
  const [baked, setBaked] = useState({
    key: '',
    url: undefined
  });
  useEffect(() => {
    const url = baked.url;
    if (!url) return undefined;
    _dyeBlobRetain(url);
    return () => _dyeBlobRelease(url);
  }, [baked.url]);
  useEffect(() => {
    if (!bakeKey) return undefined;
    let cancelled = false;
    _bakeDyedLayers(bakeKey, src, bakeLayers).then(url => {
      if (!cancelled) setBaked({
        key: bakeKey,
        url: url || null
      });
    });
    return () => {
      cancelled = true;
    };
  }, [bakeKey]);
  if (!hues || hues.length === 0) {
    const recoloredSrc = colors[0] && recolored[_recoloredKey(0, colors[0])];
    const alpha = colorAlphaOf(colors[0]);
    if (recoloredSrc && alpha < MASU_COLOR_ALPHA_MAX) {
      return React.createElement("div", {
        className: className,
        style: {
          ...style,
          position: 'relative',
          overflow: 'hidden'
        }
      }, React.createElement("img", {
        src: src,
        alt: alt,
        draggable: draggable,
        style: {
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'inherit'
        }
      }), React.createElement("img", {
        src: recoloredSrc,
        alt: "",
        draggable: false,
        style: {
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'inherit',
          opacity: alpha / 100
        }
      }));
    }
    return React.createElement("img", {
      src: recoloredSrc || (battleArt && !colors.some(Boolean) ? monsterBattleArtUrl(baseId, src) : src),
      alt: alt,
      draggable: draggable,
      className: className,
      style: style
    });
  }
  if (!masks || !colors.some(Boolean)) {
    return React.createElement("img", {
      src: battleArt && !colors.some(Boolean) ? monsterBattleArtUrl(baseId, src) : src,
      alt: alt,
      draggable: draggable,
      className: className,
      style: style
    });
  }
  if (!debugMaskPlacement) {
    const bakedUrl = bakeKey && baked.key === bakeKey ? baked.url : undefined;
    if (bakedUrl) return React.createElement("img", {
      src: bakedUrl,
      alt: alt,
      draggable: draggable,
      className: className,
      style: style
    });
    if (bakedUrl === undefined) {
      if (baked.url && baked.key && baked.key.startsWith(`${baseId}|${src}|`)) return React.createElement("img", {
        src: baked.url,
        alt: alt,
        draggable: draggable,
        className: className,
        style: style
      });
      return React.createElement("img", {
        src: src,
        alt: alt,
        draggable: draggable,
        className: className,
        style: style
      });
    }
  }
  return React.createElement("div", {
    className: className,
    style: {
      ...style,
      position: 'relative',
      overflow: 'hidden'
    }
  }, React.createElement("img", {
    src: src,
    alt: alt,
    draggable: draggable,
    style: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      objectFit: 'inherit'
    }
  }), hues.map((_, idx) => colors[idx] && masks[idx] && recolored[_recoloredKey(idx, colors[idx])] ? React.createElement("img", {
    key: idx,
    src: recolored[_recoloredKey(idx, colors[idx])],
    alt: "",
    draggable: false,
    style: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      objectFit: 'inherit',
      WebkitMaskImage: `url(${masks[idx]})`,
      maskImage: `url(${masks[idx]})`,
      WebkitMaskSize: maskSize,
      maskSize: maskSize,
      WebkitMaskPosition: 'center',
      maskPosition: 'center',
      WebkitMaskRepeat: 'no-repeat',
      maskRepeat: 'no-repeat',
      opacity: colorAlphaOf(colors[idx]) / 100
    }
  }) : null));
};
const FACE_BAKE_MAX_SIDE = 384;
const _faceBakeCache = new Map();
const bakeMonsterFaceImage = (baseId, src, masuColors) => {
  const crop = baseId ? MONSTER_FACE_CROP[baseId] : null;
  if (!crop || !src) return Promise.resolve(null);
  const colors = _dyedColorsOf(baseId, masuColors, src);
  const hasColor = colors.some(Boolean);
  const key = `face|${baseId}|${src}|${hasColor ? colors.join('|') : '-'}`;
  const hit = _faceBakeCache.get(key);
  if (hit) {
    _faceBakeCache.delete(key);
    _faceBakeCache.set(key, hit);
    return hit;
  }
  const promise = (async () => {
    try {
      if (typeof document === 'undefined') return null;
      let fullUrl = src;
      let overlay = null;
      if (hasColor) {
        const hues = MASU_COLOR_REGION_HUES[baseId] || [];
        if (hues.length) {
          const masks = await getDyeRegionMasks(baseId, src);
          if (!masks) return null;
          const wanted = colors.map((c, idx) => [idx, c]).filter(([, c]) => c);
          const entries = await Promise.all(wanted.map(([idx, c]) => Promise.resolve(getRecoloredImage(src, c, baseId, idx)).then(url => [_recoloredKey(idx, c), url])));
          const bakedOf = _dyedBakeOf(baseId, src, colors, masks, Object.fromEntries(entries));
          if (!bakedOf.key || !bakedOf.layers) return null;
          fullUrl = await _bakeDyedLayers(bakedOf.key, src, bakedOf.layers);
          if (!fullUrl) return null;
        } else {
          const rec = await Promise.resolve(getRecoloredImage(src, colors[0], baseId, 0));
          if (!rec) return null;
          const alpha = colorAlphaOf(colors[0]);
          if (alpha < MASU_COLOR_ALPHA_MAX) overlay = {
            url: rec,
            alpha: alpha / 100
          };else fullUrl = rec;
        }
      }
      _dyeBlobRetain(fullUrl);
      const base = await _loadArtImage(fullUrl).finally(() => _dyeBlobRelease(fullUrl));
      if (!base) return null;
      const natW = base.naturalWidth || base.width,
        natH = base.naturalHeight || base.height;
      if (!(natW > 0) || !(natH > 0)) return null;
      const sx = Math.round(crop[0] * natW),
        sy = Math.round(crop[1] * natH);
      const sw = Math.max(1, Math.round((crop[2] - crop[0]) * natW)),
        sh = Math.max(1, Math.round((crop[3] - crop[1]) * natH));
      const side = Math.max(1, Math.min(FACE_BAKE_MAX_SIDE, Math.max(sw, sh)));
      const out = document.createElement('canvas');
      out.width = side;
      out.height = side;
      const ctx = out.getContext('2d');
      if (!ctx) return null;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(base, sx, sy, sw, sh, 0, 0, side, side);
      if (overlay) {
        const over = await _loadArtImage(overlay.url);
        if (!over) return null;
        ctx.globalAlpha = overlay.alpha;
        ctx.drawImage(over, sx, sy, sw, sh, 0, 0, side, side);
        ctx.globalAlpha = 1;
      }
      const blob = await new Promise(done => {
        try {
          out.toBlob(done, 'image/png');
        } catch (_) {
          done(null);
        }
      });
      return blob && window.URL && typeof window.URL.createObjectURL === 'function' ? window.URL.createObjectURL(blob) : null;
    } catch (e) {
      return null;
    }
  })();
  _faceBakeCache.set(key, promise);
  while (_faceBakeCache.size > DYED_BAKE_CACHE_MAX) {
    const oldKey = _faceBakeCache.keys().next().value;
    const old = _faceBakeCache.get(oldKey);
    _faceBakeCache.delete(oldKey);
    _dyeBlobEvict(old);
  }
  promise.then(url => {
    if (!url && _faceBakeCache.get(key) === promise) _faceBakeCache.delete(key);
  });
  return promise;
};
const MonsterFaceImage = ({
  baseId,
  src,
  faceSrc,
  masuColors,
  alt,
  className,
  style,
  draggable
}) => {
  const crop = baseId ? MONSTER_FACE_CROP[baseId] : null;
  const colors = _dyedColorsOf(baseId, masuColors, src);
  const hasColor = colors.some(Boolean);
  const colorKey = colors.join('|');
  const faceKey = `${baseId}|${src}|${colorKey}`;
  const [face, setFace] = useState({
    key: '',
    url: undefined
  });
  useEffect(() => {
    const url = face.url;
    if (!url) return undefined;
    _dyeBlobRetain(url);
    return () => _dyeBlobRelease(url);
  }, [face.url]);
  useEffect(() => {
    if (!crop || !src) return undefined;
    let cancelled = false;
    bakeMonsterFaceImage(baseId, src, masuColors).then(url => {
      if (!cancelled) setFace({
        key: faceKey,
        url: url || null
      });
    });
    return () => {
      cancelled = true;
    };
  }, [baseId, src, colorKey]);
  const fallback = hasColor ? React.createElement(DyedMonsterImage, {
    baseId: baseId,
    src: src,
    masuColors: masuColors,
    alt: alt,
    className: className,
    style: style,
    draggable: draggable
  }) : React.createElement("img", {
    src: faceSrc || src,
    alt: alt,
    draggable: draggable,
    className: className,
    style: style
  });
  if (!crop) return fallback;
  const url = face.key === faceKey ? face.url : undefined;
  if (url) return React.createElement("img", {
    src: url,
    alt: alt,
    draggable: draggable,
    className: className,
    style: style
  });
  return fallback;
};
const warmDyedMonsterImage = async (baseId, src, masuColors) => {
  try {
    if (!baseId || !src) return false;
    const colors = _dyedColorsOf(baseId, masuColors, src);
    if (!colors.some(Boolean)) return false;
    const hues = MASU_COLOR_REGION_HUES[baseId] || [];
    const wanted = colors.map((c, idx) => [idx, c]).filter(([, c]) => c);
    const entries = await Promise.all(wanted.map(([idx, c]) => Promise.resolve(getRecoloredImage(src, c, baseId, idx)).then(url => [_recoloredKey(idx, c), url])));
    if (!hues.length) return entries.some(([, url]) => !!url);
    const masks = await getDyeRegionMasks(baseId, src);
    if (!masks) return false;
    const {
      layers,
      key
    } = _dyedBakeOf(baseId, src, colors, masks, Object.fromEntries(entries));
    if (!key || !layers) return false;
    return !!(await _bakeDyedLayers(key, src, layers));
  } catch (_) {
    return false;
  }
};
const _loadArtImage = url => new Promise(resolve => {
  if (!url || typeof window === 'undefined' || !window.Image) {
    resolve(null);
    return;
  }
  const img = new window.Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = url;
});
const _loadDyeArtImage = url => _loadArtImage(url);
const _drawContain = (ctx, img, size) => {
  const w = img.naturalWidth || img.width,
    h = img.naturalHeight || img.height;
  if (!(w > 0 && h > 0)) return;
  const k = Math.min(size / w, size / h),
    dw = w * k,
    dh = h * k;
  ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
};
const bakeDyedMonsterCanvas = async (opts, size) => {
  const out = await _bakeDyedMonsterCanvasRaw(opts, size);
  const def = out && opts ? monsterArtScaleOf(opts.baseId, opts.src, 'object-contain', null) : null;
  if (!def || typeof document === 'undefined') return out;
  const scaled = document.createElement('canvas');
  scaled.width = out.width;
  scaled.height = out.height;
  const sctx = scaled.getContext('2d');
  if (!sctx) return out;
  sctx.imageSmoothingEnabled = true;
  sctx.imageSmoothingQuality = 'high';
  const w = out.width * def.scale,
    h = out.height * def.scale;
  sctx.drawImage(out, (out.width - w) / 2 + def.tx * out.width, (out.height - h) / 2 + def.ty * out.height, w, h);
  return scaled;
};
const _bakeDyedMonsterCanvasRaw = async ({
  baseId,
  src,
  masuColors,
  loadedBase
}, size) => {
  const held = [];
  const _loadArtImage = async url => {
    const img = url === src && loadedBase ? loadedBase : await _loadDyeArtImage(url);
    if (!img || typeof window === 'undefined' || typeof window.createImageBitmap !== 'function') return img;
    try {
      const bmp = await window.createImageBitmap(img);
      held.push(bmp);
      return bmp;
    } catch (_) {
      return img;
    }
  };
  try {
    if (typeof document === 'undefined' || !src || !(size > 0)) return null;
    const px = Math.max(1, Math.round(size));
    const hues = MASU_COLOR_REGION_HUES[baseId];
    const rawColors = _dyeColorsForArt(baseId, src, masuColors) || [];
    const fallbackMap = MASU_COLOR_FALLBACK_REGION[baseId];
    const colors = fallbackMap && hues ? hues.map((_, idx) => rawColors[idx] || (fallbackMap[idx] !== undefined ? rawColors[fallbackMap[idx]] : rawColors[idx])) : rawColors;
    const base = await _loadArtImage(src);
    if (!base) return null;
    const out = document.createElement('canvas');
    out.width = px;
    out.height = px;
    const ctx = out.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (!hues || hues.length === 0) {
      const recoloredUrl = colors[0] ? await Promise.resolve(getRecoloredImage(src, colors[0], baseId, 0)) : null;
      _dyeBlobRetain(recoloredUrl);
      const recolored = recoloredUrl ? await _loadArtImage(recoloredUrl).finally(() => _dyeBlobRelease(recoloredUrl)) : null;
      const alpha = colorAlphaOf(colors[0]);
      if (recolored && alpha < MASU_COLOR_ALPHA_MAX) {
        _drawContain(ctx, base, px);
        ctx.globalAlpha = alpha / 100;
        _drawContain(ctx, recolored, px);
        ctx.globalAlpha = 1;
      } else {
        _drawContain(ctx, recolored || base, px);
      }
      return out;
    }
    const masks = colors.some(Boolean) ? await Promise.resolve(getDyeRegionMasks(baseId, src, null)) : null;
    _drawContain(ctx, base, px);
    if (!masks) return out;
    const layer = document.createElement('canvas');
    layer.width = px;
    layer.height = px;
    const lctx = layer.getContext('2d');
    if (!lctx) return out;
    lctx.imageSmoothingEnabled = true;
    lctx.imageSmoothingQuality = 'high';
    for (let idx = 0; idx < hues.length; idx++) {
      if (!colors[idx] || !masks[idx]) continue;
      const recoloredUrl = await Promise.resolve(getRecoloredImage(src, colors[idx], baseId, idx));
      if (!recoloredUrl) continue;
      _dyeBlobRetain(recoloredUrl);
      const [recolored, mask] = await Promise.all([_loadArtImage(recoloredUrl), _loadArtImage(masks[idx])]).finally(() => _dyeBlobRelease(recoloredUrl));
      if (!recolored || !mask) continue;
      lctx.globalCompositeOperation = 'source-over';
      lctx.clearRect(0, 0, px, px);
      _drawContain(lctx, recolored, px);
      lctx.globalCompositeOperation = 'destination-in';
      _drawContain(lctx, mask, px);
      lctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = colorAlphaOf(colors[idx]) / 100;
      ctx.drawImage(layer, 0, 0);
      ctx.globalAlpha = 1;
    }
    return out;
  } catch (e) {
    return null;
  } finally {
    held.forEach(bmp => {
      try {
        bmp.close();
      } catch (_) {}
    });
  }
};
const MonsterArtFrame = ({
  baseId,
  src,
  alt = '',
  masuColors = null,
  className = '',
  frameStyle = null,
  children = null
}) => {
  const fit = {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    objectPosition: 'center'
  };
  const plainScale = Array.isArray(masuColors) ? null : monsterArtScaleOf(baseId, src, '', fit);
  return React.createElement("span", {
    className: `relative flex items-center justify-center overflow-hidden ${className}`,
    style: {
      ...(frameStyle || {})
    }
  }, Array.isArray(masuColors) ? React.createElement(DyedMonsterImage, {
    baseId: baseId,
    src: src,
    alt: alt,
    masuColors: masuColors,
    draggable: false,
    style: fit
  }) : React.createElement("img", {
    src: src,
    alt: alt,
    draggable: false,
    style: plainScale ? {
      ...fit,
      transform: monsterArtScaleTransform(plainScale)
    } : fit
  }), children);
};
const DYE_REGION_LABELS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧'];
const DYE_FORM_ITEMS = [{
  id: 'after',
  label: '変身後',
  attrs: {
    'data-dye-form': 'after'
  }
}, {
  id: 'before',
  label: '変身前',
  attrs: {
    'data-dye-form': 'before'
  }
}];
const DyeTabbedSheet = ({
  baseId,
  src,
  name,
  colors,
  onChange,
  onCustom,
  title,
  plainTitle = false,
  onClose,
  footer,
  note,
  form = null,
  onFormChange = null,
  'aria-label': ariaLabel
}) => {
  const [region, setRegion] = useState(0);
  const regionCount = dyeRegionCountForArt(baseId, src);
  const current = Math.min(region, Math.max(0, regionCount - 1));
  const showForm = !!(onFormChange && monsterHasBeforeForm(baseId) && typeof SegSwitch === 'function');
  const stageColors = isMonsterBeforeArt(baseId, src) ? withMonsterBeforeColors([], colors) : colors;
  return React.createElement("div", {
    "data-dye-sheet": true,
    className: "fixed inset-0 flex flex-col gap-2 bg-slate-950 px-3",
    style: {
      position: 'fixed',
      inset: 0,
      zIndex: 31500,
      paddingTop: 'calc(0.75rem + env(safe-area-inset-top))',
      paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))'
    },
    role: "dialog",
    "aria-modal": "true",
    "aria-label": ariaLabel || title
  }, React.createElement("div", {
    className: "w-full max-w-md [@media(orientation:landscape)_and_(max-height:500px)]:max-w-3xl mx-auto flex-1 min-h-0 flex flex-col gap-2"
  }, React.createElement("div", {
    className: "flex items-center justify-between shrink-0"
  }, React.createElement("h3", {
    className: "text-sm font-black text-white"
  }, plainTitle ? null : '🎨 ', title)), React.createElement("div", {
    className: "flex-1 min-h-0 flex flex-col gap-2 [@media(orientation:landscape)_and_(max-height:500px)]:flex-row"
  }, React.createElement("div", {
    className: "shrink-0 h-[42%] flex flex-col gap-1 [@media(orientation:landscape)_and_(max-height:500px)]:h-full [@media(orientation:landscape)_and_(max-height:500px)]:w-[42%]"
  }, React.createElement("div", {
    "data-dye-stage": true,
    className: "relative flex-1 min-h-0 rounded-2xl bg-gradient-to-b from-fuchsia-950/60 to-slate-950 border border-fuchsia-400/30 flex items-center justify-center p-2"
  }, React.createElement(DyedMonsterImage, {
    baseId: baseId,
    src: src,
    alt: name,
    masuColors: stageColors,
    draggable: false,
    className: "w-full h-full object-contain"
  })), note), React.createElement("div", {
    className: "flex-1 min-h-0 flex flex-col gap-2"
  }, showForm && React.createElement(SegSwitch, {
    "data-dye-forms": true,
    "aria-label": "染める姿",
    style: {
      flexShrink: 0
    },
    items: DYE_FORM_ITEMS,
    value: form === 'before' ? 'before' : 'after',
    onChange: id => {
      setRegion(0);
      onFormChange(id);
    }
  }), regionCount > 1 && React.createElement("div", {
    "data-dye-tabs": true,
    role: "tablist",
    "aria-label": "染める部位",
    className: regionCount > 6 ? 'grid grid-cols-4 gap-1 shrink-0' : 'flex gap-1 shrink-0'
  }, Array.from({
    length: regionCount
  }, (_, i) => React.createElement("button", {
    key: i,
    type: "button",
    role: "tab",
    "aria-selected": current === i,
    "aria-label": `染色${DYE_REGION_LABELS[i] || i + 1}`,
    onClick: () => setRegion(i),
    className: `flex-1 min-w-0 min-h-[44px] rounded-xl border font-black text-[15px] flex items-center justify-center gap-1 active:scale-95 ${current === i ? 'bg-fuchsia-600 border-fuchsia-300 text-white' : 'bg-slate-800 border-white/10 text-fuchsia-200'}`
  }, React.createElement("span", null, DYE_REGION_LABELS[i] || i + 1), colors[i] && React.createElement("span", {
    "data-dye-tab-swatch": true,
    className: "inline-block w-2.5 h-2.5 shrink-0 rounded-full border border-white/50",
    style: {
      background: getColorSwatchHex(colors[i])
    }
  })))), React.createElement("div", {
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll"
  }, React.createElement(DyeRegionColorControls, {
    baseId: baseId,
    count: regionCount,
    colors: colors,
    onChange: onChange,
    onCustom: onCustom,
    only: current,
    big: true
  })))), footer));
};
const DyeRegionColorControls = ({
  baseId,
  colors,
  onChange,
  onCustom,
  only = null,
  big = false,
  names = null,
  tone = 'pink',
  count = null
}) => {
  const regionCount = Number.isInteger(count) && count > 0 ? count : dyeRegionCount(baseId);
  const regionLabels = DYE_REGION_LABELS;
  const selCls = tone === 'yellow' ? 'border-yellow-300 ring-2 ring-yellow-300' : 'border-fuchsia-400 ring-2 ring-fuchsia-400';
  return React.createElement("div", {
    className: "space-y-2"
  }, Array.from({
    length: regionCount
  }, (_, i) => i).filter(i => only == null || i === only).map(idx => React.createElement("div", {
    key: idx,
    className: "bg-black/30 rounded-xl p-2 border border-white/5"
  }, React.createElement("div", {
    className: names ? 'text-[12px] text-fuchsia-200 font-black mb-1' : 'text-[8px] text-fuchsia-300 font-black uppercase mb-1'
  }, names && names[idx] ? `${regionLabels[idx] || idx + 1} ${names[idx]}` : regionCount > 1 ? `染色${regionLabels[idx] || idx + 1}` : '染色'), React.createElement("div", {
    className: big ? 'grid grid-cols-5 gap-1 [&>button]:min-h-[48px] [&>button>span:last-child]:text-[10px] [&>button>span:first-child]:w-5 [&>button>span:first-child]:h-5' : 'grid grid-cols-6 gap-0.5'
  }, React.createElement("button", {
    onClick: () => onChange(idx, null),
    className: `flex flex-col items-center gap-0.5 bg-black/40 border rounded-lg py-1 active:scale-95 ${!colors[idx] ? selCls : 'border-white/10'}`
  }, React.createElement("span", {
    className: "w-3.5 h-3.5 rounded-full border border-white/20 flex items-center justify-center",
    style: {
      background: 'conic-gradient(#ef4444,#eab308,#22c55e,#3b82f6,#ef4444)'
    }
  }, React.createElement(RotateCcw, {
    size: 7
  })), React.createElement("span", {
    className: "text-[5.5px] font-black"
  }, "元の色")), Object.keys(MASU_COLOR_TARGET).map(colorId => React.createElement("button", {
    key: colorId,
    onClick: () => onChange(idx, withColorAlpha(colorId, colorAlphaOf(colors[idx]))),
    className: `flex flex-col items-center gap-0.5 bg-black/40 border rounded-lg py-1 active:scale-95 ${splitColorAlpha(colors[idx]).base === colorId ? selCls : 'border-white/10'}`
  }, React.createElement("span", {
    className: "w-3.5 h-3.5 rounded-full border border-white/20",
    style: {
      backgroundColor: MASU_COLOR_SWATCH[colorId]
    }
  }), React.createElement("span", {
    className: "text-[5.5px] font-black"
  }, MASU_COLOR_LABELS[colorId]))), React.createElement("button", {
    onClick: () => onCustom(idx),
    className: `flex flex-col items-center gap-0.5 bg-black/40 border rounded-lg py-1 active:scale-95 ${_parseCustomColorId(colors[idx]) ? selCls : 'border-white/10'}`
  }, React.createElement("span", {
    className: "w-3.5 h-3.5 rounded-full border border-white/20",
    style: {
      background: _parseCustomColorId(colors[idx]) ? getColorSwatchHex(colors[idx]) : 'conic-gradient(#ef4444,#eab308,#22c55e,#06b6d4,#3b82f6,#d946ef,#ef4444)'
    }
  }), React.createElement("span", {
    className: "text-[5.5px] font-black"
  }, "カスタム"))), colors[idx] && React.createElement("div", {
    className: "mt-1.5 flex items-center gap-2"
  }, React.createElement("span", {
    className: "text-[8px] font-black text-slate-300 shrink-0"
  }, "濃さ"), React.createElement("input", {
    type: "range",
    min: MASU_COLOR_ALPHA_MIN,
    max: MASU_COLOR_ALPHA_MAX,
    step: 5,
    value: colorAlphaOf(colors[idx]),
    onChange: e => onChange(idx, withColorAlpha(colors[idx], e.target.value)),
    "aria-label": `染色${regionLabels[idx] || idx + 1}の濃さ`,
    className: "flex-1 min-w-0 min-h-[32px] accent-fuchsia-500 touch-none"
  }), React.createElement("span", {
    className: "text-[8px] font-black text-fuchsia-200 w-8 text-right shrink-0"
  }, colorAlphaOf(colors[idx]), "%")), colors[idx] && React.createElement("div", {
    "data-dye-alpha-steppers": true,
    className: "mt-1 flex items-center gap-1.5"
  }, React.createElement(RepeatStepButton, {
    "data-dye-alpha-step": "down",
    "aria-label": `染色${regionLabels[idx] || idx + 1}の濃さを1下げる`,
    disabled: colorAlphaOf(colors[idx]) <= MASU_COLOR_ALPHA_MIN,
    onStep: () => onChange(idx, withColorAlpha(colors[idx], colorAlphaOf(colors[idx]) - 1)),
    className: "min-h-[36px] w-11 shrink-0 touch-none select-none rounded-lg border border-white/15 bg-slate-800 text-[15px] font-black text-white flex items-center justify-center active:scale-95 disabled:opacity-30"
  }, "−"), React.createElement("span", {
    className: "min-w-0 flex-1 text-center text-[11px] font-black text-white tabular-nums"
  }, "濃さ", colorAlphaOf(colors[idx]), "%"), React.createElement(RepeatStepButton, {
    "data-dye-alpha-step": "up",
    "aria-label": `染色${regionLabels[idx] || idx + 1}の濃さを1上げる`,
    disabled: colorAlphaOf(colors[idx]) >= MASU_COLOR_ALPHA_MAX,
    onStep: () => onChange(idx, withColorAlpha(colors[idx], colorAlphaOf(colors[idx]) + 1)),
    className: "min-h-[36px] w-11 shrink-0 touch-none select-none rounded-lg border border-white/15 bg-slate-800 text-[15px] font-black text-white flex items-center justify-center active:scale-95 disabled:opacity-30"
  }, "+")))));
};
const masuDisplayImageUrl = base => base?.imgUrl || base?.iconUrl || '';
const makePatternLayer = (patch = {}) => ({
  pattern: 'stripe',
  target: 'all',
  color: '#38bdf8',
  opacity: 55,
  size: 0.08,
  spacing: 0.16,
  rotation: 0,
  x: 0.5,
  y: 0.5,
  placed: true,
  visible: true,
  ...patch
});
const makePatternSettings = () => ({
  mode: 'all',
  fullPattern: makePatternLayer({
    pattern: 'none'
  }),
  regionPatterns: {
    0: makePatternLayer({
      pattern: 'none',
      target: '1'
    }),
    1: makePatternLayer({
      pattern: 'none',
      target: '2'
    }),
    2: makePatternLayer({
      pattern: 'none',
      target: '3'
    }),
    3: makePatternLayer({
      pattern: 'none',
      target: '4'
    }),
    4: makePatternLayer({
      pattern: 'none',
      target: '5'
    })
  },
  decals: [],
  selectedLayer: 'full'
});
const MASU_PATTERN_REPEAT_OPTIONS = [['stripe', '縞模様'], ['dot', '水玉'], ['leopard', 'ヒョウ柄'], ['camouflage', '迷彩'], ['check', 'チェック柄'], ['scale', '鱗'], ['honeycomb', 'ハニカム'], ['lightning_repeat', '雷模様'], ['flame_repeat', '炎模様'], ['wave', '波模様'], ['crack', 'ひび割れ'], ['star_repeat', '星柄'], ['heart_repeat', 'ハート柄'], ['paw_repeat', '肉球柄'], ['rune_repeat', '魔法文字'], ['digital', 'デジタル柄']];
const MASU_PATTERN_POINT_OPTIONS = [['star', '星'], ['heart', 'ハート'], ['scar', '傷跡'], ['paw', '肉球'], ['crown', '王冠'], ['flame', '炎'], ['lightning', '雷'], ['moon', '月'], ['sun', '太陽'], ['magic_circle', '魔法陣'], ['skull', 'ドクロ'], ['wing', '羽'], ['number', '数字'], ['alphabet', 'アルファベット']];
const MASU_PATTERN_PRESET_COLORS = ['#38bdf8', '#ef4444', '#f59e0b', '#22c55e', '#a855f7', '#ec4899', '#f8fafc', '#1f2937'];
const MasuPatternLayer = ({
  baseId,
  src,
  settings
}) => {
  const canvasRef = useRef(null);
  const [displaySize, setDisplaySize] = useState({
    width: 0,
    height: 0
  });
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const update = () => {
      const rect = canvas.getBoundingClientRect();
      const next = {
        width: Math.max(1, rect.width),
        height: Math.max(1, rect.height)
      };
      setDisplaySize(prev => Math.abs(prev.width - next.width) < .5 && Math.abs(prev.height - next.height) < .5 ? prev : next);
    };
    update();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null;
    observer?.observe(canvas);
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !src || settings.pattern === 'none') {
      const ctx = canvas?.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    let cancelled = false;
    const loadImage = url => new Promise(resolve => {
      const img = new window.Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
    (async () => {
      const body = await loadImage(src);
      const masks = settings.target === 'all' ? null : await Promise.resolve(getDyeRegionMasks(baseId, src));
      const maskUrl = masks?.[Math.max(0, Number(settings.target) - 1)];
      const mask = maskUrl ? await loadImage(maskUrl) : body;
      if (cancelled || !body || !mask) return;
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(displaySize.width * dpr)),
        h = Math.max(1, Math.round(displaySize.height * dpr));
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, settings.opacity / 100));
      ctx.fillStyle = settings.color;
      ctx.strokeStyle = settings.color;
      const bodyW = body.naturalWidth || body.width,
        bodyH = body.naturalHeight || body.height,
        fit = Math.min(w / bodyW, h / bodyH);
      const drawW = bodyW * fit,
        drawH = bodyH * fit,
        offsetX = (w - drawW) / 2,
        offsetY = (h - drawH) / 2;
      const point = settings.mode === 'point';
      ctx.translate(offsetX + settings.x * drawW, offsetY + settings.y * drawH);
      ctx.rotate(settings.rotation * Math.PI / 180);
      const basis = Math.min(drawW, drawH),
        unit = Math.max(1, basis * settings.spacing),
        motif = Math.max(1, basis * settings.size),
        extent = Math.hypot(drawW, drawH) * 1.5;
      const star = (x, y, r) => {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + i * Math.PI / 5,
            rr = i % 2 ? r * .45 : r,
            px = x + Math.cos(a) * rr,
            py = y + Math.sin(a) * rr;
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      };
      const heart = (x, y, r) => {
        ctx.beginPath();
        ctx.moveTo(x, y + r * .8);
        ctx.bezierCurveTo(x - r * 1.4, y - r * .1, x - r * .8, y - r, x, y - r * .35);
        ctx.bezierCurveTo(x + r * .8, y - r, x + r * 1.4, y - r * .1, x, y + r * .8);
        ctx.fill();
      };
      const paw = (x, y, r) => {
        ctx.beginPath();
        ctx.ellipse(x, y + r * .25, r * .65, r * .52, 0, 0, Math.PI * 2);
        ctx.fill();
        for (let i = -1.5; i <= 1.5; i++) {
          ctx.beginPath();
          ctx.arc(x + i * r * .38, y - r * .48 - Math.abs(i) * r * .05, r * .22, 0, Math.PI * 2);
          ctx.fill();
        }
      };
      const tile = draw => {
        for (let yy = -extent; yy <= extent; yy += unit) for (let xx = -extent; xx <= extent; xx += unit) draw(xx + (Math.round(yy / unit) & 1) * unit * .5, yy);
      };
      if (point) {
        if (!settings.placed) {
          ctx.restore();
          return;
        }
        const r = motif * 2.2,
          p = settings.pattern;
        ctx.lineWidth = Math.max(1, r * .12);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (p === 'star') star(0, 0, r);else if (p === 'heart') heart(0, 0, r);else if (p === 'paw') paw(0, 0, r);else if (p === 'number' || p === 'alphabet') {
          ctx.font = `900 ${r * 2}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p === 'number' ? '7' : 'M', 0, 0);
        } else if (p === 'moon') {
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = 'destination-out';
          ctx.beginPath();
          ctx.arc(r * .45, -r * .2, r * .85, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
        } else if (p === 'sun') {
          ctx.beginPath();
          ctx.arc(0, 0, r * .55, 0, Math.PI * 2);
          ctx.fill();
          for (let i = 0; i < 12; i++) {
            const a = i * Math.PI / 6;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r * .75, Math.sin(a) * r * .75);
            ctx.lineTo(Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2);
            ctx.stroke();
          }
        } else if (p === 'magic_circle') {
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
          star(0, 0, r * .72);
        } else if (p === 'crown') {
          ctx.beginPath();
          ctx.moveTo(-r, r * .65);
          ctx.lineTo(-r, -r * .55);
          ctx.lineTo(-r * .35, 0);
          ctx.lineTo(0, -r * .8);
          ctx.lineTo(r * .35, 0);
          ctx.lineTo(r, -r * .55);
          ctx.lineTo(r, r * .65);
          ctx.closePath();
          ctx.fill();
        } else if (p === 'skull') {
          ctx.beginPath();
          ctx.arc(0, -r * .15, r * .75, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(-r * .45, r * .35, r * .9, r * .55);
        } else if (p === 'lightning') {
          ctx.beginPath();
          ctx.moveTo(r * .15, -r);
          ctx.lineTo(-r * .65, r * .1);
          ctx.lineTo(-r * .05, r * .05);
          ctx.lineTo(-r * .25, r);
          ctx.lineTo(r * .7, -r * .25);
          ctx.lineTo(r * .1, -r * .15);
          ctx.closePath();
          ctx.fill();
        } else if (p === 'flame') {
          ctx.beginPath();
          ctx.moveTo(0, r);
          ctx.bezierCurveTo(-r * 1.1, r * .3, -r * .35, -r * .25, 0, -r);
          ctx.bezierCurveTo(r * .15, -r * .2, r * 1.1, r * .25, 0, r);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(-r, -r * .65);
          ctx.quadraticCurveTo(0, -r * .15, r, -r * .7);
          ctx.quadraticCurveTo(r * .15, 0, r, r * .75);
          ctx.quadraticCurveTo(0, r * .2, -r, r * .65);
          ctx.stroke();
        }
      } else if (settings.pattern === 'stripe') {
        ctx.lineWidth = motif;
        for (let x = -extent; x <= extent; x += unit) {
          ctx.beginPath();
          ctx.moveTo(x, -extent);
          ctx.lineTo(x, extent);
          ctx.stroke();
        }
      } else if (settings.pattern === 'dot' || settings.pattern === 'leopard') {
        for (let y = -extent; y <= extent; y += unit) for (let x = -extent; x <= extent; x += unit) {
          const offset = (Math.round(y / unit) & 1) * unit * .5,
            r = motif * (settings.pattern === 'dot' ? 0.5 : 0.65);
          ctx.lineWidth = Math.max(1, motif * .18);
          ctx.beginPath();
          ctx.arc(x + offset, y, r, 0, Math.PI * 2);
          settings.pattern === 'dot' ? ctx.fill() : ctx.stroke();
          if (settings.pattern === 'leopard') {
            ctx.beginPath();
            ctx.arc(x + offset + r * .25, y - r * .1, r * .48, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      } else if (settings.pattern === 'star_repeat') {
        tile((x, y) => star(x, y, motif * .5));
      } else if (settings.pattern === 'heart_repeat') {
        tile((x, y) => heart(x, y, motif * .5));
      } else if (settings.pattern === 'paw_repeat') {
        tile((x, y) => paw(x, y, motif * .5));
      } else if (settings.pattern === 'crack') {
        ctx.lineWidth = Math.max(1, motif * .18);
        for (let y = -extent; y <= extent; y += unit) for (let x = -extent; x <= extent; x += unit) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + motif * .45, y + motif * .65);
          ctx.lineTo(x - motif * .25, y + motif * 1.2);
          ctx.lineTo(x + motif * .6, y + motif * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x + motif * .45, y + motif * .65);
          ctx.lineTo(x + motif * 1.1, y + motif);
          ctx.stroke();
        }
      } else if (settings.pattern === 'check' || settings.pattern === 'digital') {
        tile((x, y) => ctx.fillRect(x - motif * .45, y - motif * .45, motif * (settings.pattern === 'digital' ? .9 : 1.6), motif * (settings.pattern === 'digital' ? .45 : 1.6)));
      } else if (settings.pattern === 'wave' || settings.pattern === 'scale') {
        ctx.lineWidth = Math.max(1, motif * .16);
        tile((x, y) => {
          ctx.beginPath();
          ctx.arc(x, y, motif * .65, 0, Math.PI);
          ctx.stroke();
        });
      } else if (settings.pattern === 'honeycomb') {
        ctx.lineWidth = Math.max(1, motif * .14);
        tile((x, y) => {
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = i * Math.PI / 3,
              px = x + Math.cos(a) * motif * .55,
              py = y + Math.sin(a) * motif * .55;
            i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        });
      } else if (settings.pattern === 'rune_repeat') {
        ctx.font = `900 ${motif}px serif`;
        ctx.textAlign = 'center';
        tile((x, y) => ctx.fillText('ᚱ', x, y));
      } else if (settings.pattern === 'camouflage') {
        tile((x, y) => {
          ctx.beginPath();
          ctx.ellipse(x, y, motif * .75, motif * .4, (x + y) % 2, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (settings.pattern === 'lightning_repeat' || settings.pattern === 'flame_repeat') {
        ctx.lineWidth = Math.max(1, motif * .25);
        tile((x, y) => {
          ctx.beginPath();
          ctx.moveTo(x - motif * .4, y - motif * .5);
          ctx.lineTo(x + motif * .15, y);
          ctx.lineTo(x - motif * .1, y + motif * .55);
          ctx.stroke();
        });
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(mask, offsetX, offsetY, drawW, drawH);
      ctx.globalCompositeOperation = 'source-over';
    })();
    return () => {
      cancelled = true;
    };
  }, [baseId, src, displaySize.width, displaySize.height, settings.mode, settings.pattern, settings.target, settings.color, settings.opacity, settings.size, settings.spacing, settings.rotation, settings.x, settings.y, settings.placed]);
  return React.createElement("canvas", {
    ref: canvasRef,
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      objectFit: 'contain',
      pointerEvents: 'none'
    }
  });
};
const patternLayers = settings => [settings.fullPattern && {
  ...settings.fullPattern,
  _key: 'full'
}, ...Object.entries(settings.regionPatterns || {}).map(([key, value]) => value && {
  ...value,
  _key: `region:${key}`
}), ...(settings.decals || []).map(value => ({
  ...value,
  mode: 'point',
  target: 'all',
  placed: true,
  _key: `decal:${value.id}`
}))].filter(layer => layer && layer.visible !== false);
const PatternedMasuImage = ({
  masu,
  base,
  colors,
  settings,
  className = ''
}) => React.createElement("div", {
  className: className,
  style: {
    position: 'relative',
    overflow: 'hidden'
  }
}, React.createElement(DyedMonsterImage, {
  baseId: masu.baseId,
  src: masuDisplayImageUrl(base),
  alt: masu.name,
  masuColors: colors,
  className: "w-full h-full object-contain"
}), patternLayers(settings).map(layer => React.createElement(MasuPatternLayer, {
  key: layer._key,
  baseId: masu.baseId,
  src: masuDisplayImageUrl(base),
  settings: layer
})));
const PatternPlacementPreview = ({
  masu,
  base,
  colors,
  settings,
  selectedDecal,
  onSelectDecal,
  onChangeDecal,
  onAddDecal,
  className = ''
}) => {
  const pointers = useRef(new Map()),
    gesture = useRef(null);
  const point = e => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) / r.width,
      y: (e.clientY - r.top) / r.height
    };
  };
  const down = e => {
    if (settings.mode !== 'point') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = point(e);
    pointers.current.set(e.pointerId, p);
    const ps = [...pointers.current.values()];
    if (ps.length === 1) {
      const hit = [...(settings.decals || [])].reverse().find(d => d.visible !== false && Math.hypot(d.x - p.x, d.y - p.y) < Math.max(.055, d.size * 2.8));
      const decal = hit || selectedDecal;
      if (hit) onSelectDecal(hit.id);
      if (!decal) {
        onAddDecal(p);
        return;
      }
      if (!hit) onChangeDecal(decal.id, {
        x: p.x,
        y: p.y
      });
      gesture.current = {
        id: decal.id,
        x: hit ? decal.x : p.x,
        y: hit ? decal.y : p.y,
        start: p,
        moved: false
      };
    } else if (ps.length === 2 && selectedDecal) {
      gesture.current = {
        id: selectedDecal.id,
        size: selectedDecal.size,
        rotation: selectedDecal.rotation,
        distance: Math.hypot(ps[1].x - ps[0].x, ps[1].y - ps[0].y),
        angle: Math.atan2(ps[1].y - ps[0].y, ps[1].x - ps[0].x)
      };
    }
  };
  const move = e => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, point(e));
    const ps = [...pointers.current.values()],
      g = gesture.current;
    if (!g) return;
    if (ps.length === 1 && g.start) {
      const dx = ps[0].x - g.start.x,
        dy = ps[0].y - g.start.y;
      g.moved = g.moved || Math.hypot(dx, dy) > .005;
      onChangeDecal(g.id, {
        x: Math.max(0, Math.min(1, g.x + dx)),
        y: Math.max(0, Math.min(1, g.y + dy))
      });
    } else if (ps.length === 2 && g.distance) {
      const distance = Math.hypot(ps[1].x - ps[0].x, ps[1].y - ps[0].y),
        angle = Math.atan2(ps[1].y - ps[0].y, ps[1].x - ps[0].x);
      onChangeDecal(g.id, {
        size: Math.max(.02, Math.min(.25, g.size * distance / g.distance)),
        rotation: g.rotation + (angle - g.angle) * 180 / Math.PI
      });
    }
  };
  const up = e => {
    pointers.current.delete(e.pointerId);
    gesture.current = null;
  };
  return React.createElement("div", {
    className: className,
    onPointerDown: down,
    onPointerMove: move,
    onPointerUp: up,
    onPointerCancel: up,
    style: {
      position: 'relative',
      overflow: 'hidden',
      touchAction: settings.mode === 'point' ? 'none' : 'auto',
      cursor: settings.mode === 'point' ? 'crosshair' : 'default'
    }
  }, React.createElement(PatternedMasuImage, {
    masu: masu,
    base: base,
    colors: colors,
    settings: settings,
    className: "w-full h-full"
  }), selectedDecal && settings.mode === 'point' && React.createElement("span", {
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: `${selectedDecal.x * 100}%`,
      top: `${selectedDecal.y * 100}%`,
      width: `${Math.max(24, selectedDecal.size * 520)}px`,
      height: `${Math.max(24, selectedDecal.size * 520)}px`,
      transform: 'translate(-50%,-50%)',
      border: '2px dashed #67e8f9',
      borderRadius: '50%',
      pointerEvents: 'none'
    }
  }));
};
const isImageIconValue = v => typeof v === 'string' && (v.startsWith('images/') || v.startsWith('data:') || /^https?:\/\//.test(v));
const KIKI_FACE_ICON_ADJUSTMENT = Object.freeze({
  scale: 2.37,
  x: 0,
  y: 19
});
const iconAdjustmentTransformStyle = ({
  scale = 1,
  x = 0,
  y = 0
} = {}) => ({
  transform: `translate(${x}%, ${y}%) scale(${scale})`,
  transformOrigin: 'center center'
});
const ASSIST_CARD_ICON_STYLES = Object.freeze({
  kiki: KIKI_FACE_ICON_ADJUSTMENT
});
const AssistCardIcon = ({
  icon,
  cardId,
  className = '',
  style
}) => React.createElement("span", {
  "aria-hidden": "true",
  style: style,
  className: `relative overflow-hidden rounded-full inline-block shrink-0 align-middle ${className}`
}, React.createElement("img", {
  src: icon,
  alt: "",
  draggable: false,
  style: {
    WebkitTouchCallout: 'none',
    WebkitUserSelect: 'none',
    userSelect: 'none',
    pointerEvents: 'none',
    ...iconAdjustmentTransformStyle(ASSIST_CARD_ICON_STYLES[cardId])
  },
  className: "absolute inset-0 w-full h-full object-contain"
}));
const TRANSCEND_ENHANCE_FX_MS = 1600;
const EFFECT_VISUALS = {
  unique: {
    size: '180px',
    emoji: '128px',
    icon: 60,
    throb: 'specialThrob 500ms ease-in-out infinite',
    glow: 'drop-shadow-[0_0_45px_rgba(168,85,247,0.95)]',
    label: 'text-purple-100 bg-purple-600/30 border-purple-400/60 drop-shadow-[0_0_20px_rgba(168,85,247,0.8)]',
    sub: 'text-indigo-400'
  },
  enhance: {
    size: '160px',
    emoji: '120px',
    icon: 48,
    throb: 'specialThrob 500ms ease-in-out infinite',
    glow: 'drop-shadow-[0_0_45px_rgba(251,191,36,0.9)]',
    label: 'text-amber-100 bg-amber-600/30 border-amber-400/60 drop-shadow-[0_0_20px_rgba(251,191,36,0.8)]',
    sub: 'text-amber-300'
  },
  transcendEnhance: {
    size: '184px',
    emoji: '134px',
    icon: 58,
    throb: 'mhTranscendFxThrob 620ms ease-in-out infinite',
    glow: 'drop-shadow-[0_0_55px_rgba(253,230,138,0.95)]',
    label: 'text-amber-50 bg-gradient-to-r from-amber-500/40 via-pink-500/35 to-sky-500/35 border-amber-200/70 drop-shadow-[0_0_24px_rgba(253,230,138,0.9)]',
    sub: 'text-amber-200'
  }
};
const EFFECT_VISUAL_DEFAULT = Object.freeze({
  size: '150px',
  emoji: '112px',
  icon: 48,
  throb: undefined,
  glow: 'drop-shadow-[0_0_50px_rgba(255,255,255,0.4)]',
  label: 'text-white bg-white/10 border-white/20',
  sub: 'text-indigo-400'
});
const effectVisual = type => EFFECT_VISUALS[type] || EFFECT_VISUAL_DEFAULT;
let _monsterIdByImgUrl = null;
const cardIconDrawUrl = (icon, sizePx) => {
  if (!(Number(sizePx) <= 64) || typeof MONSTER_THUMBS !== 'object' || !MONSTER_THUMBS) return icon;
  if (!_monsterIdByImgUrl) {
    _monsterIdByImgUrl = new Map();
    const all = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS : {};
    for (const m of Object.values(all)) if (m && m.imgUrl && m.id && !_monsterIdByImgUrl.has(m.imgUrl)) _monsterIdByImgUrl.set(m.imgUrl, m.id);
  }
  const id = _monsterIdByImgUrl.get(icon);
  return id && MONSTER_THUMBS[id] || icon;
};
const cardIconNode = (icon, sizePx, cardId) => isImageIconValue(icon) ? ASSIST_CARD_ICON_STYLES[cardId] ? React.createElement(AssistCardIcon, {
  icon: icon,
  cardId: cardId,
  style: {
    width: sizePx,
    height: sizePx
  }
}) : React.createElement("img", {
  src: cardIconDrawUrl(icon, sizePx),
  alt: "",
  draggable: false,
  style: {
    width: sizePx,
    height: sizePx,
    WebkitTouchCallout: 'none',
    WebkitUserSelect: 'none',
    userSelect: 'none',
    pointerEvents: 'none'
  },
  className: `rounded-full ${monsterArtUrlNeedsContain(icon) ? 'object-contain' : 'object-cover'} inline-block shrink-0`
}) : icon;
