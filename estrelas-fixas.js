/* ==========================================
   ESTRELAS FIXAS BRILHANTES — FERRAMENTA DE TESTE, só admin
   Método do Anônimo de 379 (edição Project Hindsight II-A; texto em português: Classica 32.2, 2019). A estrela conta no mapa quando
   (1) marca a hora do nascimento num dos quatro ângulos (nasce, culmina, se põe ou está no ponto debaixo da terra) ou
   (2) a Lua está no mesmo grau dela. Se a estrela marca o Ascendente ou o Meio do Céu e a Lua olha para ela (por signo), isso também aparece.
   Sem distância em graus: "marcar" é o mesmo grau inteiro do ângulo (o Anônimo fala em graus inteiros: "emerge com o 20º grau de Sagitário").
   O grau que o Anônimo dá é o do zodíaco que SOBE junto com a estrela (grau de 379, só identifica a estrela). Aqui o cálculo é feito no
   horizonte e no meridiano do lugar do nascimento, com a posição da estrela de hoje (Swiss Ephemeris, rota /api/estrelas do motor).

   Divisão: 1) cálculo sem tela (roda em Node: module.exports no fim)   2) textos   3) tela (iniciarModuloEstrelas)
   ========================================== */

const EF_SIGNOS = ['Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem', 'Libra', 'Escorpião', 'Sagitário', 'Capricórnio', 'Aquário', 'Peixes'];
const EF_MOTOR_URL = 'https://motor-astrologia.vercel.app';
const EF_RAD = Math.PI / 180;
const efNorm = (x) => ((x % 360) + 360) % 360;

/* funções de Ascendente/nutação vêm de retificacao-sizigia.js (no navegador são globais; em Node, require) */
function efRz() {
  if (typeof rzAngulos === 'function' && typeof rzNutacao === 'function') return { rzAngulos, rzNutacao };
  return require('./retificacao-sizigia.js');
}

/* ---------- Cálculo ---------- */

/* longitude/latitude eclípticas (graus) → ascensão reta e declinação (graus), com a obliquidade eps (graus) */
function efEquatorial(lon, lat, eps) {
  const l = lon * EF_RAD, b = lat * EF_RAD, e = eps * EF_RAD;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  return { ra: efNorm(ra / EF_RAD), dec: dec / EF_RAD };
}

/* grau do zodíaco no Meio do Céu e no Ascendente quando o tempo sideral (ramc, graus) é esse, na latitude lat */
function efAngulosDoRamc(ramc, lat, eps) {
  const r = ramc * EF_RAD, e = eps * EF_RAD;
  const mc = efNorm(Math.atan2(Math.sin(r), Math.cos(r) * Math.cos(e)) / EF_RAD);
  let asc = efNorm(Math.atan2(-Math.cos(r), Math.sin(e) * Math.tan(lat * EF_RAD) + Math.cos(e) * Math.sin(r)) / EF_RAD);
  if (efNorm(asc - mc) > 180) asc = efNorm(asc + 180);
  return { mc, asc };
}

/* os graus do zodíaco que acompanham a estrela: o que culmina com ela (mc; a estrela está no ponto debaixo quando esse mesmo grau está no
   ponto debaixo do mapa), o que nasce com ela (asc) e o que se põe com ela (dsc). asc e dsc são null quando a estrela nunca nasce
   (ou nunca se põe) naquela latitude. */
function efGrausDaEstrela(lon, lat, latGeo, eps) {
  const { ra, dec } = efEquatorial(lon, lat, eps);
  const mc = efAngulosDoRamc(ra, latGeo, eps).mc;
  const c = -Math.tan(latGeo * EF_RAD) * Math.tan(dec * EF_RAD);
  if (!(Math.abs(c) < 1)) return { mc, asc: null, dsc: null };
  const h = Math.acos(c) / EF_RAD;
  const asc = efAngulosDoRamc(ra - h, latGeo, eps).asc;
  const dsc = efNorm(efAngulosDoRamc(ra + h, latGeo, eps).asc + 180);
  return { mc, asc, dsc };
}

