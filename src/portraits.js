// Small vector crests for the pilot selector and the in-battle life bar.
const faces = {
  hare: {
    shell: '#e9f5ff',
    trim: '#ffa32c',
    glow: '#68f7ff',
    ear: `<path fill="#edfaff" d="M18 36Q9 20 12 3Q25 6 30 34Z"/><path fill="#274264" stroke="none" d="M19 30Q13 19 15 9L27 30Z"/><path stroke="#42deff" stroke-width="2.6" d="M18 16L22 26"/>`,
    eye: `<path stroke="#81ffff" stroke-width="5.5" stroke-linecap="round" d="m30 46 1 9"/><path stroke="#fff" stroke-width="2" d="m29 46 1 5"/>`,
  },
  bear: {
    shell: '#ff7d1b',
    trim: '#ffce5b',
    glow: '#ffdf59',
    ear: `<circle cx="19" cy="29" r="13.4" fill="#ffa32e"/><circle cx="19" cy="29" r="9.5" fill="#491b30"/><circle cx="19" cy="29" r="4.8" fill="#ff8d1c" stroke="#ffd969"/>`,
    eye: `<path d="M22 42 34 44" stroke="#ff981f" stroke-width="3.6" stroke-linecap="round"/><rect x="25" y="47" width="6" height="9" rx="3" fill="#ffe570" stroke="none"/>`,
    muzzle: `<ellipse cx="40" cy="57" rx="9.4" ry="6.1" fill="#ffc768"/><path d="M36 54Q40 52 44 54L40 58Z" fill="#221c31"/>`,
  },
  fox: {
    shell: '#a56af6',
    trim: '#ffd383',
    glow: '#ff76d6',
    ear: `<path fill="#aa86ff" d="M30 26 5 10 8 33 16 40Z"/><path fill="#502778" d="M10 17 25 28 12 33Z"/><path fill="#fc75df" stroke="none" d="M12 21 21 28 14 29Z"/>`,
    eye: `<path fill="#f4d9ff" stroke="none" d="M11 32 37 43 25 44Z"/><path fill="#ff81de" stroke="none" d="M20 46 35 50Q32 59 24 53Z"/><path fill="#fff3ff" stroke="none" d="m12 51-9-1 12 11 6-2Z"/>`,
  },
};
const mirror = (s) => `<g>${s}</g><g transform="translate(80 0) scale(-1 1)">${s}</g>`;
export function portrait(kind) {
  const f = faces[kind];
  return `<svg viewBox="0 0 80 80" aria-hidden="true" stroke="#0e1532" stroke-width="2.3" stroke-linejoin="round">
   ${mirror(f.ear)}
   <path fill="${f.shell}" d="M9 50Q4 23 40 22T71 50L56 67H24Z"/>
   <rect x="8" y="39" width="64" height="16" rx="6" fill="${f.trim}"/>
   <path fill="#0c1833" stroke="${f.trim}" d="M12 50Q10 30 40 30T68 50Q66 65 40 66T12 50Z"/>
   <path fill="#3c5d88" opacity=".54" stroke="none" d="M15 45Q22 27 57 35Q33 37 15 48Z"/>
   ${mirror(f.eye)}${f.muzzle || ''}
   <path fill="${f.glow}" d="M40 23 45 30 40 36 35 30Z"/>
   <path fill="${kind === 'fox' ? '#e13294' : '#fa5614'}" d="M18 64Q40 69 59 63L75 61 67 67 74 70 57 71Q42 79 24 72Z"/>
  </svg>`;
}
