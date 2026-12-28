import type { MemberId } from './model';

const designs = {
  ethan: {
    skin: '#edb893', shade: '#b97863', hair: '#49332f', shine: '#916442', eyes: '#805033',
    face: 'M33 34 Q38 23 55 23 Q74 25 79 43 L77 62 Q74 77 58 83 Q51 84 42 78 Q33 71 31 55Z',
    back: 'M26 48 Q23 27 39 19 Q56 9 74 20 Q90 30 84 56 L75 59 L32 62Z',
    fringe: 'M26 48 Q21 36 32 22 L26 24 Q37 13 50 17 L47 12 Q66 12 75 23 L76 18 Q90 27 88 44 L92 46 L82 54 L77 61 L76 45 L68 49 L61 34 Q56 46 48 51 L46 43 L37 57 L33 52 L29 60Z',
    highlight: 'M32 37 Q40 22 57 21 Q50 24 45 31 M64 23 Q79 27 82 39 L74 32 M56 28 L52 39',
    eye: 'M35 55 Q42 50 49 55 Q43 62 36 58Z M58 54 Q66 48 73 53 Q69 60 59 58Z',
    brow: 'M35 50Q42 46 48 50 M58 48Q65 44 73 49', irisY: 55, nose: 'M54 57l-3 8 4 1', mouth: 'M47 73q8 4 14-3',
    clothes: '<path d="M13 124l3-24 24-12q14 10 28-1l24 13 6 24" fill="#7499bf" stroke="#273040" stroke-width="2"/><path d="M16 104l17-3 4 23H12m80-22-15-2-3 24h24M39 89q14 15 31-1" fill="#476383" stroke="#334d69" stroke-width="2"/><path d="m52 106-6 9 8-3 4 8 3-13 7-4-11 1z" fill="#e8d294"/><path d="m45 119 19-5" stroke="#dae7f0" stroke-width="2"/>',
  },
  mason: {
    skin: '#e8b498', shade: '#b47768', hair: '#25212a', shine: '#62505a', eyes: '#674031',
    face: 'M29 41Q38 25 60 25Q78 27 79 44L77 60Q73 79 57 86Q48 83 38 74L31 63Z',
    back: 'M20 47 26 29 21 30 36 16 34 11 49 16 58 8 65 15 78 10 76 18 89 19 86 27 96 34 88 39 88 56 75 63 31 65Z',
    fringe: 'M20 48 27 42 20 42 29 31 24 32 35 21 48 18 62 16 78 19 90 32 87 35 92 43 82 45 80 61 73 51 72 44 66 50 65 40 57 53 54 45 47 58 44 49 36 60 32 55 27 63 28 50Z',
    highlight: 'M29 39 39 30 49 26 45 34 55 29 61 21 M65 25 76 27 85 35 M54 36 49 44',
    eye: 'M34 57Q42 51 50 56Q45 62 36 60Z M58 55Q66 49 75 54Q70 60 60 59Z',
    brow: 'M35 53 47 51M59 51l14-3', irisY: 56, nose: 'M54 56l-3 12 5 1', mouth: 'M48 76q7-3 14-2 M53 78h5',
    clothes: '<path d="M10 124l6-23 24-11 15 5 15-6 26 15 4 20" fill="#788377" stroke="#273040" stroke-width="2"/><path d="M16 103l17 5 2 16H10m86-18-21 1-4 17h29" fill="#566456"/><path d="M39 90q13 21 32-1m-34 4q15 20 36-1" fill="none" stroke="#b0b6a2" stroke-width="2"/><path d="M25 124 68 91" stroke="#36343d" stroke-width="6"/><path d="M25 124 68 91" stroke="#aa856d" stroke-width="1.5"/>',
  },
  dylan: {
    skin: '#dca07a', shade: '#a76555', hair: '#2e2327', shine: '#674846', eyes: '#633e31',
    face: 'M28 42Q37 24 57 24 78 25 80 48L77 65Q69 82 57 84 40 80 31 65Z',
    back: 'M26 54Q14 45 23 35 16 22 29 16 30 5 45 10 52 1 63 8 76 2 81 15 95 14 94 29 104 37 92 47 91 57 79 59Z',
    fringe: 'M22 43Q17 34 27 30 23 19 34 18 35 9 45 14 52 5 63 12 72 7 78 18 94 16 92 32 99 39 88 48 83 59 76 48Q68 46 67 35 63 31 57 40 49 42 45 35 39 29 38 42 37 54 28 54Z',
    highlight: 'M28 36q-3-8 9-9-5-9 7-7m3 8q4-10 13-7m4-4q9-3 12 7 11-5 10 7m-6 7q8 4 2 10',
    eye: 'M34 54Q41 48 49 53Q47 60 36 58Z M59 53Q68 47 76 53Q72 59 60 57Z',
    brow: 'M34 50 48 48M60 48l15 1', irisY: 54, nose: 'M54 56l-3 10 6 1', mouth: 'M48 72q6-4 13-1 M43 75q12 6 23-1',
    clothes: '<path d="M9 124l3-23 28-13q13 12 29-1l26 12 6 25" fill="#cc3b52" stroke="#372738" stroke-width="2"/><path d="M13 102l18 8 1 14H9m86-23-18 7-5 16h29" fill="#8d2845"/><path d="M39 90q14 16 33-1" fill="none" stroke="#f08382" stroke-width="3"/><path d="m44 110-1-9 9 4 10-1 8-5 1 11q0 10-14 10t-13-10z" fill="#fff1dc" stroke="#422838" stroke-width="1.5"/><path d="M48 112h2m12 0h2m-9 3h3" stroke="#422838" stroke-width="2" stroke-linecap="round"/>',
  },
  cameron: {
    skin: '#f4c9ab', shade: '#c18975', hair: '#835635', shine: '#e5ae69', eyes: '#3e8098',
    face: 'M32 38Q40 23 55 23 72 24 78 41L76 64Q72 82 56 88 41 85 35 75L29 59Z',
    back: 'M25 26Q33 12 52 15 72 7 82 27 93 39 85 53 92 63 83 69 92 80 80 83 86 94 72 99L62 85 37 87 28 99Q14 92 23 83 11 77 22 66 12 57 24 48 17 38 25 26Z',
    fringe: 'M24 39Q21 26 34 23 39 11 52 17 56 10 68 17 83 16 84 31 94 39 84 50L76 53Q79 41 72 38L65 29Q66 42 55 45 59 34 53 30 47 42 39 38L33 52 25 55Z',
    highlight: 'M26 34q2-8 11-7 1-7 11-6m-9 12q10 0 13-9m9-3q12-1 14 10m2 4q9 6 4 13 M22 68q-7 9 3 11-4 8 2 10m56-30q8 7 0 11 6 12-5 14',
    eye: 'M34 54Q42 49 49 54Q46 61 36 58Z M59 54Q67 48 75 53Q71 60 60 58Z',
    brow: 'M34 48q7-4 15 0m11-1q8-4 14 0', irisY: 54, nose: 'M55 55l-3 13 5 1', mouth: 'M49 77q7 1 13-2',
    clothes: '<path d="M9 124l5-21 21-12 3-11 15 13 18-14 4 12 20 14 5 19" fill="#b94c4d" stroke="#372738" stroke-width="2"/><path d="m34 92 19 2-11 15-13-10m47-7-23 2 13 16 14-10M15 105l15 5 1 14H9" fill="#813b45"/><path d="m46 103 1 17m15-17-1 15" stroke="#f2c1aa" stroke-width="2"/><path d="m77 124 10-20m-16 20 4-20" stroke="#dec08a" stroke-width="3" stroke-linecap="round"/>',
  },
} as const;