/* onde a estrela está no céu na hora do nascimento: altura acima do horizonte (graus; negativa = abaixo) e se está do lado do poente (hora angular > 0) */
function efAlturaDaEstrela(ms, latGeo, lonGeo, lon, lat, rz) {
  const jd = ms / 86400000 + 2440587.5, nut = rz.rzNutacao(jd);
  const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0);
  const ramc = efNorm(gmst + nut.dpsi * Math.cos(nut.eps * EF_RAD) + lonGeo);
  const { ra, dec } = efEquatorial(lon, lat, nut.eps);
  const h = efNorm(ramc - ra), H = h * EF_RAD;
  const alt = Math.asin(Math.sin(latGeo * EF_RAD) * Math.sin(dec * EF_RAD) + Math.cos(latGeo * EF_RAD) * Math.cos(dec * EF_RAD) * Math.cos(H)) / EF_RAD;
  return { alt, oeste: h < 180 };
}

const efSigno = (lon) => Math.floor(efNorm(lon) / 30);
const efMesmoGrau = (a, b) => a !== null && Math.floor(efNorm(a)) === Math.floor(efNorm(b));
/* aspecto por signo, de quem olha: sextil (2 signos), quadratura (3), trígono (4), oposição (6) */
const EF_ASPECTOS = { 2: 'sextil', 3: 'quadratura', 4: 'trígono', 6: 'oposição' };
function efAspectoPorSigno(lonA, lonB) {
  const d = Math.abs(efSigno(lonA) - efSigno(lonB));
  return EF_ASPECTOS[d > 6 ? 12 - d : d] || null;
}

/* entrada: { ms (UT do nascimento), lat, lon (leste +), lonLua, estrelas: { chave: { grau_absoluto, latitude } } }
   saída: lista (na ordem recebida) de { chave, lon, lat, marcas: [{tipo}], entra } */
