// 应用编排：状态机、固定步长循环、输入、碰撞、计分、渲染顺序

import { createView, project, laneX, CAMERA } from './camera.js';
import { Scene } from './scene.js';
import { Player } from './player.js';
import { Spawner, TYPES, SPAWN_Z } from './spawner.js';
import { Particles } from './particles.js';
import { AudioManager } from './audio.js';
import { drawPlayer, drawObstacle, drawCoin } from './entities.js';
import { drawHud, drawMilestone } from './hud.js';
import { STATES, buttonsFor, hitButton, drawStart, drawStartFooter, drawPause, drawGameOver, drawFade } from './screens.js';
import { COLORS, FEEL, TIMING } from './theme.js';
import { clamp } from './easing.js';

const STEP = 1 / 60;
const DESPAWN_Z = 96;
const MILESTONE_STEP = 50;
const BEST_KEY = 'tanghulu_best';
const COINS_KEY = 'tanghulu_total_coins';

export class App {
  constructor() {
    this.state = STATES.START;
    this.time = 0;
    this.fade = 1;
    this.lastTs = 0;
    this.acc = 0;

    this.score = 0;
    this.best = 0;
    this.totalCoins = 0;
    this.distanceM = 0;
    this.distanceUnits = 0;
    this.coins = 0;
    this.coinDisplay = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.comboAge = 0;
    this.comboBonus = 0;
    this.scorePulse = 0;
    this.milestone = 0;
    this.milestoneValue = 0;
    this.nextMilestone = MILESTONE_STEP;
    this.newRecord = false;
    this.roadOffset = 0;
    this.speed = 0;
    this.shake = 0;

    this.obstacles = [];
    this.coinItems = [];
    this.player = new Player();
    this.particles = new Particles();
    this.spawner = new Spawner(20261125);
    this.audio = new AudioManager();

    this.loop = this.loop.bind(this);
  }

  // ---------------- 生命周期 ----------------

  start() {
    this.canvas = wx.createCanvas();
    this.ctx = this.canvas.getContext('2d');
    patchCanvas(this.ctx);

    const info = this.getWindowInfo();
    this.dpr = Math.min(info.pixelRatio || 1, 3);
    this.width = info.windowWidth || info.screenWidth || 375;
    this.height = info.windowHeight || info.screenHeight || 667;

    this.canvas.width = this.width * this.dpr;
    this.canvas.height = this.height * this.dpr;
    if (this.canvas.style) {
      this.canvas.style.width = this.width + 'px';
      this.canvas.style.height = this.height + 'px';
    }
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.view = createView(this.width, this.height);
    this.scene = new Scene(this.view);

    this.loadProgress();
    this.audio.init();
    this.bindInput();
    this.bindLifecycle();

    this.lastTs = 0;
    requestAnimationFrame(this.loop);
  }

  getWindowInfo() {
    try {
      if (wx.getWindowInfo) return wx.getWindowInfo();
      return wx.getSystemInfoSync();
    } catch (e) {
      return { windowWidth: 375, windowHeight: 667, pixelRatio: 1 };
    }
  }

  onResize() {
    const info = this.getWindowInfo();
    this.width = info.windowWidth || this.width;
    this.height = info.windowHeight || this.height;
    this.canvas.width = this.width * this.dpr;
    this.canvas.height = this.height * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.view = createView(this.width, this.height);
    this.scene.resize(this.view);
  }

  bindLifecycle() {
    if (typeof wx === 'undefined') return;
    if (wx.onHide) {
      wx.onHide(() => {
        if (this.state === STATES.PLAYING) this.pause();
      });
    }
    if (wx.onShow) {
      wx.onShow(() => {
        this.lastTs = 0; // 回到前台时重置时间，避免一帧跳太远
      });
    }
    if (wx.onWindowResize) wx.onWindowResize(() => this.onResize());
    if (wx.onError) {
      wx.onError((e) => {
        // 线上问题至少留一条痕迹
        try {
          console.error('[tanghulu] runtime error', e);
        } catch (err) {
          /* ignore */
        }
      });
    }
  }

  // ---------------- 输入 ----------------

