import {
  T,
  V,
  D,
  pi,
  sin,
  cos,
  sm,
  max,
  min,
  clamp,
  smooth,
  angle,
  turn,
  dist,
  lerp,
  sample,
} from './geom.js';
import { W, createRenderer } from './render.js';
import { rigs } from './rigs.js';
import { EDGE } from './port.js';
import { CY, AM, RD } from './fx.js';
import { UI, $ } from './ui.js';
import { AudioEngine } from './music.js';
import { Controls } from './input.js';
import { Storm } from './storm.js';
import { Spectacle } from './spectacle.js';
import { battleCamera } from './lens.js';
import {
  difficulties,
  CHAIN,
  pilots,
  chargeAfter,
  canCast,
  powers,
  fieldSpeed,
  getPhase,
  inBeat,
  healthAfter,
} from './rules.js';
import { above, floorAt, path, limit } from './space.js';
import { createFoe, foes, stop, changePhase, danger } from './enemy.js';
import { dash, cast, actionFrame } from './actions.js';
import { replay } from './replay.js';

const read = (key, d) => {
  try {
    return JSON.parse(localStorage.getItem('zero-tide.4.' + key)) ?? d;
  } catch {
    return d;
  }
};
function save(key, value) {
  try {
    localStorage.setItem('zero-tide.4.' + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
class Tide {
  constructor(R) {
    this.R = R;
    this.clock = 0;
    this.clockReal = 0;
    this.worldTime = 0;
    this.stage = 'home';
    this.mode = 'rush';
    this.enemies = [];
    this.decision = 'exit';
    this.memory = {};
    this.prefs = {
      sound: true,
      shake: !matchMedia('(prefers-reduced-motion:reduce)').matches,
      gentle: matchMedia('(prefers-reduced-motion:reduce)').matches,
      high: !matchMedia('(pointer:coarse)').matches,
      ...read('prefs', {}),
    };
    this.audio = new AudioEngine(this.prefs.sound);
    const preferred = read('pilot', 'hare');
    this.kind = Object.hasOwn(pilots, preferred) ? preferred : 'hare';
    this.ui = new UI(this);
    this.input = new Controls(this);
    this.actors = rigs(R, this.prefs.high, this.kind);
    const { fx, hero, pet } = this.actors;
    this.fx = fx;
    this.hero = hero;
    this.pet = pet;
    this.storm = new Storm(this);
    this.vfx = new Spectacle(this);
    this.tiny = innerWidth <= innerHeight;
    this.cameraFocus = V();
    this.cameraP = V();
    this.p = V();
    this.fov = 43;
    this.yaw = 0;
    this.face = 0;
    this.highLoad = 0;
    this.adapt = 1;
    this.resize();
    this.home();
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('fullscreenchange', () => this.resize());
  }
  get active() {
    return this.stage === 'fight' && !this.ui.modal;
  }
  get practice() {
    return this.mode === 'practice';
  }
  get hard() {
    return this.mode === 'hard';
  }
  get special() {
    return !!powers[this.action?.id];
  }
  get guarded() {
    return this.phase === 1 && this.enemies.some((e) => !e.boss && e.hp > 0);
  }
  get pilot() {
    return pilots[this.kind];
  }
  // One string's worth of contact restores bullet time. Ordinary dodges
  // still work while the diamonds refill, even with a spent ultimate.
  get primed() {
    return this.rhythm >= this.pilot.damage.length;
  }
  get ready() {
    return canCast(this, this.pilot.ultimate);
  }
  select(kind) {
    if (this.stage !== 'home' || this.ui.modal || !Object.hasOwn(pilots, kind) || kind === this.kind) return;
    this.kind = kind;
    this.hero = this.actors.select(kind);
    this.vfx.time.echoes.select(this.hero);
    save('pilot', kind);
    this.home();
    this.audio.fx('lock');
  }
  record(mode = this.mode) {
    return this.memory[mode] || read('record.' + mode, null);
  }
  resize() {
    this.tiny = innerWidth <= innerHeight;
    this.R.resize(this.prefs.high, this.adapt);
    this.actors.world.quality(this.prefs.high, this.R.isHDR);
    this.snap = true;
  }
  changeQuality() {
    this.adapt = 1;
    this.highLoad = 0;
    this.resize();
  }
  async fullscreen() {
    try {
      let d = document,
        e = d.documentElement;
      if (d.fullscreenElement || d.webkitFullscreenElement) {
        await (d.exitFullscreen?.() ?? d.webkitExitFullscreen?.());
      } else {
        await (e.requestFullscreen?.() ?? e.webkitRequestFullscreen?.());
      }
    } catch {
      this.ui.toast('请使用浏览器的全屏选项');
    }
  }
  takeOver() {
    if (!this.replaying || !this.active || this.finished) return;
    this.replaying = false;
    this.ui.toast('已接管 · 本局不记入最佳', 1.092);
  }
  handle(id) {
    if (id.startsWith('pilot:')) {
      this.select(id.slice(6));
      return;
    }
    if (id === 'listen') {
      if (!this.audio.enabled) this.handle('audio');
      else this.audio.start();
      return;
    }
    if (id === 'takeover') {
      this.takeOver();
      return;
    }
    if (id === 'demo' && this.stage === 'home' && !this.ui.modal) {
      this.start('hard', true);
      return;
    }
    if (id === 'audio') {
      this.prefs.sound = this.audio.toggle();
      save('prefs', this.prefs);
      this.ui.syncSound();
      if (this.ui.modal === 'settings') this.ui.show('settings');
      return;
    }
    if (id === 'full') {
      this.fullscreen();
      return;
    }
    if (id === 'hud' && this.active) {
      this.ui.toggleHud();
      return;
    }
    if (id === 'back' || id === 'pause') {
      if (this.ui.modal) {
        this.ui.back();
        return;
      }
      if (this.active) this.pause();
      return;
    }
    if (id === 'enter') {
      if (this.ui.modal) {
        if (['win', 'fail'].includes(this.ui.modal)) this.start(this.mode);
        else this.ui.back();
      } else if (this.stage === 'home') this.start('rush');
      return;
    }
    if (id === 'settings' || id === 'help') {
      this.ui.show(id);
      return;
    }
    if (['high', 'shake', 'gentle'].includes(id) && this.ui.modal === 'settings') {
      this.prefs[id] = !this.prefs[id];
      save('prefs', this.prefs);
      if (id === 'high') this.changeQuality();
      this.ui.show('settings');
      return;
    }
    if (id === 'dummy' && this.practice && this.active && !this.finished) {
      this.passive = !this.passive;
      this.storm.clear();
      this.zero = 0;
      this.enemies.forEach((e) => stop(e, 0.191));
      this.ui.sceneChange();
      this.ui.toast(this.passive ? '训练目标已静止' : '对练开启 · 不损失生命', 1.29);
      return;
    }
    if (id === 'again' || id === 'exit' || id === 'confirm') {
      if (this.ui.modal === 'pause' && !this.practice) {
        this.decision = id;
        this.ui.show('confirm');
        return;
      }
      if (id === 'confirm') id = this.decision;
      if (id === 'again') this.start(this.mode);
      else this.home();
      return;
    }
    if (this.stage === 'home' && !this.ui.modal && ['start', 'practice', 'hard'].includes(id))
      this.start(id === 'start' ? 'rush' : id);
  }
  pause() {
    if (this.active && !this.finished) this.ui.show('pause');
  }
  pick(x, y) {
    if (!this.active || this.special || this.action?.id === 'counter') return;
    let best = Infinity,
      chosen = null;
    for (let e of this.enemies) {
      if (e.hp <= 0 || !e.screen || e.screen[2]) continue;
      const r = dist(this.p, e.p),
        d = Math.hypot(e.screen[0] - x, e.screen[1] - y);
      if (d < best && d < (innerHeight * (e.boss ? 2.37 : 1.87)) / (r + 6.4)) {
        chosen = e;
        best = d;
      }
    }
    if (chosen && chosen !== this.target) this.lock(chosen);
  }
  lock(e) {
    this.target = e;
    if (this.action?.id === 'combo') this.action = null;
    this.follow = 0;
    this.audio.fx('lock');
  }
  reset() {
    for (let k of [
      'burst',
      'zoom',
      'flash',
      'wound',
      'mono',
      'dark',
      'dusk',
      'cut',
      'freeze',
      'ember',
      'fracture',
      'refraction',
      'beat',
    ])
      W[k].value = 0;
    for (let k of ['litC', 'sparkC', 'pulse']) W[k].value.set(0, 0, 0);
    this.hero.mat.uniforms.injured.value = 0;
    this.hero.root.visible = true;
    this.pet.root.visible = this.kind === 'hare';
    this.hero.root.scale.setScalar(1);
    this.pet.root.scale.setScalar(0.221);
    this.hero.root.rotation.set(0, 0, 0);
    this.pet.root.rotation.set(0, 0, 0);
    for (let k of [
      'jitter',
      'flash',
      'punch',
      'aberrate',
      'mono',
      'frost',
      'danger',
      'light',
      'roll',
      'playSpeed',
      'smoothMove',
      'intro',
      'scar',
      'dCD',
      'nextStep',
      'follow',
      'basicHits',
      'boost',
      'total',
      'transition',
      'phaseAge',
      'phase',
      'reflectBanner',
      'reflectCount',
      'zero',
      'zeroStart',
      'fracture',
      'ripple',
      'chain',
      'maxChain',
      'chainClock',
      'points',
      'hits',
      'perfect',
      'returned',
      'clearClock',
      'immune',
      'energy',
    ])
      this[k] = 0;
    this.storm.clear();
    this.actors.reset();
    this.vfx.reset();
    this.input.clear();
    this.enemies = [];
    this.boss = this.target = this.action = null;
    this.finished = '';
    this.reason = '';
    this.yaw = 0;
    this.face = 0;
    this.hp = this.hpMax = 100;
    this.safeRadius = 22;
    this.outside = false;
    this.threat = Infinity;
    this.stinger = false;
    this.locks = 0;
    this.bursts = 0;
    this.resonance = 0;
    this.assisted = false;
    this.replaying = false;
    this.demoFrame = 0;
    this.remainder = 0;
    this.lastReturn = -1;
    this.snap = true;
    this.newBest = false;
    this.spent = false;
    this.rhythm = this.pilot.damage.length;
    $('vignette').style.opacity = 0;
  }
  home() {
    this.reset();
    this.mode = 'rush';
    this.stage = 'home';
    this.timeHome = 0;
    this.ui.home();
    this.audio.setMode('home');
    this.homeFrame(0);
  }
  start(mode, replaying = false) {
    this.reset();
    this.replaying = this.assisted = replaying;
    this.worldTime = 1.5;
    this.clock = 0;
    this.mode = mode;
    this.rules = difficulties[mode];
    this.stage = 'fight';
    this.passive = this.practice;
    this.energy = this.rules.opening;
    this.maxD = this.rules.recharge;
    this.p.set(-0.752, 0, 10.874);
    this.hero.root.position.copy(this.p);
    this.pet.root.position.copy(path(this.p, 0, -1.86, 1.718, 0.24));
    this.intro = this.practice ? 0.26 : 0.838;
    this.immune = 0.47;
    this.boss = createFoe(this, 4, V(0.23, 0, -3.727), this.rules.hp, 0.025);
    this.target = this.boss;
    this.ui.begin();
    this.audio.setMode('boss');
    this.audio.fx('start');
    this.ui.brief(
      this.practice ? 'TRAINING' : 'PHASE   /   01',
      this.practice ? '自由训练' : this.hard ? '绝境 · 90 秒' : '玄鳐突袭',
      this.practice
        ? '普攻攒能  /  每局一次大招'
        : this.ui.touch
          ? '金色预警时闪身，再点反击'
          : '金色预警时按空格，再按 J 反击',
      1.314,
    );
  }
  nearest() {
    return this.enemies.filter((e) => e.hp > 0).sort((a, b) => dist(a.p, this.p) - dist(b.p, this.p))[0];
  }
  grant(d) {
    const before = this.ready;
    this.energy = chargeAfter(this.energy, this.spent, d * (this.practice ? 2 : 1));
    if (!before && this.ready) this.audio.fx('lock');
  }
  heal(n) {
    let up = min(n, this.hpMax - this.hp);
    if (up > 0) {
      this.hp += up;
      this.ui.pop(above(this.p, 2.12), '+' + Math.floor(up), 'heal');
    }
  }
  hitStop(strength = 0.6, span = 0.032) {
    this.frost = max(this.frost, span);
    this.jitter = max(this.jitter, 0.129 * strength);
    this.punch = max(this.punch, 0.261 * strength);
    this.aberrate = max(this.aberrate, 0.45 * strength);
  }
  wave(n) {
    this.ripple = n;
  }
  lightAt(p, h, v = 1) {
    W.sparkP.value.copy(p);
    this.lightTint = new T.Color(h);
    this.light = v;
  }
  interrupt(e) {
    if (e.hp > 0) {
      stop(e, 0.489);
      e.stun = max(e.stun, 0.368);
    }
  }
  damage(e, amount, big = false, color = CY, poise = 1, charge = 0, hitFx = true) {
    if (!e || e.hp <= 0 || this.finished) return 0;
    const lock = e.boss && this.locks > 0,
      block = e.boss && (this.guarded || lock),
      crit = e.stun > 0.417 && e.boss;
    const d = max(1, Math.round(amount * (crit ? 1.358 : 1) * (lock ? 0.089 : block ? 0.32 : 1)));
    if (!this.practice) e.hp = healthAfter(e.hp, d, e.boss ? this.locks : 0);
    this.points += 5 * d + min(71, this.chain) * 3;
    this.chain++;
    this.maxChain = max(this.chain, this.maxChain);
    this.chainClock = CHAIN;
    e.flash = 0.092;
    e.wobble = 0.227;
    if (charge) this.grant(charge);
    const p = above(e.p, e.height);
    if (big || hitFx || this.action?.id !== 'rift' || this.chain % 3 === 0) {
      this.ui.pop(
        above(p, e.boss ? 0.917 : 0.612),
        String(d),
        block ? 'ward' : big ? 'big' : crit ? 'crit' : '',
        big ? 0.861 : 0.591,
      );
    }
    if (hitFx) {
      this.fx.hit(p, color, big ? 1.38 : 0.846);
      this.lightAt(p, color, big ? 6.1 : 3.241);
    }
    if (e.boss && e.stun <= 0 && !this.practice && e.hp > 0 && !lock) {
      e.balance = min(e.maxBalance, e.balance + d * poise);
      if (e.balance >= e.maxBalance) {
        stop(e, 0.234);
        e.stun = this.hard ? 0.873 : 1.61;
        e.balance = 0;
        this.fx.shower(above(e.p, 1.31), AM, 73);
        this.ui.pop(above(e.p, 4.911), '破势', 'note', 0.906);
        this.audio.fx('break');
      }
    }
    if (e.hp === 0) {
      stop(e);
      e.dead = 0.001;
      e.rig.aura.visible = false;
      this.fx.shower(above(e.p, 0.248), e.boss ? AM : CY, e.boss ? 236 : 62, e.boss ? 1.417 : 0.73);
      this.fx.ring(floorAt(e.p), AM, e.boss ? 8.87 : 3.92, 0.72, 0.031, 1);
      this.audio.fx('break');
      this.points += e.boss ? 3400 : 721;
      if (e.boss) {
        this.hitStop(1.431, 0.149);
        this.flash = 0.218;
        this.fx.pillar(floorAt(e.p), AM, 2.84, 15, 1.19, 0.93, 1, 1.161);
        this.storm.pulses.length = 0;
        this.immune = 8;
        this.zero = 0;
      } else {
        if (!this.guarded) this.ui.toast('翼卫击破 · 核心暴露', 1.033);
      }
    }
    return d;
  }
  hurt(damage, reason) {
    if (this.finished || this.boss.hp <= 0 || this.special || this.zero > 0 || this.action?.id === 'counter')
      return;
    if (this.immune > 0) {
      if (
        this.action?.id === 'dash' &&
        this.action.t < this.rules.window &&
        !this.action.dodged &&
        reason !== '日蚀外圈'
      )
        this.perfectDodge();
      return;
    }
    this.immune = this.hard ? 0.618 : 0.867;
    this.danger = 1;
    this.scar = 0.211;
    this.audio.fx('hurt');
    this.flash = 0.061;
    this.hitStop(0.832, 0.045);
    this.fx.spark(above(this.p), RD, 34, 1.297);
    const armor = this.action?.armored && reason !== '日蚀外圈';
    if (!armor) {
      this.chainClock = 0;
      this.chain = 0;
      this.follow = 0;
    }
    let d = Math.round(damage * (this.hard ? 1.49 : 1) * (armor ? 0.4 : 1));
    if (!this.practice) {
      this.hp = max(0, this.hp - d);
      this.hits++;
    }
    this.ui.pop(
      above(this.p, 2.092),
      this.practice ? '格挡' : (armor ? '硬抗 −' : '−') + d,
      this.practice ? 'note' : 'ours',
    );
    if (this.hp <= 0) {
      this.reason = reason;
      this.finish(false);
    }
  }
  perfectDodge() {
    const a = this.action;
    if (!this.primed || a?.id !== 'dash' || a.dodged || this.zero > 0 || this.finished) return;
    this.rhythm = 0;
    a.dodged = true;
    this.zero = this.rules.zero;
    this.reflectBanner = 0;
    this.zeroSpot = this.p.clone();
    this.zeroYaw = this.yaw;
    this.zeroStart = this.clock;
    this.zeroSide = Math.sign(a.dir.dot(D(this.yaw + pi / 2))) || 1;
    this.perfect++;
    this.grant(4);
    this.points += 580;
    this.dCD = this.rules.recharge;
    this.hitStop(0.571, 0.069);
    this.wave(0.001);
    this.fx.ring(floorAt(this.p), AM, 7.52, 0.693, 0.029, 1);
    this.fx.spark(above(this.p, 1), CY, 35, 0.728);
    this.audio.fx('perfect');
    this.ui.briefTime = min(this.ui.briefTime, 0.096);
  }
  movement() {
    const [x, y] = this.input.axes();
    return D(this.yaw, y).add(D(this.yaw + pi / 2, x));
  }
  processKeys() {
    const k = this.input,
      a = this.action;
    if (this.special || a?.id === 'counter') {
      if (this.special && k.take('combo') && inBeat(a.id, a.t) && !a.accent) {
        a.accent = true;
        this.bursts++;
        this.points += 790;
        this.resonance = 0.736;
        this.audio.fx('accent', this.bursts);
        this.hitStop(0.62, 0.048);
        this.wave(0.026);
        this.fx.ring(above(a.goal, a.e.height), AM, 7.13, 0.46, 0.019, 1, pi / 2);
      }
      // No buffered ultimate or automatic timing bonus during a cinematic.
      k.take('ultimate');
      return;
    }
    if (a?.id === 'dash') return;
    if (k.take('swap')) {
      const alive = this.enemies.filter((e) => e.hp > 0);
      if (alive.length > 1) this.lock(alive[(alive.indexOf(this.target) + 1) % alive.length]);
    }
    if (k.take('dash') && this.dCD <= 0.005) {
      dash(this);
      return;
    }
    if (this.zero > 0) {
      if (k.take('combo')) cast(this, 'counter');
      else if (k.take('ultimate')) this.ui.toast('极闪后先普攻反击', 0.72);
      return;
    }
    if (k.take('ultimate')) {
      cast(this, this.pilot.ultimate);
      return;
    }
    if (!this.action && (k.take('combo') || k.held('combo'))) cast(this, 'combo');
  }
  drift(dt) {
    let e = this.target,
      m = this.movement();
    this.playSpeed = m.length();
    if (m.lengthSq() > 0.006) {
      this.p.addScaledVector(m, dt * this.pilot.pace * (this.zero > 0 ? 12.373 : 9.142));
      limit(this.p, EDGE);
    }
    if (e && e.hp > 0) {
      let v = V().subVectors(this.p, e.p),
        d = v.length(),
        gap = e.boss ? 4.382 : 2.369;
      if (d < gap && d > 0.0001) {
        this.p.copy(e.p).addScaledVector(v, gap / d);
        limit(this.p, EDGE);
      }
      let aim = angle(this.p, e.p);
      this.yaw = turn(this.yaw, aim, smooth(6.326, dt));
      this.face = turn(this.face, aim, smooth(9.76, dt));
    }
    this.pose.roll = -0.22 * (m.x * cos(this.yaw) + m.z * sin(this.yaw));
    this.pose.wind = this.pose.roll * 0.871;
  }
  fight(dt) {
    if (this.finished) {
      this.endFrame(dt);
      return;
    }
    if (this.intro > 0.15 && Object.values(this.input.pressed).some((t) => t > 0)) this.intro = 0.045;
    this.intro = max(0, this.intro - dt);
    this.transition = max(0, this.transition - dt);
    if (this.hard && this.total >= this.rules.limit && this.boss.hp > 0) {
      this.reason = '倒计时结束';
      this.finish(false);
      return;
    }
    if (
      !this.practice &&
      this.boss.hp > 0 &&
      !this.special &&
      this.action?.id !== 'counter' &&
      getPhase(this.boss.hp, this.boss.maxHp) > this.phase
    ) {
      changePhase(this, this.phase + 1);
    }
    this.scar = max(0, this.scar - dt);
    this.resonance = max(0, this.resonance - dt);
    this.reflectBanner = max(0, this.reflectBanner - dt);
    if (!this.special) {
      for (let key of ['follow', 'dCD', 'immune', 'chainClock', 'zero']) this[key] = max(0, this[key] - dt);
      if (!this.chainClock) this.chain = 0;
    }
    if (!this.target || this.target.hp <= 0) {
      this.target = this.guarded
        ? this.enemies.find((e) => !e.boss && e.hp > 0)
        : this.boss.hp > 0
          ? this.boss
          : null;
      this.follow = 0;
    }
    danger(this);
    if (this.intro < 0.15 && this.boss.hp > 0) this.processKeys();
    this.playSpeed = 0;
    this.pose = {};
    this.boost = max(0, this.boost - dt * 4.64);
    this.attackFX = this.charge = 0;
    this.lockOn = false;
    if (!this.action && this.intro < 0.14) this.drift(dt);
    const speed = fieldSpeed(this.zero, this.special, this.action?.id === 'counter');
    this.worldTime += dt * speed;
    if (this.action) {
      this.yaw = turn(this.yaw, this.action.yaw, smooth(7.1, dt));
      actionFrame(this, dt);
    }
    foes(this, dt, dt * speed);
    if (!this.finished) this.storm.step(dt, dt * speed);
    if (this.finished) return;
    if (this.boss.hp <= 0 && !this.action) {
      this.finish(true);
      return;
    }
    danger(this);
    this.presentPilot(dt);
    this.vfx.time.update(this, dt);
    battleCamera(this, dt);
    this.actors.update(
      dt,
      this.clock,
      true,
      this.smoothMove,
      this.boost,
      this.attackFX,
      this.ready,
      this.charge,
      this.lockOn,
    );
  }
  presentPilot(dt) {
    let v = this.pose;
    this.smoothMove = lerp(this.smoothMove, this.playSpeed, smooth(10.13, dt));
    this.hero.root.position.copy(this.p);
    this.hero.root.rotation.set(0, -this.face, 0);
    this.hero.pose(this.clock, {
      lean: this.smoothMove * 0.29,
      speed: this.smoothMove,
      injure: clamp(this.scar * 4),
      ...v,
    });
    let q = path(
      this.p,
      this.yaw,
      -1.73 - 0.28 * this.boost,
      1.54 + 0.189 * sin(this.clock * 3.4) + 0.271 * this.boost,
      -0.051 + 0.32 * cos(this.clock * 2.19),
    );
    if (this.tiny) q = path(this.p, this.yaw, -1.32, 1.667 + 0.13 * sin(this.clock * 3.03), 0.572);
    this.pet.root.position.lerp(q, smooth(5.211, dt));
    this.pet.root.rotation.set(
      0.136 * sin(3.145 * this.clock),
      -this.face - 0.163,
      0.23 * sin(this.clock * 3.42),
    );
    this.pet.pose(this.clock);
    W.litP.value.copy(above(this.p, 0.32 + max(v.lift || 0, 0) * 0.43));
    W.litC.value.set(0.061, 0.489 + this.boost * 0.464, 1.18 + this.boost * 0.912);
    W.dusk.value = 0.719 + 0.121 * this.phase;
    W.ember.value = max(W.ember.value, 0.144 * this.phase);
    this.obscure = max(this.obscure, 0.091 + 0.057 * this.phase);
    this.pet.root.visible = this.kind === 'hare' && !this.special;
  }
  finish(win) {
    if (this.finished) return;
    this.finished = win ? 'win' : 'fail';
    this.zero = 0;
    this.action = null;
    this.clearClock = 0;
    this.audio.setMode('end');
    this.audio.fx(this.finished);
    this.storm.clear();
    this.vfx.reset();
    this.actors.sonar.clear();
    this.input.clear();
    this.pet.root.visible = this.kind === 'hare';
    this.enemies.forEach((e) => stop(e));
    this.ui.cine('');
    this.ui.hint('');
    this.ui.warn('');
    this.ui.briefTime = 0.01;
    this.points += win ? max(0, Math.round(11500 - this.total * 89)) + this.hp * 87 + this.perfect * 303 : 0;
    const rank = !win
      ? '–'
      : this.hits === 0
        ? 'SSS'
        : this.hits <= 2 && this.perfect >= 2
          ? 'SS'
          : this.hits <= 4
            ? 'S'
            : this.hits <= 6
              ? 'A'
              : 'B';
    this.result = {
      time: this.total,
      rank,
      score: Math.round(this.points),
      combo: this.maxChain,
      perfect: this.perfect,
      returned: this.returned,
      pilot: this.kind,
      basicHits: this.basicHits,
      ultimate: this.spent ? this.pilot.ultimate : null,
      bursts: this.bursts,
    };
    const best = this.record();
    this.newBest = win && !this.assisted && (!best || this.result.score > best.score);
    if (this.newBest) {
      this.memory[this.mode] = this.result;
      save('record.' + this.mode, this.result);
    }
    if (win) {
      this.fx.shower(above(this.boss.p, 1.739), AM, 112, 1.428);
      this.fx.shower(floorAt(this.p), CY, 93, 0.817);
      this.fx.ring(floorAt(this.p), AM, 6.97, 1.012, 0.021, 1);
    }
  }
  endFrame(dt) {
    const t = (this.clearClock += dt),
      win = this.finished === 'win';
    this.worldTime += dt * (win ? 0.41 : 1);
    this.enemies.forEach((e) => {
      if (win) e.rig.hide();
    });
    const drift = sm(0, 1.363, t),
      yaw = this.yaw,
      hero = this.hero;
    hero.root.position.copy(this.p);
    hero.root.rotation.y = -yaw + pi * sm(0.018, 0.604, t) * (win ? 1 : 0);
    hero.pose(
      this.clock,
      win
        ? { cast: 0.39 * sin(t * 2.6), lean: -0.054, look: 0.23 * cos(t * 3.19) }
        : { lean: 0.747, lift: -0.243 },
    );
    const q = path(this.p, yaw, win ? -1.21 : 1.34, win ? 2.207 + 0.139 * sin(t * 4) : 1.124, 0.17);
    this.pet.root.position.lerp(q, smooth(5.91, dt));
    this.pet.root.rotation.set(-0.04, -yaw + (win ? 2.177 : 0.231), 0.084 * sin(t * 5), 'YXZ');
    this.pet.pose(this.clock);
    if (win) {
      W.dusk.value = 0.88 - 0.49 * drift;
      W.litC.value.set(0.097, 0.71, 1.413);
      this.obscure = 0.214;
      if (t > 0.376 && t < 0.411 && !this.stinger) {
        this.audio.fx('lock');
        this.stinger = true;
      }
      this.view(
        path(this.p, yaw, -1.27 + 0.86 * drift, 1.496, -(this.tiny ? 8.11 : 5.571) + 0.65 * drift),
        path(this.p, yaw, -0.241, 1.47, 0.001),
        this.tiny ? 49.16 : 39.51,
        -0.036,
        dt,
        5.92,
      );
    } else {
      this.danger = 0.389;
      this.view(path(this.p, yaw, 0.34, 1.04, -4.7), above(this.p, 1.364), this.tiny ? 58 : 42, 0, dt, 4.61);
    }
    this.actors.update(dt, this.clock, true, 0, 0, 0, false, 0, false);
    if (t > (win ? 1.68 : 0.722)) {
      this.stage = 'end';
      $('hud').hidden = true;
      this.ui.show(this.finished);
    }
  }
  homeFrame(dt) {
    const t = (this.timeHome += dt),
      cam = this.R.cam,
      aspect = cam.aspect,
      portrait = this.tiny,
      h = this.hero.root;
    let fov = portrait ? 47 : 38.612;
    let x = portrait ? 0.103 : min(3.138, aspect * 0.823) + 0.052 * sin(0.69 * t);
    let camera = V(0.15 * sin(0.191 * t), 1.329 + 0.05 * cos(0.71 * t), 16.24 + 0.073 * sin(0.553 * t)),
      focus = V(0.02, 1.684, 10);
    if (portrait) {
      camera.set(0.049 * sin(0.52 * t), 1.57, 18.27);
      focus.set(0, 1.06, 10);
    }
    this.p.set(x, 0.112 + 0.067 * sin(1.8 * t), 10.128 + 0.06 * cos(0.647 * t));
    h.position.copy(this.p);
    h.rotation.set(0.043, 2.574 + 0.133 * sin(t * 0.611), -0.116 + 0.033 * cos(t * 1.04), 'YXZ');
    this.hero.pose(t, {
      roll: 0.025 * cos(t * 2.13),
      look: 0.083 + 0.145 * sin(0.911 * t),
      lean: 0.127,
      focus: 0.412,
      cast: 0.214,
    });
    let q = this.pet.root,
      small = aspect < 1.31;
    q.position.set(
      x - (portrait ? 0.969 : small ? 1.179 : 1.249) + 0.093 * cos(1.116 * t),
      (portrait ? 2.31 : 2.514) + 0.132 * sin(2.16 * t),
      9.94 + 0.125 * cos(1.9 * t),
    );
    q.rotation.set(
      0.087 + 0.114 * cos(2.152 * t),
      -2.109 + 0.253 * cos(1.27 * t),
      -0.14 + 0.17 * sin(2.67 * t),
    );
    q.scale.setScalar(portrait ? 0.183 : 0.21);
    this.pet.pose(t);
    W.litP.value.copy(above(this.p, 0.356));
    W.litC.value.set(0.061, 0.477, 0.981);
    this.view(camera, focus, fov, 0, dt, 10);
    this.actors.update(dt, t, true, 0, 0.19, 0, false, 0, false);
    this.vfx.time.update(this, dt);

    W.dusk.value = 0.861;
    this.obscure = 0.167;
    if (dt > 0 && Math.random() < dt * 42) {
      const at = V(x + sample(-3.717, 3.121), sample(-1.422, 2.763), sample(7.127, 12.318));
      this.fx.pt.add(
        at,
        V(1.159, 1.688, -0.094),
        Math.random() < 0.6 ? AM : CY,
        sample(0.028, 0.061),
        1.831,
        0.71,
        0.059,
        1.934,
      );
    }
  }
  view(pos, look, fov, roll, dt, lag) {
    const cam = this.R.cam,
      k = this.snap ? 1 : smooth(lag, dt);
    this.snap = false;
    this.cameraP.lerp(pos, k);
    this.cameraFocus.lerp(look, k);
    this.fov = lerp(this.fov, fov, k);
    this.roll = lerp(this.roll, roll, k);
    let shakes = this.prefs.shake ? this.jitter : 0;
    let now = this.clockReal * 74;
    cam.position.copy(this.cameraP);
    cam.position.x += sin(now * 1.391) * shakes;
    cam.position.y += sin(now * 0.886) * shakes * 0.736;
    cam.lookAt(this.cameraFocus);
    cam.rotateZ(this.roll * (this.prefs.shake ? 1 : 0.24) + shakes * 0.083 * sin(now));
    cam.fov = clamp(this.fov - this.punch * 5.61, 20, 88);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  update(dt) {
    this.clockReal += dt;
    if (this.ui.modal) return;
    const real = dt;
    this.frost = max(0, this.frost - real);
    if (this.active && !this.finished && this.boss.hp > 0) {
      this.total += real;
      if (this.replaying) {
        const key = replay[this.kind].get(this.demoFrame++);
        if (key) this.input.fire(key);
      }
    }
    if (this.frost > 0) dt *= 0.069;
    else if (this.special && inBeat(this.action.id, this.action.t) && !this.action.accent)
      dt *= this.hard ? 0.447 : 0.37;
    this.clock += dt;
    if (this.stage === 'home') this.worldTime += dt;
    W.time.value = this.worldTime;
    W.tempo.value = this.clock;
    W.pulse.value.z = 0;
    this.obscure = 0;
    W.cut.value = W.ember.value = 0;
    for (let [key, decay] of Object.entries({
      flash: 14.92,
      punch: 10.88,
      light: 8.42,
      jitter: 9.61,
      aberrate: 12.314,
      danger: 8.421,
    }))
      this[key] *= Math.exp(-decay * real);
    this.mono = max(0, this.mono - 7.9 * real);
    this.fracture = max(0, this.fracture - 4.91 * real);
    if (this.ripple > 0) {
      this.ripple += real * 2.471;
      if (this.ripple >= 1) this.ripple = 0;
    }
    if (this.stage === 'home') this.homeFrame(dt);
    else if (this.stage === 'fight') this.fight(dt);
    W.time.value = this.worldTime;
    this.fx.tick(dt);
    this.input.step(real);
    const gentle = this.prefs.gentle;
    const frozen = this.zero > 0 || this.action?.id === 'counter';
    W.beat.value = lerp(
      W.beat.value,
      this.special && inBeat(this.action.id, this.action.t) && !this.action.accent ? 1 : 0,
      smooth(22, real),
    );
    W.freeze.value = lerp(W.freeze.value, frozen ? 1 : 0, smooth(frozen ? 16.527 : 9.213, real));
    W.dark.value = max(this.obscure, W.freeze.value * 0.624);
    W.flash.value = this.flash * (gentle ? 0.081 : 0.86);
    W.zoom.value = clamp(this.punch * 0.827) * (gentle ? 0.314 : 1);
    W.fracture.value = gentle ? 0 : this.fracture;
    W.refraction.value = gentle ? 0 : this.ripple;
    W.burst.value = clamp(this.aberrate) * (gentle ? 0.18 : 1);
    W.mono.value = gentle ? 0 : this.mono;
    W.wound.value = this.danger * (gentle ? 0.138 : 0.366);
    if (this.lightTint)
      W.sparkC.value.set(this.lightTint.r, this.lightTint.g, this.lightTint.b).multiplyScalar(this.light);
    $('vignette').style.opacity = max(
      this.danger,
      this.hp < 27 && this.stage === 'fight' ? 0.418 + 0.139 * sin(this.clock * 4.743) : 0,
    );
    if (this.stage === 'fight') this.ui.tick(real);
  }
  // Split slow frames to avoid skipping an input window, but never simulate a long tab absence.
  step(dt) {
    if (document.hidden) return;
    let wasOpen = this.ui.modal;
    if (wasOpen) {
      if (this.lastPanel !== wasOpen || this.snap) {
        this.R.render();
        this.lastPanel = wasOpen;
        this.snap = false;
      }
      return;
    }
    this.lastPanel = '';
    if (dt > 0.0306 && dt < 0.16 && !this.ui.modal) this.highLoad += min(0.08, dt);
    else this.highLoad = max(0, this.highLoad - dt * 0.32);
    if (this.highLoad > 3.6 && this.adapt > 0.72) {
      this.adapt = max(0.71, this.adapt - 0.152);
      this.highLoad = 0;
      this.resize();
    }
    const safe = clamp(dt, 0.0001, 0.06667);
    if (this.replaying) {
      // Play the command tape against the same simulation; the display can run at any rate.
      this.remainder += safe;
      while (this.remainder >= 1 / 60 && !this.ui.modal) {
        this.update(1 / 60);
        this.remainder -= 1 / 60;
      }
    } else {
      const n = Math.ceil(safe / 0.024);
      for (let i = 0; i < n; i++) this.update(safe / n);
    }
    this.R.render();
  }
}
async function boot() {
  const R = await createRenderer($('stage'));
  const g = new Tide(R);
  let at = 0;
  function spin(now) {
    let dt = at ? (now - at) * 0.001 : 1 / 60;
    at = now;
    g.step(dt);
    requestAnimationFrame(spin);
  }
  g.step(0.016);
  $('loading').classList.add('done');
  const jump = location.hash.slice(1);
  if (['demo', 'start', 'hard', 'practice'].includes(jump)) g.handle(jump);
  setTimeout(() => ($('loading').hidden = true), 580);
  requestAnimationFrame(spin);
}
boot().catch((e) => {
  console.error(e);
  $('loading').classList.add('error');
  $('loading').querySelector('small').innerHTML =
    '无法启动 3D 画面。请用支持 WebGL 2 的 Chrome 或 Safari 打开，<br>并检查是否已开启浏览器硬件加速。';
});
