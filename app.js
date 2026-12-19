const CHAVE = 'meus-treinos.v1';
const $ = (s, o = document) => o.querySelector(s);
const tela = $('#tela'), dlg = $('#detalhe');
const TODOS = [...TREINOS, ...VIAGEM];
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

// ---------- Dados salvos no aparelho ----------
// { inicio: 'AAAA-MM-DD', sessoes: [{ t, data, em, fim, cardio, sets: { ex: [{ kg, reps, ok }] } }] }
function limpa(d) {
  const num = v => (v === '' || v == null || !isFinite(Number(v)) || Number(v) < 0) ? null : Number(v);
  const dia = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
  if (!d || !Array.isArray(d.sessoes)) throw new Error('formato');
  return { inicio: dia(d.inicio), sessoes: d.sessoes.filter(s => s && dia(s.data) && TODOS.some(t => t.id === s.t)).map(s => ({
    t: s.t, data: s.data, em: num(s.em) || 0, fim: num(s.fim), cardio: !!s.cardio,
    sets: Object.fromEntries(Object.entries(s.sets || {}).filter(([e, v]) => EX[e] && Array.isArray(v))
      .map(([e, v]) => [e, v.slice(0, 20).map(x => ({ kg: num(x?.kg), reps: num(x?.reps), ok: !!x?.ok }))])) })) };
}
let db = { inicio: null, sessoes: [] };
try { const b = localStorage.getItem(CHAVE); if (b) db = limpa(JSON.parse(b)); } catch { /* começa vazio */ }
function salva() {
  try { localStorage.setItem(CHAVE, JSON.stringify(db)); } catch { avisa('Não consegui salvar neste navegador. Saia do modo anônimo e tente de novo.'); }
}

const dataLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const deData = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const mostraData = s => deData(s).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
const segunda = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return dataLocal(x); };
const semana = () => db.inicio ? Math.max(1, Math.round((deData(segunda()) - deData(segunda(deData(db.inicio)))) / 6048e5) + 1) : 1;
const teveSerie = s => s.cardio || Object.values(s.sets).some(v => v.some(x => x.ok));

function fase() {
  const s = semana();
  if (s <= 2) return { menos: 1, nome: 'Volta', txt: 'Uma série a menos por exercício. Termine cada série sentindo que ainda faria mais 3 ou 4 repetições.' };
  if (s <= 4) return { menos: 0, nome: 'Base', txt: 'Séries completas. Termine sentindo que ainda faria mais 2 ou 3 repetições.' };
  return { menos: 0, nome: 'Evolução', txt: 'Quando fizer o máximo de repetições em todas as séries, suba um pouco a carga.' };
}
const qtd = (t, b, n) => b.circ || t.id[0] === 'v' ? n : Math.max(2, n - fase().menos);

function minutos(t) {
  let s = 6 * 60 + (t.cardio ? t.cardio.min * 60 : 0);
  for (const b of t.blocos) for (const [e, n, r, d] of b.it) {
    const q = qtd(t, b, n), lados = EX[e].uni ? 2 : 1;
    const faz = /s$/.test(r) ? parseInt(r) * lados : 40 * lados;
    s += b.circ ? q * (faz + 15 + d / b.it.length) : q * (faz + d) + 50;
  }
  return Math.round(s / 300) * 5;
}

const ultima = (e, menos) => { for (let i = db.sessoes.length - 1; i >= 0; i--) { const s = db.sessoes[i]; if (s !== menos && s.sets[e]?.some(x => x.ok)) return s; } };
const aberta = t => db.sessoes.findLast(s => s.t === t.id && !s.fim && Date.now() - s.em < 8 * 36e5);
function sessao(t) {
  let s = aberta(t);
  if (!s) {
    s = { t: t.id, data: dataLocal(), em: Date.now(), fim: null, cardio: false, sets: {} };
    db.sessoes.push(s);
    if (!db.inicio) db.inicio = s.data;
    navigator.storage?.persist?.();
  }
  return s;
}
const repsTxt = (r, e, i) => {
  const v = r.includes('/') && i != null ? r.split('/')[i] : r.replaceAll('/', ', ');
  return (/s$/.test(v) ? v.slice(0, -1) + ' s' : v + (i != null ? ' rep' : '')) + (EX[e].uni ? ' cada lado' : '');
};
const fmt = n => n.toLocaleString('pt-BR');

