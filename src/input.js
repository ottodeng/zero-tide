const mapping = {
  KeyJ: 'combo',
  KeyL: 'ultimate',
  Space: 'dash',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyQ: 'swap',
  Tab: 'swap',
  Escape: 'pause',
  KeyP: 'pause',
  KeyH: 'hud',
  KeyM: 'audio',
  KeyT: 'dummy',
  KeyF: 'full',
  Enter: 'enter',
};
const combat = ['dash', 'combo', 'ultimate', 'swap'];
const move = {
  KeyW: [0, 1],
  KeyS: [0, -1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};
export class Controls {
  constructor(game) {
    this.game = game;
    this.keys = new Set();
    this.stick = [0, 0];
    this.touch = {};
    this.pressed = {};

    this.ring = document.querySelector('#joy');
    this.knob = this.ring.querySelector('b');
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.altKey || e.ctrlKey) return;
      let code = e.code;
      if (!move[code] && !mapping[code]) return;
      if (code === 'Tab' && (!game.active || game.ui.modal)) return;
      if (
        code === 'Enter' &&
        e.target?.tagName === 'BUTTON' &&
        e.target.matches(':focus-visible') &&
        !game.active
      )
        return;
      if (e.repeat) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      if (move[code] || combat.includes(mapping[code])) game.takeOver();
      this.keys.add(code);
      game.audio.start();
      if (mapping[code]) this.fire(mapping[code]);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.clear();
      if (game.active) game.pause();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.clear();
        if (game.active) game.pause();
        game.audio.pause(true);
      } else if (!game.ui.modal) game.audio.pause(false);
    });
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerdown', (e) => {
      game.audio.start();
      const b = e.target.closest('[data-action]');
      const c = e.target.closest('[data-key]');
      if (b) {
        if (!b.disabled && e.pointerType !== 'mouse') b.classList.add('touched');
        return;
      }
      if (!game.active && !c) return;
      game.takeOver();
      const id = e.pointerId;
      if (c) {
        if (game.active) {
          let k = c.dataset.key;
          this.touch[id] = k;
          this.fire(k);
          c.setPointerCapture?.(id);
          e.preventDefault();
        }
        return;
      }
      if (e.pointerType !== 'mouse') {
        if (e.clientX < innerWidth * 0.54 && this.joyId == null) {
          this.tapStart = Date.now();
          this.moved = false;
          this.joyId = id;
          this.jx = e.clientX;
          this.jy = e.clientY;
          this.ring.style.left = e.clientX + 'px';
          this.ring.style.top = e.clientY + 'px';
          this.ring.classList.add('moving');
          this.touch[id] = 'stick';
        } else {
          game.pick(e.clientX, e.clientY);
          this.touch[id] = 'combo';
          this.fire('combo');
        }
        e.preventDefault();
        return;
      }
      if (e.button === 0) {
        game.pick(e.clientX, e.clientY);
        this.touch[id] = 'combo';
        this.fire('combo');
      }
      if (e.button === 2) this.fire('dash');
      if (e.button === 1) this.fire('swap');
    });
    let lose = (e) => {
      let id = e.pointerId;
      delete this.touch[id];
      if (id === this.joyId) {
        if (
          !this.moved &&
          Date.now() - this.tapStart < 210 &&
          e.type === 'pointerup' &&
          game.active &&
          game.stage === 'fight'
        )
          game.pick(e.clientX, e.clientY);
        this.resetStick();
      }
      document.querySelectorAll('.touched').forEach((n) => n.classList.remove('touched'));
    };
    window.addEventListener('pointerup', lose);
    window.addEventListener('pointercancel', lose);
    window.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.joyId) {
        let x = e.clientX - this.jx,
          y = e.clientY - this.jy,
          r = this.ring.clientWidth * 0.36,
          l = Math.max(1, Math.hypot(x, y) / r);
        if (Math.hypot(x, y) > 6) this.moved = true;
        this.stick = [x / l / r, -y / l / r];
        this.knob.style.transform = `translate(${x / l}px,${y / l}px)`;
        e.preventDefault();
      }
    });
    document.addEventListener('click', (e) => {
      let b = e.target.closest('[data-action]');
      if (b && !b.disabled) {
        b.blur();
        game.audio.fx('tap');
        game.handle(b.dataset.action);
      }
    });
  }
  fire(key) {
    if (combat.includes(key) && this.game.active) {
      this.pressed[key] = key === 'combo' ? 0.231 : 0.17;
      return;
    }
    this.game.handle(key);
  }
  resetStick() {
    this.joyId = null;
    this.ring.classList.remove('moving');
    this.ring.style.left = '';
    this.ring.style.top = '';
    this.knob.style.transform = '';
    this.stick = [0, 0];
  }
  clear() {
    this.keys.clear();
    this.pressed = {};
    this.touch = {};
    this.resetStick();
  }
  axes() {
    let [x, y] = this.stick;
    for (let k of this.keys) {
      let d = move[k];
      if (d) {
        x += d[0];
        y += d[1];
      }
    }
    let l = Math.hypot(x, y);
    if (l < 0.113) return [0, 0];
    return [x / Math.max(1, l), y / Math.max(1, l)];
  }
  held(k) {
    return Object.values(this.touch).includes(k) || [...this.keys].some((c) => mapping[c] === k);
  }
  take(k) {
    let on = this.pressed[k] > 0;
    delete this.pressed[k];
    return on;
  }
  step(dt) {
    for (let p of Object.keys(this.pressed)) this.pressed[p] -= dt;
  }
}
