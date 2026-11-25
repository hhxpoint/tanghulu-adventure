// 界面：开始 / 暂停 / 结束
// 按钮的矩形只在这里定义一次，绘制和点击都用它 —— 不再出现"画在这、点在那"。

import { COLORS, font } from './theme.js';
import { roundRect } from './entities.js';
import { panel } from './hud.js';
import { safeBottom, hudTop } from './layout.js';

export const STATES = { START: 'START', PLAYING: 'PLAYING', PAUSED: 'PAUSED', GAMEOVER: 'GAMEOVER' };

export function buttonsFor(state, view) {
  const cx = view.width / 2;
  if (state === STATES.START) {
    const top = hudTop(view);
    return [
      { id: 'start', x: cx - 104, y: view.height * 0.505, w: 208, h: 54, label: '开始旅程', primary: true },
      { id: 'mute', x: view.width - 16 - 40, y: top + 2, w: 40, h: 40, icon: 'mute' }
    ];
  }
  if (state === STATES.PAUSED) {
    const pw = 276;
    const px = cx - pw / 2;
    const py = view.height * 0.5 - 120;
    return [
      { id: 'resume', x: cx - 96, y: py + 128, w: 192, h: 50, label: '继续', primary: true },
      { id: 'restart', x: cx - 96, y: py + 190, w: 192, h: 46, label: '重新开始', ghost: true }
    ];
  }
  if (state === STATES.GAMEOVER) {
    const py = view.height * 0.5 - 186;
    return [
      { id: 'retry', x: cx - 100, y: py + 250, w: 200, h: 52, label: '再来一次', primary: true },
      { id: 'home', x: cx - 100, y: py + 314, w: 200, h: 44, label: '回到起点', ghost: true }
    ];
  }
  return [];
}

export function hitButton(buttons, x, y) {
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

export function drawButton(ctx, b, time) {
  const r = b.h / 2;
  ctx.save();
  if (b.primary) {
    ctx.shadowColor = 'rgba(213, 122, 108, 0.35)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    g.addColorStop(0, COLORS.button);
    g.addColorStop(1, COLORS.buttonDeep);
    ctx.fillStyle = g;
    roundRect(ctx, b.x, b.y, b.w, b.h, r);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // 顶部柔光
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, b.x + 6, b.y + 4, b.w - 12, b.h * 0.4, r * 0.7);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = 'rgba(255, 250, 243, 0.78)';
    roundRect(ctx, b.x, b.y, b.w, b.h, r);
    ctx.fill();
    ctx.strokeStyle = 'rgba(233, 144, 127, 0.35)';
    ctx.lineWidth = 1;
    roundRect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, r);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = b.primary ? '#FFF8F0' : COLORS.buttonDeep;
  ctx.font = font(b.primary ? 20 : 16, 700);
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.5);
  ctx.restore();
}

// ---------------- 开始 ----------------

export function drawStart(ctx, view, app) {
  const { width, height } = view;
  const cx = width / 2;

  // 暖色薄纱：上浓下淡，让主角保持清晰
  const veil = ctx.createLinearGradient(0, 0, 0, height);
  veil.addColorStop(0, 'rgba(255, 246, 236, 0.88)');
  veil.addColorStop(0.5, 'rgba(255, 246, 236, 0.55)');
  veil.addColorStop(0.78, 'rgba(255, 246, 236, 0.18)');
  veil.addColorStop(1, 'rgba(255, 246, 236, 0.05)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, width, height);

  // 标题
  const ty = height * 0.26 + Math.sin(app.time * 0.9) * 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.shadowColor = 'rgba(255, 255, 255, 0.95)';
  ctx.shadowBlur = 22;
  const g = ctx.createLinearGradient(cx - 120, 0, cx + 120, 0);
  g.addColorStop(0, '#C96A5E');
  g.addColorStop(0.5, '#E9907F');
  g.addColorStop(1, '#C96A5E');
  ctx.fillStyle = g;
  ctx.font = font(40, 700);
  ctx.fillText('糖葫芦历险记', cx, ty);
  ctx.restore();

  ctx.fillStyle = COLORS.inkSoft;
  ctx.font = font(13, 600);
  ctx.fillText('在晨雾里，慢慢跑', cx, ty + 34);

  // 装饰点
  ctx.fillStyle = 'rgba(233, 144, 127, 0.35)';
  [0, 1, 2].forEach((i) => {
    ctx.beginPath();
    ctx.arc(cx - 16 + i * 16, ty + 58, i === 1 ? 2.6 : 1.8, 0, Math.PI * 2);
    ctx.fill();
  });

  // 数据卡：最高分 / 累计糖球，两列两行
  const cardW = 228;
  const cardH = 56;
  const cardX = cx - cardW / 2;
  const cardY = height * 0.368;
  panel(ctx, cardX, cardY, cardW, cardH, 20);

  const colA = cardX + cardW * 0.27;
  const colB = cardX + cardW * 0.73;
  const rowLabel = cardY + 19;
  const rowValue = cardY + 39;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.inkFaint;
  ctx.font = font(10, 600);
  ctx.fillText('最高', colA, rowLabel);
  ctx.fillText('累计糖球', colB, rowLabel);

  ctx.fillStyle = COLORS.ink;
  ctx.font = font(18, 700);
  ctx.fillText(String(app.best), colA, rowValue);
  ctx.fillText(String(app.totalCoins), colB, rowValue);

  ctx.fillStyle = 'rgba(107, 85, 68, 0.12)';
  ctx.fillRect(cx - 0.5, cardY + 14, 1, cardH - 28);

  // 操作提示
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.inkFaint;
  ctx.font = font(11, 600);
  ctx.fillText('上滑跳过 · 下滑穿过 · 左右换道', cx, cardY + cardH + 22);

  // 主按钮 + 静音
  const btns = buttonsFor(STATES.START, view);
  drawButton(ctx, btns[0], app.time);
  drawMute(ctx, btns[1], app.audio ? app.audio.enabled : true);
}

function drawMute(ctx, b, enabled) {
  if (!b) return;
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 250, 243, 0.6)';
  roundRect(ctx, b.x, b.y, b.w, b.h, b.h / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(233, 144, 127, 0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, b.h / 2);
  ctx.stroke();

  ctx.fillStyle = COLORS.inkSoft;
  // 喇叭
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy - 3);
  ctx.lineTo(cx - 7, cy - 3);
  ctx.lineTo(cx - 2, cy - 8);
  ctx.lineTo(cx - 2, cy + 8);
  ctx.lineTo(cx - 7, cy + 3);
  ctx.lineTo(cx - 11, cy + 3);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = COLORS.inkSoft;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  if (enabled) {
    ctx.beginPath();
    ctx.arc(cx - 2, cy, 5, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 2, cy, 9, -0.8, 0.8);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy - 5);
    ctx.lineTo(cx + 10, cy + 5);
    ctx.moveTo(cx + 10, cy - 5);
    ctx.lineTo(cx + 2, cy + 5);
    ctx.stroke();
  }
  ctx.restore();
}