// ---------- Telas ----------
function cartao(t, feito) {
  return `<a class="cartao ${feito ? 'feito' : ''}" href="#/t/${t.id}"><span class="dia">${t.dia}</span>
    <span class="txt"><strong>${t.nome}</strong><small>${t.foco}</small></span>
    <span class="tempo">${feito ? '<b aria-label="Treino feito">✓</b>' : ''}${minutos(t)} min</span></a>`;
}
function telaSemana() {
  const ini = segunda(), fez = id => db.sessoes.some(s => s.t === id && s.data >= ini && s.fim);
  const hoje = TREINOS.find(t => t.dia === DIAS[new Date().getDay()]), f = fase(), n = TREINOS.filter(t => fez(t.id)).length;
  return `<header class="topo"><h1>Sua semana</h1><p>${n ? `${n} de 5 treinos feitos` : '5 treinos, de segunda a sexta'}</p></header>
  ${hoje ? `<a class="hoje" href="#/t/${hoje.id}"><span><small>Treino de hoje</small><strong>${hoje.nome}</strong><em>${minutos(hoje)} min com cardio</em></span>${figura(EX[hoje.blocos[0].it[0][0]].fig, 1)}</a>`
    : `<div class="hoje"><span><small>Hoje</small><strong>Descanso</strong><em>Se quiser, caminhe leve por 20 a 30 min.</em></span></div>`}
  <div class="lista">${TREINOS.map(t => cartao(t, fez(t.id))).join('')}</div>
  <section class="nota"><h2>Semana ${semana()}: ${f.nome}</h2><p>${f.txt}</p></section>
  <section class="nota"><h2>Cuidados com o joelho</h2><p>Treine só na amplitude sem dor. Se doer durante o exercício, reduza a carga e a descida. Se continuar, pule. Procure um médico ou fisioterapeuta se a dor persistir, se o joelho inchar, travar ou falsear.</p></section>`;
}
function telaViagem() {
  return `<header class="topo"><h1>Viagem</h1><p>Treinos para fazer em qualquer lugar, com elástico e miniband.</p></header>
  <div class="lista">${VIAGEM.map(t => cartao(t)).join('')}</div>
  <section class="nota"><h2>Como encaixar</h2><p>Em viagens curtas, faça A e B. Com mais dias, siga A, B, C e D, com um dia de descanso quando precisar.</p><p>O formato em circuito é inspirado nas aulas do Ricardo Lapa. Os treinos foram adaptados, sem saltos, para poupar o joelho.</p></section>`;
}
function linhaSets(t, b, it, s) {
  const [e, n, r] = it, q = qtd(t, b, n), v = s?.sets[e] || [], x = EX[e];
  if (!x.kg) return `<div class="marcas">${Array.from({ length: q }, (_, i) => `<button class="marca" data-ok="${e}" data-i="${i}" aria-pressed="${!!v[i]?.ok}" aria-label="${x.n}, ${b.circ ? 'volta' : 'série'} ${i + 1}">${v[i]?.ok ? '✓' : i + 1}</button>`).join('')}</div>`;
  const ant = ultima(e, s)?.sets[e] || [], min = parseInt(r);
  return `<div class="series"><div class="cab"><span>Série</span><span>Carga (kg)</span><span>Reps</span><span></span></div>${Array.from({ length: q }, (_, i) => {
    const a = ant[i] || ant.at(-1), p = v[i - 1]?.kg ?? a?.kg;
    return `<div class="serie ${v[i]?.ok ? 'ok' : ''}"><span>${i + 1}</span>
      <input inputmode="decimal" data-c="kg" data-e="${e}" data-i="${i}" value="${v[i]?.kg != null ? fmt(v[i].kg) : ''}" placeholder="${p != null ? fmt(p) : '–'}" aria-label="Carga da série ${i + 1} de ${x.n}">
      <input inputmode="numeric" data-c="reps" data-e="${e}" data-i="${i}" value="${v[i]?.reps ?? ''}" placeholder="${min}" aria-label="Repetições da série ${i + 1} de ${x.n}">
      <button class="marca" data-ok="${e}" data-i="${i}" aria-pressed="${!!v[i]?.ok}" aria-label="Concluir série ${i + 1} de ${x.n}">✓</button></div>`; }).join('')}</div>`;
}
function dica(e, r, s) {
  const u = ultima(e, s); if (!u || !EX[e].kg) return '';
  const f = u.sets[e].filter(x => x.ok), max = parseInt(r.split('–').at(-1)), kg = Math.max(...f.map(x => x.kg || 0));
  if (!kg) return '';
  const sobe = f.length >= 2 && f.every(x => x.reps >= max);
  return `<p class="dica">Última vez: ${fmt(kg)} kg em ${mostraData(u.data)}.${sobe ? ' Você fez todas as repetições. Se não houve dor, tente um pouco mais.' : ''}</p>`;
}
function telaTreino(t) {
  const s = aberta(t), v = t.id[0] === 'v';
  return `<header class="topo"><a class="volta" href="#/${v ? 'viagem' : ''}">‹ ${v ? 'Viagem' : 'Semana'}</a><h1>${t.nome}</h1><p>${t.foco}</p>
    <p class="resumo">${minutos(t)} min${t.equip ? ` · ${t.equip === 'Nenhum' ? 'Sem equipamento' : t.equip}` : ` · ${t.cardio.min} min de cardio incluídos`}</p></header>
  <details class="aquece"><summary>Aquecimento <small>6 min</small></summary><ul>${t.aq.map(a => `<li>${a}</li>`).join('')}</ul></details>
  ${t.blocos.map((b, bi) => `<section><h2 class="bloco">${b.n}${b.circ ? ` <small>${qtd(t, b, b.it[0][1])} voltas</small>` : ''}</h2>${b.nota ? `<p class="expl">${b.nota}</p>` : ''}
    ${b.it.map(it => { const [e, n, r, d] = it, x = EX[e]; return `<article class="ex" data-bloco="${bi}">
      <button class="abre" data-ver="${e}">${figura(x.fig, 1)}<span class="txt"><strong>${x.n}</strong><small>${b.circ ? /s$/.test(r) ? repsTxt(r, e) : r.replaceAll('/', ', ') + ' repetições' + (EX[e].uni ? ' cada lado' : '') : `${qtd(t, b, n)} × ${repsTxt(r, e)} · descanso ${d} s`}</small><em>Ver como fazer</em></span></button>
      ${dica(e, r, s)}${linhaSets(t, b, it, s)}</article>`; }).join('')}</section>`).join('')}
  ${t.cardio ? `<section><h2 class="bloco">Cardio</h2><article class="ex cardio"><div><strong>${t.cardio.n}</strong><small>${t.cardio.min} min</small><p>${t.cardio.t}</p></div><button class="marca" id="cardio" aria-pressed="${!!s?.cardio}" aria-label="Cardio feito">✓</button></article></section>` : ''}
  <button class="principal" id="fim">Concluir treino</button>`;
}
function telaExercicios() {
  const g = [['Glúteo e pernas', /Glúteo|coxa|Coxa|Posterior e|Panturrilha/], ['Costas', /ostas/], ['Ombros e braços', /mbro|íceps/], ['Abdômen e cardio', /Abd|Obl|Cardio/]], usados = new Set();
  const casa = new Set(VIAGEM.flatMap(t => t.blocos.flatMap(b => b.it.map(i => i[0]))));
  return `<header class="topo"><h1>Exercícios</h1><p>Toque para ver o movimento, a amplitude e os cuidados.</p></header>${g.map(([n, re]) => {
    const l = Object.entries(EX).filter(([e, x]) => !usados.has(e) && re.test(x.m)); l.forEach(([e]) => usados.add(e));
    return `<section><h2 class="bloco">${n}</h2>${l.map(([e, x]) => `<button class="abre item" data-ver="${e}">${figura(x.fig, 1)}<span class="txt"><strong>${x.n}</strong><small>${x.m}${casa.has(e) ? ' · serve para viagem' : ''}</small></span></button>`).join('')}</section>`; }).join('')}`;
}
function telaProgresso() {
  const l = db.sessoes.filter(teveSerie), exs = Object.keys(EX).filter(e => EX[e].kg && l.some(s => s.sets[e]?.some(x => x.ok && x.kg)));
  const max = (s, e) => Math.max(0, ...(s.sets[e] || []).filter(x => x.ok).map(x => x.kg || 0));
  return `<header class="topo"><h1>Progresso</h1><p>${l.length ? `${l.length} ${l.length === 1 ? 'treino registrado' : 'treinos registrados'}` : 'Seus treinos e cargas aparecem aqui depois da primeira série.'}</p></header>
  ${exs.length ? `<section><h2 class="bloco">Cargas</h2><table><thead><tr><th>Exercício</th><th>Início</th><th>Atual</th></tr></thead><tbody>${exs.map(e => { const c = l.map(s => max(s, e)).filter(Boolean); return `<tr><td>${EX[e].n}</td><td>${fmt(c[0])} kg</td><td><b>${fmt(c.at(-1))} kg</b></td></tr>`; }).join('')}</tbody></table></section>` : ''}
  ${l.length ? `<section><h2 class="bloco">Histórico</h2>${l.slice(-20).reverse().map(s => `<div class="hist"><span>${mostraData(s.data)}</span><strong>${TODOS.find(t => t.id === s.t).nome}</strong><small>${Object.values(s.sets).flat().filter(x => x.ok).length} séries${s.cardio ? ' + cardio' : ''}</small></div>`).join('')}</section>` : ''}
  <section class="nota"><h2>Cópia de segurança</h2><p>Os registros ficam só neste navegador. Baixe uma cópia de vez em quando, ou para passar para outro celular.</p>
    <div class="botoes"><button class="sec" id="baixa">Baixar cópia</button><label class="sec">Restaurar cópia<input type="file" id="sobe" accept="application/json,.json"></label></div></section>`;
}

