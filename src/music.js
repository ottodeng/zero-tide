// Procedural instrumental score and synthesized effects only. No samples, vocals, or network requests.
const f = (n) => 440 * Math.pow(2, (n - 69) / 12);
const pad = [
  [38, 45, 50, 53, 57, 64, 69, 72],
  [34, 41, 50, 53, 57, 62, 65, 72],
  [29, 41, 48, 52, 57, 60, 65, 69],
  [36, 43, 48, 52, 55, 62, 67, 72],
  [38, 45, 48, 53, 57, 65, 69, 76],
  [31, 43, 50, 53, 58, 62, 65, 70],
  [34, 41, 48, 53, 57, 62, 65, 72],
  [36, 43, 50, 55, 60, 62, 67, 74],
];
export class AudioEngine {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.context = null;
    this.beat = 0;
    this.mode = 'home';
    this.paused = false;
    this.rnd = 11222;
    this.noteTime = 0;
    this.intensity = 0;
  }
  random() {
    this.rnd = (Math.imul(1664525, this.rnd) + 1013904223) >>> 0;
    return this.rnd / 4294967296;
  }
  start() {
    if (!this.enabled) return;
    try {
      if (!this.context) {
        this.init(new (window.AudioContext || window.webkitAudioContext)());
        this.timer = setInterval(() => this.tick(), 70);
      }
      let c = this.context;
      if (c.state === 'suspended') c.resume().catch(() => {});
      this.volume();
    } catch (e) {
      this.enabled = false;
    }
  }
  init(ctx) {
    let c = (this.context = ctx);
    const conn = (a, b) => {
      a.connect(b);
      return a;
    };
    const comp = conn(c.createDynamicsCompressor(), c.destination);
    comp.threshold.value = -12;
    comp.ratio.value = 5.2;
    comp.knee.value = 11;
    comp.attack.value = 0.005;
    comp.release.value = 0.211;
    this.master = conn(c.createGain(), comp);
    this.master.gain.value = this.enabled ? 0.72 : 0;
    const room = (this.room = conn(c.createConvolver(), this.master));
    let ir = c.createBuffer(2, Math.floor(1.92 * c.sampleRate), c.sampleRate);
    for (let j = 0; j < 2; j++) {
      let x = ir.getChannelData(j),
        a = 0;
      for (let i = 0; i < x.length; i++) {
        a = a * 0.43 + (this.random() - 0.5) * 0.71;
        x[i] = a * Math.pow(1 - i / x.length, 3.01);
      }
    }
    room.buffer = ir;
    this.buf = c.createBuffer(1, Math.floor(4 * c.sampleRate), c.sampleRate);
    let x = this.buf.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = 2 * this.random() - 1;
    this.dry = conn(c.createGain(), this.master);
    this.dry.gain.value = 0.91;
    this.dry.connect(room);
    this.sides = [-1, 1].map((side) => {
      if (!c.createStereoPanner) return this.dry;
      const pan = conn(c.createStereoPanner(), this.dry);
      pan.pan.value = side * 0.69;
      return pan;
    });
    const music = (this.music = conn(c.createGain(), this.master));
    music.gain.value = 0.69;
    this.echo = conn(c.createDelay(0.9), music);
    this.echo.delayTime.value = 0.344;
    let damp = conn(c.createGain(), this.echo);
    damp.gain.value = 0.216;
    this.echo.connect(damp);
    this.harp = conn(c.createGain(), music);
    this.harp.gain.value = 0.58;
    this.harp.connect(room);
    this.harp.connect(damp);
    this.noteTime = c.currentTime + 0.055;
    this.beat = 0;
  }
  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.start();
    this.volume();
    return this.enabled;
  }
  volume() {
    if (this.context)
      this.master.gain.setTargetAtTime(
        this.enabled && !this.paused ? 0.77 : 0,
        this.context.currentTime,
        0.067,
      );
  }
  setMode(m) {
    if (m === this.mode) return;
    this.mode = m;
    this.intensity = 0;
    this.beat = Math.ceil(this.beat / 16) * 16;
    if (this.context) this.noteTime = this.context.currentTime + 0.06;
  }
  pause(flag) {
    this.paused = flag;
    this.volume();
  }
  voice(hz, end, dur, volume, type = 'sine', delay = 0, attack = 0.005, bus = this.dry, cut = 0) {
    const c = this.context;
    if (!c || !this.enabled) return;
    const t = c.currentTime + delay,
      noise = type === 'noise';
    let src = noise ? c.createBufferSource() : c.createOscillator(),
      g = c.createGain(),
      b = null;
    if (noise) {
      src.buffer = this.buf;
      src.loop = true;
      b = c.createBiquadFilter();
      b.type = 'bandpass';
      b.Q.value = cut || 0.83;
      src.connect(b);
      b.connect(g);
    } else {
      src.type = type;
      if (cut) {
        b = c.createBiquadFilter();
        b.type = 'lowpass';
        b.frequency.value = cut;
        src.connect(b);
        b.connect(g);
      } else src.connect(g);
    }
    const v = (noise ? b : src).frequency;
    v.setValueAtTime(hz, t);
    if (hz !== end) v.exponentialRampToValueAtTime(Math.max(12, end), t + dur * 0.896);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(bus);
    src.start(t, noise ? this.random() * 2 : 0);
    src.stop(t + dur + 0.02);
  }
  pluck(note, delay = 0, vel = 0.1, len = 1.4) {
    const hz = f(note);
    this.voice(hz, hz * 0.9993, len, vel, 'sine', delay, 0.018, this.harp);
    this.voice(hz * 2.005, hz * 2, len * 0.5, vel * 0.24, 'triangle', delay, 0.003, this.harp);
  }
  tick() {
    if (this.paused || !this.enabled || !this.context) return;
    const now = this.context.currentTime;
    if (this.noteTime < now - 0.2) this.noteTime = now + 0.03;
    while (this.noteTime < now + 0.206) {
      this.note(this.beat, Math.max(0, this.noteTime - now));
      this.beat++;
      this.noteTime += this.mode === 'home' ? 0.185 : this.mode === 'boss' ? 0.1 : 0.161;
    }
  }
  note(beat, d) {
    const k = beat % 16,
      ch = pad[Math.floor(beat / 16) % 8],
      boss = this.mode === 'boss',
      relax = ['home', 'end'].includes(this.mode);
    const m = this.music;
    if (boss) {
      const intensity = this.intensity,
        root = f(ch[0]);
      if ([0, 3, 6, 8, 11, 14].includes(k)) {
        let hz = root * (k === 11 ? 2 : 1);
        this.voice(hz * 0.993, hz, 0.231, 0.121, 'sawtooth', d, 0.017, m, 336 + intensity * 62);
        this.voice(hz * 1.49, hz * 1.51, 0.216, 0.076, 'triangle', d, 0.017, m, 657);
        this.voice(hz * 0.5, hz * 0.496, 0.31, 0.109, 'sine', d, 0.011, m);
      }
      if (!(k % 4)) {
        this.voice(232, 36, 0.29, 0.421, 'sine', d, 0.002, m);
        this.voice(941, 117, 0.079, 0.146, 'noise', d, 0.002, m, 1.36);
        this.voice(53, 47, 0.39, 0.209, 'sine', d + 0.061, 0.017, m);
      }
      if (!k) {
        for (let i = 2; i < 5; i++) {
          let hz = f(ch[i]);
          this.voice(hz * 2.002, hz * 2.021, 1.38, 0.041, 'sawtooth', d, 0.081, this.harp, 1770);
        }
      }
      if (k % 4 === 2 || k === 15) {
        const step = beat % 32 < 16 ? [4, 6, 5, 3] : [6, 5, 3, 4],
          hz = f(ch[step[Math.floor(k / 4)]]);
        this.voice(hz, hz * 0.994, 0.238, 0.052, 'square', d, 0.024, this.harp, 1270);
        this.voice(hz * 1.014, hz * 1.007, 0.414, 0.039, 'sawtooth', d, 0.069, this.harp, 2370);
      }
      if (intensity && [5, 10, 15].includes(k)) {
        this.voice(8628, 2787, 0.138, 0.053, 'noise', d, 0.005, m, 0.92);
        if (intensity === 2) this.voice(465, 79, 0.131, 0.09, 'triangle', d, 0.005, m);
      }
    }
    if (k === 0) {
      for (let i = 1; i < 5; i++) {
        const hz = f(ch[i]);
        this.voice(
          hz,
          hz * 1.003,
          relax ? 4.5 : 2.8,
          0.062,
          'triangle',
          d + 0.012 * i,
          0.41,
          this.harp,
          1100,
        );
        this.voice(hz * 1.005, hz * 0.997, 3.23, 0.036, 'sine', d + 0.024 * i, 0.36, this.harp);
      }
    }
    if (k % 4 === 0 || (!relax && [3, 7, 10, 13].includes(k))) {
      let hz = f(ch[0] + (k === 7 ? 12 : 0));
      this.voice(hz, hz * 0.996, relax ? 1.78 : 0.49, relax ? 0.122 : 0.211, 'triangle', d, 0.014, m, 249);
    }
    if (!(beat % 2) || (!relax && beat % 7 === 0)) {
      let shape = [2, 3, 4, 6, 3, 5, 4, 7, 3, 4, 5, 6, 4, 2, 5, 4],
        idx = shape[(Math.floor(k / 2) + (beat % 32 < 16 ? 0 : 8)) % 16];
      this.pluck(ch[idx] + (relax ? 12 : 0), d, relax ? 0.082 : 0.113, relax ? 1.79 : 1.19);
    }
    if (!relax) {
      if ((!boss && [0, 6, 8, 11].includes(k)) || (boss && [6, 11].includes(k))) {
        this.voice(145, 32, 0.421, 0.41, 'sine', d, 0.003, m);
        this.voice(672, 104, 0.115, 0.092, 'noise', d, 0.005, m);
      }
      if (k === 4 || k === 12) {
        this.voice(185, 67, 0.291, 0.107, 'triangle', d, 0.003, m);
        this.voice(3010, 574, 0.244, 0.121, 'noise', d, 0.012, m);
        this.voice(4210, 1307, 0.31, 0.044, 'noise', d + 0.025, 0.002, this.harp);
      }
      if (k % 2 === 0 || boss)
        this.voice(
          9033,
          5640,
          k % 4 === 2 ? 0.145 : 0.067,
          k % 2 === 0 ? 0.054 : 0.021,
          'noise',
          d,
          0.003,
          m,
          1.41,
        );
      if (boss && k % 2 === 0) {
        let hz = f(ch[k % 8 === 0 ? 4 : 3]);
        this.voice(hz, hz * 1.016, 0.33, 0.047, 'sawtooth', d, 0.053, this.harp, 880);
      }
    }
  }
  fx(kind, v = 0) {
    if (!this.context || !this.enabled || this.paused) return;
    const a = (...p) => this.voice(...p),
      p = (...args) => this.pluck(...args);
    const duck = (floor, time) => {
      const t = this.context.currentTime,
        bus = this.music.gain;
      bus.cancelScheduledValues(t);
      bus.setTargetAtTime(floor, t, 0.049);
      bus.setTargetAtTime(0.69, t + time, 0.142);
    };
    const side = this.sides[v % 2];
    switch (kind) {
      case 'phase':
        this.intensity = v;
        a(167, 31, 1.31, 0.43, 'triangle');
        a(4127, 271, 0.817, 0.33, 'noise', 0.03, 0.168);
        [34, 46, 53, 64, 69, 77].forEach((n, i) => p(n, 0.076 * i, 0.186, 1.267));
        break;
      case 'rain':
        a(1260, 97, 0.3, 0.16, 'noise', 0, 0.048, this.sides[v % 4 === 0 ? 0 : 1]);
        a(667, 136, 0.172, 0.083, 'triangle');
        a(147, 51, 0.342, 0.208, 'sine');
        break;
      case 'tick':
        a(1723 + 65 * v, 577, 0.072, 0.08, 'noise', 0, 0.003, side);
        a(147, 52, 0.109, 0.133, 'sine', 0, 0.002, side);
        p([81, 86, 88, 93, 88, 86][v % 6], 0.007, 0.048, 0.269);
        break;
      case 'reverse':
        duck(0.344, 0.71);
        a(99, 997, 0.631, 0.17, 'noise', 0, 0.188);
        a(144, 62, 0.541, 0.288, 'sine');
        for (let i = 0; i < 8; i++) {
          a(1220 + 73 * i, 159, 0.337, 0.149, 'noise', i * 0.056, 0.026, this.sides[i % 2], 1.584);
          p([57, 62, 65, 69, 74, 77, 81, 86][i], 0.049 * i, 0.084, 0.591);
        }
        break;
      case 'rift':
        duck(0.461, 1.144);
        a(1017, 181, 0.367, 0.23, 'noise');
        a(311, 69, 0.304, 0.29, 'sine');
        a(66, 477, 1.17, 0.127, 'sawtooth', 0.075, 0.268, this.dry, 688);
        break;
      case 'cut':
        a(2700 + 65 * v, 421, 0.214, 0.231, 'noise', 0, 0.009, side, 1.144);
        a(293, 69, 0.148, 0.173, 'triangle', 0.011, 0.002, side);
        a(172 + 19 * v, 48, 0.238, 0.147, 'sine');
        if (v % 2 === 0) p(69 + [0, 5, 7, 12, 17, 19][v / 2], 0.013, 0.064, 0.3);
        break;
      case 'snap':
        a(4772, 1499, 0.112, 0.29, 'noise');
        a(984, 669, 0.371, 0.134, 'triangle');
        a(93, 52, 0.67, 0.227, 'sine');
        break;
      case 'shatter':
        a(2917, 241, 0.59, 0.287, 'noise');
        a(958, 63, 0.392, 0.181, 'sawtooth', 0.007, 0.003, this.dry, 1380);
        a(183, 41, 0.59, 0.392, 'sine');
        [85, 93, 100, 91].forEach((n, i) => p(n, 0.028 * i, 0.07, 0.677));
        break;
      case 'sun':
        a(58, 115, 1.374, 0.297, 'sine', 0, 0.21);
        a(190, 1636, 1.57, 0.248, 'noise', 0.023, 0.661);
        for (let i = 0; i < 4; i++) {
          const hz = 73 * [1, 1.512, 2.003, 2.994][i];
          a(hz, hz * 1.012, 1.319, 0.109, 'sawtooth', 0.09 * i, 0.269, this.dry, 566);
        }
        break;
      case 'focus':
        duck(0.156, 0.327);
        a(6214, 122, 0.472, 0.178, 'noise', 0, 0.009);
        p(95, 0, 0.143, 0.718);
        a(71, 49, 0.261, 0.194, 'sine');
        break;
      case 'accent':
        p(86, 0, 0.141, 0.49);
        p(93, 0.028, 0.122, 0.48);
        p(98, 0.052, 0.083, 0.91);
        a(227, 1771, 0.19, 0.235, 'noise', 0, 0.03);
        break;
      case 'fall':
        a(761, 63, 0.664, 0.194, 'sawtooth', 0, 0.131, this.dry, 634);
        a(4601, 477, 0.746, 0.251, 'noise', 0.047, 0.221);
        break;
      case 'impact':
        duck(0.261, 0.493);
        a(271, 24, 1.276, 0.548, 'sine');
        a(1010, 39, 0.94, 0.497, 'noise');
        a(3127, 716, 0.51, 0.28, 'noise');
        a(64, 38, 1.617, 0.296, 'triangle', 0.021, 0.046);
        a(140, 49, 0.487, 0.194, 'sawtooth', 0.087, 0.002, this.dry, 596);
        for (let i = 0; i < 5; i++)
          a(1288 - i * 112, 191, 0.343, 0.164, 'noise', 0.094 + i * 0.061, 0.017, this.sides[i % 2]);
        break;
      case 'swing':
        a(203, 63, 0.228, 0.17, 'triangle');
        a(1528, 197, 0.243, 0.157, 'noise', 0, 0.063, side);
        break;
      case 'thump':
        a(133, 34, 0.397, 0.422, 'sine');
        a(1881, 52, 0.259, 0.326, 'noise');
        a(297, 83, 0.166, 0.187, 'triangle', 0.012, 0.004, side);
        if (v === 2) a(141, 43, 0.33, 0.41, 'sine', 0.09);
        break;
      case 'flick':
        a(1133 + v * 108, 5402, 0.097, 0.137, 'noise', 0, 0.031, side);
        break;
      case 'spark':
        a(271, 61, 0.146, 0.246, 'triangle');
        a(4302, 674, 0.157, 0.147, 'noise', 0, 0.002, side);
        p([79, 83, 86, 90, 95][v], 0.008, 0.069, 0.223);
        break;
      case 'start':
        [57, 62, 69, 74, 76, 81].forEach((n, i) => p(n, 0.063 * i, 0.168, 1.47));
        a(162, 1611, 0.85, 0.093, 'noise', 0, 0.28);
        break;
      case 'tap':
        p(76, 0, 0.079, 0.255);
        p(83, 0.048, 0.044, 0.331);
        break;
      case 'lock':
        p(78, 0.03, 0.095, 0.173);
        p(85, 0.086, 0.075, 0.123);
        break;
      case 'warn':
        a(267, 383, 0.23, 0.046, 'square', 0, 0.023, this.dry, 988);
        a(371, 592, 0.238, 0.063, 'triangle', 0.17, 0.071);
        break;
      case 'dash':
        a(7600, 263, 0.52, 0.17, 'noise', 0, 0.034);
        a(533, 93, 0.33, 0.123, 'sine', 0, 0.01);
        a(90, 294, 0.46, 0.09, 'triangle', 0, 0.034);
        break;
      case 'slice':
        a(501 + v * 123, 4118, 0.196, 0.166, 'noise', 0, 0.078);
        a(283, 81, 0.187, 0.161, 'triangle', 0.063, 0.028);
        a(1662 - v * 37, 544, 0.19, 0.042, 'sine', 0.024);
        break;
      case 'strike':
        a(188, 36, 0.33, 0.34, 'sine');
        a(5122, 243, 0.22, 0.236, 'noise');
        a(822, 166, 0.138, 0.132, 'sawtooth', 0.016, 0.002, this.dry, 1175);
        p(78 + (v % 5), 0, 0.079, 0.32);
        break;
      case 'hurt':
        a(180, 29, 0.428, 0.29, 'sawtooth', 0, 0.001, this.dry, 665);
        a(3802, 137, 0.411, 0.25, 'noise');
        a(112, 38, 0.467, 0.251, 'triangle');
        break;
      case 'perfect':
        duck(0.051, 1.072);
        a(138, 37, 0.754, 0.422, 'sine');
        a(531, 86, 0.61, 0.196, 'triangle');
        for (let i = 0; i < 4; i++) {
          a(4941, 1679, 0.061, 0.151, 'noise', 0.189 + 0.198 * i, 0.002, this.sides[i % 2], 2.13);
          a(1233, 813, 0.099, 0.086, 'sine', 0.189 + 0.198 * i, 0.003, this.sides[i % 2]);
        }
        [74, 81, 88].forEach((n, i) => p(n, i * 0.054, 0.16, 1.07));
        a(4214, 210, 0.766, 0.159, 'noise', 0, 0.021);
        break;
      case 'crash':
        a(231, 24, 0.823, 0.54, 'sine');
        a(1007, 61, 1.02, 0.383, 'noise');
        a(3362, 723, 0.397, 0.262, 'noise');
        a(81, 47, 1.43, 0.246, 'triangle', 0.02, 0.03);
        break;
      case 'break':
        a(660, 45, 0.709, 0.299, 'triangle');
        a(1521, 172, 1.23, 0.201, 'noise', 0.005);
        [83, 78, 74].forEach((n, i) => p(n, 0.036 * i, 0.1, 0.67));
        break;
      case 'ring':
        p([74, 76, 77, 81, 84, 86, 88, 89, 93][v % 9], 0, 0.229, 1.03);
        p(69 + v, 0.061, 0.109, 0.827);
        a(1222, 8771, 0.47, 0.09, 'noise', 0, 0.01);
        break;
      case 'lift':
        a(171, 2383, 1.22, 0.19, 'noise', 0.01, 0.289);
        a(77, 438, 1.38, 0.196, 'sine', 0, 0.31);
        break;
      case 'summon': {
        const c = this.context;
        this.music.gain.setTargetAtTime(0.226, c.currentTime, 0.092);
        this.music.gain.setTargetAtTime(0.69, c.currentTime + 1.642, 0.22);
        a(733, 66, 0.94, 0.217, 'noise', 0, 0.012);
        a(82, 41, 2.87, 0.286, 'sine', 0.04, 0.13);
        p(74, 0.22, 0.154, 2.22);
        p(81, 0.37, 0.131, 2.37);
        p(86, 0.506, 0.18, 2.639);
        a(117, 1199, 1.61, 0.212, 'noise', 0.537, 0.62);
        a(311, 934, 1.21, 0.076, 'sine', 0.511, 0.45);
        for (let i of [1, 1.005, 2, 3]) {
          a(146 * i, 378 * i, 1.49, 0.17 / i, 'sine', 0.76, 0.665);
          a(314 * i, 127 * i, 1.51, 0.182 / i, 'sine', 0.98, 0.261);
        }
        a(1888, 166, 0.817, 0.211, 'noise', 1.428, 0.327);
        break;
      }
      case 'win':
      case 'fail':
        (kind === 'win' ? [50, 57, 62, 65, 69, 74, 77, 81, 86] : [62, 58, 53, 50]).forEach((n, i) =>
          p(n, 0.118 * i, 0.168, 2.04),
        );
        break;
    }
  }
}
