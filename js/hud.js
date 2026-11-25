// 游戏内 HUD：极简、奶油质感、不挡视线

import { COLORS, font } from './theme.js';
import { roundRect } from './entities.js';

const PAD = 16;

export function drawHud(ctx, view, state, time) {
  drawScore(ctx, view, state, time);
  drawCoinPill(ctx, view, state, time);
  drawShield(ctx, view, state);
  drawPause(ctx, view);
  if (state.combo >= 3) drawCombo(ctx, view, state, time);
}

function drawScore(ctx, view, state, time) {
  const cx = view.width / 2;
  const y = 46;
  const pulse = state.scorePulse > 0 ? 1 + state.scorePulse * 0.06 : 1;

  ctx.save();
  ctx.translate(cx, y);
  ctx.scale(pulse, pulse);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 250, 240, 0.9)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = COLORS.ink;
  ctx.font = font(34, 700);
  ctx.fillText(String(Math.floor(state.score)), 0, 0);
  ctx.restore();

  // 距离：小字，跟在分数下面
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.inkFaint;
  ctx.font = font(11, 600);
  ctx.fillText(`${Math.floor(state.distanceM)} m`, cx, y + 26);
}

function drawCoinPill(ctx, view, state, time) {
  const x = PAD;
  const y = PAD + 6;
  const w = 78;
  const h = 34;

  panel(ctx, x, y, w, h);

  // 糖球图标
  const ix = x + 20;
  const iy = y + h / 2;
  const g = ctx.createRadialGradient(ix - 3, iy - 4, 1, ix, iy, 9);
  g.addColorStop(0, COLORS.candyLight);
  g.addColorStop(0.55, COLORS.candy);
  g.addColorStop(1, COLORS.candyDeep);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(ix, iy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.ellipse(ix - 2.6, iy - 3, 2.2, 1.5, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // 数量（可为小数动画）
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.ink;
  ctx.font = font(16, 700);
  ctx.fillText(String(Math.floor(state.coinDisplay)), x + 36, y + h / 2 + 0.5);
}

function drawShield(ctx, view, state) {
  const x = PAD + 8;
  const y = PAD + 48;
  for (let i = 0; i < state.maxShield; i++) {
    const on = i < state.shield;
    ctx.beginPath();
    ctx.arc(x + i * 15, y + 4, 5, 0, Math.PI * 2);
    ctx.fillStyle = on ? COLORS.sugar : 'rgba(107, 85, 68, 0.16)';
    ctx.fill();
    if (on) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.beginPath();
      ctx.arc(x + i * 15 - 1.6, y + 2.4, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPause(ctx, view) {
  const x = view.width - PAD - 36;
  const y = PAD + 4;
  panel(ctx, x, y, 36, 36, 18);

  ctx.fillStyle = COLORS.inkSoft;
  roundRect(ctx, x + 13, y + 11, 4, 14, 2);
  ctx.fill();
  roundRect(ctx, x + 20, y + 11, 4, 14, 2);
  ctx.fill();
}

function drawCombo(ctx, view, state, time) {
  const a = Math.min(1, state.comboAge * 3) * Math.max(0, 1 - state.comboAge * 0.6);
  if (a <= 0) return;
  const cx = view.width / 2;
  const y = 108;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.shadowColor = 'rgba(255, 252, 246, 0.9)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = 'rgba(255, 238, 228, 0.94)';
  roundRect(ctx, cx - 48, y - 12, 96, 24, 12);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(233, 144, 127, 0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, cx - 47.5, y - 11.5, 95, 23, 11.5);
  ctx.stroke();
  ctx.fillStyle = '#C4675C';
  ctx.font = font(13, 700);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`连击 ×${state.combo}`, cx, y + 0.5);
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function panel(ctx, x, y, w, h, r) {
  const radius = r === undefined ? 14 : r;
  ctx.save();
  ctx.shadowColor = COLORS.panelShadow;
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, y, w, h, radius);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1;
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius);
  ctx.stroke();
}

export function drawMilestone(ctx, view, state) {
  if (state.milestone <= 0) return;
  const t = 1 - state.milestone / 1.1;
  const a = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
  const y = view.height * 0.30 - t * 26;
  ctx.globalAlpha = Math.max(0, a);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.ink;
  ctx.font = font(22, 700);
  ctx.fillText(`${Math.floor(state.milestoneValue)} m`, view.width / 2, y);
  ctx.font = font(12, 600);
  ctx.fillStyle = COLORS.inkSoft;
  ctx.fillText('继续往前，风很轻', view.width / 2, y + 26);
  ctx.globalAlpha = 1;
}
