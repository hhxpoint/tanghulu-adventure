// 场景：晨雾、暖阳、远山、草地、路面、飘落的花瓣
// 所有元素都只有"慢"和"柔"两种运动，避免任何突兀的跳变。

import { COLORS, mix } from './theme.js';
import { project, roadHalfWidth, LANE_WIDTH, LANE_COUNT } from './camera.js';
import { createRng } from './rng.js';

const ROAD_FAR = 640;
const ROAD_NEAR = 90;

export class Scene {
  constructor(view) {
    this.view = view;
    this.rng = createRng(77123);
    this.ambient = [];
    this.decor = [];
    this.clouds = [];
    this.build(view);
  }

  resize(view) {
    this.view = view;
    this.build(view);
  }

  build(view) {
    const { width, height, horizon } = view;

    this.sky = null; // 每帧创建渐变开销很小，这里直接用 context 生成
    this.ambient = [];
    for (let i = 0; i < 22; i++) {
      this.ambient.push({
        x: this.rng() * width,
        y: horizon + this.rng() * (height - horizon) * 0.85,
        r: 1.2 + this.rng() * 2.2,
        phase: this.rng() * Math.PI * 2,
        speed: 0.15 + this.rng() * 0.3,
        drift: 6 + this.rng() * 14,
        kind: i % 5 === 0 ? 'petal' : 'light'
      });
    }

    this.clouds = [];
    for (let i = 0; i < 5; i++) {
      this.clouds.push({
        x: this.rng() * width * 1.4 - width * 0.2,
        y: horizon * (0.18 + this.rng() * 0.5),
        s: 0.55 + this.rng() * 0.7,
        v: 3 + this.rng() * 6,
        a: 0.25 + this.rng() * 0.35
      });
    }

    // 路边装饰：小树、花丛，按 z 排列，随行驶滚动
    this.decor = [];
    const rng = this.rng;
    for (let z = 140; z < 620; z += 34) {
      const side = rng() < 0.5 ? -1 : 1;
      const roll = rng();
      this.decor.push({
        z,
        side,
        kind: roll < 0.45 ? 'tree' : roll < 0.82 ? 'bush' : 'flower',
        scale: 0.7 + rng() * 0.6
      });
    }
  }

  // ---------------- 背景 ----------------

  drawSky(ctx, time) {
    const { width, height, horizon } = this.view;
    const g = ctx.createLinearGradient(0, 0, 0, horizon + 40);
    g.addColorStop(0, COLORS.skyTop);
    g.addColorStop(0.55, COLORS.skyMid);
    g.addColorStop(1, COLORS.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, horizon + 40);

    // 太阳：柔和的光晕 + 呼吸
    const pulse = 1 + Math.sin(time * 0.55) * 0.03;
    const sx = width * 0.72;
    const sy = horizon * 0.44;
    const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 150 * pulse);
    halo.addColorStop(0, 'rgba(255, 240, 214, 0.95)');
    halo.addColorStop(0.28, COLORS.sunGlow);
    halo.addColorStop(1, 'rgba(255, 214, 168, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sx, sy, 150 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // 太阳本体：用径向渐变收边，避免"贴纸感"
    const disc = ctx.createRadialGradient(sx, sy, 2, sx, sy, 30 * pulse);
    disc.addColorStop(0, 'rgba(255, 252, 243, 0.98)');
    disc.addColorStop(0.68, 'rgba(255, 247, 227, 0.88)');
    disc.addColorStop(1, 'rgba(255, 240, 214, 0)');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(sx, sy, 30 * pulse, 0, Math.PI * 2);
    ctx.fill();

    this.drawClouds(ctx, time);
    this.drawHills(ctx, time);
  }

  drawClouds(ctx, time) {
    const { width } = this.view;
    for (const c of this.clouds) {
      c.x += c.v * 0.016;
      if (c.x > width + 90) c.x = -90;
      const s = c.s;
      ctx.globalAlpha = c.a;
      ctx.fillStyle = COLORS.cloud;
      puff(ctx, c.x, c.y, 44 * s, 18 * s);
      puff(ctx, c.x + 26 * s, c.y - 8 * s, 32 * s, 16 * s);
      puff(ctx, c.x - 28 * s, c.y + 4 * s, 30 * s, 13 * s);
      ctx.globalAlpha = 1;
    }
  }

