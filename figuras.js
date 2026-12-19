// Bonequinhos: cada figura tem duas poses (a, b) e o desenho interpola entre elas.
// Ângulos em graus: 0 = direita, 90 = baixo, 180 = esquerda, 270 ou -90 = cima.
// Membro como [x, y] = alvo (resolvido por cinemática inversa); como {u, f} = ângulos dos dois segmentos.
const TRONCO = 42, COXA = 30, CANELA = 30, BRACO = 19, ANTE = 19, CHAO = 146;
const PE = { h: [90, 87], t: -90, p: [90, 146] };
const PARADO = { u: 88, f: 84 };
const linha = (...p) => ({ l: p });
const banco = (x, y, w) => ({ l: [[x, y], [x + w, y]], g: 1 });
const pernas = (x, y) => linha([x, y], [x, CHAO]);
const FR = { h: [100, 87], t: -90, p: [114, 146], b: { u: 80, f: 85 } }; // de frente
const SENT_FR = { h: [100, 88], t: -90, p: { u: 62, f: 92 } };

const FIG = {
  pelvica: { obj: [banco(38, 108, 26), pernas(42, 108), pernas(60, 108)], at: 'quadril',
    a: { h: [98, 128], t: 209, p: [134, 146], b: { u: 60, f: 20 } }, b: { h: [104, 104], t: 180, p: [134, 146], b: { u: 60, f: 20 } } },
  legpress: { obj: [banco(48, 122, 34), linha([50, 120], [32, 74])], at: 'plataforma',
    a: { h: [70, 115], t: -114, p: [104, 92], fa: -80, b: { u: 70, f: 60 } }, b: { h: [70, 115], t: -114, p: [125, 92], fa: -80, b: { u: 70, f: 60 } } },
  recuo: { at: 'halter', a: { h: [104, 88], t: -88, p: [106, 146], q: [100, 146], b: PARADO }, b: { h: [90, 110], t: -76, p: [106, 146], q: [56, 142], qa: 60, b: PARADO } },
  coice: { at: 'tornozelo', a: { h: [84, 113], t: -8, p: { u: 90, f: 180 }, q: { u: 90, f: 180 }, fa: 180, qa: 180, b: [126, 144] }, b: { h: [84, 113], t: -8, p: { u: 176, f: 268 }, q: { u: 90, f: 180 }, fa: 190, qa: 180, b: [126, 144] } },
  abdutora: { frente: 1, obj: [banco(80, 97, 40), pernas(100, 97)], at: 'fora', a: { ...SENT_FR, p: { u: 78, f: 92 }, b: { u: 70, f: 80 } }, b: { ...SENT_FR, p: { u: 24, f: 88 }, b: { u: 70, f: 80 } } },
  adutora: { frente: 1, obj: [banco(80, 97, 40), pernas(100, 97)], at: 'dentro', a: { ...SENT_FR, p: { u: 24, f: 88 }, b: { u: 70, f: 80 } }, b: { ...SENT_FR, p: { u: 78, f: 92 }, b: { u: 70, f: 80 } } },
  puxada: { obj: [banco(74, 119, 34), pernas(90, 119), linha([112, 6], [112, 10])], cabo: [112, 8], at: 'barra', a: { h: [90, 112], t: -96, p: [122, 146], b: [104, 35] }, b: { h: [90, 112], t: -102, p: [122, 146], b: [102, 70] } },
  serrote: { obj: [banco(78, 122, 76), pernas(84, 122), pernas(148, 122)], at: 'halter', a: { h: [84, 88], t: -12, p: [72, 146], q: { u: 80, f: 176 }, qa: 180, b: { u: 92, f: 90 }, d: [136, 116] }, b: { h: [84, 88], t: -12, p: [72, 146], q: { u: 80, f: 176 }, qa: 180, b: { u: 176, f: 92 }, d: [136, 116] } },
  remadacabo: { obj: [banco(60, 119, 36), pernas(64, 119), pernas(92, 119), linha([182, 30], [182, CHAO])], cabo: [182, 88], at: 'pega', a: { h: [78, 112], t: -84, p: [130, 140], fa: -50, b: [118, 82] }, b: { h: [78, 112], t: -92, p: [130, 140], fa: -50, b: [94, 92] } },
  pulldown: { obj: [linha([182, 8], [182, CHAO])], cabo: [182, 12], at: 'pega', a: { h: [80, 88], t: -66, p: [86, 146], b: { u: -22, f: -20 } }, b: { h: [80, 88], t: -66, p: [86, 146], b: { u: 88, f: 84 } } },
  facepull: { obj: [linha([182, 8], [182, CHAO])], cabo: [182, 34], at: 'pega', dobra: 1, a: { h: [80, 87], t: -92, p: [82, 146], b: [115, 40] }, b: { h: [80, 87], t: -94, p: [82, 146], b: [92, 32] } },
  rosca: { at: 'barra', a: { ...PE, b: { u: 90, f: 76 } }, b: { ...PE, b: { u: 84, f: -58 } } },
  martelo: { at: 'halter', a: { ...PE, b: { u: 90, f: 76 } }, b: { ...PE, b: { u: 84, f: -58 } } },
  stiff: { at: 'anilha', a: { h: [92, 88], t: -89, p: [92, 146], b: { u: 82, f: 84 } }, b: { h: [74, 92], t: -12, p: [92, 146], b: { u: 96, f: 96 } } },
  flexora: { obj: [banco(58, 112, 42), linha([60, 110], [50, 62]), pernas(78, 112)], at: 'rolo', a: { h: [70, 104], t: -100, p: { u: 0, f: 14 }, fa: -50, b: { u: 60, f: 10 } }, b: { h: [70, 104], t: -100, p: { u: 0, f: 112 }, fa: 20, b: { u: 60, f: 10 } } },
  extensora: { obj: [banco(58, 112, 42), linha([60, 110], [50, 62]), pernas(78, 112)], at: 'rolo', a: { h: [70, 104], t: -100, p: { u: 0, f: 90 }, b: { u: 60, f: 70 } }, b: { h: [70, 104], t: -100, p: { u: 0, f: 6 }, fa: -70, b: { u: 60, f: 70 } } },
  sumo: { frente: 1, at: 'kettlebell', a: { h: [100, 91], t: -90, p: [130, 146], b: [103, 84] }, b: { h: [100, 116], t: -90, p: [130, 146], b: [103, 110] } },
  pullthrough: { obj: [linha([18, 60], [18, CHAO])], cabo: [18, 134], at: 'pega', a: { h: [108, 88], t: -89, p: [106, 146], b: [102, 82] }, b: { h: [90, 93], t: -18, p: [106, 146], b: [98, 106] } },
  panturrilha: { obj: [{ r: [92, 134, 46, 12] }, linha([136, 30], [136, 134])], a: { h: [91, 80], t: -90, p: [91, 137], fa: -28, b: [132, 66] }, b: { h: [92, 64], t: -90, p: [92, 122], fa: 48, b: [132, 62] } },
  desenvolvimento: { frente: 1, obj: [banco(80, 97, 40), pernas(100, 97)], at: 'halter', a: { ...SENT_FR, b: { u: 28, f: -88 } }, b: { ...SENT_FR, b: { u: -66, f: -96 } } },
  lateral: { frente: 1, at: 'halter', a: { ...FR }, b: { ...FR, b: { u: 2, f: 8 } } },
  inverso: { frente: 1, tr: 24, obj: [linha([100, 70], [100, 146]), linha([84, 146], [116, 146])], at: 'halter', a: { h: [100, 98], t: -90, p: [118, 146], b: { u: 88, f: 92 } }, b: { h: [100, 98], t: -90, p: [118, 146], b: { u: 6, f: -2 } } },
  tricepscorda: { obj: [linha([112, 8], [150, 8], [150, CHAO])], cabo: [114, 9], at: 'pega', a: { h: [84, 87], t: -82, p: [86, 146], b: { u: 92, f: -32 } }, b: { h: [84, 87], t: -82, p: [86, 146], b: { u: 92, f: 80 } } },
  frances: { at: 'halter', a: { ...PE, b: { u: 276, f: 140 } }, b: { ...PE, b: { u: 274, f: 268 } } },
  agachasmith: { obj: [banco(36, 124, 36), pernas(40, 124), pernas(68, 124)], at: 'ombros', a: { h: [92, 88], t: -88, p: [98, 146], b: [98, 58] }, b: { h: [68, 115], t: -62, p: [98, 146], b: [100, 88] } },
  agachalivre: { a: { h: [92, 88], t: -89, p: [94, 146], b: { u: 60, f: 40 } }, b: { h: [68, 114], t: -58, p: [94, 146], b: { u: 4, f: -4 } } },
  stepup: { obj: [{ r: [98, 128, 46, 18] }], a: { h: [86, 90], t: -72, p: [112, 128], q: [78, 146], b: PARADO }, b: { h: [112, 70], t: -88, p: [112, 128], q: [106, 126], b: PARADO } },
  ponte: { a: { h: [98, 138], t: 180, p: [128, 146], b: { u: 20, f: 6 } }, b: { h: [94, 118], t: 151, p: [128, 146], b: { u: 14, f: 4 } } },
  prancha: { a: { h: [90, 133], t: -9, p: { u: 171, f: 171 }, fa: 80, b: { u: 90, f: 0 } }, b: { h: [90, 131.5], t: -11, p: { u: 169, f: 169 }, fa: 80, b: { u: 90, f: 0 } } },
  bicicleta: { a: { h: [104, 138], t: 206, p: { u: -112, f: 10 }, q: { u: -14, f: -10 }, b: { u: -70, f: 170 } }, b: { h: [104, 138], t: 206, p: { u: -14, f: -10 }, q: { u: -112, f: 10 }, b: { u: -70, f: 170 } } },
  crunchcabo: { obj: [linha([140, 6], [150, 6])], cabo: [140, 8], at: 'pega', a: { h: [84, 113], t: -78, p: { u: 90, f: 180 }, fa: 180, b: [106, 56] }, b: { h: [80, 114], t: -18, p: { u: 84, f: 180 }, fa: 180, b: [134, 104] } },
  pranchalateral: { a: { h: [92, 141], t: -22, p: { u: 178, f: 178 }, fa: -80, b: { u: 90, f: 10 }, d: { u: -60, f: -60 } }, b: { h: [90, 132], t: -10, p: { u: 170, f: 170 }, fa: -80, b: { u: 90, f: 10 }, d: { u: -90, f: -90 } } },
  elevapernas: { a: { h: [100, 139], t: 180, p: { u: -10, f: -8 }, fa: -70, b: { u: 12, f: 8 } }, b: { h: [100, 139], t: 180, p: { u: -84, f: -86 }, fa: -130, b: { u: 12, f: 8 } } },
  deadbug: { a: { h: [98, 139], t: 180, p: { u: -90, f: 0 }, q: { u: -90, f: 0 }, fa: -80, qa: -80, b: { u: -90, f: -90 }, d: { u: -90, f: -90 } }, b: { h: [98, 139], t: 180, p: { u: -14, f: -10 }, q: { u: -90, f: 0 }, fa: -80, qa: -80, b: { u: -90, f: -90 }, d: { u: -168, f: -172 } } },
  abdbola: { obj: [{ c: [88, 121, 25] }], a: { h: [108, 100], t: 184, p: [140, 146], b: { u: -60, f: 190 } }, b: { h: [108, 100], t: 220, p: [140, 146], b: { u: -30, f: 220 } } },
  crunch: { a: { h: [100, 138], t: 180, p: [128, 146], b: { u: -60, f: 180 } }, b: { h: [100, 138], t: 208, p: [128, 146], b: { u: -30, f: 210 } } },
  escalador: { a: { h: [90, 121], t: -19, p: { u: 161, f: 161 }, q: [104, 138], fa: 70, qa: 60, b: [131, 145] }, b: { h: [90, 121], t: -19, p: [104, 138], q: { u: 161, f: 161 }, fa: 60, qa: 70, b: [131, 145] } },
  agachaabd: { frente: 1, at: 'mini', a: { h: [100, 106], t: -90, p: [114, 146], q: [86, 146], b: [104, 72] }, b: { h: [108, 106], t: -90, p: [134, 146], q: [86, 146], b: [112, 72], d: [104, 72] } },
  recuolivre: { a: { h: [104, 88], t: -88, p: [106, 146], q: [100, 146], b: { u: 120, f: 30 } }, b: { h: [90, 110], t: -76, p: [106, 146], q: [56, 142], qa: 60, b: { u: 110, f: 10 } } },
  coiceband: { at: 'mini', a: { h: [84, 113], t: -8, p: { u: 90, f: 180 }, q: { u: 90, f: 180 }, fa: 180, qa: 180, b: [126, 144] }, b: { h: [84, 113], t: -8, p: { u: 172, f: 266 }, q: { u: 90, f: 180 }, fa: 190, qa: 180, b: [126, 144] } },
  poli: { frente: 1, a: { h: [100, 88], t: -90, p: [108, 146], q: [92, 146], b: { u: 80, f: 85 } }, b: { h: [108, 90], t: -90, p: [134, 146], q: [92, 146], b: { u: -52, f: -74 } } },
  remadaband: { at: 'pega', elastico: 'pe', a: { h: [74, 92], t: -28, p: [92, 146], b: { u: 86, f: 84 } }, b: { h: [74, 92], t: -28, p: [92, 146], b: { u: 160, f: 76 } } },
  puxadaband: { frente: 1, at: 'pega', elastico: 'maos', a: { ...FR, b: { u: -64, f: -92 } }, b: { ...FR, b: { u: 42, f: -62 } } },
  abertura: { frente: 1, at: 'pega', elastico: 'maos', a: { ...FR, b: [108, 56] }, b: { ...FR, b: { u: 2, f: -2 } } },
  desenvband: { frente: 1, at: 'pega', elastico: 'pe', a: { ...FR, b: { u: 34, f: -88 } }, b: { ...FR, b: { u: -66, f: -96 } } },
  roscaband: { at: 'pega', elastico: 'pe', a: { ...PE, b: { u: 88, f: 66 } }, b: { ...PE, b: { u: 84, f: -58 } } },
  tricepsband: { at: 'pega', elastico: 'pe', a: { ...PE, p: [86, 146], b: { u: 276, f: 140 } }, b: { ...PE, p: [86, 146], b: { u: 274, f: 268 } } },
  superman: { a: { h: [90, 139], t: 0, p: { u: 180, f: 180 }, fa: 170, b: { u: 4, f: 0 } }, b: { h: [90, 139], t: -14, p: { u: 190, f: 192 }, fa: 190, b: { u: -14, f: -16 } } },
};

