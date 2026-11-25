// 粒子与飘字：尘土、糖屑、光点、飞向 HUD 的糖球
// 原则：所有粒子都"慢、软、半透明"，不允许出现硬边和高速闪烁。

import { COLORS } from './theme.js';
import { easeOutCubic, easeInOutSine, clamp } from './easing.js';

export class Particles {
  constructor() {
    this.items = [];
  }

  clear() {
    this.items.length = 0;
  }

  add(p) {
    p.life = 0;
    p.age = 0;
    p.layer = p.layer || 'world';
    this.items.push(p);
    return p;
  }

  // 落地/起跳的软尘土
  dust(x, y, scale) {
    const count = 7;
    for (let i = 0; i < count; i++) {
      const a = Math.PI + (i / (count - 1)) * Math.PI;
      const spread = 10 + Math.random() * 16;
      this.add({
        kind: 'puff',
        x: x + Math.cos(a) * spread * scale * 0.5,
        y: y + Math.sin(a) * 2,
        vx: Math.cos(a) * (16 + Math.random() * 14) * scale,
        vy: -6 - Math.random() * 10,
        size: (5 + Math.random() * 7) * scale,
        grow: 26 * scale,
        life: 0.55 + Math.random() * 0.25,
        color: 'rgba(255, 250, 242, 0.9)'
      });
    }
  }

  // 收集糖球：一圈光点 + 一个扩散环
  pickup(x, y, scale) {
    this.add({
      kind: 'ring',
      x, y,
      r0: 4 * scale,
      r1: 26 * scale,
      life: 0.45,
      color: 'rgba(255, 214, 150, 0.75)',
      layer: 'world'
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
      const sp = 40 + Math.random() * 40;
      this.add({
        kind: 'spark',
        x, y,
        vx: Math.cos(a) * sp * scale,
        vy: Math.sin(a) * sp * scale - 20,
        size: (2 + Math.random() * 2.4) * scale,
        life: 0.34 + Math.random() * 0.2,
        color: COLORS.candyLight
      });
    }
  }

  // 撞到障碍：糖衣碎片
  sugarBreak(x, y, scale) {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      const sp = 60 + Math.random() * 90;
      this.add({
        kind: 'shard',
        x, y: y - 20 * scale,
        vx: Math.cos(a) * sp * scale,
        vy: Math.sin(a) * sp * scale,
        size: (3 + Math.random() * 4) * scale,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 8,
        gravity: 320,
        life: 0.7 + Math.random() * 0.3,
        color: i % 3 === 0 ? COLORS.sugarLight : COLORS.sugar
      });
    }
  }

  // 里程碑：花瓣雨
  petals(x, y, width) {
    for (let i = 0; i < 14; i++) {
      this.add({
        kind: 'petal',
        x: x + (Math.random() - 0.5) * width,
        y: y + Math.random() * 30,
        vx: (Math.random() - 0.5) * 22,
        vy: -20 - Math.random() * 30,
        size: (4 + Math.random() * 4),
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 3,
        life: 1.4 + Math.random() * 0.8,
        color: 'rgba(247, 190, 180, 0.85)'
      });
    }
  }

  // 飘字（+1、100m…）
  text(x, y, str, opts) {
    const o = opts || {};
    this.add({
      kind: 'text',
      x, y,
      vy: -42,
      str,
      size: o.size || 16,
      color: o.color || COLORS.ink,
      life: o.life || 0.9,
      layer: 'ui'
    });
  }

  // 糖球飞向 HUD
  flyToHud(x, y, tx, ty, scale) {
    this.add({
      kind: 'fly',
      x, y,
      sx: x, sy: y,
      tx, ty,
      cx: (x + tx) / 2 + (tx > x ? 40 : -40),
      cy: Math.min(y, ty) - 60,
      size: 7 * scale,
      life: 0.62,
      color: COLORS.candy,
      layer: 'ui'
    });
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.items.splice(i, 1);
        continue;
      }
      const t = p.age / p.life;

      switch (p.kind) {
        case 'puff':
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy -= 12 * dt;
          p.vx *= 1 - 2.4 * dt;
          break;
        case 'spark':
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 1 - 3.2 * dt;
          p.vy *= 1 - 3.2 * dt;
          break;
        case 'shard':
          p.vy += (p.gravity || 300) * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.spin * dt;
          break;
        case 'petal':
          p.x += (p.vx + Math.sin(p.age * 3 + p.rot) * 18) * dt;
          p.y += p.vy * dt;
          p.rot += p.spin * dt;
          break;
        case 'text':
          p.y += p.vy * dt;
          p.vy *= 1 - 1.6 * dt;
          break;
        case 'fly':
          break;
        default:
          break;
      }
    }
  }

  render(ctx, layer) {
    const L = layer || 'world';
    for (const p of this.items) {
      if (p.layer !== L) continue;
      const t = clamp(p.age / p.life, 0, 1);

      if (p.kind === 'puff') {
        const r = p.size + p.grow * easeOutCubic(t);
        const a = (1 - t) * 0.55;
        ctx.fillStyle = withAlpha(p.color, a);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - 0.4 * t), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'ring') {
        const r = p.r0 + (p.r1 - p.r0) * easeOutCubic(t);
        ctx.strokeStyle = withAlpha(p.color, (1 - t) * 0.8);
        ctx.lineWidth = 2.4 * (1 - t) + 0.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'shard') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = 1 - t * t;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.quadraticCurveTo(p.size, 0, 0, p.size * 0.8);
        ctx.quadraticCurveTo(-p.size, 0, 0, -p.size);
        ctx.fill();
        ctx.restore();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'petal') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = (1 - t) * 0.9;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'text') {
        const a = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
        ctx.globalAlpha = Math.max(0, a);
        ctx.fillStyle = p.color;
        ctx.font = `600 ${p.size}px -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.str, p.x, p.y);
        ctx.globalAlpha = 1;
        ctx.textBaseline = 'alphabetic';
      } else if (p.kind === 'fly') {
        const k = easeInOutSine(t);
        const x = quad(p.sx, p.cx, p.tx, k);
        const y = quad(p.sy, p.cy, p.ty, k);
        const r = p.size * (1 - 0.35 * k);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function quad(a, b, c, t) {
  const u = 1 - t;
  return u * u * a + 2 * u * t * b + t * t * c;
}

function withAlpha(rgba, a) {
  if (rgba.startsWith('rgba(')) {
    return rgba.replace(/,\s*[\d.]+\)$/, ', ' + a.toFixed(3) + ')');
  }
  if (rgba.startsWith('#')) {
    const n = parseInt(rgba.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a.toFixed(3)})`;
  }
  return rgba;
}