  drawHills(ctx, time) {
    const { width, horizon } = this.view;
    const layers = [
      { color: COLORS.hillFar, amp: 30, base: 12, speed: 0.004, offset: 0 },
      { color: COLORS.hillMid, amp: 22, base: 0, speed: 0.007, offset: 1.7 },
      { color: COLORS.hillNear, amp: 15, base: -12, speed: 0.011, offset: 3.4 }
    ];

    for (let i = 0; i < layers.length; i++) {
      const l = layers[i];
      const y0 = horizon - 26 + l.base;
      const drift = Math.sin(time * l.speed * 6 + l.offset) * 6;
      ctx.fillStyle = l.color;
      ctx.beginPath();
      ctx.moveTo(-20, horizon + 4);
      for (let x = -20; x <= width + 20; x += 10) {
        const wave =
          Math.sin((x + drift) * 0.011 + l.offset) * l.amp +
          Math.sin((x + drift) * 0.027 + l.offset * 2) * (l.amp * 0.35);
        ctx.lineTo(x, y0 - wave);
      }
      ctx.lineTo(width + 20, horizon + 4);
      ctx.closePath();
      ctx.fill();
    }

    // 山脚的雾带：把远山"化"进天空
    const fog = ctx.createLinearGradient(0, horizon - 46, 0, horizon + 18);
    fog.addColorStop(0, 'rgba(255, 248, 240, 0)');
    fog.addColorStop(0.55, 'rgba(255, 249, 242, 0.45)');
    fog.addColorStop(1, 'rgba(255, 248, 240, 0.92)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, horizon - 46, width, 64);

    // 草地
    const grass = ctx.createLinearGradient(0, horizon, 0, this.view.height);
    grass.addColorStop(0, COLORS.grassFar);
    grass.addColorStop(0.5, mix(COLORS.grassFar, COLORS.grassNear, 0.6));
    grass.addColorStop(1, COLORS.grassNear);
    ctx.fillStyle = grass;
    ctx.fillRect(0, horizon, width, this.view.height - horizon);

    // 地平线上的矮树丛：遮住"草地平切"的硬边，大小错落
    ctx.fillStyle = 'rgba(154, 180, 142, 0.42)';
    for (let x = -26; x < width + 34; ) {
      const r = 13 + ((x * 13) % 9);
      puff(ctx, x, horizon + 4, r, 3.6 + (r - 13) * 0.45);
      x += r * 0.82;
    }

    // 更远的一排小树：把"草地—远山"之间的空带填满
    ctx.fillStyle = 'rgba(150, 178, 140, 0.30)';
    for (let x = 6; x < width; x += 37) {
      const hh = 7 + ((x * 11) % 7);
      puff(ctx, x, horizon - 2, 9, hh);
      ctx.fillRect(x - 0.9, horizon - 2, 1.8, 4);
    }
  }

  // ---------------- 路面 ----------------

  drawRoad(ctx, offset, time) {
    const { width } = this.view;
    const half = roadHalfWidth();
    const far = project(this.view, 0, 0, ROAD_FAR);
    const near = project(this.view, 0, 0, ROAD_NEAR);

    // 路肩阴影
    ctx.fillStyle = COLORS.roadShadow;
    ctx.beginPath();
    ctx.moveTo(width / 2 - (half + 18) * far.scale, far.y);
    ctx.lineTo(width / 2 + (half + 18) * far.scale, far.y);
    ctx.lineTo(width / 2 + (half + 18) * near.scale, near.y);
    ctx.lineTo(width / 2 - (half + 18) * near.scale, near.y);
    ctx.closePath();
    ctx.fill();

    // 路面主体
    const roadGrad = ctx.createLinearGradient(0, far.y, 0, near.y);
    roadGrad.addColorStop(0, mix(COLORS.road, COLORS.roadEdge, 0.35));
    roadGrad.addColorStop(0.45, COLORS.road);
    roadGrad.addColorStop(1, COLORS.roadAlt);
    ctx.fillStyle = roadGrad;
    ctx.beginPath();
    ctx.moveTo(width / 2 - half * far.scale, far.y);
    ctx.lineTo(width / 2 + half * far.scale, far.y);
    ctx.lineTo(width / 2 + half * near.scale, near.y);
    ctx.lineTo(width / 2 - half * near.scale, near.y);
    ctx.closePath();
    ctx.fill();

    // 柔和的横向色带（提供速度感，但对比极低）
    const band = 74;
    const phase = offset % band;
    for (let z = ROAD_FAR - phase; z > ROAD_NEAR; z -= band) {
      const a = project(this.view, 0, 0, z);
      const b = project(this.view, 0, 0, z - band * 0.45);
      if (a.y <= far.y) continue;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.beginPath();
      ctx.moveTo(this.view.width / 2 - half * a.scale, a.y);
      ctx.lineTo(this.view.width / 2 + half * a.scale, a.y);
      ctx.lineTo(this.view.width / 2 + half * b.scale, b.y);
      ctx.lineTo(this.view.width / 2 - half * b.scale, b.y);
      ctx.closePath();
      ctx.fill();
    }

    // 车道虚线
    for (let lane = 1; lane < LANE_COUNT; lane++) {
      const lx = (lane - 1.5) * LANE_WIDTH;
      this.drawLaneDashes(ctx, lx, offset);
    }

    // 路缘：两条奶油色的细边
    this.drawEdgeLine(ctx, -half + 4);
    this.drawEdgeLine(ctx, half - 4);

    // 远处的路面雾
    const fog = ctx.createLinearGradient(0, far.y - 10, 0, far.y + 90);
    fog.addColorStop(0, 'rgba(255, 250, 243, 0.95)');
    fog.addColorStop(1, 'rgba(255, 250, 243, 0)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, far.y - 10, width, 100);

    this.drawDecor(ctx, offset);
  }

  drawLaneDashes(ctx, worldX, offset) {
    const period = 54;
    const dash = 26;
    const phase = offset % period;
    for (let z = ROAD_FAR - phase; z > ROAD_NEAR; z -= period) {
      const z1 = z;
      const z2 = z - dash;
      if (z1 < ROAD_NEAR || z2 < ROAD_NEAR) continue;
      const a = project(this.view, worldX, 0, z1);
      const b = project(this.view, worldX, 0, z2);
      const wA = 2.6 * a.scale;
      const wB = 2.6 * b.scale;
      const fade = Math.min(1, Math.max(0, (z1 - ROAD_NEAR) / 160));
      ctx.fillStyle = `rgba(255, 250, 240, ${0.14 + 0.3 * fade})`;
      ctx.beginPath();
      ctx.moveTo(a.x - wA / 2, a.y);
      ctx.lineTo(a.x + wA / 2, a.y);
      ctx.lineTo(b.x + wB / 2, b.y);
      ctx.lineTo(b.x - wB / 2, b.y);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawEdgeLine(ctx, worldX) {
    const a = project(this.view, worldX, 0, ROAD_FAR);
    const b = project(this.view, worldX, 0, ROAD_NEAR);
    ctx.strokeStyle = 'rgba(255, 248, 236, 0.38)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // 路边小树 / 花丛（随 z 滚动）
  drawDecor(ctx, offset) {
    for (const d of this.decor) {
      let z = d.z - offset;
      const span = 620 - 140;
      z = 140 + ((((z - 140) % span) + span) % span);
      if (z > 600 || z < 130) continue;
      const edge = roadHalfWidth() + 16;
      const p = project(this.view, d.side * edge, 0, z);
      const s = p.scale * d.scale;
      const fade = Math.min(1, Math.max(0, (z - 140) / 120));
      ctx.globalAlpha = 0.35 + 0.65 * fade;
      if (d.kind === 'tree') {
        // 树干
        ctx.fillStyle = 'rgba(168, 138, 110, 0.75)';
        ctx.fillRect(p.x - 1.6 * s, p.y - 30 * s, 3.2 * s, 30 * s);
        // 树冠（三个圆）
        ctx.fillStyle = 'rgba(158, 190, 148, 0.9)';
        puff(ctx, p.x, p.y - 40 * s, 16 * s, 14 * s);
        puff(ctx, p.x - 11 * s, p.y - 32 * s, 11 * s, 10 * s);
        puff(ctx, p.x + 11 * s, p.y - 33 * s, 12 * s, 10 * s);
      } else if (d.kind === 'flower') {
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = i === 1 ? 'rgba(255, 246, 236, 0.95)' : 'rgba(246, 186, 182, 0.95)';
          ctx.beginPath();
          ctx.arc(p.x + (i - 1) * 4.2 * s, p.y - 5 * s - (i % 2) * 3 * s, 2.1 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = 'rgba(170, 198, 156, 0.85)';
        puff(ctx, p.x, p.y - 7 * s, 12 * s, 7 * s);
        puff(ctx, p.x - 7 * s, p.y - 4 * s, 8 * s, 5 * s);
      }
      ctx.globalAlpha = 1;
    }
  }

  // ---------------- 前景空气感 ----------------

  updateAmbient(dt, speedFactor) {
    for (const p of this.ambient) {
      p.phase += dt * p.speed;
      p.y -= dt * (p.kind === 'petal' ? 14 : 5) * (0.6 + speedFactor * 0.5);
      p.x += Math.sin(p.phase) * p.drift * dt;
      if (p.y < this.view.horizon - 10) {
        p.y = this.view.height * (0.55 + Math.random() * 0.45);
        p.x = Math.random() * this.view.width;
      }
      if (p.x < -10) p.x = this.view.width + 10;
      if (p.x > this.view.width + 10) p.x = -10;
    }
  }

  drawAmbient(ctx, time) {
    for (const p of this.ambient) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 1.6 + p.phase));
      if (p.kind === 'petal') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.phase * 0.6);
        ctx.globalAlpha = 0.5 * tw;
        ctx.fillStyle = 'rgba(255, 198, 190, 0.9)';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 1.6, p.r * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.globalAlpha = 1;
      } else {
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        g.addColorStop(0, `rgba(255, 240, 190, ${0.5 * tw})`);
        g.addColorStop(1, 'rgba(255, 240, 190, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawVignette(ctx) {
    const { width, height } = this.view;
    const g = ctx.createRadialGradient(width / 2, height * 0.55, height * 0.28, width / 2, height * 0.55, height * 0.78);
    g.addColorStop(0, 'rgba(255, 240, 226, 0)');
    g.addColorStop(1, 'rgba(148, 118, 96, 0.16)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  // 统一的绘制入口
  render(ctx, offset, time, speedFactor) {
    this.drawSky(ctx, time);
    this.drawRoad(ctx, offset, time);
    this.drawAmbient(ctx, time);
  }
}

// 一团"云"：三个交叠的圆，边缘天然柔和
function puff(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}