export function characterSvg(id: MemberId, headOnly = false, glasses = true): string {
  const d = designs[id];
  const outline = '#352836';
  return `<svg xmlns="http://www.w3.org/2000/svg" ${headOnly ? 'width="96" height="108"' : ''} viewBox="${headOnly ? '12 3 87 97' : '0 0 108 124'}">
  ${!headOnly ? `<path d="M45 72h20v23q-10 11-21 1z" fill="${d.shade}" stroke="${outline}" stroke-width="2"/>${d.clothes}` : ''}
  <path d="${d.back}" fill="${d.hair}" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M31 50q-11-5-9 5t12 9m44-14q11-6 9 4t-10 10" fill="${d.skin}" stroke="${outline}" stroke-width="1.8"/>
  <path d="${d.face}" fill="${d.skin}" stroke="${outline}" stroke-width="2.1"/>
  <path d="M31 48q11-15 26-14t21 11l-4 10-8-10-11 5-12-5-9 13 1 7q6 12 22 18-20-3-26-19z" fill="${d.shade}" opacity=".66"/>
  <path d="M38 64l7 2m22-2 5-2" stroke="#d08079" stroke-width="2" opacity=".67"/>
  <path d="${d.eye}" fill="#fff1df" stroke="${outline}" stroke-width="1.6" stroke-linejoin="round"/>
  <g fill="${d.eyes}"><ellipse cx="43" cy="${d.irisY}" rx="3.8" ry="4.2"/><ellipse cx="66" cy="${d.irisY - 1}" rx="3.8" ry="4.2"/></g>
  <g fill="${outline}"><ellipse cx="43" cy="${d.irisY}" rx="1.6" ry="2.7"/><ellipse cx="66" cy="${d.irisY - 1}" rx="1.6" ry="2.7"/></g>
  <g fill="#fff7e8"><circle cx="42" cy="${d.irisY - 1.5}" r="1.2"/><circle cx="65" cy="${d.irisY - 2.5}" r="1.2"/></g>
  <path d="${d.nose} ${d.mouth}" fill="none" stroke="${d.shade}" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${d.brow}" fill="none" stroke="${d.hair}" stroke-width="2.4" stroke-linecap="round"/>
  <path d="${d.fringe}" fill="${d.hair}" stroke="${outline}" stroke-width="2" stroke-linejoin="round"/>
  <path d="${d.highlight}" fill="none" stroke="${d.shine}" stroke-width="${id === 'cameron' ? 2.8 : 2.1}" stroke-linecap="round" stroke-linejoin="round"/>
  ${id === 'cameron' && glasses ? '<g fill="#b9e6e7" fill-opacity=".13" stroke="#403140" stroke-width="2.2"><ellipse cx="41" cy="55" rx="10" ry="9"/><ellipse cx="67" cy="54" rx="10" ry="9"/><path d="M51 54q3-3 6-1M31 53l-7-2m53 1 7-2" fill="none"/></g><path d="m34 54 5-4m22 4 5-5" stroke="#fff8ed" stroke-opacity=".7" stroke-width="1.2"/>' : ''}
  </svg>`;
}