// ---------- Navegação ----------
let atual = null;
function mostra(topo = true) {
  const [, r, id] = location.hash.split('/');
  atual = r === 't' ? TODOS.find(t => t.id === id) : null;
  tela.innerHTML = atual ? telaTreino(atual) : r === 'viagem' ? telaViagem() : r === 'exercicios' ? telaExercicios() : r === 'progresso' ? telaProgresso() : telaSemana();
  const aba = atual ? (atual.id[0] === 'v' ? 'viagem' : '') : ['viagem', 'exercicios', 'progresso'].includes(r) ? r : '';
  document.querySelectorAll('nav a').forEach(a => a.getAttribute('href') === '#/' + aba ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (topo) scrollTo(0, 0);
}
addEventListener('hashchange', () => { if (dlg.open) dlg.close(); mostra(); });

let quadro = 0;
function abre(e) {
  const x = EX[e];
  $('#corpo').innerHTML = `${figura(x.fig, 0, 'id="anima"')}<h2>${x.n}</h2><p class="musc">${x.m}</p><p>${x.p}</p>
    <h3>Passo a passo</h3><ol>${x.passos.map(p => `<li>${p}</li>`).join('')}</ol><h3>Amplitude</h3><p>${x.a}</p><h3>Cuidado</h3><p>${x.c}</p>${x.joelho ? `<div class="joelho"><h3>Joelho</h3><p>${x.joelho}</p></div>` : ''}`;
  dlg.showModal(); dlg.scrollTop = 0; cancelAnimationFrame(quadro);
  const svg = $('#anima');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { svg.outerHTML = `<div class="duas">${figura(x.fig, 0)}${figura(x.fig, 1)}</div>`; return; }
  const t0 = performance.now();
  const anima = t => { if (!dlg.open) return;
    const c = ((t - t0) / 3600) % 1, k = c < .1 ? 0 : c < .42 ? (c - .1) / .32 : c < .55 ? 1 : 1 - (c - .55) / .45;
    svg.innerHTML = desenha(x.fig, k * k * (3 - 2 * k)); quadro = requestAnimationFrame(anima); };
  quadro = requestAnimationFrame(anima);
}
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('#fecha')) dlg.close(); });

