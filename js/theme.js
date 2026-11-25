// 视觉与动效的设计令牌（Design Tokens）
// 全部集中在这里，改一处即可整体换风格。
// 风格：晨雾 · 暖光 · 低饱和（"治愈系"）

export const COLORS = {
  // 天空（清晨，太阳刚过地平线）
  skyTop: '#B7D2E6',
  skyMid: '#EBD8D6',
  skyLow: '#FFE7CE',
  skyHaze: 'rgba(255, 246, 236, 0.85)',

  sunCore: '#FFF7E8',
  sunGlow: 'rgba(255, 214, 168, 0.55)',
  sunHalo: 'rgba(255, 226, 190, 0.25)',

  cloud: 'rgba(255, 255, 255, 0.62)',
  cloudSoft: 'rgba(255, 255, 255, 0.32)',

  // 远山：三层，越近越深
  hillFar: '#CFDCD7',
  hillMid: '#AFC8C4',
  hillNear: '#94B4B0',
  hillMist: 'rgba(255, 250, 243, 0.55)',

  // 草地
  grassFar: '#DFE9D1',
  grassNear: '#C8D9B3',
  grassShadow: 'rgba(120, 146, 110, 0.18)',
  bush: 'rgba(150, 176, 138, 0.55)',

  // 路面
  road: '#F8EBD9',
  roadAlt: '#F2E1CB',
  roadEdge: '#E7D2B8',
  roadLine: 'rgba(255, 250, 240, 0.85)',
  roadShadow: 'rgba(150, 120, 96, 0.10)',

  // 主角（山楂糖葫芦）
  sugar: '#E8696B',
  sugarDeep: '#C9505C',
  sugarLight: '#FFB3AA',
  stick: '#D9AE84',
  stickDeep: '#BE9068',
  face: '#5E4438',
  blush: 'rgba(240, 140, 130, 0.45)',
  scarf: '#9FD3C2',
  scarfDeep: '#7FBBA8',

  // 障碍
  reed: '#9CC7A4',
  reedDeep: '#7FAE8C',
  reedLight: '#C4E2C6',
  pebble: '#C3BAB0',
  pebbleLight: '#DFD8CF',
  pebbleDeep: '#A79E94',
  gate: '#F2A9A0',
  gateDeep: '#DE8E86',
  gateCream: '#FFF3E6',
  mist: 'rgba(255, 255, 255, 0.72)',
  mistEdge: 'rgba(214, 232, 236, 0.9)',

  // 收集物
  candy: '#F6C46A',
  candyLight: '#FFE9B5',
  candyDeep: '#D9A24C',
  candyHalo: 'rgba(255, 214, 140, 0.35)',

  // 文字 / UI
  ink: '#6B5544',
  inkSoft: '#9B8777',
  inkFaint: 'rgba(107, 85, 68, 0.45)',
  panel: 'rgba(255, 250, 243, 0.92)',
  panelEdge: 'rgba(255, 255, 255, 0.85)',
  panelShadow: 'rgba(150, 120, 96, 0.18)',
  veil: 'rgba(255, 246, 236, 0.52)',
  button: '#E9907F',
  buttonDeep: '#D57A6C',
  buttonGhost: 'rgba(255, 250, 243, 0.9)',
  white: '#FFFFFF'
};

// 动效时长（秒）—— 全部偏慢、偏柔
export const TIMING = {
  laneSwitch: 0.19,
  jumpRise: 0.30,
  jumpFall: 0.31,
  slide: 0.58,
  hitInvuln: 1.15,
  fade: 0.32,
  hudPulse: 0.22,
  milestone: 1.1,
  blinkEvery: 3.6
};

// 手感参数
export const FEEL = {
  swipeThreshold: 24,
  inputBuffer: 0.12,
  coyoteTime: 0.08,
  squashJump: 1.12,
  squashLand: 0.86,
  tiltOnSwitch: 0.10,
  coinMagnetRange: 170,
  hitboxScale: 0.74
};

export const FONT_STACK = '-apple-system, "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif';

export function font(size, weight) {
  return `${weight || 600} ${size}px ${FONT_STACK}`;
}

// 颜色工具：给十六进制色加透明度
export function alpha(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

// 在两种颜色之间插值（用于渐变、呼吸光）
export function mix(hexA, hexB, t) {
  const pa = parseInt(hexA.slice(1), 16);
  const pb = parseInt(hexB.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const b = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `rgb(${r}, ${g}, ${b})`;
}