const rad = g => g * Math.PI / 180;
const anda = (p, g, d) => [p[0] + Math.cos(rad(g)) * d, p[1] + Math.sin(rad(g)) * d];
const mix = (a, b, k) => a + (b - a) * k;

// Duas barras de comprimento l1 e l2 até o alvo; s escolhe o lado da dobra.
function alcanca(o, alvo, l1, l2, s) {
  let dx = alvo[0] - o[0], dy = alvo[1] - o[1], d = Math.hypot(dx, dy) || 0.01;
  const ux = dx / d, uy = dy / d;
  d = Math.min(d, l1 + l2 - 0.01);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return [[o[0] + ux * a + uy * h * s, o[1] + uy * a - ux * h * s], [o[0] + ux * d, o[1] + uy * d]];
}
function membro(o, m, l1, l2, s) {
  if (Array.isArray(m)) return alcanca(o, m, l1, l2, s);
  const j = anda(o, m.u, l1);
  return [j, anda(j, m.f, l2)];
}
const espelha = (m, cx) => Array.isArray(m) ? [2 * cx - m[0], m[1]] : { u: 180 - m.u, f: 180 - m.f };
const juntas = (p, f) => {
  const ombro = anda(p.h, p.t, f.tr || TRONCO), cab = anda(ombro, p.t, 15), v = f.frente;
  const hl = v ? [p.h[0] + 6, p.h[1]] : p.h, hr = v ? [p.h[0] - 6, p.h[1]] : p.h;
  const ol = v ? [ombro[0] + 11, ombro[1] + 2] : ombro, or = v ? [ombro[0] - 11, ombro[1] + 2] : ombro;
  const sb = f.dobra || (v ? 1 : -1);
  return { ombro, cab, hl, hr, ol, or,
    pl: membro(hl, p.p, COXA, CANELA, 1), pr: membro(hr, p.q || (v ? espelha(p.p, p.h[0]) : p.p), COXA, CANELA, v ? -1 : 1),
    bl: membro(ol, p.b, BRACO, ANTE, sb), br: membro(or, p.d || (v ? espelha(p.b, p.h[0]) : p.b), BRACO, ANTE, v ? -sb : sb) };
};
const mixP = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
function mixM(a, b, k, ja, jb) {
  if (Array.isArray(a) && Array.isArray(b)) return mixP(a, b, k);
  if (!Array.isArray(a) && !Array.isArray(b)) return { u: mix(a.u, b.u, k), f: mix(a.f, b.f, k) };
  return mixP(ja[1], jb[1], k);
}
function pose(f, k) {
  const { a, b } = f, A = juntas(a, f), B = juntas(b, f);
  const p = { h: mixP(a.h, b.h, k), t: mix(a.t, b.t, k), p: mixM(a.p, b.p, k, A.pl, B.pl), b: mixM(a.b, b.b, k, A.bl, B.bl) };
  const v = f.frente, ma = (x, y, c) => x || (v ? espelha(y, c) : y);
  p.q = mixM(ma(a.q, a.p, a.h[0]), ma(b.q, b.p, b.h[0]), k, A.pr, B.pr);
  p.d = mixM(ma(a.d, a.b, a.h[0]), ma(b.d, b.b, b.h[0]), k, A.br, B.br);
  p.fa = mix(a.fa || 0, b.fa || 0, k); p.qa = mix(a.qa ?? a.fa ?? 0, b.qa ?? b.fa ?? 0, k);
  return p;
}
const pt = p => p[0].toFixed(1) + ',' + p[1].toFixed(1);
const poli = (cls, ...p) => `<polyline class="${cls}" points="${p.map(pt).join(' ')}"/>`;
const bola = (cls, p, r) => `<circle class="${cls}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}"/>`;

