const CHAVE = 'meus-treinos.v1';
const $ = (s, o = document) => o.querySelector(s);
const tela = $('#tela'), abertos = new Set();
const TODOS = [...TREINOS, ...VIAGEM];
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

// ---------- Dados salvos no aparelho ----------
// { inicio: 'AAAA-MM-DD', sessoes: [{ t, data, em, fim, cardio, sets: { ex: [{ kg, reps, ok }] } }] }
const texto = (v, n = 50) => String(v ?? '').replace(/[<>&"'`]/g, '').trim().slice(0, n);
const lerReps = v => { const r = String(v ?? '').toLowerCase().replace(/seg\w*|s\.$/, 's').replace(/\s*(-|–|até|a)\s*/g, '–').replace(/[\s,]+(?=\d)/g, '/').replace(/\s/g, ''); return /^[1-9]\d{0,2}([–\/][1-9]\d{0,2}){0,5}s?$/.test(r) ? r : null; };
const entre = (v, a, b, p) => isFinite(v) && v !== null && v !== '' ? Math.min(b, Math.max(a, Math.round(v))) : p;
function limpa(d) {
  const num = v => (v === '' || v == null || !isFinite(Number(v)) || Number(v) < 0) ? null : Number(v);
  const dia = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
  if (!d || !Array.isArray(d.sessoes)) throw new Error('formato');
  const extras = {};
  for (const [k, x] of Object.entries(d.extras || {})) if (/^x\d+$/.test(k) && texto(x?.n)) extras[k] = { n: texto(x.n), m: 'Adicionado por você', kg: 1 };
  const EX_OK = e => Object.hasOwn(EX, e) || Object.hasOwn(extras, e), treinos = {};
  for (const t of TODOS) {
    const c = Object.hasOwn(d.treinos || {}, t.id) ? d.treinos[t.id] : null; if (!c || !Array.isArray(c.blocos) || c.blocos.length !== t.blocos.length) continue;
    const vistos = new Set();
    treinos[t.id] = { cardio: entre(c.cardio, 0, 60, t.cardio?.min ?? 0), blocos: c.blocos.map(b => (Array.isArray(b) ? b : []).filter(i => Array.isArray(i) && EX_OK(i[0]) && lerReps(i[2]) && !vistos.has(i[0]) && vistos.add(i[0]))
      .slice(0, 20).map(i => [i[0], entre(i[1], 1, 10, 3), lerReps(i[2]), entre(i[3], 0, 300, 60), Object.hasOwn(TEC, i[4]) ? i[4] : ''])) };
  }
  return { inicio: dia(d.inicio), treinos, extras, sessoes: d.sessoes.filter(s => s && dia(s.data) && TODOS.some(t => t.id === s.t)).map(s => ({
    t: s.t, data: s.data, em: num(s.em) || 0, fim: num(s.fim), cardio: !!s.cardio,
    sets: Object.fromEntries(Object.entries(s.sets || {}).filter(([e, v]) => EX_OK(e) && Array.isArray(v))
      .map(([e, v]) => [e, v.slice(0, 20).map(x => ({ kg: num(x?.kg), reps: num(x?.reps), ok: !!x?.ok }))])) })) };
}
let db = { inicio: null, treinos: {}, extras: {}, sessoes: [] };
try { const b = localStorage.getItem(CHAVE); if (b) db = limpa(JSON.parse(b)); } catch { /* começa vazio */ }
Object.assign(EX, db.extras);
// Treino como ela deixou: o original com as edições por cima.
function plano(t) {
  const c = db.treinos[t.id]; if (!c) return t;
  return { ...t, cardio: t.cardio && { ...t.cardio, min: c.cardio }, blocos: t.blocos.map((b, i) => ({ ...b, it: c.blocos[i] })) };
}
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
  if (s <= 2) return { nome: 'Volta', txt: 'Faça todas as séries com carga leve, terminando com a sensação de que ainda faria mais 3 ou 4 repetições. Deixe drop-set e repetições curtas para a semana 3.' };
  if (s <= 4) return { nome: 'Base', txt: 'Suba um pouco as cargas. Termine sentindo que ainda faria mais 2 repetições e comece a usar todas as técnicas.' };
  return { nome: 'Evolução', txt: 'Quando fizer o máximo de repetições em todas as séries, suba um pouco a carga.' };
}
const emenda = (b, it) => it[4] === 'bi' && it !== b.it.at(-1);

function minutos(t) {
  let s = 6 * 60 + (t.cardio ? t.cardio.min * 60 : 0);
  for (const b of t.blocos) for (const i of b.it) {
    const [e, q, r] = i, d = emenda(b, i) ? 10 : i[3], lados = EX[e].uni ? 2 : 1;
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
const fmt = n => n.toLocaleString('pt-BR');

// ---------- Telas ----------
function cartao(t, feito) {
  return `<a class="cartao ${feito ? 'feito' : ''}" href="#/t/${t.id}"><span class="dia">${t.dia}</span>
    <span class="txt"><strong>${t.nome}</strong><small>${t.foco}</small></span>
    <span class="tempo">${feito ? '<b aria-label="Treino feito">✓</b>' : ''}${minutos(t)} min</span></a>`;
}
function telaSemana() {
  const ini = segunda(), fez = id => db.sessoes.some(s => s.t === id && s.data >= ini && s.fim);
  const hoje = TREINOS.map(plano).find(t => t.dia === DIAS[new Date().getDay()]), f = fase(), n = TREINOS.filter(t => fez(t.id)).length;
  return `<header class="topo"><h1>Sua semana</h1><p>${n ? `${n} de 5 treinos feitos` : '5 treinos, de segunda a sexta'}</p></header>
  ${hoje ? `<a class="hoje" href="#/t/${hoje.id}"><span><small>Treino de hoje</small><strong>${hoje.nome}</strong><em>${minutos(hoje)} min com cardio</em></span></a>`
    : `<div class="hoje"><span><small>Hoje</small><strong>Descanso</strong><em>Se quiser, caminhe leve por 20 a 30 min.</em></span></div>`}
  <div class="lista">${TREINOS.map(t => cartao(plano(t), fez(t.id))).join('')}</div>
  <section class="nota"><h2>Semana ${semana()}: ${f.nome}</h2><p>${f.txt}</p></section>
  <section class="nota"><h2>Cuidados com o joelho</h2><p>Treine só na amplitude sem dor. Se doer durante o exercício, reduza a carga e a descida. Se continuar, pule. Procure um médico ou fisioterapeuta se a dor persistir, se o joelho inchar, travar ou falsear.</p></section>`;
}
function telaViagem() {
  return `<header class="topo"><h1>Viagem</h1><p>Treinos para fazer em qualquer lugar, com elástico e miniband.</p></header>
  <div class="lista">${VIAGEM.map(t => cartao(plano(t))).join('')}</div>
  <section class="nota"><h2>Como encaixar</h2><p>Em viagens curtas, faça A e B. Com mais dias, siga A, B, C e D, com um dia de descanso quando precisar.</p><p>O formato em circuito é inspirado nas aulas do Ricardo Lapa. Os treinos foram adaptados, sem saltos, para poupar o joelho.</p></section>`;
}
function linhaSets(t, b, it, s) {
  const [e, n, r] = it, q = n, v = s?.sets[e] || [], x = EX[e];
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
const comoFazer = x => !x.passos ? '' : `<div class="como"><h3>Como fazer</h3><ol>${x.passos.map(p => `<li>${p}</li>`).join('')}</ol><h3>Amplitude</h3><p>${x.a}</p><h3>Cuidado</h3><p>${x.c}</p>${x.joelho ? `<h3>Joelho</h3><p>${x.joelho}</p>` : ''}</div>`;
function telaTreino(t) {
  const s = aberta(t), v = t.id[0] === 'v';
  return `<header class="topo"><a class="volta" href="#/${v ? 'viagem' : ''}">‹ ${v ? 'Viagem' : 'Semana'}</a><h1>${t.nome}</h1><p>${t.foco}</p><a class="editar" href="#/e/${t.id}">Editar treino</a>
    <p class="resumo">${minutos(t)} min${t.equip ? ` · ${t.equip === 'Nenhum' ? 'Sem equipamento' : t.equip}` : `${t.cardio.min ? ` · ${t.cardio.min} min de cardio incluídos` : ''}`}</p></header>
  <details class="aquece"><summary>Aquecimento <small>6 min</small></summary><ul>${t.aq.map(a => `<li>${a}</li>`).join('')}</ul></details>
  ${t.blocos.map((b, bi) => `<section><h2 class="bloco">${b.n}${b.circ ? ` <small>${(b.it[0]?.[1] ?? 0)} voltas</small>` : ''}</h2>${b.nota ? `<p class="expl">${b.nota}</p>` : ''}
    ${b.it.map(it => { const [e, n, r, d, tec] = it, x = EX[e], q = n, junta = emenda(b, it), usa = tec && (tec !== 'bi' || junta) && !b.circ, ok = (s?.sets[e] || []).filter(y => y.ok).length; return `<details class="ex" data-bloco="${bi}" data-ex="${e}" ${abertos.has(e) ? 'open' : ''}>
      <summary><span class="txt"><strong>${x.n}</strong>${x.uni || usa ? `<small>${[x.uni && 'cada lado', usa && `<i>${TEC[tec][0]}</i>`].filter(Boolean).join(' · ')}</small>` : ''}</span><span class="qt">${ok >= q ? '<b aria-label="Feito">✓</b>' : ''}${b.circ ? '' : q + ' × '}${r.replaceAll('/', ', ').replace(/s$/, ' s')}</span></summary>
      ${dica(e, r, s)}${linhaSets(t, b, it, s)}${b.circ ? '' : `<p class="desc">${usa ? `<b>${TEC[tec][0]}:</b> ${TEC[tec][1]} ` : ''}${junta ? '' : `Descanso de ${d} s entre as séries.`}</p>`}${comoFazer(x)}</details>`; }).join('')}</section>`).join('')}
  ${t.cardio?.min ? `<section><h2 class="bloco">Cardio</h2><article class="ex cardio"><div><strong>${t.cardio.n}</strong><small>${t.cardio.min} min</small><p>${t.cardio.t}</p></div><button class="marca" id="cardio" aria-pressed="${!!s?.cardio}" aria-label="Cardio feito">✓</button></article></section>` : ''}
  <button class="principal" id="fim">Concluir treino</button>`;
}
// ---------- Edição ----------
function opcoes(t, atualEx) {
  const tem = new Set(t.blocos.flatMap(b => b.it.map(i => i[0]))), g = {};
  for (const [e, x] of Object.entries(EX)) (g[x.m] ||= []).push([e, x.n]);
  return Object.entries(g).sort((a, b) => a[0].localeCompare(b[0], 'pt')).map(([m, l]) => `<optgroup label="${m}">${l.map(([e, n]) => `<option value="${e}" ${e === atualEx ? 'selected' : tem.has(e) ? 'disabled' : ''}>${n}</option>`).join('')}</optgroup>`).join('');
}
const passo = (rot, v, attr) => `<div class="passo"><span>${rot}</span><div><button data-p="-1" ${attr} aria-label="Diminuir ${rot.toLowerCase()}">−</button><b>${v}</b><button data-p="1" ${attr} aria-label="Aumentar ${rot.toLowerCase()}">+</button></div></div>`;
const total = t => `${minutos(t)} min no total${minutos(t) > 90 ? ' (passa de 1h30)' : ''}`;
function telaEdita(t) {
  return `<header class="topo"><a class="volta" href="#/t/${t.id}">‹ Voltar ao treino</a><h1>Editar ${t.nome}</h1><p>As mudanças são salvas na hora.</p><p class="resumo">${total(t)}</p></header>
  ${t.blocos.map((b, bi) => `<section><h2 class="bloco">${b.n}</h2>${b.circ && b.it.length ? passo('Voltas', b.it[0][1], `data-a="voltas" data-b="${bi}"`) : ''}
    ${b.it.map((it, i) => { const [e, n, r, d, tec] = it, k = `data-b="${bi}" data-i="${i}"`, nome = EX[e].n; return `<article class="ed">
      <select data-a="troca" ${k} aria-label="Trocar ${nome}">${opcoes(t, e)}</select>
      <div class="campos">${b.circ ? '' : passo('Séries', n, `data-a="series" ${k}`)}<label>Repetições<input data-a="reps" ${k} value="${r}" autocomplete="off"></label>
      ${b.circ ? '' : `<label>Descanso (s)<input data-a="desc" ${k} value="${d}" inputmode="numeric"></label><label class="tec">Técnica<select data-a="tec" ${k}><option value="">Nenhuma</option>${Object.entries(TEC).map(([x, v]) => `<option value="${x}" ${x === tec ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>`}</div>
      <div class="acoes"><button data-a="sobe" ${k} ${i ? '' : 'disabled'} aria-label="Subir ${nome}">↑ Subir</button><button data-a="desce" ${k} ${i < b.it.length - 1 ? '' : 'disabled'} aria-label="Descer ${nome}">↓ Descer</button><button data-a="tira" ${k} aria-label="Remover ${nome}">Remover</button></div></article>`; }).join('')}
    <div class="novo"><select data-a="add" data-b="${bi}" aria-label="Adicionar exercício em ${b.n}"><option value="">+ Adicionar exercício</option>${opcoes(t)}</select>
      <div><input id="nome${bi}" maxlength="50" placeholder="Ou escreva um novo" aria-label="Nome do novo exercício em ${b.n}"><button class="sec" data-a="cria" data-b="${bi}">Criar</button></div></div></section>`).join('')}
  ${t.cardio ? `<section><h2 class="bloco">Cardio</h2>${passo('Minutos', t.cardio.min, 'data-a="cardio"')}</section>` : ''}
  <p class="ajuda">Em repetições, use 12, 10–12 ou 30s (segundos).</p>
  <a class="principal" href="#/t/${t.id}">Pronto</a>${db.treinos[t.id] ? '<button class="original" data-a="original">Voltar ao treino original</button>' : ''}`;
}
function edita(el, valor) {
  const { a, b, i, p } = el.dataset, id = atual.id, y = scrollY;
  if (a === 'original') {
    if (!confirm('Descartar suas edições deste treino? Seu histórico de cargas continua salvo.')) return;
    delete db.treinos[id];
  } else {
    const c = db.treinos[id] ||= { cardio: atual.cardio?.min ?? 0, blocos: atual.blocos.map(x => x.it.map(q => [q[0], q[1], q[2], q[3], q[4] || ''])) };
    const l = c.blocos[b], it = l?.[i], n = +i, novo = e => l.push([e, atual.blocos[b].circ ? l[0]?.[1] ?? 3 : 3, '12', 60, '']);
    if (a === 'series') it[1] = entre(it[1] + +p, 1, 10);
    if (a === 'voltas') { const v = entre(l[0][1] + +p, 1, 10); l.forEach(q => q[1] = v); }
    if (a === 'cardio') c.cardio = entre(c.cardio + 5 * p, 0, 60);
    if (a === 'sobe') l.splice(n - 1, 0, l.splice(n, 1)[0]);
    if (a === 'desce') l.splice(n + 1, 0, l.splice(n, 1)[0]);
    if (a === 'tira') l.splice(n, 1);
    if (a === 'troca') it[0] = valor;
    if (a === 'tec') it[4] = valor;
    if (a === 'reps') { const r = lerReps(valor); r ? it[2] = r : avisa('Use um formato como 12, 10–12 ou 30s.'); }
    if (a === 'desc') it[3] = entre(valor.trim(), 0, 300, it[3]);
    if (a === 'add' && valor) novo(valor);
    if (a === 'cria') {
      const nome = texto($('#nome' + b).value); if (!nome) return avisa('Escreva o nome do exercício.');
      if (Object.values(EX).some(x => x.n.toLowerCase() === nome.toLowerCase())) return avisa('Esse exercício já existe. Escolha na lista.');
      const k = 'x' + Date.now(); db.extras[k] = EX[k] = { n: nome, m: 'Adicionado por você', kg: 1 }; novo(k);
    }
  }
  salva();
  if (a === 'reps' || a === 'desc') { // não redesenha, para não perder o toque seguinte
    el.value = db.treinos[id].blocos[b][i][a === 'reps' ? 2 : 3];
    atual = plano(TODOS.find(t => t.id === id)); $('.resumo').textContent = total(atual); return;
  }
  mostra(false); scrollTo(0, y);
}
function telaExercicios() {
  const g = [['Glúteo e pernas', /Glúteo|coxa|Coxa|Posterior e|Panturrilha/], ['Costas', /ostas/], ['Ombros e braços', /mbro|íceps/], ['Abdômen e cardio', /Abd|Obl|Cardio/], ['Adicionados por você', /Adicionado/]], usados = new Set();
  const casa = new Set(VIAGEM.map(plano).flatMap(t => t.blocos.flatMap(b => b.it.map(i => i[0]))));
  return `<header class="topo"><h1>Exercícios</h1><p>Toque para ver para que serve, como fazer e os cuidados.</p></header>${g.map(([n, re]) => {
    const l = Object.entries(EX).filter(([e, x]) => !usados.has(e) && re.test(x.m)); l.forEach(([e]) => usados.add(e)); if (!l.length) return '';
    return `<section><h2 class="bloco">${n}</h2>${l.map(([e, x]) => `<details class="ex"><summary><span class="txt"><strong>${x.n}</strong><small>${x.m}${casa.has(e) ? ' · serve para viagem' : ''}</small></span></summary>${x.p ? `<p>${x.p}</p>` : ''}${comoFazer(x)}</details>`).join('')}</section>`; }).join('')}`;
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
  const base = r === 't' || r === 'e' ? TODOS.find(t => t.id === id) : null; atual = base ? plano(base) : null;
  tela.innerHTML = atual ? (r === 'e' ? telaEdita(atual) : telaTreino(atual)) : r === 'viagem' ? telaViagem() : r === 'exercicios' ? telaExercicios() : r === 'progresso' ? telaProgresso() : telaSemana();
  const aba = atual ? (atual.id[0] === 'v' ? 'viagem' : '') : ['viagem', 'exercicios', 'progresso'].includes(r) ? r : '';
  document.querySelectorAll('nav a').forEach(a => a.getAttribute('href') === '#/' + aba ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (topo) scrollTo(0, 0);
}
addEventListener('hashchange', () => { abertos.clear(); mostra(); });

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
tela.addEventListener('toggle', ev => {
  const e = ev.target.dataset?.ex; if (e) ev.target.open ? abertos.add(e) : abertos.delete(e);
}, true);
tela.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.id === 'baixa') return baixa();
  if (!atual) return;
  if (b.dataset.a) return edita(b);
  if (b.dataset.ok) {
    try { som ||= new AudioContext(); som.resume(); } catch { /* sem som */ }
    const e = b.dataset.ok, i = +b.dataset.i, s = sessao(atual), x = campo(s, e, i); x.ok = !x.ok;
    if (x.ok && EX[e].kg) { const l = b.closest('.serie'); x.kg ??= lerNum($('[data-c=kg]', l).placeholder); x.reps ??= lerNum($('[data-c=reps]', l).placeholder); }
    salva();
    const bl = atual.blocos[+b.closest('.ex').dataset.bloco], it = bl.it.find(q => q[0] === e), y = scrollY;
    mostra(false); scrollTo(0, y); $(`[data-ok="${e}"][data-i="${i}"]`)?.focus({ preventScroll: true });
    fecharDesc(); if (x.ok && it[3] && (bl.circ ? it === bl.it.at(-1) : !emenda(bl, it))) descansa(it[3]);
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
  if (ev.target.dataset.a && atual) return edita(ev.target, ev.target.value);
  if (ev.target.id !== 'sobe' || !ev.target.files[0]) return;
  try {
    const novo = limpa(JSON.parse(await ev.target.files[0].text()));
    if (db.sessoes.length && !confirm('Isso substitui os registros deste celular pelos da cópia. Continuar?')) return;
    db = novo; Object.assign(EX, db.extras); salva(); mostra(); avisa('Cópia restaurada.');
  } catch { avisa('Este arquivo não é uma cópia válida do app.'); }
});

mostra();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