function efCalcular(e) {
  const rz = efRz();
  const jd = e.ms / 86400000 + 2440587.5;
  const eps = rz.rzNutacao(jd).eps;
  const ang = rz.rzAngulos(e.ms, e.lat, e.lon);
  const grausMapa = { asc: ang.asc, mc: ang.mc, dsc: efNorm(ang.asc + 180), ic: efNorm(ang.mc + 180) };
  return Object.keys(e.estrelas).map(chave => {
    const s = e.estrelas[chave], lon = efNorm(s.grau_absoluto), lat = s.latitude;
    const g = efGrausDaEstrela(lon, lat, e.lat, eps);
    const marcas = [];
    ['asc', 'mc', 'dsc'].forEach(t => { if (efMesmoGrau(g[t], grausMapa[t])) marcas.push({ tipo: t }); });
    if (efMesmoGrau(g.mc, grausMapa.ic)) marcas.push({ tipo: 'ic' });   // no ponto debaixo: o grau que culmina com a estrela é o do ponto debaixo do mapa
    const noAngulo = marcas.length > 0;
    const sobeOuCulmina = marcas.some(m => m.tipo === 'asc' || m.tipo === 'mc');
    const luaGrau = e.lonLua !== undefined && e.lonLua !== null && Math.floor(efNorm(e.lonLua)) === Math.floor(lon);
    if (luaGrau) marcas.push({ tipo: 'luaGrau' });
    if (sobeOuCulmina && e.lonLua !== undefined && e.lonLua !== null && !luaGrau) {
      const asp = efAspectoPorSigno(e.lonLua, lon);
      if (asp) marcas.push({ tipo: 'luaOlha', aspecto: asp });
    }
    const { alt, oeste } = efAlturaDaEstrela(e.ms, e.lat, e.lon, lon, lat, rz);
    return { chave, lon, lat, graus: g, marcas, alt, oeste, entra: noAngulo || luaGrau };
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { efCalcular, efGrausDaEstrela, efEquatorial, efAlturaDaEstrela, efAngulosDoRamc, efAspectoPorSigno, efSigno };
}

/* ---------------------------------------------------------------- TEXTOS ---------------------------------------------------------------- */
/* Estrelas e significados do Anônimo de 379, agrupados pelo par de planetas, como no capítulo da apostila 7.
   chave = nome da estrela na Swiss Ephemeris (o que o motor devolve); nome = como o Anônimo a descreve. */
const EF_ANGULOS = {
  asc: { nome: 'Ascendente', efeito: 'Dá eminência.' },
  mc: { nome: 'Meio do Céu', efeito: 'Dá eminência, e prosperidade desde a juventude e na própria cidade.' },
  dsc: { nome: 'Descendente', efeito: 'Dá prosperidade no estrangeiro, na meia-idade, com casamento radiante e riqueza vinda de mulheres.' },
  ic: { nome: 'ponto debaixo da terra', efeito: 'Dá prosperidade na velhice e morte notável.' }
};

const EF_GRUPOS = [
  {
    titulo: 'Afrodite e Hermes',
    estrelas: [['Spica', 'Espiga'], ['Vega', 'Lira'], ['Fomalhaut', 'Boca do Peixe Austral'], ['Deneb', 'Cisne'], ['Alphecca', 'Coroa Boreal']],
    texto: ['Os nascidos assim são notáveis, favorecidos, estimados, estudiosos, filosóficos, eloquentes, criativos, amantes da música e das artes, devotados ao prazer e ao luxo, sagazes e generosos. Se Ares, a leste e acima da terra, olha para o lugar, tornam-se por vezes promíscuos e instáveis nos prazeres. Com Ares num ponto cardeal, ficam envolvidos em assuntos legais ou levados pelo desejo. Se Afrodite e Ares, no ponto subterrâneo ou no ocaso, olham a estrela, saem os castos e religiosos, com poucos filhos ou só filhas. Se Cronos olha, dá conhecedores de medicina e prognóstico e de livros obscuros e iniciações. Se Zeus olha no levante, dá grande sorte, glória, poder e autoridade.'],
    extras: {
      Spica: 'Faz hierofantes, sacerdotes, filósofos e intérpretes de mistérios, sobretudo na Grécia. Nos nascimentos femininos, faz sacerdotisas de Deméter, da Mãe dos deuses, de Core ou de Ísis. Quem evita certos alimentos é muito auxiliado pelos deuses. Ptolomeu dá à Espiga a natureza de Vênus e Marte.',
      Alphecca: 'Se sobe ou culmina, dá estimados, magistrados com direito a coroas, arcebispos, amigos de reis, corpos vigorosos, famosos e queridos por muitos.',
      Fomalhaut: 'Se sobe, dá poucos filhos, tardios ou só filhas, ou nenhum, e sobretudo eloquentes e bem-parecidos.'
    }
  },
  {
    titulo: 'Zeus e Ares',
    estrelas: [['Regulus', 'Coração do Leão'], ['Arcturus', 'Arcturo'], ['Altair', 'Águia'], ['Antares', 'Antares']],
    texto: ['Se sobem ou culminam, fazem estimados, comandantes, os que subjugam terras, cidades e povos, governantes, homens temíveis, líderes, generais, vitoriosos, flagelo dos inimigos, muito ricos, generosos e pródigos. Geralmente não morrem de boa morte. Gostam de caça e de cavalos e conhecem ou possuem quadrúpedes.'],
    extras: {
      Regulus: 'Valens descreve a estrela do peito de Leão como ardente e sufocante.',
      Antares: 'O Anônimo diz que ela e as Híades, que ficam em signos opostos, têm força dupla. Antares no Descendente, que é o lugar do casamento, dá grande prosperidade e riqueza por mulheres. As mulheres desses nativos são admiradas e muito ricas, mas não longevas.'
    }
  },
  {
    titulo: 'Zeus e Cronos',
    estrelas: [['Rigel', 'Extremidade da perna esquerda de Órion'], ['Alnilam', 'Meio do cinturão de Órion'], ['Menkalinan', 'Ombro direito do Auriga'], ['Rukbat', 'Joelho de Sagitário'], ['Algol', 'Górgona de Perseu']],
    texto: ['Os nascidos assim têm muitas posses, são muito ricos, adquirem bens em várias regiões e cidades, amam o campo e sabem construir casas. Se a Lua vê uma delas subindo ou culminando de dia, o caráter é virtuoso: respeitam os idosos, são generosos, tolerantes, sensíveis, prudentes e amigos dos parentes. A do joelho de Sagitário e a do ombro do Auriga, subindo ou culminando, dão os que trabalham com quadrúpedes ou carruagens, ou governam cavalos e condução.'],
    extras: {}
  },
  {
    titulo: 'Ares',
    estrelas: [['Sirius', 'Cão (Sirius)'], ['Pollux', 'Cabeça do gêmeo seguinte']],
    texto: ['Subindo em nascimento noturno: governantes, temíveis, ativos, impulsivos, irascíveis, teimosos, despóticos, líderes militares. Subindo em nascimento diurno: insolentes, cruéis, sem misericórdia, precipitados, vorazes, bêbados. Culminando: sensatos e misericordiosos. Em todos os casos, não têm bela morte.'],
    extras: {
      Sirius: 'Ptolomeu dá a Sirius a natureza de Júpiter e um pouco de Marte. Valens usa o nascer de Sirius para marcar o ano e o senhor do ano.'
    }
  },
  {
    titulo: 'Zeus e Hermes',
    estrelas: [['Zubeneschamali', 'Garra boreal do Escorpião'], ['Castor', 'Cabeça do gêmeo anterior']],
    texto: ['Os nascidos assim gostam de falar, são eruditos, oradores, poetas, amantes de música e beleza, astutos, capazes em muitas atividades, dignos, pios, religiosos, bons nos negócios, afortunados por receber presentes de ouro e prata, generosos mesmo nas desgraças. Isso vale sobretudo em nascimento diurno. Em nascimento noturno, saem os falsos sábios, fanfarrões, intérpretes, instruídos, de boa memória, didáticos e de desejos puros.'],
    extras: {}
  },
  {
    titulo: 'Ares e Hermes',
    estrelas: [['Bellatrix', 'Ombro dianteiro de Órion'], ['Procyon', 'Prócion'], ['Betelgeuse', 'Ombro direito de Órion'], ['Alpheratz', 'Estrela comum do Cavalo e de Andrômeda']],
    texto: ['Em nascimento noturno: comandantes, temíveis, enérgicos, versáteis, sábios, intrometidos, eloquentes, enganadores, bem-sucedidos, insaciáveis nos desejos, perjuros. Em nascimento diurno: audazes, cruéis, falsos, ladrões, ímpios, sem amigos, impostores, assassinos, feiticeiros, e por vezes sem belo fim.'],
    extras: {}
  },
  {
    titulo: 'Zeus e Afrodite',
    estrelas: [['Rigil Kentaurus', 'Pé direito do Centauro'], ['Acamar', 'Última do Rio']],
    texto: ['Os nascidos assim são puros, devotados ao prazer, amantes do belo, da música e de presentes, pios, prudentes, bons ouvintes e conselheiros, de ânimo majestoso e boa sorte com mulheres. Gostam de fama, são belos, de preferência louros, de corpo delicado. Isso vale sobretudo se as estrelas olham a Lua.'],
    extras: {}
  },
  {
    titulo: 'Cronos e Afrodite',
    estrelas: [['Denebola', 'Cauda do Leão'], ['Zosma', 'Quadris do Leão'], ['Alphard', 'Hidra']],
    texto: ['Os nascidos assim são afortunados, com muitas posses, muito notáveis, emotivos, agem de modo abominável e falam suavemente. Amam dançar. Com a idade adotam alguma prática religiosa e são reverenciados por religião ou autocontrole. Afastam-se de certos alimentos, entendem de livros ocultos e são amantes dos céus. Têm olhos sobretudo cinzentos ou azulados e boa aparência.'],
    extras: {}
  },
  {
    titulo: 'Ares e Afrodite',
    estrelas: [['Aldebaran', 'Híades']],
    texto: ['Os nascidos são bastante afortunados e ricos e governam regiões e cidades. Como é a estrela mais fácil de reconhecer em todo o cosmos, nasce mais brilhante, e quem nasce no levante dela é o mais reputado, notório e rico de todos. Isso vale em especial com a Lua no mesmo grau. É, junto com Antares, a única de força dupla. Subindo, dá irados, ardentes nos desejos e variados nos prazeres amorosos. Ptolomeu dá a Aldebarã, a brilhante das Híades, a natureza de Marte.'],
    extras: {}
  }
];

/* chave → { nome, grupo, extra } */
const EF_POR_CHAVE = {};
EF_GRUPOS.forEach(g => g.estrelas.forEach(([chave, nome]) => { EF_POR_CHAVE[chave] = { chave, nome, grupo: g, extra: g.extras[chave] || null }; }));
const efRotulo = (chave) => { const e = EF_POR_CHAVE[chave]; return e.nome === chave ? chave : `${e.nome} (${chave})`; };

/* ---------------------------------------------------------------- TELA ---------------------------------------------------------------- */
let efUltimo = null;
const efMemoria = {};

function efAssinatura() {
  if (typeof currentMoment === 'undefined' || !currentMoment || typeof currentGeo === 'undefined' || !currentGeo) return null;
  return [currentMoment.getTime(), currentGeo.lat, currentGeo.lon, currentGeo.fuso].join('|');
}

/* pergunta ao motor a posição das estrelas no instante do nascimento (UT) */
async function efBuscarPosicoes(ms) {
  const d = new Date(Math.round(ms / 60000) * 60000), p2 = (n) => String(n).padStart(2, '0');
  const url = `${EF_MOTOR_URL}/api/estrelas?data=${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}&hora=${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}&fuso=0`;
  const r = await fetch(url);
  if (!r.ok) throw new Error('Motor de astrologia indisponível (' + r.status + ')');
  const j = await r.json();
  if (!j || j.sucesso === false) throw new Error((j && j.erro) || 'Erro no motor de astrologia');
  return j.estrelas;
}

function efLerMapa() {
  if (typeof currentCalculatedData === 'undefined' || !currentCalculatedData) return { erro: 'Abra um mapa.' };
  if (window.mapaTemHorario === false) return { erro: 'As estrelas precisam do horário do mapa.' };
  const m = currentMoment, g = currentGeo;
  const fuso = (g.fuso !== undefined) ? g.fuso : Math.round(g.lon / 15);
  const ms = Date.UTC(m.getFullYear(), m.getMonth(), m.getDate(), m.getHours(), m.getMinutes()) - fuso * 3600000;
  const lua = currentCalculatedData['Lua'];
  return { ms, lat: g.lat, lon: g.lon, lonLua: lua ? lua.grau_absoluto : null };
}

/* devolve a lista calculada para o mapa em tela (guarda por mapa/horário) */
async function efResultadoDoMapa() {
  const e = efLerMapa();
  if (e.erro) return { erro: e.erro };
  const ass = efAssinatura();
  if (ass && efMemoria[ass]) return efMemoria[ass];
  e.estrelas = await efBuscarPosicoes(e.ms);
  const lista = efCalcular(e);
  const r = { lista };
  if (ass) efMemoria[ass] = r;
  return r;
}

function efPosTexto(lon) {
  const l = efNorm(lon), s = Math.floor(l / 30), g = l - s * 30, gi = Math.floor(g), mi = Math.floor((g - gi) * 60);
  return `${gi}°${String(mi).padStart(2, '0')}′ ${EF_SIGNOS[s]}`;
}

function efTextoMarca(m) {
  if (EF_ANGULOS[m.tipo]) return `Marca o ${EF_ANGULOS[m.tipo].nome}. ${EF_ANGULOS[m.tipo].efeito}`;
  if (m.tipo === 'luaGrau') return 'A Lua está no mesmo grau dela, que é a força máxima.';
  if (m.tipo === 'luaOlha') return `A Lua olha para ela (${m.aspecto}, por signo).`;
  return '';
}

function efMontarEstrela(r) {
  const info = EF_POR_CHAVE[r.chave];
  const marcas = r.marcas.map(m => `<p style="margin:0 0 6px; color:var(--preto-tinta);">${escapeHtml(efTextoMarca(m))}</p>`).join('');
  return `
    <div class="cartao" style="padding:12px 14px; font-size:13px;">
      <div style="font-weight:700; margin-bottom:2px;">${escapeHtml(efRotulo(r.chave))}</div>
      <div style="margin-bottom:8px; color:var(--preto-tinta);">${escapeHtml(efPosTexto(r.lon))} · ${escapeHtml(info.grupo.titulo)}</div>
      ${marcas}
      <p style="margin:6px 0 0; color:var(--preto-tinta);">${escapeHtml(info.grupo.texto[0])}</p>
      ${info.extra ? `<p style="margin:6px 0 0; color:var(--preto-tinta);">${escapeHtml(info.extra)}</p>` : ''}
    </div>`;
}

function efMontarLista() {
  const topo = 'border-top: var(--contorno-fino) solid var(--azul-egipcio-claro);';
  return EF_GRUPOS.map(g => `
    <div class="cartao" style="padding:12px 14px; font-size:13px;">
      <div style="font-weight:700; margin-bottom:6px;">${escapeHtml(g.titulo)} (${g.estrelas.length} ${g.estrelas.length === 1 ? 'estrela' : 'estrelas'})</div>
      <p style="margin:0 0 6px; color:var(--preto-tinta);">${g.estrelas.map(([c]) => escapeHtml(efRotulo(c))).join(' · ')}</p>
      <p style="margin:0 0 6px; color:var(--preto-tinta);">${escapeHtml(g.texto[0])}</p>
      ${g.estrelas.filter(([c]) => g.extras[c]).map(([c]) => `<p style="margin:0 0 6px; color:var(--preto-tinta);"><span style="font-weight:700;">${escapeHtml(efRotulo(c))}:</span> ${escapeHtml(g.extras[c])}</p>`).join('')}
    </div>`).join('');
}

function efMontarResultado(res) {
  const topo = 'border-top: var(--contorno-fino) solid var(--azul-egipcio-claro);';
  const ativas = res.lista.filter(r => r.entra);
  return `
    <h3 class="titulo-secao">Neste mapa</h3>
    <p style="margin:0 0 10px; font-size:13px; color:var(--terracota);">A estrela não está no ângulo do mapa: ela nasce, culmina ou se põe no mesmo instante em que o grau desse ângulo. Por isso o grau dela no zodíaco é diferente. Com a Lua conta o grau da própria estrela.</p>
    <div class="grade-linhas" style="margin-bottom:22px; ${topo}">${ativas.length ? ativas.map(efMontarEstrela).join('') : '<div class="cartao texto-apagado" style="padding:12px 14px; font-size:13px;">Nenhuma estrela marca este mapa.</div>'}</div>
    <h3 class="titulo-secao">As estrelas do Anônimo</h3>
    <div class="grade-linhas" style="${topo}">${efMontarLista()}</div>`;
}

async function efExecutar() {
  const area = document.getElementById('efResultado');
  if (!area) return;
  const e = efLerMapa();
  if (e.erro) { area.innerHTML = `<div style="font-size:13px; font-weight:600; text-align:center; padding:16px 0;">${escapeHtml(e.erro)}</div>`; return; }
  area.innerHTML = '<div class="texto-apagado" style="text-align:center; padding:16px 0; font-size:13px;">Calculando...</div>';
  try {
    const res = await efResultadoDoMapa();
    if (res.erro) throw new Error(res.erro);
    efUltimo = res;
    if (document.getElementById('efResultado') === area) area.innerHTML = efMontarResultado(res);
  } catch (err) {
    console.error(err);
    if (document.getElementById('efResultado') === area) area.innerHTML = `<div style="color:var(--terracota); font-weight:700; font-size:13px;">Não foi possível calcular: ${escapeHtml(err.message || String(err))}</div>`;
  }
}

/* põe em currentCalculatedData.estrelas as estrelas que marcam o mapa (a roda desenha o pontinho e o nome em TODAS as mandalas do mapa natal) */
async function estrelasAtualizarMapa() {
  if (typeof usuarioEhAdmin === 'function' && !usuarioEhAdmin()) return;
  const dados = currentCalculatedData, ass = efAssinatura();
  if (!dados || !ass) return;
  let ativas = [];
  try {
    const res = await efResultadoDoMapa();
    if (res.lista) ativas = res.lista.filter(r => r.entra).map(r => ({ nome: r.chave, lon: r.lon, lat: r.lat, alt: r.alt, oeste: r.oeste }));
  } catch (err) { console.warn('Estrelas: não foi possível marcar na mandala', err); return; }
  if (ass !== efAssinatura() || dados !== currentCalculatedData) return;   // outro mapa chegou enquanto calculava
  const antes = JSON.stringify(dados.estrelas || []);
  dados.estrelas = ativas;
  if (antes === JSON.stringify(ativas)) return;
  if (typeof descartarModulosGuardados === 'function') descartarModulosGuardados();
  const mod = window.moduloTecnicoAtivo || 'mandala';
  if ((mod === 'mandala' || mod === 'radix') && typeof renderMandala === 'function') renderMandala();
}

function iniciarModuloEstrelas() {
  const container = document.getElementById('mandala-container');
  if (!container) return;
  container.innerHTML = `
    <div style="width: 100%; display: flex; flex-direction: column;">
      <div id="ef-container" class="painel" style="width: 100%;">
        <div class="cabeca-ferramenta"><h3 class="titulo-ferramenta">Estrelas fixas</h3></div>
        <div style="text-align:center; margin-bottom:8px;"><span class="selo">ferramenta de teste</span></div>
        ${(typeof montarCabecalhoMandalaImagemHTML === 'function' && typeof currentCalculatedData !== 'undefined' && currentCalculatedData) ? montarCabecalhoMandalaImagemHTML(currentCalculatedData, null, { tintaSobreFolha: true }) : ''}
        <hr class="divisa">
        <style>#efResultado .grade-linhas:last-child > :last-child { border-bottom: 0; }</style>
        <div id="efResultado"></div>
        <hr class="divisa-fim" style="margin-top:0;">
      </div>
    </div>`;
  efUltimo = null;
  efExecutar();
}
if (typeof window !== 'undefined') Object.assign(window, { estrelasAtualizarMapa, iniciarModuloEstrelas, efExecutar, efResultadoDoMapa });