// ---------- Descanso ----------
const barra = $('#descanso'); let fimDesc = 0, tique, som;
function descansa(seg) {
  fimDesc = Date.now() + seg * 1000; barra.hidden = false; clearInterval(tique); tique = setInterval(conta, 250); conta();
}
function conta() {
  const r = Math.ceil((fimDesc - Date.now()) / 1000);
  if (r <= 0) { const recente = r > -3; fecharDesc(); if (recente) { navigator.vibrate?.([200, 100, 200]); apita(); } avisa('Descanso terminado. Próxima série.'); return; }
  $('#conta').textContent = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`;
}
function fecharDesc() { clearInterval(tique); barra.hidden = true; }
function apita() { if (!som) return; const o = som.createOscillator(), g = som.createGain(); o.frequency.value = 880; g.gain.value = .15; o.connect(g).connect(som.destination); o.start(); o.stop(som.currentTime + .3); }
$('#mais').onclick = () => { fimDesc += 15000; conta(); };
$('#pula').onclick = fecharDesc;
let tAviso;
function avisa(m) { const a = $('#aviso'); a.textContent = m; a.classList.add('ve'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ve'), 3500); }

// ---------- Ações ----------
const lerNum = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) && n >= 0 ? n : null; };
function campo(s, e, i) { const l = s.sets[e] ||= []; while (l.length <= i) l.push({ kg: null, reps: null, ok: false }); return l[i]; }

tela.addEventListener('input', ev => {
  const { c, e, i } = ev.target.dataset; if (!c || !atual) return;
  campo(sessao(atual), e, +i)[c] = lerNum(ev.target.value); salva();
});
tela.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.ver) return abre(b.dataset.ver);
  if (b.id === 'baixa') return baixa();
  if (!atual) return;
  if (b.dataset.ok) {
    try { som ||= new AudioContext(); som.resume(); } catch { /* sem som */ }
    const e = b.dataset.ok, i = +b.dataset.i, s = sessao(atual), x = campo(s, e, i); x.ok = !x.ok;
    if (x.ok && EX[e].kg) { const l = b.closest('.serie'); x.kg ??= lerNum($('[data-c=kg]', l).placeholder); x.reps ??= lerNum($('[data-c=reps]', l).placeholder); }
    salva();
    const bl = atual.blocos[+b.closest('.ex').dataset.bloco], it = bl.it.find(q => q[0] === e), y = scrollY;
    mostra(false); scrollTo(0, y); $(`[data-ok="${e}"][data-i="${i}"]`)?.focus({ preventScroll: true });
    if (!x.ok) fecharDesc(); else if (!bl.circ || it === bl.it.at(-1)) descansa(it[3]);
  }
  if (b.id === 'cardio') { const s = sessao(atual); s.cardio = !s.cardio; salva(); b.setAttribute('aria-pressed', s.cardio); }
  if (b.id === 'fim') {
    const s = aberta(atual);
    if (!s || !teveSerie(s)) return avisa('Marque pelo menos uma série antes de concluir.');
    s.fim = Date.now(); salva(); fecharDesc(); const v = atual.id[0] === 'v'; location.hash = v ? '#/progresso' : '#/'; avisa('Treino concluído e salvo.');
  }
});
function baixa() {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' }));
  a.download = `meus-treinos-${dataLocal()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
tela.addEventListener('change', async ev => {
  if (ev.target.id !== 'sobe' || !ev.target.files[0]) return;
  try {
    const novo = limpa(JSON.parse(await ev.target.files[0].text()));
    if (db.sessoes.length && !confirm('Isso substitui os registros deste celular pelos da cópia. Continuar?')) return;
    db = novo; salva(); mostra(); avisa('Cópia restaurada.');
  } catch { avisa('Este arquivo não é uma cópia válida do app.'); }
});

mostra();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