function desenha(nome, k) {
  const f = FIG[nome], p = pose(f, k), j = juntas(p, f), v = f.frente;
  let s = poli('chao', [14, CHAO + 4], [186, CHAO + 4]);
  for (const o of f.obj || []) {
    if (o.l) s += poli(o.g ? 'obj grosso' : 'obj', ...o.l);
    if (o.r) s += `<rect class="obj cheio" x="${o.r[0]}" y="${o.r[1]}" width="${o.r[2]}" height="${o.r[3]}" rx="3"/>`;
    if (o.c) s += bola('obj cheio', o.c, o.c[2]);
  }
  const ml = j.bl[1], mr = j.br[1];
  if (f.cabo) s += poli('cabo', f.cabo, ml);
  const pe = (t, ang) => poli(t, t === 'longe' ? j.pr[1] : j.pl[1], anda(t === 'longe' ? j.pr[1] : j.pl[1], ang, 9));
  const peL = v ? 20 : p.fa, peR = v ? 160 : p.qa;
  if (f.elastico === 'pe') s += poli('faixa', ml, j.pl[1]) + (v ? poli('faixa', mr, j.pr[1]) : '');
  if (f.elastico === 'maos') s += poli('faixa', ml, mr);
  const lado = v ? 'corpo' : 'longe';
  s += poli(lado, j.or, ...j.br) + poli(lado, j.hr, ...j.pr) + (v ? poli('corpo', j.pr[1], anda(j.pr[1], peR, 8)) : pe('longe', peR));
  if (v) s += poli('corpo', j.or, j.ol) + poli('corpo', j.hr, j.hl);
  s += poli('corpo', p.h, j.ombro) + bola('cabeca', j.cab, 8.5);
  s += poli('corpo', j.hl, ...j.pl) + pe('corpo', peL) + poli('corpo', j.ol, ...j.bl);
  const halter = m => poli('peso', [m[0] - 7, m[1]], [m[0] + 7, m[1]]);
  switch (f.at) {
    case 'halter': s += halter(ml) + (v ? halter(mr) : ''); break;
    case 'barra': s += bola('peso cheio', ml, 4); break;
    case 'anilha': s += bola('disco', ml, 11) + bola('peso cheio', ml, 3); break;
    case 'pega': s += bola('peso cheio', ml, 3.5) + (v ? bola('peso cheio', mr, 3.5) : ''); break;
    case 'quadril': { const q = [p.h[0] + 2, p.h[1] - 9]; s += bola('disco', q, 11) + bola('peso cheio', q, 3); break; }
    case 'ombros': { const q = [j.ombro[0] - 6, j.ombro[1] - 1]; s += bola('disco', q, 11) + bola('peso cheio', q, 3); break; }
    case 'plataforma': { const q = j.pl[1]; s += poli('peso', [q[0] + 6, q[1] - 24], [q[0] + 6, q[1] + 24]); break; }
    case 'tornozelo': s += bola('peso cheio', j.pl[1], 5); break;
    case 'rolo': s += bola('peso cheio', j.pl[1], 5.5); break;
    case 'kettlebell': s += bola('peso cheio', [100, ml[1] + 9], 8); break;
    case 'mini': s += poli('faixa', mixP(j.pl[0], j.hl, .15), mixP(j.pr[0], j.hr, .15)); break;
    case 'fora': case 'dentro': { const d = f.at === 'fora' ? 6 : -6, a = j.pl[0], b = j.pr[0];
      s += poli('peso', [a[0] + d, a[1] - 7], [a[0] + d, a[1] + 9]) + poli('peso', [b[0] - d, b[1] - 7], [b[0] - d, b[1] + 9]); break; }
  }
  return s;
}
const figura = (nome, k = 0, extra = '') => `<svg class="fig" viewBox="0 0 200 156" aria-hidden="true" data-fig="${nome}" ${extra}>${desenha(nome, k)}</svg>`;
