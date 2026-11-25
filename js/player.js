// 主角：糖葫芦小人
// 手感原则：换道走缓动（有轻微回弹）、跳跃用固定时间（帧率无关）、落地有挤压。

import { LANE_COUNT, laneX } from './camera.js';
import { TIMING, FEEL } from './theme.js';
import { approach, easeOutBack } from './easing.js';

export const GRAVITY = 2300;
export const JUMP_VELOCITY = 700;
export const SLIDE_TIME = TIMING.slide;

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.lane = 1;
    this.x = 0;
    this.targetX = 0;
    this.y = 0;
    this.vy = 0;
    this.state = 'run';
    this.slideT = 0;
    this.invuln = 0;
    this.shield = 3;
    this.maxShield = 3;
    this.tilt = 0;
    this.squash = 1;
    this.anim = 0;
    this.blinkT = 2.2;
    this.blink = 0;
    this.landPulse = 0;
    this.switchT = 1;
    this.switchFrom = 0;
    this.berries = 4;
    this.coyote = 0;
    this.bufferJump = 0;
    this.mood = 'idle';
    this.moodT = 0;
  }

  moveLeft() {
    if (this.lane <= 0) return false;
    this.lane--;
    this.beginSwitch();
    return true;
  }

  moveRight() {
    if (this.lane >= LANE_COUNT - 1) return false;
    this.lane++;
    this.beginSwitch();
    return true;
  }

  beginSwitch() {
    this.switchFrom = this.x;
    this.targetX = laneX(this.lane);
    this.switchT = 0;
    this.tilt = this.targetX > this.switchFrom ? FEEL.tiltOnSwitch : -FEEL.tiltOnSwitch;
  }

  jump() {
    if (this.state === 'slide') {
      this.state = 'run';
      this.slideT = 0;
    }
    const canJump = this.state === 'run' || this.coyote > 0;
    if (!canJump) {
      this.bufferJump = FEEL.inputBuffer; // 预输入：落地前按下也算
      return false;
    }
    this.state = 'jump';
    this.vy = JUMP_VELOCITY;
    this.coyote = 0;
    this.squash = FEEL.squashJump;
    return true;
  }

  slide() {
    if (this.state === 'jump') {
      // 空中下滑：加速落地，落地后进入滑铲
      this.vy = Math.min(this.vy, -260);
      this.pendingSlide = true;
      return false;
    }
    if (this.state === 'slide') return false;
    this.state = 'slide';
    this.slideT = SLIDE_TIME;
    return true;
  }

  setMood(mood, seconds) {
    this.mood = mood;
    this.moodT = seconds || (mood === 'happy' ? 0.55 : 0.6);
  }

  takeHit() {
    if (this.invuln > 0) return 'ignore';
    if (this.shield > 0) {
      this.shield--;
      this.invuln = TIMING.hitInvuln;
      return 'shield';
    }
    return 'dead';
  }

  update(dt) {
    this.anim += dt;

    // 车道插值（easeOutBack 带一点点回弹，越过目标再回来）
    if (this.switchT < 1) {
      this.switchT = Math.min(1, this.switchT + dt / TIMING.laneSwitch);
      this.x = this.switchFrom + (this.targetX - this.switchFrom) * easeOutBack(this.switchT, 0.6);
    } else {
      this.x = this.targetX;
    }

    // 跳跃
    if (this.state === 'jump') {
      this.y += this.vy * dt;
      this.vy -= GRAVITY * dt;
      this.coyote = 0;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.state = 'run';
        this.landPulse = 1;
        this.coyote = FEEL.coyoteTime;
        this.squash = FEEL.squashLand;
        if (this.pendingSlide) {
          this.pendingSlide = false;
          this.slide();
        } else if (this.bufferJump > 0) {
          this.bufferJump = 0;
          this.jump();
        }
      }
    } else {
      this.y = 0;
      this.coyote = Math.max(0, this.coyote - dt);
    }

    // 滑铲计时
    if (this.state === 'slide') {
      this.slideT -= dt;
      if (this.slideT <= 0) {
        this.state = 'run';
      }
    }

    // 挤压恢复（弹簧感）
    this.squash = approach(this.squash, 1, 12, dt);
    this.tilt = approach(this.tilt, 0, 9, dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.landPulse = Math.max(0, this.landPulse - dt * 3.2);
    this.bufferJump = Math.max(0, this.bufferJump - dt);
    this.moodT = Math.max(0, this.moodT - dt);
    if (this.moodT === 0) this.mood = 'idle';

    // 眨眼
    this.blinkT -= dt;
    if (this.blinkT <= 0) {
      this.blink = 0.13;
      this.blinkT = 2.4 + Math.random() * 2.2;
    }
    this.blink = Math.max(0, this.blink - dt);
  }

  // 碰撞盒：宽高都收一点，让"擦边"不算死
  bounds() {
    const h = this.state === 'slide' ? 36 : 72;
    const w = 34 * FEEL.hitboxScale;
    const yBase = this.y + (this.state === 'slide' ? 0 : 4);
    return { x: this.x - w / 2, y: yBase, w, h };
  }

  // 视觉参数
  render() {
    return {
      x: this.x,
      y: this.y,
      tilt: this.tilt,
      squash: this.squash,
      state: this.state,
      slideT: this.slideT,
      invuln: this.invuln,
      blink: this.blink,
      land: this.landPulse,
      anim: this.anim,
      berries: this.berries,
      shield: this.shield,
      maxShield: this.maxShield
    };
  }
}
