// 实体绘制：主角、障碍、糖球
// 统一原则：圆角、柔和渐变、底部接触阴影、无硬边高光。

import { COLORS, alpha } from './theme.js';
import { project, laneX } from './camera.js';
import { TYPES } from './spawner.js';

// ---------------- 主角 ----------------

export function drawPlayer(ctx, view, p, time) {
  const z = view.playerZ;
  const pos = project(view, p.x, 0, z);
  const s = pos.scale;

  // 落地阴影：随跳跃高度变淡变小
  const h = Math.min(1, p.y / 140);
  const shW = 26 * s * (1 - h * 0.35);
  const shH = 7 * s * (1 - h * 0.25);
  const shadow = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, shW);
  shadow.addColorStop(0, `rgba(120, 92, 74, ${0.2 * (1 - h * 0.6)})`);
  shadow.addColorStop(1, 'rgba(120, 92, 74, 0)');
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y + 2 * s, shW, shH, 0, 0, Math.PI * 2);
  ctx.fill();

  // 影子完成后，按跳跃高度抬高身体
  const bodyY = pos.y - p.y * s;

  ctx.save();
  ctx.translate(pos.x, bodyY);
  ctx.rotate(p.tilt);

  // 挤压拉伸（保持体积感）
  const sy = p.state === 'slide' ? 0.55 : p.squash;
  const sx = 1 / Math.sqrt(Math.max(0.4, sy));
  const S = 1.12; // 整体放大一点点，主角要"抢眼"
  ctx.scale(sx * s * S, sy * s * S);

  if (p.invuln > 0) {
    ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(time * 16));
  }

  const n = p.berries;
  const spacing = 19;
  const r = 10.4;
  const baseY = 13 * 1;
  const topY = baseY + (n - 1) * spacing;

  // 竹签
  ctx.strokeStyle = COLORS.stickDeep;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, -(topY + r + 3));
  ctx.stroke();
  ctx.strokeStyle = COLORS.stick;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-0.6, -4);
  ctx.lineTo(-0.6, -(topY + r + 3));
  ctx.stroke();

  // 串上的糖球：从下往上
  for (let i = 0; i < n; i++) {
    const y = -(baseY + i * spacing);
    const rr = r * (i === n - 1 ? 1.02 : 1);
    const wobble = Math.sin(time * 2.2 + i * 0.6) * 0.6;

    // 外圈果汁感
    const g = ctx.createRadialGradient(-rr * 0.35, y - rr * 0.4, rr * 0.15, 0, y, rr * 1.15);
    g.addColorStop(0, COLORS.sugarLight);
    g.addColorStop(0.45, COLORS.sugar);
    g.addColorStop(1, COLORS.sugarDeep);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(wobble, y, rr, 0, Math.PI * 2);
    ctx.fill();

    // 糖衣高光（上左）
    ctx.fillStyle = 'rgba(255, 240, 236, 0.75)';
    ctx.beginPath();
    ctx.ellipse(wobble - rr * 0.34, y - rr * 0.42, rr * 0.26, rr * 0.18, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // 底部反光
    ctx.fillStyle = 'rgba(255, 210, 200, 0.28)';
    ctx.beginPath();
    ctx.ellipse(wobble + rr * 0.18, y + rr * 0.5, rr * 0.42, rr * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 表情画在最上面那颗：idle / happy / hurt / blink
  const eyeY = -(topY) + 1;
  const blinking = p.blink > 0;
  const mood = p.mood || 'idle';
  ctx.strokeStyle = COLORS.face;
  ctx.fillStyle = COLORS.face;
  ctx.lineWidth = 1.35;
  ctx.lineCap = 'round';

  if (mood === 'happy') {
    // 弯弯的笑眼
    ctx.beginPath();
    ctx.arc(-3.6, eyeY + 1.2, 2.3, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(3.6, eyeY + 1.2, 2.3, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (mood === 'hurt') {
    // > <
    ctx.beginPath();
    ctx.moveTo(-5.4, eyeY - 1.6);
    ctx.lineTo(-2.6, eyeY);
    ctx.lineTo(-5.4, eyeY + 1.6);
    ctx.moveTo(5.4, eyeY - 1.6);
    ctx.lineTo(2.6, eyeY);
    ctx.lineTo(5.4, eyeY + 1.6);
    ctx.stroke();
  } else if (blinking) {
    ctx.beginPath();
    ctx.moveTo(-5, eyeY);
    ctx.lineTo(-2.2, eyeY);
    ctx.moveTo(2.2, eyeY);
    ctx.lineTo(5, eyeY);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(-3.6, eyeY, 1.25, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(3.6, eyeY, 1.25, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 腮红
  ctx.fillStyle = COLORS.blush;
  ctx.beginPath();
  ctx.ellipse(-6.4, eyeY + 3.2, 2.1, 1.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(6.4, eyeY + 3.2, 2.1, 1.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // 嘴：开心时张一点，受伤时抿住
  ctx.strokeStyle = COLORS.face;
  ctx.lineWidth = 1.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'hurt') {
    ctx.moveTo(-2.2, eyeY + 4.2);
    ctx.lineTo(2.2, eyeY + 4.2);
  } else if (mood === 'happy') {
    ctx.arc(0, eyeY + 2.4, 3.1, 0.15 * Math.PI, 0.85 * Math.PI);
  } else {
    ctx.arc(0, eyeY + 3.0, 2.6, 0.25 * Math.PI, 0.75 * Math.PI);
  }
  ctx.stroke();

  // 小毛线帽（治愈感的关键道具）
  drawHat(ctx, topY, r, time);

  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawHat(ctx, topY, r, time) {
  const hy = -(topY + r * 0.72);
  const sway = Math.sin(time * 1.4) * 0.12;

  ctx.save();
  ctx.translate(0, hy);
  ctx.rotate(-0.18 + sway);

  // 帽檐
  ctx.fillStyle = '#FFF3E4';
  ctx.beginPath();
  ctx.ellipse(0, 1.5, r * 0.95, r * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // 帽身
  const g = ctx.createLinearGradient(0, -r * 1.3, 0, 2);
  g.addColorStop(0, '#F7CFC0');
  g.addColorStop(1, '#E9AE9D');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-r * 0.78, 1);
  ctx.quadraticCurveTo(-r * 0.72, -r * 1.15, 0, -r * 1.2);
  ctx.quadraticCurveTo(r * 0.72, -r * 1.15, r * 0.78, 1);
  ctx.closePath();
  ctx.fill();

  // 毛球
  ctx.fillStyle = '#CFE9DF';
  ctx.beginPath();
  ctx.arc(0, -r * 1.34, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(-r * 0.12, -r * 1.44, r * 0.14, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ---------------- 障碍 ----------------

export function drawObstacle(ctx, view, o, time) {
  const p = project(view, laneX(o.lane), 0, o.z);
  const s = p.scale;
  const type = TYPES[o.type] || TYPES.pebble;
  const w = type.w * s;
  const h = type.h * s;

  // 越过玩家之后迅速淡出，避免"庞然大物贴脸"
  const fade = o.z < view.playerZ ? Math.max(0, (o.z - 90) / (view.playerZ - 90)) : 1;
  if (fade <= 0.02) return;
  ctx.globalAlpha = Math.min(1, 0.25 + fade * 0.9);

  // 接触阴影
  ctx.fillStyle = 'rgba(120, 96, 78, 0.16)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 2 * s, w * 0.55, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  if (o.type === 'reed') drawReed(ctx, p.x, p.y, w, h, s, time + o.phase);
  else if (o.type === 'pebble') drawPebble(ctx, p.x, p.y, w, h, s);
  else if (o.type === 'gate') drawGate(ctx, p.x, p.y, w, h, s, time + o.phase);
  else drawMist(ctx, p.x, p.y, w, h, s, time + o.phase);
  ctx.globalAlpha = 1;
}

function drawReed(ctx, x, y, w, h, s, t) {
  const stalks = [-0.3, 0, 0.3];
  for (let i = 0; i < stalks.length; i++) {
    const off = stalks[i] * w;
    const sway = Math.sin(t * 1.5 + i) * 2.4 * s;
    const hh = h * (i === 1 ? 1 : 0.86);
    const g = ctx.createLinearGradient(x + off, y, x + off, y - hh);
    g.addColorStop(0, COLORS.reedDeep);
    g.addColorStop(0.55, COLORS.reed);
    g.addColorStop(1, COLORS.reedLight);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x + off - 4 * s, y);
    ctx.quadraticCurveTo(x + off - 3 * s + sway, y - hh * 0.6, x + off + sway, y - hh);
    ctx.quadraticCurveTo(x + off + 3 * s + sway, y - hh * 0.6, x + off + 4 * s, y);
    ctx.closePath();
    ctx.fill();

    // 叶片
    ctx.fillStyle = alpha(COLORS.reed, 0.85);
    ctx.beginPath();
    ctx.ellipse(x + off + sway + 5 * s, y - hh * 0.62, 6 * s, 2.2 * s, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPebble(ctx, x, y, w, h, s) {
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.quadraticCurveTo(x - w * 0.52, y - h * 0.85, x - w * 0.16, y - h);
  ctx.quadraticCurveTo(x + w * 0.26, y - h * 1.08, x + w / 2, y - h * 0.55);
  ctx.quadraticCurveTo(x + w * 0.56, y - h * 0.12, x + w * 0.38, y);
  ctx.closePath();
  const g = ctx.createLinearGradient(x, y - h, x, y);
  g.addColorStop(0, COLORS.pebbleLight);
  g.addColorStop(0.6, COLORS.pebble);
  g.addColorStop(1, COLORS.pebbleDeep);
  ctx.fillStyle = g;
  ctx.fill();

  // 顶部高光
  ctx.fillStyle = 'rgba(255, 252, 246, 0.5)';
  ctx.beginPath();
  ctx.ellipse(x - w * 0.1, y - h * 0.72, w * 0.18, h * 0.12, -0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawGate(ctx, x, y, w, h, s, t) {
  const sway = Math.sin(t * 1.2) * 0.01;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);

  // 两根立柱
  ctx.fillStyle = COLORS.gateDeep;
  roundRect(ctx, -w / 2 - 2 * s, -h, 6 * s, h, 3 * s);
  ctx.fill();
  roundRect(ctx, w / 2 - 4 * s, -h, 6 * s, h, 3 * s);
  ctx.fill();

  // 横杆：糖果条纹
  const barH = h * 0.62;
  const top = -h * 0.88;
  roundRect(ctx, -w / 2, top, w, barH, 5 * s);
  ctx.save();
  ctx.clip();
  const stripes = 5;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLORS.gate : COLORS.gateCream;
    ctx.fillRect(-w / 2 + (i * w) / stripes, top, w / stripes + 0.5, barH);
  }
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-w / 2, top, w, barH * 0.35);
  ctx.globalAlpha = 1;
  ctx.restore();

  // 顶部小圆点
  ctx.fillStyle = COLORS.gateCream;
  ctx.beginPath();
  ctx.arc(0, top - 2 * s, 3.2 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.gate;
  ctx.beginPath();
  ctx.arc(0, top - 2 * s, 1.6 * s, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawMist(ctx, x, y, w, h, s, t) {
  const pulse = 0.9 + Math.sin(t * 1.6) * 0.1;
  ctx.globalAlpha = 0.85;
  const g = ctx.createRadialGradient(x, y - h * 0.5, 2, x, y - h * 0.5, w * 0.62);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  g.addColorStop(0.6, COLORS.mist);
  g.addColorStop(1, 'rgba(226, 240, 243, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.5, w * 0.62 * pulse, h * 0.9 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  // 雾气里的小光点
  for (let i = 0; i < 3; i++) {
    const a = t * 0.8 + i * 2.1;
    const px = x + Math.cos(a) * w * 0.3;
    const py = y - h * 0.6 + Math.sin(a * 1.3) * h * 0.4;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(px, py, 1.6 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------------- 糖球 ----------------

export function drawCoin(ctx, view, c, time) {
  const p = project(view, laneX(c.lane) + (c.pull || 0), 18, c.z);
  const s = p.scale;
  const spin = Math.cos(time * 2.6 + c.phase);

  const fade = c.z < view.playerZ ? Math.max(0, (c.z - 90) / (view.playerZ - 90)) : 1;
  if (fade <= 0.02) return;
  ctx.globalAlpha = Math.min(1, 0.2 + fade * 0.95);

  // 光晕
  const halo = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 22 * s);
  halo.addColorStop(0, COLORS.candyHalo);
  halo.addColorStop(1, 'rgba(255, 214, 140, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 22 * s, 0, Math.PI * 2);
  ctx.fill();

  const r = 7.4 * s;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(Math.max(0.25, Math.abs(spin)), 1);

  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
  g.addColorStop(0, COLORS.candyLight);
  g.addColorStop(0.5, COLORS.candy);
  g.addColorStop(1, COLORS.candyDeep);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.3, -r * 0.4, r * 0.28, r * 0.18, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 旋转到正面时闪一下
  if (spin > 0.85) {
    const tw = (spin - 0.85) / 0.15;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.7 * tw})`;
    ctx.lineWidth = 1.2 * s;
    const rr = r * (1.5 + 0.6 * (1 - tw));
    ctx.beginPath();
    ctx.moveTo(p.x - rr, p.y);
    ctx.lineTo(p.x - rr * 0.5, p.y);
    ctx.moveTo(p.x + rr * 0.5, p.y);
    ctx.lineTo(p.x + rr, p.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// ---------------- 工具 ----------------

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