// 底部提示放在主角之后绘制，避免被角色压住
export function drawStartFooter(ctx, view, app) {
  const cx = view.width / 2;
  const a = 0.42 + 0.4 * (0.5 + 0.5 * Math.sin(app.time * 2.2));

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = a;
  ctx.fillStyle = COLORS.ink;
  ctx.font = font(12, 700);
  ctx.fillText('轻触任意处，开始', cx, safeBottom(view) - 26);
  ctx.globalAlpha = 1;
}

// ---------------- 暂停 ----------------

export function drawPause(ctx, view, app) {
  ctx.fillStyle = 'rgba(255, 243, 231, 0.82)';
  ctx.fillRect(0, 0, view.width, view.height);

  const pw = 276;
  const ph = 250;
  const px = view.width / 2 - pw / 2;
  const py = view.height * 0.5 - 120;
  panel(ctx, px, py, pw, ph, 26);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.ink;
  ctx.font = font(24, 700);
  ctx.fillText('歇一歇', view.width / 2, py + 52);

  ctx.fillStyle = COLORS.inkSoft;
  ctx.font = font(13, 600);
  ctx.fillText(`${Math.floor(app.distanceM)} m · ${app.coins} 颗糖球`, view.width / 2, py + 84);

  for (const b of buttonsFor(STATES.PAUSED, view)) drawButton(ctx, b, app.time);
}

// ---------------- 结束 ----------------

export function drawGameOver(ctx, view, app) {
  ctx.fillStyle = 'rgba(255, 243, 231, 0.86)';
  ctx.fillRect(0, 0, view.width, view.height);

  const pw = 300;
  const ph = 372;
  const px = view.width / 2 - pw / 2;
  const py = view.height * 0.5 - 186;
  panel(ctx, px, py, pw, ph, 28);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = COLORS.ink;
  ctx.font = font(26, 700);
  ctx.fillText(app.newRecord ? '新的纪录' : '歇口气', view.width / 2, py + 54);

  ctx.fillStyle = COLORS.inkSoft;
  ctx.font = font(12, 600);
  ctx.fillText(app.newRecord ? '这一路，比上次更远' : '风还在，随时可以再来', view.width / 2, py + 82);

  // 三个数据
  const stats = [
    { label: '距离', value: `${Math.floor(app.distanceM)}m` },
    { label: '糖球', value: `${app.coins}` },
    { label: '最高', value: `${app.best}` }
  ];
  const colW = pw / 3;
  stats.forEach((s, i) => {
    const x = px + colW * (i + 0.5);
    ctx.fillStyle = COLORS.ink;
    ctx.font = font(22, 700);
    ctx.fillText(s.value, x, py + 140);
    ctx.fillStyle = COLORS.inkFaint;
    ctx.font = font(11, 600);
    ctx.fillText(s.label, x, py + 166);
  });

  // 本次串长：8 个槽位，直观看到这一局"长了多少"
  const n = Math.max(0, Math.min(8, app.player.berries));
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.inkFaint;
  ctx.font = font(10, 600);
  ctx.fillText('本次串长', view.width / 2, py + 190);

  const slotGap = 21;
  const totalW = 7 * slotGap;
  for (let i = 0; i < 8; i++) {
    const x = view.width / 2 - totalW / 2 + i * slotGap;
    const y = py + 214;
    const filled = i < n;
    if (filled) {
      const g = ctx.createRadialGradient(x - 2, y - 3, 1, x, y, 7.4);
      g.addColorStop(0, COLORS.sugarLight);
      g.addColorStop(0.5, COLORS.sugar);
      g.addColorStop(1, COLORS.sugarDeep);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 6.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(107, 85, 68, 0.18)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, 6.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  for (const b of buttonsFor(STATES.GAMEOVER, view)) drawButton(ctx, b, app.time);
}

// ---------------- 转场 ----------------

export function drawFade(ctx, view, a) {
  if (a <= 0) return;
  ctx.globalAlpha = Math.min(1, a);
  ctx.fillStyle = '#FFF3E7';
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.globalAlpha = 1;
}
