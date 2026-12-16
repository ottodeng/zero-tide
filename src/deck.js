import { T, rng, pi, tau, sin, max } from './geom.js';
import { W, uniforms } from './render.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
// A circular bronze-and-titanium dial. The texture stores pigment; highlights come from live scene reflection.
function plateTexture(size) {
  const rnd = rng(777);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d', { alpha: false });
  g.scale(size / 4096, size / 4096);
  g.translate(2048, 2048);
  function rect(col, x, y, w, h) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  }
  function line(col, w, x, y, u, v) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(u, v);
    g.strokeStyle = col;
    g.lineWidth = w;
    g.stroke();
  }
  function arc(col, w, r, a = 0, b = tau) {
    g.beginPath();
    g.arc(0, 0, r, a, b);
    g.strokeStyle = col;
    g.lineWidth = w;
    g.stroke();
  }
  function bolt(x, y, r) {
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.fillStyle = '#0e1623';
    g.fill();
    g.beginPath();
    g.arc(x, y + 1, r * 0.68, 0, tau);
    g.fillStyle = '#688298';
    g.fill();
    line('#122435', 1.9, x - r * 0.6, y + 1, x + r * 0.6, y);
  }
  function around(n, f) {
    g.save();
    for (let i = 0; i < n; i++) {
      f(i, tau / n);
      g.rotate(tau / n);
    }
    g.restore();
  }
  const dark = '#111a2b',
    gray = '#556076',
    gold = '#bd8854',
    lt = '#eac080',
    edge = '#9bacc1',
    seam = '#1c2d42',
    jet = '#0a141f',
    blue = '#19dfe9';
  rect('#4f6077', -2048, -2048, 4096, 4096);
  const rings = [0, 258, 448, 676, 928, 1164, 1388, 1670, 1880, 2046];
  for (let k = 1; k < rings.length; k++) {
    let ra = rings[k - 1],
      rb = rings[k],
      rc = (ra + rb) / 2;
    let n = [0, 8, 12, 16, 24, 24, 32, 40, 48, 56][k];
    g.save();
    g.rotate(((0.5 * pi) / n) * (k % 2));
    around(n, (_, s) => {
      let t = Math.floor((rnd() - 0.5) * 19);
      let col = `rgb(${78 + t},${92 + t},${109 + t})`;
      arc(col, rb - ra, rc, -0.0007, s + 0.0007);
      arc('#172435', 4, rb - 2, 0, s);
      arc('#96a5b724', 2, rb - 6, 0, s);
      line(jet, 5, ra, 0, rb, 0);
      line('#b5bdc8', 1.65, ra, 3, rb, 3);
      line('#93adba42', 1.9, ra + 12, 10, rb - 13, 10);
      arc('#23334490', 2, rb - 11, 14 / rb, s - 14 / rb);
      for (let l = 0; l < 5; l++)
        rect('#cad8e112', ra + 9 + rnd() * (rb - ra - 47), 31 + rnd() * 64, 8 + rnd() * 20, 1 + rnd() * 4);
      if (k > 1) {
        g.save();
        g.rotate(s);
        for (let x of [ra + 24, rb - 24]) {
          bolt(x, -18, 4.4);
          bolt(x, 18, 4.4);
        }
        g.restore();
      }
      if (rnd() > 0.53 && k > 2) {
        g.save();
        g.rotate(s * 0.58);
        rect('#132435a3', rb - 41, -45, 13, 90);
        for (let n = 0; n < 10; n++) rect('#8095a3aa', rb - 38, -43 + n * 9, 7, 4);
        g.restore();
      }
      if (k > 2 && rnd() < 0.29) {
        g.save();
        g.rotate(s * 0.36);
        rect('#253748', ra + 14, -30, 34, 60);
        rect('#151e2b', ra + 16, -28, 28, 56);
        rect('#778694', ra + 19, -23, 23, 46);
        rect('#233346', ra + 23, -16, 15, 32);
        rect(gold, ra + 31, -16, 4, 32);
        g.restore();
      }
    });
    g.restore();
  }
  for (let [r, w] of [
    [166, 15],
    [258, 31],
    [445, 10],
    [930, 22],
    [1379, 11],
    [1670, 50],
    [1875, 28],
    [2010, 64],
  ]) {
    arc(jet, w + 9, r);
    arc(edge, 2.4, r + w / 2 + 5);
    arc(gold, 3, r - w / 2 - 5);
    arc('#987557', 4, r - w / 2 + 4);
    arc(gray, 3, r + w / 2 - 3);
    if (w > 22) {
      around(r > 500 ? 240 : 60, (i, s) => {
        arc(i % 5 ? gray : lt, w - 13, r, s * 0.18, s * 0.89);
      });
    }
  }
  arc(gold, 7, 892);
  arc(gold, 2, 906);
  arc(edge, 2.5, 954);
  around(120, (i, s) => {
    rect(i % 5 ? '#c8ae8377' : lt, 880 - (i % 5 ? 5 : 23), -2, i % 5 ? 10 : 30, 4);
  });
  around(12, (i, s) => {
    arc('#ffd99b', 3, 289, 0.02, s - 0.02);
    arc('#222938', 8, 325, 0.01, s - 0.01);
    arc(i % 3 ? gold : blue, 4, 325, 0.05, s - 0.05);
    if (i % 3 === 0) {
      for (let y of [-1, 1]) {
        line(gold, 5, 333, 0, 180, y * 46);
        line(lt, 2, 333, 0, 200, y * 34);
      }
    }
    for (let y of [-1, 1]) {
      line('#aa9779', 2, 854, 0, 960, y * 68);
      line('#c6a383', 3, 988, 0, 960, y * 68);
    }
    arc('#121e2a', 24, 1914, 0.055, s - 0.055);
    arc(i % 3 ? gold : blue, 9, 1914, 0.065, s - 0.065);
  });
  around(8, (i, s) => {
    if (i % 2 === 0) {
      rect('#20293b', 400, -30, 1490, 60);
      rect(jet, 410, -24, 1470, 48);
      rect('#977452', 414, -15, 1470, 30);
      rect(lt, 418, -8, 1460, 3);
      rect(jet, 420, -3, 1450, 11);
      for (let r = 436; r < 1880; r += 48) {
        rect('#172738', r, -22, 4, 44);
        if ((r - 436) % 144 === 0) rect(blue, r + 4, -1, 43, 4);
      }
      for (let i of [-1, 1]) {
        line('#121f31', 7, 449, 68 * i, 1858, 68 * i);
        line('#91a6b7', 1.6, 449, 73 * i, 1864, 73 * i);
        for (let r of [720, 1090, 1540, 1740]) rect('#ecc186', r, 96 * i - 5, 44, 10);
      }
    } else {
      for (let l of [1, -1]) {
        line(gold, 4, 197, 0, 17, l * 32);
        line(gold, 3, 197, 0, 10, l * 21);
        line('#b39972', 4, 1955, 0, 1708, l * 148);
        line('#b39972', 3, 1266, 0, 1150, l * 67);
      }
    }
  });
  arc(jet, 28, 66);
  arc(lt, 9, 66);
  arc(blue, 5, 49);
  around(48, (i, s) => {
    arc(jet, 31, 1964, 0.002, s - 0.002);
    arc(i % 4 ? gray : lt, 20, 1964, 0.004, s - 0.004);
    if (!(i % 4)) arc(blue, 6, 1964, 0.006, s - 0.006);
  });
  for (let i = 0; i < 18000; i++) {
    let a = rnd() * 4096 - 2048,
      b = rnd() * 4096 - 2048;
    line(
      rnd() < 0.38 ? '#05152227' : '#d6e3f429',
      rnd() * 1.36 + 0.4,
      a,
      b,
      a + 2 + rnd() * 34,
      b + rnd() * 5 - 2.5,
    );
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
function patina() {
  const sz = 512,
    r = rng(55);
  let data = new Uint8Array(sz * sz * 4);
  for (let k = 0; k < sz * sz; k++) {
    data[4 * k] = r() * 255;
    data[4 * k + 1] = r() * 255;
    data[4 * k + 2] = r() * 255;
    data[4 * k + 3] = 255;
  }
  let t = new T.DataTexture(data, sz, sz);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
const reflV = `uniform mat4 textureMatrix;varying vec4 uv0;varying vec2 vUv;varying vec3 wP;
void main(){uv0=textureMatrix*vec4(position,1.);vUv=uv;wP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const reflF =
  uniforms +
  `
varying vec4 uv0;varying vec2 vUv;varying vec3 wP;
uniform sampler2D tDiffuse,deck,noiseTex;
uniform vec3 pulse;
float fnoise(vec2 p){return texture2D(noiseTex,p/512.).x;}
void main(){
 vec2 p=wP.xz;vec2 uv=uv0.xy/uv0.w;
 vec3 dir=normalize(cameraPosition-wP);
 float ax=clamp(abs(dir.y),0.,1.);
 float cloudy=.48*fnoise(p*.98)+.31*fnoise(p*2.12)+.15*fnoise(p*4.51)+.06*fnoise(p*14.2);
 vec3 sp=texture2D(noiseTex,p*.143).rgb-.5;
 float rough=smoothstep(.28,.69,cloudy);
 float ring=length(p-pulse.xy);
 float ripple=sin(ring*8.-time*22.)*pulse.z;
 float amp=.0007+.0027*rough;
 vec2 warp=sp.rg*amp+vec2(fnoise(p*5.),fnoise(p*4.1))*.002+vec2(0.,.009*ripple);
 uv+=warp;
 vec2 v=vec2(.0015,.0018+rough*.0055);
 vec3 mirror=texture2D(tDiffuse,uv).rgb*.59+(texture2D(tDiffuse,uv+v).rgb+texture2D(tDiffuse,uv-v).rgb)*.205;
 vec3 pigment=texture2D(deck,vUv+warp*.016).rgb;
 float m=smoothstep(.003,.061,pigment.g);
 float f=pow(1.-ax,3.0);
 vec3 env=grade(vec3(.69,.85,1.11))*(1.-dark*.96);
 float ret=mix(.37,.17,rough)+f*.32;
 vec3 col=pigment*env*(.49+rough*.5+sp.r*.31)+mirror*(ret*(.43+.57*m))*(.92+.08*cloudy);
 col+=max(0.,pigment.g-pigment.r*1.95)*vec3(.12,1.1,1.42)*(1.-dark);
 col+=mix(vec3(.013,.015,.02),vec3(.118,.077,.034),pow(max(0.,dot(-dir.xz,SUN.xz)),9.))*m*(1.-dark);
 vec3 N=vec3(0.,1.,0.);col+=(localLight(litP-wP,litC,N,dir)+localLight(sparkP-wP,sparkC,N,dir))*.49;
 col+=vec3(.023,.68,.96)*(.5+.5*ripple)*pulse.z*max(0.,1.-ring*.064);
 gl_FragColor=vec4(mist(col,wP-cameraPosition),1.);
}`;
export function floorDisk(root, hi = true) {
  const shader = {
    name: 'Tidal brass',
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
    vertexShader: reflV,
    fragmentShader: reflF,
  };
  const disk = new Reflector(new T.CircleGeometry(22, 144), {
    textureWidth: 960,
    textureHeight: 540,
    clipBias: 0.00035,
    multisample: 0,
    shader,
  });
  Object.assign(disk.material.uniforms, W, {
    deck: { value: plateTexture(hi ? 4096 : 2048) },
    noiseTex: { value: patina() },
  });
  disk.rotation.x = -pi / 2;
  disk.renderOrder = 2;
  root.add(disk);
  return disk;
}
export function ocean(scene) {
  const sea = new T.Mesh(
    new T.PlaneGeometry(960, 960),
    new T.ShaderMaterial({
      uniforms: { ...W, noiseTex: { value: patina() } },
      side: T.DoubleSide,
      vertexShader: `varying vec3 wP;void main(){wP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        uniforms +
        `uniform sampler2D noiseTex;varying vec3 wP;
 void main(){vec2 p=wP.xz;vec3 d=normalize(wP-cameraPosition);float r=length(wP-cameraPosition);
 vec2 n=texture2D(noiseTex,p*vec2(.007,.022)+time*.003).xz-.5;
 n+=.66*(texture2D(noiseTex,p*.0025-time*.002).gr-.5);
 vec3 R=reflect(d,normalize(vec3(n.x*.32,1.,n.y*.27)));
 vec3 sk=textureLod(pano,skyuv(R),3.).rgb;
 vec3 c=vec3(.013,.12,.205)*(.77+n.x*.64)+sk*(.192+pow(1.-abs(d.y),4.)*.72);
 c+=vec3(2.8,1.6,.48)*pow(max(0.,dot(SUN,R)),340.);
 c=mix(c,mix(vec3(.22,.4,.64),vec3(1.,.64,.4),pow(max(0.,dot(SUN,d)),9.)),smoothstep(17.,270.,r));
 gl_FragColor=vec4(grade(c)*(1.-dark*.91),1.);}`,
    }),
  );
  sea.rotation.x = -pi / 2;
  sea.position.y = -14;
  scene.add(sea);
  return sea;
}
