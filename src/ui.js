import { V, clamp, sm, sample, abs, atan2, cos, sin, min, max } from './geom.js';
import { names, powers, pilots, CHAIN, MAX_ENERGY, rank, inBeat, beats, focusSpan } from './rules.js';
import { portrait } from './portraits.js';
export const $ = (id) => document.getElementById(id);
const text = (id, val) => {
  if ($(id).textContent !== val) $(id).textContent = val;
};
const icon = (k, c = '') => `<svg class="ico ${c}" aria-hidden="true"><use href="#i-${k}"/></svg>`;
const button = (key, label, cls = 'secondary') =>
  `<button class="${cls}" data-action="${key}">${label}</button>`;
const hot = (k) => `<kbd>${k}</kbd>`;
const small = (tag, title) => `<small class="kicker">${tag}</small><h2>${title}</h2>`;
const stats = (label, num, cls = '') =>
  `<section><span>${label}</span><b class="${cls}">${num}</b></section>`;
const meter = (id, f) => ($(id).style.transform = 'scaleX(' + clamp(f) + ')');
export const mmss = (t) =>
  `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const tips = (pilot) => [
  [
    'combo',
    '普攻 · ' + pilot.damage.length + ' 段' + pilot.style,
    '点一下出一击，长按连打。' + pilot.perk + '。',
    'J',
  ],
  ['dash', '极闪', `金光时闪身，敌人减速至 5%。普攻命中 ${pilot.damage.length} 次可再极闪。`, '空格'],
  ['reverse', '反击', '极闪后松开普攻再按一下，弹幕倒飞。绝境末段需反击两次破锁。', 'J'],
  ['aim', '切换锁定', '先打两名翼卫解除减伤，金色韧性槽满时趁机追击。', 'Q'],
  [
    pilot.ultimate,
    '大招 · ' + powers[pilot.ultimate].title,
    {
      call: '小满跃出海面，清空星雨，回复 25 生命。',
      sun: '坠下烈日，打断全场，重创翼卫。',
      rift: '集中十一道裂隙，重创单个目标。',
    }[pilot.ultimate],
    'L',
  ],
  ['orbit', '瞬爆', '大招中金环收拢时再点一次普攻，追加伤害。', 'J'],
];
const hotKeys = [
  ['dash', '闪身', '空格'],
  ['combo', '普攻', 'J'],
  ['ultimate', '大招', 'L'],
];
export class UI {
  constructor(g) {
    this.g = g;
    this.modal = null;
    this.touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
    document.body.classList.toggle('touch', this.touch);
    this.noticeTime = 0;
    this.briefTime = 0;
    this.lastHit = -1;
    this.items = [];
    this.tags = [];
    this.cinematic = '';
    this.lastWarn = '';
    this.clean = false;
    this.from = null;
    this.hintText = '';
    $('roster').innerHTML = Object.entries(pilots)
      .map(
        ([kind, p]) =>
          `<button data-action="pilot:${kind}" style="--tint:${powers[p.ultimate].color}" aria-label="${p.name}，${p.damage.length} 段${p.style}">${portrait(kind)}<span><b>${p.name}</b><small>${p.damage.length} 段${p.style}</small></span></button>`,
      )
      .join('');
    $('abilities').innerHTML = hotKeys
      .map(
        ([k, name, key]) =>
          `<button class="skill ${k === 'ultimate' ? 'ultimate' : ''}" data-key="${k}" aria-label="${name}" style="--accent:#aef8ff"><div class="disk">${icon(k === 'ultimate' ? 'call' : k)}<em></em></div><span class="label">${hot(key)}<span>${name}</span></span></button>`,
      )
      .join('');
    this.skills = Object.fromEntries([...document.querySelectorAll('.skill')].map((n) => [n.dataset.key, n]));
    for (let i = 0; i < 5; i++) {
      let host = $('onField');
      let bar = document.createElement('div');
      bar.className = 'enemyTag';
      bar.innerHTML = '<i></i>';
      host.append(bar);
      let mark = document.createElement('div');
      mark.className = 'edgeTag';
      host.append(mark);
      this.tags.push({ bar, mark });
    }

    for (let b of document.querySelectorAll('[data-action="full"]'))
      b.hidden =
        !document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen;
  }
  syncPilot() {
    const { kind, pilot } = this.g,
      power = powers[pilot.ultimate];
    for (const node of $('roster').children) {
      node.setAttribute('aria-pressed', String(node.dataset.action === 'pilot:' + kind));
    }
    $('loadout').style.setProperty('--tint', power.color);
    $('loadout').innerHTML =
      `${icon(pilot.ultimate)}<b>${power.title}</b><span>${power.effect}</span><em>每局一次</em>`;
    $('homeFoot').innerHTML = `${pilot.serial}　${pilot.name}<span></span>${pilot.perk}`;
    text('watch', pilot.name + '实战');
    text('pilotName', pilot.name);
    text('pilotCode', pilot.serial);
    $('avatar').innerHTML = portrait(kind);
    $('avatar').style.borderColor = power.color;
    const special = this.skills.ultimate;
    special.style.setProperty('--accent', power.color);
    special.querySelector('use').setAttribute('href', '#i-' + pilot.ultimate);
    special.querySelector('.label span').textContent = power.title;
    special.setAttribute('aria-label', power.title + '，大招，每局一次');
    const dash = this.skills.dash;
    dash.querySelector('.rhythm')?.remove();
    dash.insertAdjacentHTML(
      'beforeend',
      `<span class="rhythm" aria-hidden="true">${'<i></i>'.repeat(pilot.damage.length)}</span>`,
    );
    this.lastRhythm = -1;
    this.wasZero = null;
  }
  syncSound() {
    document
      .querySelectorAll('[data-action="audio"] use')
      .forEach((n) => n.setAttribute('href', '#i-' + (this.g.prefs.sound ? 'sound' : 'mute')));
  }
  clear() {
    this.noticeTime = this.briefTime = 0;
    this.cine('');
    this.hint('');
    this.lastHit = -1;
    this.warn('');
    $('brief').hidden = true;
    $('notice').style.opacity = 0;
    $('floating').replaceChildren();
    this.items = [];
    this.clean = false;
    $('hud').classList.remove('clean');
    this.close();
  }
  home() {
    this.clear();
    $('hud').hidden = true;
    $('home').hidden = false;
    this.syncSound();
    this.syncPilot();
    let hard = this.g.record('hard'),
      best = hard || this.g.record('rush');
    text(
      'record',
      best
        ? `${hard ? '绝境' : '强袭'}最佳   ${best.rank}  ·  ${mmss(best.time)}  ·  ${best.score} 分`
        : '日蚀之海   /   玄鳐讨伐战',
    );
  }
  begin() {
    $('home').hidden = true;
    $('hud').hidden = false;
    this.clear();
    this.sceneChange();
  }
  sceneChange() {
    const g = this.g;
    $('demoBadge').hidden = !g.replaying;
    $('practiceTools').hidden = !g.practice;
    text('dummy', g.passive ? '开启对练' : '停止对练');
    for (let n of document.querySelectorAll('.poise,.bossBar')) n.hidden = g.practice;
    $('clock').hidden = g.practice;
    $('resonate').hidden =
      $('chain').hidden =
      $('ending').hidden =
      $('zero').hidden =
      $('swapTarget').hidden =
        true;
    this.hint('');
    this.warn('');
  }
  close() {
    $('home').inert = false;
    $('hud').inert = false;
    this.modal = null;
    this.from = null;
    $('panels').hidden = true;
    $('panels').innerHTML = '';
    this.g.input?.clear();
    this.g.audio.pause(document.hidden);
    if (this.g.special) this.cine(this.g.action.id);
  }
  show(k) {
    let g = this.g;
    if (k === 'settings' || k === 'help' || k === 'confirm') {
      if (!['settings', 'help', 'confirm'].includes(this.modal)) this.from = this.modal;
    }
    this.modal = k;
    this.g.input?.clear();
    $('home').inert = true;
    $('hud').inert = true;
    this.cine('');
    this.warn('');
    $('notice').style.opacity = 0;
    g.audio.pause(['pause', 'confirm'].includes(k) || this.from === 'pause');
    const x = `<button class="tool close" data-action="back" aria-label="关闭">${icon('close')}</button>`;
    let body = '',
      cls = '';
    if (k === 'pause') {
      body = `${x}${small('HOLD', '战斗暂停')}<p>${g.mode === 'practice' ? '训练场 · 普攻双倍攒能' : (g.hard ? '绝境挑战' : '强袭模式') + ' &nbsp; / &nbsp; ' + mmss(g.total)}</p><div class="pauseList">${button('back', '继续战斗', 'primary')}<div class="two">${button('help', '战斗手册', 'ghost')}${button('settings', '设置', 'ghost')}</div>${button('again', g.mode === 'practice' ? '重置训练' : '重新开始', 'ghost')}${button('exit', '返回港口', 'link')}</div>`;
    } else if (k === 'confirm') {
      body = `${small('RESET', g.decision === 'exit' ? '返回港口？' : '重新开始？')}<p>本场的进度将不会保留。</p><div class="panelBtns">${button('back', '取消', 'ghost')}${button('confirm', '确认', 'primary')}</div>`;
    } else if (k === 'settings') {
      const option = (name, key, yes = '开', no = '关') =>
        `<div class="dataLine"><b>${name}</b>${button(key === 'sound' ? 'audio' : key, g.prefs[key] ? yes : no, 'chip' + (g.prefs[key] ? ' yes' : ''))}</div>`;
      body = `${x}${small('OPTIONS', '设置')}${option('音乐与音效', 'sound')}${option('渲染画质', 'high', '精细', '流畅')}${option('镜头震动', 'shake')}${option('降低闪光', 'gentle')}<div class="panelBtns">${button('back', '完成', 'primary')}</div>`;
    } else if (k === 'help') {
      let touch = this.touch;
      cls = 'manual';
      body = `${x}${small('FIELD MANUAL', '战斗手册')}<p>${touch ? '左侧拖动移动，点按敌人锁定。' : 'WASD 移动，左键普攻，右键闪身。'}普攻命中或极闪攒星能。</p>
       <div class="manualGrid">${tips(g.pilot)
         .map(
           ([id, label, desc, key]) =>
             `<div class="opLine">${icon(id, id)}<section><b>${label}</b><p>${desc}</p></section>${touch ? '' : `<div class="kbdSet">${hot(key)}</div>`}</div>`,
         )
         .join('')}</div>
       <p class="caption">每局只能用一次专属大招。满 100 星能后自己选时机，不会自动施放。${touch ? '' : '<br>Esc 暂停　H 隐藏界面　M 静音　F 全屏'}</p>
       <div class="panelBtns">${button('back', '知道了', 'primary')}</div>`;
    } else if (k === 'win' || k === 'fail') {
      const win = k === 'win',
        rec = g.result;
      const advice =
        g.reason === '倒计时结束'
          ? '尽早破除时锁，破势后再爆发。'
          : g.locks
            ? '绝境末阶段，极闪后反击两次才能破锁。'
            : g.phase === 1
              ? '用普攻击破翼卫，再打核心。'
              : g.reason === '日蚀外圈'
                ? '注意外圈收缩，向场地中心闪身。'
                : '等红圈变金再闪身，再按普攻反击。';
      cls = 'endcard';
      body = `${small((g.assisted ? (g.replaying ? '演示结束' : '接管练习') : g.rules.title) + '  /  ' + (win ? 'CLEAR' : 'RETRY'), win ? (rec.ultimate ? '日蚀击破' : '零大招通关') : '挑战失败')}
      ${win ? `<div class="rank">${rec.rank}</div>` : `<p>${g.reason}　·　首领剩余 ${Math.ceil((100 * g.boss.hp) / g.boss.maxHp)}%<br>${advice}</p>`}
      <div class="endStats">${stats('用时', mmss(rec.time))}${stats('最高连击', rec.combo)}${stats('极闪', rec.perfect)}${stats('得分', rec.score, 'great')}</div>
      <p class="caption">${pilots[rec.pilot].name}　·　普攻命中 ${rec.basicHits} 次　·　大招 ${rec.ultimate ? '1' : '0'} 次${win && g.newBest ? '　·　<b>本机新纪录</b>' : ''}</p>
      <div class="panelBtns">${button('exit', '返回港口', 'ghost')}${button('again', g.assisted ? '亲自挑战' : win ? '再战一次' : '立即重试', 'primary')}</div>`;
    }
    const panel = $('panels');
    panel.className = k === 'win' || k === 'fail' ? 'results' : '';
    panel.innerHTML = `<article class="panel ${cls}" role="dialog" aria-modal="true">${body}</article>`;
    panel.hidden = false;
  }
  back() {
    if (
      this.modal === 'pause' ||
      this.modal === 'help' ||
      this.modal === 'settings' ||
      this.modal === 'confirm'
    ) {
      if (this.from === 'pause') {
        this.from = null;
        this.show('pause');
      } else this.close();
    }
  }
  toggleHud() {
    this.clean = !this.clean;
    $('hud').classList.toggle('clean', this.clean);
  }
  cine(id) {
    if (this.cinematic === id) return;
    this.cinematic = id;
    $('hud').classList.toggle('cine', !!id);
    if (id) {
      const p = powers[id],
        node = $('skillName');
      node.querySelector('b').textContent = p.title;
      node.querySelector('small').textContent = p.english;
      node.querySelector('em').textContent = '大 招';
      node.style.setProperty('--accent', p.color);
      node.getAnimations().forEach((a) => a.cancel());
      if (!this.g.prefs.gentle)
        node.animate(
          [
            { transform: 'translateX(-38%) skew(-23deg)', opacity: 0 },
            { transform: 'translateX(0) skew(-10deg)', opacity: 1 },
          ],
          { duration: 237, easing: 'cubic-bezier(.12,.73,.3,1)' },
        );
    }
  }
  hint(s) {
    if (s === this.hintText) return;
    this.hintText = s;
    $('hint').innerHTML = s;
    $('hint').classList.toggle('show', !!s);
  }
  warn(s) {
    if (s !== this.lastWarn) {
      $('warning').innerHTML = s ? '<em>!</em>' + s : '';
      this.lastWarn = s;
    }
    $('warning').style.opacity = s ? 1 : 0;
  }
  toast(msg, d = 1.6) {
    this.noticeTime = d;
    text('notice', msg);
    $('notice').style.opacity = 1;
  }
  brief(label, title, sub = '', d = 2.3) {
    let b = $('brief');
    b.hidden = false;
    b.querySelector('span').textContent = label;
    b.querySelector('b').textContent = title;
    b.querySelector('small').textContent = sub;
    this.briefTime = this.briefMax = d;
  }
  pop(at, str, type = '', duration = 0.84) {
    if (this.clean) return;
    let el = document.createElement('span');
    el.className = 'floater ' + type;
    el.textContent = str;
    $('floating').append(el);
    this.items.push({
      p: at.clone(),
      el,
      t: 0,
      max: duration,
      sx: (this.items.length % 2 ? 1 : -1) * sample(0.041, 0.113),
      sy: sample(0.117, 0.263),
    });
  }
  tick(dt) {
    let g = this.g,
      cam = g.R.cam;
    const w = innerWidth,
      h = innerHeight,
      portrait = w <= h;
    let project = (v) => {
      let a = v.clone().project(cam),
        behind = a.z >= 1;
      return [(0.5 + (behind ? -0.5 : 0.5) * a.x) * w, (0.5 - (behind ? -0.5 : 0.5) * a.y) * h, behind];
    };
    function place(o, x, y, ex = '') {
      o.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) ${ex}`;
    }
    if (this.noticeTime > 0) {
      this.noticeTime -= dt;
      $('notice').style.opacity = clamp(this.noticeTime * 4);
    }
    if (this.briefTime > 0) {
      this.briefTime -= dt;
      $('brief').style.opacity = sm(0, 0.43, this.briefTime) * sm(0, 0.27, this.briefMax - this.briefTime);
      $('brief').hidden = this.briefTime <= 0;
    }
    let n = 0;
    for (let o of this.items) {
      o.t += dt;
      let a = o.t / o.max;
      if (a >= 1) {
        o.el.remove();
        continue;
      }
      this.items[n++] = o;
      let [x, y, b] = project(o.p);
      let l = sm(0, 0.82, a);
      place(
        o.el,
        x + w * o.sx * (0.63 + l),
        y - h * o.sy * (0.71 * l + 0.166),
        `scale(${1 + 0.39 * Math.exp(-a * 7) * sin(a * 12 + 1)})`,
      );
      o.el.style.opacity = b ? 0 : 1 - sm(0.53, 1, a);
    }
    this.items.length = n;
    this.updateMeters();
    this.updatePrompts();
    for (let [i, t] of this.tags.entries()) {
      let e = g.enemies.find((v) => v.slot === i && v.hp > 0);
      if (!e || g.special || g.finished) {
        t.bar.hidden = t.mark.hidden = true;
        continue;
      }
      let a = e.rig.root.position;
      let [x, y, b] = project(a.clone().add(V(0, e.boss ? 3.464 : 1.383, 0)));
      t.mark.hidden = true;
      t.bar.hidden = !!e.boss || g.intro > 0.1;
      let [px, py, pb] = project(a);
      e.screen = [px, py, pb];
      if (!t.bar.hidden) {
        let off = pb || px < 15 || px > w - 15 || py < 12 || py > h - 9;
        t.bar.hidden = off;
        t.mark.hidden = !off;
        if (off) {
          let r = atan2(py - h * 0.5, px - w * 0.5),
            dx = cos(r),
            dy = sin(r),
            l = min((w * 0.45) / max(0.011, abs(dx)), (h * 0.351) / max(0.011, abs(dy)));
          place(t.mark, w * 0.5 + dx * l, h * 0.5 + dy * l, `rotate(${r}rad)`);
        } else {
          place(t.bar, clamp(x, 47, w - 47), clamp(y, h * 0.18, h * 0.85), 'skew(-13deg)');
          t.bar.firstChild.style.transform = `scaleX(${e.hp / e.maxHp})`;
          t.bar.classList.toggle('selected', g.target === e);
        }
      }
    }
  }
  updateMeters() {
    const g = this.g,
      b = g.boss,
      counter = g.action?.id === 'counter',
      zero = g.zero > 0 && !counter;
    text('elapsed', mmss(g.hard ? max(0, Math.ceil(g.rules.limit - g.total)) : g.total));
    $('clock').classList.toggle('urgent', g.hard && g.rules.limit - g.total < 16);
    text('numHP', `${Math.ceil(g.hp)} / ${g.hpMax}`);
    meter('hp', g.hp / g.hpMax);
    meter('hpWait', g.hp / g.hpMax);
    $('hp').style.background = g.hp < 27 ? 'linear-gradient(#ff9264,#ff4259)' : '';
    meter('energy', g.energy / MAX_ENERGY);
    text('levelEnergy', g.spent ? '大招已用' : `星能 ${Math.floor(g.energy)}%`);
    text('reserve', g.spent ? '0 / 1' : g.ready ? '大招就绪' : '每局一次');
    text(
      'sect',
      g.practice
        ? 'TRAINING'
        : `${g.rules.title}   /   0${g.phase + 1}   ·   ${Math.ceil((b.hp / b.maxHp) * 100)}%`,
    );
    text(
      'mission',
      g.practice
        ? g.passive
          ? '自由训练'
          : '实战对练'
        : g.locks
          ? `时锁 ${g.locks}  ·  极闪反击破除`
          : b.stun > 0.417
            ? '玄鳐 · 破势'
            : g.guarded
              ? '翼卫减伤 · ' + g.enemies.filter((e) => !e.boss && e.hp > 0).length
              : names[g.phase],
    );
    meter('bossHP', b.hp / b.maxHp);
    meter('bossWait', b.hp / b.maxHp);
    meter('poise', b.stun > 0.417 ? b.stun / (g.hard ? 0.873 : 1.61) : b.balance / b.maxBalance);
    $('objective').classList.toggle('shield', g.guarded || g.locks > 0);
    for (let [id, el] of Object.entries(this.skills)) {
      const special = id === 'ultimate';
      const cd = id === 'dash' ? g.dCD : 0;
      const ratio = special ? g.energy / MAX_ENERGY : cd > 0 ? 1 - cd / g.maxD : 1;
      el.style.setProperty('--frac', clamp(ratio).toFixed(3));
      el.classList.toggle('wait', ratio < 1);
      el.classList.toggle('ready', ratio >= 1);
      el.classList.toggle('press', (special ? g.special : g.action?.id === id) || g.input.held(id));
      el.classList.toggle('spent', special && g.spent);
      const em = el.querySelector('em');
      const v =
        cd > 0.005
          ? cd.toFixed(1)
          : special && g.spent
            ? '已用'
            : special && !g.ready
              ? `${Math.floor(g.energy)}%`
              : '';
      if (em.textContent !== v) em.textContent = v;
    }
    if (g.rhythm !== this.lastRhythm) {
      this.lastRhythm = g.rhythm;
      const dash = this.skills.dash;
      dash.querySelectorAll('.rhythm i').forEach((el, i) => el.classList.toggle('lit', i < g.rhythm));
      dash.querySelector('.label span').textContent = g.primed ? '极闪' : '闪身';
    }
    if (this.wasZero !== zero) {
      const skill = this.skills.combo;
      skill.querySelector('.label span').textContent = zero ? '反击' : '普攻';
      skill.setAttribute('aria-label', zero ? '反击' : '普攻');
      skill.querySelector('use').setAttribute('href', zero ? '#i-reverse' : '#i-combo');
      skill.classList.toggle('counter', zero);
      this.wasZero = zero;
    }
    $('chain').hidden = g.chain < 2 || !g.chainClock || !!g.finished;
    if (g.chain !== this.lastHit) {
      this.lastHit = g.chain;
      text('chainNo', String(g.chain));
      text('styleGrade', rank(g.chain));
      $('styleGrade').dataset.grade = rank(g.chain)[0];
      if (g.chain > 1 && !g.prefs.gentle) {
        const n = $('chainNo');
        n.getAnimations().forEach((a) => a.cancel());
        n.animate([{ transform: 'scale(1.26)' }, { transform: 'scale(1)' }], {
          duration: 175,
          easing: 'ease-out',
        });
      }
    }
    meter('chainTime', g.chainClock / CHAIN);
  }
  updatePrompts() {
    const g = this.g,
      touch = this.touch,
      counter = g.action?.id === 'counter',
      flung = counter || g.reflectBanner > 0,
      zero = g.zero > 0 || flung;
    $('demoBadge').hidden = !g.replaying || !!g.finished;
    $('demoSound').hidden =
      !g.replaying || !!g.finished || (g.audio.enabled && g.audio.context?.state === 'running');
    $('ending').hidden = !(g.finished === 'win' && g.clearClock > 0.314);
    $('hud').classList.toggle('complete', !!g.finished);
    $('abilities').hidden = !!g.finished;
    $('zero').hidden = !zero || g.special || !!g.finished;
    if (!$('zero').hidden) {
      text('zeroTag', flung ? 'REVERSE  /  反击' : 'PERFECT  /  极限闪避');
      text('zeroTitle', flung ? (g.noCurtain ? '碎光反击' : '星雨逆转') : '子弹时间');
      text('zeroTime', flung ? '×' + g.reflectCount : g.zero.toFixed(2));
      text(
        'prompt',
        flung
          ? `普攻 ${g.pilot.damage.length} 次恢复极闪`
          : touch
            ? '再点普攻 · 令星雨倒飞'
            : '再按 J · 令星雨倒飞',
      );
      $('zero').classList.toggle('gold', flung);
      meter('zeroMeter', flung ? 1 : g.zero / g.rules.zero);
    }
    const a = g.action,
      timing = g.special && inBeat(a.id, a.t) && !a.accent;
    $('resonate').hidden = !(timing || g.resonance > 0) || !!g.finished;
    this.skills.combo.classList.toggle('boost', timing);
    if (!$('resonate').hidden) {
      $('resonate').classList.toggle('triggered', !timing);
      text('resKey', timing ? (touch ? '按' : 'J') : '✓');
      text('resName', timing ? (touch ? '点按瞬爆' : '瞬爆') : '瞬爆 × ' + g.bursts);
      $('resonate').style.setProperty(
        '--spread',
        timing ? (1 + (beats[a.id] - a.t) / focusSpan).toFixed(2) : '1',
      );
    }
    let status = '',
      hint = '';
    const urgent = !g.special && !zero && g.immune <= 0 && g.threat <= g.rules.window && g.dCD <= 0.005;
    if (!g.finished && !this.modal && !g.special && !zero && g.intro <= 0) {
      if (g.outside) status = '离开红色外圈';
      else if (urgent) status = (touch ? '' : '空格  ·  ') + (g.primed ? '极闪！' : '闪身！');
      else if (g.threat < 0.89 && g.immune < 0.08)
        status = g.threatLabel + (g.dCD > 0.05 ? '  ·  快移开' : '  ·  等金光');
      if (!status && g.transition <= 0) {
        if (!g.primed && !g.guarded)
          hint = `再命中 ${g.pilot.damage.length - g.rhythm} 次普攻恢复极闪，仍可闪身`;
        else if (g.locks) hint = touch ? '极闪后再点普攻，击碎时锁' : '<b>空格</b> 极闪　  <b>J</b> 反击破锁';
        else if (g.total < 6 && g.basicHits < 4)
          hint = touch ? '长按普攻 · 金光亮起时闪身' : '按住 <b>J</b> 普攻　金光亮起时按 <b>空格</b>';
        else if (g.guarded)
          hint = touch ? '击破两名翼卫 · 点按切换锁定' : '先击破两名翼卫　<b>Q</b> 切换锁定';
        else if (g.ready)
          hint = (touch ? '点按' : '<b>L</b> ') + powers[g.pilot.ultimate].title + '　·　每局仅一次';
        else if (g.practice && g.spent) hint = '重置训练后可重新攒能';
        else if (!g.spent && g.total < 13)
          hint = g.pilot.damage.length + ' 段' + g.pilot.style + '　·　' + g.pilot.perk;
      }
    }
    $('swapTarget').hidden = !g.guarded || g.special || !!g.finished;
    this.skills.dash.classList.toggle('now', urgent);
    $('warning').classList.toggle('now', urgent);
    $('warning').style.setProperty('--arrival', clamp(1 - g.threat / 0.89).toFixed(3));
    this.hint(hint);
    this.warn(status);
  }
}