  bindInput() {
    const c = this.canvas;
    const onStart = (e) => {
      const t = e.touches && e.touches[0];
      if (!t) return;
      this.touch = { x: t.clientX, y: t.clientY, moved: false };
      this.audio.unlock();
    };
    const onEnd = (e) => {
      const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
      if (!t || !this.touch) return;
      const dx = t.clientX - this.touch.x;
      const dy = t.clientY - this.touch.y;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      if (absX < FEEL.swipeThreshold && absY < FEEL.swipeThreshold) {
        this.handleTap(t.clientX, t.clientY);
      } else if (this.state === STATES.PLAYING) {
        if (absX > absY) {
          if (dx > 0) this.swipe('right');
          else this.swipe('left');
        } else if (dy < 0) {
          this.swipe('up');
        } else {
          this.swipe('down');
        }
      }
      this.touch = null;
    };

    c.addEventListener('touchstart', (e) => {
      if (e.preventDefault) e.preventDefault();
      onStart(e);
    }, { passive: false });
    c.addEventListener('touchend', (e) => {
      if (e.preventDefault) e.preventDefault();
      onEnd(e);
    }, { passive: false });

    // 开发调试：方向键 / 空格
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('keydown', (e) => {
        if (this.state === STATES.PLAYING) {
          if (e.key === 'ArrowLeft') this.swipe('left');
          if (e.key === 'ArrowRight') this.swipe('right');
          if (e.key === 'ArrowUp' || e.key === ' ') this.swipe('up');
          if (e.key === 'ArrowDown') this.swipe('down');
          if (e.key === 'Escape') this.pause();
        } else if (e.key === ' ' || e.key === 'Enter') {
          this.handleTap(this.width / 2, this.height / 2);
        }
      });
    }
  }

  swipe(dir) {
    if (dir === 'left') {
      if (this.player.moveLeft()) this.audio.play('click', 0.25);
    } else if (dir === 'right') {
      if (this.player.moveRight()) this.audio.play('click', 0.25);
    } else if (dir === 'up') {
      if (this.player.jump()) this.audio.play('jump');
    } else if (dir === 'down') {
      if (this.player.slide()) this.audio.play('land', 0.6);
    }
  }

  handleTap(x, y) {
    if (this.state === STATES.START) {
      this.startRun();
      return;
    }
    if (this.state === STATES.PLAYING) {
      if (this.hitPause(x, y)) this.pause();
      return;
    }
    const btn = hitButton(buttonsFor(this.state, this.view), x, y);
    if (!btn) {
      if (this.state === STATES.GAMEOVER) this.startRun();
      return;
    }
    this.audio.play('click');
    if (btn.id === 'resume') this.resume();
    else if (btn.id === 'restart' || btn.id === 'retry') this.startRun();
    else if (btn.id === 'home') this.goHome();
  }

  hitPause(x, y) {
    const r = this.pauseRect();
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  pauseRect() {
    return { x: this.width - 16 - 36, y: 20, w: 36, h: 36 };
  }

  // ---------------- 状态切换 ----------------

  startRun() {
    this.player.reset();
    this.spawner.reset();
    this.particles.clear();
    this.obstacles = [];
    this.coinItems = [];
    this.distanceUnits = 0;
    this.distanceM = 0;
    this.roadOffset = 0;
    this.coins = 0;
    this.coinDisplay = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.comboAge = 1;
    this.comboBonus = 0;
    this.score = 0;
    this.nextMilestone = MILESTONE_STEP;
    this.milestone = 0;
    this.newRecord = false;
    this.shake = 0;
    this.acc = 0;
    this.state = STATES.PLAYING;
    this.fade = 1;
    this.audio.play('click');
  }

  pause() {
    if (this.state !== STATES.PLAYING) return;
    this.state = STATES.PAUSED;
    this.fade = 0.6;
  }

  resume() {
    this.state = STATES.PLAYING;
    this.lastTs = 0;
    this.fade = 0.5;
  }

  goHome() {
    this.state = STATES.START;
    this.fade = 1;
    this.player.reset();
    this.obstacles = [];
    this.coinItems = [];
    this.particles.clear();
  }

  gameOver() {
    this.state = STATES.GAMEOVER;
    this.newRecord = Math.floor(this.score) > this.best;
    if (this.newRecord) {
      this.best = Math.floor(this.score);
      this.saveProgress();
    }
    this.totalCoins += this.coins;
    this.saveProgress();
    this.fade = 1;
    this.audio.play('hit');
  }

  loadProgress() {
    try {
      const b = parseInt(wx.getStorageSync(BEST_KEY), 10);
      if (!Number.isNaN(b)) this.best = b || 0;
      const c = parseInt(wx.getStorageSync(COINS_KEY), 10);
      if (!Number.isNaN(c)) this.totalCoins = c || 0;
    } catch (e) {
      this.best = 0;
    }
  }

  saveProgress() {
    try {
      wx.setStorageSync(BEST_KEY, String(this.best));
      wx.setStorageSync(COINS_KEY, String(this.totalCoins));
    } catch (e) {
      /* 忽略 */
    }
  }

  // ---------------- 主循环（固定步长） ----------------

  loop(ts) {
    requestAnimationFrame(this.loop);
    if (!this.lastTs) this.lastTs = ts;
    let dt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    if (!Number.isFinite(dt)) dt = 0;
    dt = Math.min(dt, 0.1);
    this.acc += dt;

    let steps = 0;
    while (this.acc >= STEP && steps < 5) {
      this.update(STEP);
      this.acc -= STEP;
      steps++;
    }
    if (steps === 0) this.updateExtras(dt);

    this.render();
  }

  update(dt) {
    this.time += dt;
    this.fade = Math.max(0, this.fade - dt / TIMING.fade);
    this.scorePulse = Math.max(0, this.scorePulse - dt * 4);
    this.comboAge += dt;
    this.shake = Math.max(0, this.shake - dt * 6);
    this.particles.update(dt);
    this.scene.updateAmbient(dt, this.speedNorm());

    if (this.state === STATES.PLAYING) this.updatePlaying(dt);

    // 数字滚动
    this.coinDisplay += (this.coins - this.coinDisplay) * Math.min(1, dt * 10);
    if (Math.abs(this.coins - this.coinDisplay) < 0.01) this.coinDisplay = this.coins;
  }

  updateExtras(dt) {
    // 帧率极高（>60）时也保证动画在走
    this.time += dt;
    this.particles.update(dt);
    this.scene.updateAmbient(dt, this.speedNorm());
  }

  speedNorm() {
    return clamp((this.speed - 260) / 220, 0, 1);
  }

  updatePlaying(dt) {
    const approach = this.spawner.approachTime(this.distanceM);
    this.speed = (SPAWN_Z - CAMERA.playerZ) / approach;

    const dz = this.speed * dt;
    this.distanceUnits += dz;
    this.distanceM = this.distanceUnits / 100;
    this.roadOffset += dz;

    // 生成
    const spawn = this.spawner.tick(dt, this.distanceM);
    for (const o of spawn.obstacles) this.obstacles.push(o);
    for (const c of spawn.coins) this.coinItems.push(c);

    // 推进 & 回收
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.z -= dz;
      if (o.z < DESPAWN_Z) this.obstacles.splice(i, 1);
    }
    for (let i = this.coinItems.length - 1; i >= 0; i--) {
      const c = this.coinItems[i];
      c.z -= dz;
      if (c.z < DESPAWN_Z) this.coinItems.splice(i, 1);
    }

    const wasAir = this.player.state === 'jump';
    this.player.update(dt);
    if (wasAir && this.player.state === 'run') {
      const foot = project(this.view, this.player.x, 0, CAMERA.playerZ);
      this.particles.dust(foot.x, foot.y, foot.scale);
      this.audio.play('land', 0.5);
    }
    this.checkObstacles();
    this.checkCoins();

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    this.score = Math.floor(this.distanceM) + this.coins * 10 + this.comboBonus;

    if (this.distanceM >= this.nextMilestone) {
      this.nextMilestone += MILESTONE_STEP;
      this.milestone = TIMING.milestone;
      this.milestoneValue = this.distanceM;
      this.audio.play('milestone');
      this.particles.petals(this.width / 2, this.height * 0.26, this.width * 0.8);
    }
    this.milestone = Math.max(0, this.milestone - dt);
  }

  checkObstacles() {
    const pb = this.player.bounds();
    const zWindow = Math.max(16, this.speed * 0.016 * 1.6);

    for (const o of this.obstacles) {
      if (Math.abs(o.z - CAMERA.playerZ) > zWindow) continue;
      const ox = laneX(o.lane);
      if (Math.abs(this.player.x - ox) > o.w / 2 + pb.w / 2 - 4) continue;
      if (this.isCleared(o)) continue;
      this.hitObstacle(o);
      return;
    }
  }

  isCleared(o) {
    const type = TYPES[o.type];
    const p = this.player;
    if (o.type === 'gate') return p.state === 'slide';
    const clearH = o.type === 'pebble' ? 24 : o.type === 'mist' ? 2 : 58;
    return p.y >= clearH;
  }

  hitObstacle(o) {
    const result = this.player.takeHit();
    if (result === 'ignore') return;

    const pos = project(this.view, this.player.x, 0, CAMERA.playerZ);
    this.particles.sugarBreak(pos.x, pos.y - 34 * pos.scale, pos.scale);
    this.shake = 1;

    if (result === 'dead') {
      this.gameOver();
    } else {
      this.audio.play('hit');
      if (typeof wx !== 'undefined' && wx.vibrateShort) {
        try {
          wx.vibrateShort({ type: 'light' });
        } catch (e) {
          /* ignore */
        }
      }
      // 被撞后短暂减速 + 把撞到的障碍清掉，避免连续判定
      o.z = DESPAWN_Z - 1;
    }
  }

  checkCoins() {
    for (const c of this.coinItems) {
      if (Math.abs(c.z - CAMERA.playerZ) > 17) continue;
      if (Math.abs(this.player.x - laneX(c.lane)) > 34) continue;
      if (this.player.y > 62) continue;
      this.collectCoin(c);
    }
  }

  collectCoin(c) {
    c.z = DESPAWN_Z - 1;
    this.coins++;
    this.combo++;
    this.comboTimer = 1.7;
    this.comboAge = 0;
    this.scorePulse = 1;
    // 串长成长：每 5 颗糖球多一颗果子，最多 8 颗
    this.player.berries = Math.min(8, 4 + Math.floor(this.coins / 5));

    const p = project(this.view, laneX(c.lane), 18, CAMERA.playerZ);
    this.particles.pickup(p.x, p.y, p.scale);
    this.particles.flyToHud(p.x, p.y, 54, 46, p.scale);
    this.audio.play('coin', 0.8);

    if (this.combo > 0 && this.combo % 5 === 0) {
      this.comboBonus += 5;
      this.particles.text(this.width / 2, this.height * 0.34, `连击 +5`, { color: COLORS.buttonDeep, size: 15 });
      this.audio.play('milestone', 0.35);
    }
  }

  // ---------------- 渲染 ----------------

  render() {
    const ctx = this.ctx;

    ctx.save();
    // 轻微呼吸／震动（只作用在世界上，不作用在 UI）
    const bob = this.state === STATES.PLAYING ? Math.sin(this.time * 2.4) * 1.1 : 0;
    const shakeX = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 5 : 0;
    const shakeY = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 4 : 0;
    ctx.translate(shakeX, bob + shakeY);

    this.scene.render(ctx, this.roadOffset, this.time, this.speedNorm());

    // 远处的先画
    const items = [];
    for (const o of this.obstacles) items.push({ z: o.z, kind: 'o', ref: o });
    for (const c of this.coinItems) items.push({ z: c.z, kind: 'c', ref: c });
    items.sort((a, b) => b.z - a.z);

    for (const it of items) {
      if (it.kind === 'o') drawObstacle(ctx, this.view, it.ref, this.time);
      else drawCoin(ctx, this.view, it.ref, this.time);
    }

    if (this.state === STATES.START) {
      // 开始页：先盖薄纱，再把主角放在最上层，保证"主角清晰、背景柔和"
      drawStart(ctx, this.view, this);
      drawPlayer(ctx, this.view, this.player.render(), this.time);
      drawStartFooter(ctx, this.view, this);
    } else {
      drawPlayer(ctx, this.view, this.player.render(), this.time);
      this.particles.render(ctx, 'world');
    }
    ctx.restore();

    const hud = this.hudState();
    if (this.state === STATES.PLAYING || this.state === STATES.PAUSED) {
      drawHud(ctx, this.view, hud, this.time);
      drawMilestone(ctx, this.view, hud);
    }
    if (this.state === STATES.PAUSED) drawPause(ctx, this.view, this);
    else if (this.state === STATES.GAMEOVER) drawGameOver(ctx, this.view, this);

    this.particles.render(ctx, 'ui');
    drawFade(ctx, this.view, this.fade);
  }

  hudState() {
    return {
      score: this.score,
      distanceM: this.distanceM,
      coins: this.coins,
      coinDisplay: this.coinDisplay,
      shield: this.player.shield,
      maxShield: this.player.maxShield,
      combo: this.combo,
      comboAge: this.comboAge,
      scorePulse: this.scorePulse,
      milestone: this.milestone,
      milestoneValue: this.milestoneValue
    };
  }
}

// 兼容：老基础库没有 ctx.ellipse 时，用 arc + 缩放模拟（填色场景视觉等价）
function patchCanvas(ctx) {
  if (!ctx || typeof ctx.ellipse === 'function') return;
  ctx.ellipse = function (x, y, rx, ry, rotation, start, end, anticlockwise) {
    ctx.save();
    ctx.translate(x, y);
    if (rotation) ctx.rotate(rotation);
    ctx.scale(Math.max(rx, 0.0001), Math.max(ry, 0.0001));
    ctx.arc(0, 0, 1, start || 0, end === undefined ? Math.PI * 2 : end, !!anticlockwise);
    ctx.restore();
  };
}
