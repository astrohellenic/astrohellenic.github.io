/* ==========================================
   ACHADOR DE HORÁRIO PELA SIZÍGIA PRÉ-NATAL (retificação pelos antigos)
   Fontes: Ptolomeu, Tetrabiblos III.2; Hefestião, Apotelesmatika II.2; Valens, Antologias I.5 e I.9.
   Zodíaco tropical, signos inteiros, termos egípcios (sem termos medievais).

   Não entram, de propósito: os métodos aproximados do Ascendente sem hora (Hefestião II.1 e II.2, Anúbio — o tradutor avisa que o
   texto pode estar corrompido e todos os nascidos no mesmo dia dariam o mesmo Ascendente) e o cálculo da concepção (quase circular,
   não distingue horários).

   Divisão do arquivo:
   1) cálculo (sem tela, roda em Node: ver module.exports no fim)
        - dignidades e contagem das vias (Ptolomeu/Hefestião) e regra de Valens I.5;
        - Ascendente e Meio do Céu em qualquer instante (fórmula própria: tempo sideral + nutação), busca do instante em que cada um
          chega a um grau, Fortuna e a hora em que ela muda de signo;
        - rzCalcular(): junta tudo; as posições dos planetas vêm do motor (Swiss Ephemeris, motor-astrologia.vercel.app), injetado.
   2) tela (iniciarModuloRetificacaoSizigia)
   ========================================== */

const RZ_SIGNOS = ['Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem', 'Libra', 'Escorpião', 'Sagitário', 'Capricórnio', 'Aquário', 'Peixes'];

/* chave do motor (planetas.<chave>) de cada planeta */
const RZ_PLANETAS = {
  Sun:     { nome: 'Sol',      motor: 'Sol' },
  Moon:    { nome: 'Lua',      motor: 'Lua' },
  Mercury: { nome: 'Mercúrio', motor: 'Mercurio' },
  Venus:   { nome: 'Vênus',    motor: 'Venus' },
  Mars:    { nome: 'Marte',    motor: 'Marte' },
  Jupiter: { nome: 'Júpiter',  motor: 'Jupiter' },
  Saturn:  { nome: 'Saturno',  motor: 'Saturno' }
};
const RZ_ORDEM = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

/* Senhor do signo (domicílio) */
const RZ_DOMICILIO = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
/* Signo de exaltação de cada planeta */
const RZ_EXALTACAO = { Sun: 0, Moon: 1, Mercury: 5, Venus: 11, Mars: 9, Jupiter: 3, Saturn: 6 };
/* Os três senhores de cada trígono (tabela de Doroteu — A CONFIRMAR). Índice = signo % 4: fogo, terra, ar, água. Qualquer dos três conta. */
const RZ_TRIPLICIDADE = [
  ['Sun', 'Jupiter', 'Saturn'],
  ['Venus', 'Moon', 'Mars'],
  ['Saturn', 'Mercury', 'Jupiter'],
  ['Venus', 'Mars', 'Moon']
];
const RZ_ELEMENTO = ['fogo', 'terra', 'ar', 'água'];
/* Aspectos por signos inteiros: distância em signos → nome */
const RZ_ASPECTOS = { 0: 'conjunção', 2: 'sextil', 3: 'quadratura', 4: 'trígono', 6: 'oposição' };
const RZ_SIMBOLO_TERMO = { '♃': 'Jupiter', '♀': 'Venus', '☿': 'Mercury', '♂': 'Mars', '♄': 'Saturn' };

/* ---------- posições na eclíptica ---------- */
function rzNorm360(x) { return ((x % 360) + 360) % 360; }
function rzSignoDe(lon) { return Math.floor(rzNorm360(lon) / 30) % 12; }
function rzDistAng(a, b) { const d = Math.abs(rzNorm360(a) - rzNorm360(b)); return d > 180 ? 360 - d : d; }

/* "7°57′ Capricórnio" a partir de uma longitude. Os minutos são arredondados; 59,6′ vira o grau seguinte (e 29°59,6′ vira o signo seguinte). */
function rzFmtPos(lon, comSigno) {
  let total = Math.round(rzNorm360(lon) * 60);        // arco-minutos
  if (total >= 21600) total -= 21600;
  const signo = Math.floor(total / 1800);
  const resto = total - signo * 1800;
  const g = Math.floor(resto / 60), m = resto % 60;
  return `${g}°${String(m).padStart(2, '0')}′` + (comSigno === false ? '' : ' ' + RZ_SIGNOS[signo]);
}
/* grau do signo e minutos, sem signo ("7°57′") */
function rzFmtGrau(grauNoSigno) { return rzFmtPos(grauNoSigno, false); }

/* ---------- termos egípcios (lidos da tabela do site, mandala.js: uma só definição) ---------- */
function rzTermoSenhor(lon) {
  const s = rzSignoDe(lon);
  const g = rzNorm360(lon) - s * 30;
  const tab = (typeof EGYPTIAN_TERMS !== 'undefined') ? EGYPTIAN_TERMS : null;
  if (!tab || !tab[s]) throw new Error('Tabela de termos egípcios não carregada');
  const faixa = tab[s].find(t => g < t.deg) || tab[s][tab[s].length - 1];
  return RZ_SIMBOLO_TERMO[faixa.p];
}

/* ---------- Ptolomeu/Hefestião: contagem das cinco vias ----------
   Cada planeta ganha 1 ponto por via que o liga ao ponto: triplicidade (qualquer dos 3 senhores do trígono), domicílio, exaltação,
   termo egípcio e aspecto por signos (conjunção, sextil, quadratura, trígono, oposição). */
function rzVias(id, lonPlaneta, lonPonto) {
  const sPonto = rzSignoDe(lonPonto), sPlan = rzSignoDe(lonPlaneta);
  const aspecto = RZ_ASPECTOS[Math.min((sPlan - sPonto + 12) % 12, (sPonto - sPlan + 12) % 12)] || null;
  const vias = {
    triplicidade: RZ_TRIPLICIDADE[sPonto % 4].includes(id),
    domicilio: RZ_DOMICILIO[sPonto] === id,
    exaltacao: RZ_EXALTACAO[id] === sPonto,
    termo: rzTermoSenhor(lonPonto) === id,
    aspecto
  };
  vias.total = (vias.triplicidade ? 1 : 0) + (vias.domicilio ? 1 : 0) + (vias.exaltacao ? 1 : 0) + (vias.termo ? 1 : 0) + (aspecto ? 1 : 0);
  return vias;
}

/* Desempate de Ptolomeu: dois horários a até tantos minutos um do outro contam como "próximos" (não está em Ptolomeu; erro normal de registro de horário) */
const RZ_LIMITE_PROXIMO_MIN = 15;

/* posicoes: { Sun: lon, Moon: lon, ... } → { linhas: [{id, lon, vias}], vencedores: [ids] } (empate: todos os empatados) */
function rzContagem(posicoes, lonPonto) {
  const linhas = RZ_ORDEM.filter(id => posicoes[id] !== undefined).map(id => ({ id, lon: posicoes[id], vias: rzVias(id, posicoes[id], lonPonto) }));
  const max = Math.max.apply(null, linhas.map(l => l.vias.total));
  return { linhas, max, vencedores: linhas.filter(l => l.vias.total === max).map(l => l.id) };
}

/* Valens I.5: o senhor do termo e o senhor do signo do ponto */
function rzValens(lonPonto) {
  return { termo: rzTermoSenhor(lonPonto), signo: RZ_DOMICILIO[rzSignoDe(lonPonto)] };
}

/* ---------- Ascendente e Meio do Céu em qualquer instante ----------
   Tempo sideral aparente (média + nutação) e obliquidade verdadeira; nutação em longitude e obliquidade pela série IAU 1980
   (20 maiores termos, erro abaixo de 0,05″). Conferido contra o Swiss Ephemeris (swe.houses) em centenas de casos. */
const RZ_NUTACAO = [ // D, M, M', F, Ω,  Δψ (0,0001″), Δψ·T, Δε (0,0001″), Δε·T
  [0, 0, 0, 0, 1, -171996, -174.2, 92025, 8.9], [-2, 0, 0, 2, 2, -13187, -1.6, 5736, -3.1], [0, 0, 0, 2, 2, -2274, -0.2, 977, -0.5],
  [0, 0, 0, 0, 2, 2062, 0.2, -895, 0.5], [0, 1, 0, 0, 0, 1426, -3.4, 54, -0.1], [0, 0, 1, 0, 0, 712, 0.1, -7, 0],
  [-2, 1, 0, 2, 2, -517, 1.2, 224, -0.6], [0, 0, 0, 2, 1, -386, -0.4, 200, 0], [0, 0, 1, 2, 2, -301, 0, 129, -0.1],
  [-2, -1, 0, 2, 2, 217, -0.5, -95, 0.3], [-2, 0, 1, 0, 0, -158, 0, 0, 0], [-2, 0, 0, 2, 1, 129, 0.1, -70, 0],
  [0, 0, -1, 2, 2, 123, 0, -53, 0], [2, 0, 0, 0, 0, 63, 0, 0, 0], [0, 0, 1, 0, 1, 63, 0.1, -33, 0],
  [2, 0, -1, 2, 2, -59, 0, 26, 0], [0, 0, -1, 0, 1, -58, -0.1, 32, 0], [0, 0, 1, 2, 1, -51, 0, 27, 0],
  [-2, 0, 2, 0, 0, 48, 0, 0, 0], [0, 0, -2, 2, 1, 46, 0, -24, 0]
];
function rzJD(ms) { return ms / 86400000 + 2440587.5; }

function rzNutacao(jd) {
  const T = (jd - 2451545.0) / 36525, rad = Math.PI / 180;
  const D = 297.85036 + 445267.111480 * T - 0.0019142 * T * T + T * T * T / 189474;
  const M = 357.52772 + 35999.050340 * T - 0.0001603 * T * T - T * T * T / 300000;
  const Mp = 134.96298 + 477198.867398 * T + 0.0086972 * T * T + T * T * T / 56250;
  const F = 93.27191 + 483202.017538 * T - 0.0036825 * T * T + T * T * T / 327270;
  const Om = 125.04452 - 1934.136261 * T + 0.0020708 * T * T + T * T * T / 450000;
  let dpsi = 0, deps = 0;
  for (const t of RZ_NUTACAO) {
    const arg = (t[0] * D + t[1] * M + t[2] * Mp + t[3] * F + t[4] * Om) * rad;
    dpsi += (t[5] + t[6] * T) * Math.sin(arg);
    deps += (t[7] + t[8] * T) * Math.cos(arg);
  }
  const epsMedia = 23 + 26 / 60 + 21.448 / 3600 - (46.8150 * T + 0.00059 * T * T - 0.001813 * T * T * T) / 3600;
  return { dpsi: dpsi * 0.0001 / 3600, eps: epsMedia + deps * 0.0001 / 3600 };   // graus; eps = obliquidade verdadeira
}

/* { asc, mc } em graus (0–360) no instante ms (UT, ms desde 1970), latitude e longitude LESTE em graus */
function rzAngulos(ms, lat, lon) {
  const jd = rzJD(ms), T = (jd - 2451545.0) / 36525, rad = Math.PI / 180;
  const nut = rzNutacao(jd);
  const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T - T * T * T / 38710000;
  const ramc = rzNorm360(gmst + nut.dpsi * Math.cos(nut.eps * rad) + lon) * rad;
  const eps = nut.eps * rad;
  const mc = rzNorm360(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) / rad);
  let asc = rzNorm360(Math.atan2(-Math.cos(ramc), Math.sin(eps) * Math.tan(lat * rad) + Math.cos(eps) * Math.sin(ramc)) / rad);
  if (rzNorm360(asc - mc) > 180) asc = rzNorm360(asc + 180);      // o Ascendente fica de 0° a 180° à frente do Meio do Céu
  return { asc, mc };
}

/* Instantes em [deMs, ateMs] em que o Ascendente ('asc') ou o Meio do Céu ('mc') chega ao GRAU `grau` (0 ≤ grau < 30) de QUALQUER signo.
   Devolve [{ ms, signo }] em ordem. Os dois sobem sempre no mesmo sentido, então basta ver o "grau no signo" passar de baixo pra cima. */
function rzCruzamentos(tipo, grau, deMs, ateMs, lat, lon, passoMs) {
  const passo = passoMs || 30000;
  const f = (ms) => { const a = rzAngulos(ms, lat, lon)[tipo]; return { a, d: (((a % 30) - grau + 15) % 30 + 30) % 30 - 15 }; };
  const saida = [];
  let t0 = deMs, p = f(t0);
  for (let t1 = deMs + passo; t1 <= ateMs + passo; t1 += passo) {
    const c = f(t1);
    if (p.d < 0 && c.d >= 0 && c.d - p.d < 15) {
      let a = t0, b = t1;
      for (let i = 0; i < 40; i++) { const m = (a + b) / 2; const fm = f(m); if (fm.d < 0 && fm.d - p.d < 15) a = m; else b = m; }
      const ms = (a + b) / 2;
      if (ms >= deMs && ms <= ateMs) saida.push({ ms, signo: rzSignoDe(f(ms).a) });
    }
    t0 = t1; p = c;
  }
  return saida;
}

/* ---------- Sol e Lua entre as amostras do motor (para a Fortuna) ----------
   O motor devolve 0,01° por consulta: ajusta-se um polinômio (mínimos quadrados) às amostras em vez de ligá-las ponto a ponto. */
function rzAjustePoli(amostras, grau) {
  const xs = amostras.map(a => a.t), t0 = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
  const h = (Math.max.apply(null, xs) - Math.min.apply(null, xs)) / 2 || 1;
  const ys = []; let ant = amostras[0].lon, off = 0;
  amostras.forEach(a => { let d = a.lon - ant; if (d > 180) off -= 360; else if (d < -180) off += 360; ys.push(a.lon + off); ant = a.lon; });
  const n = grau + 1, A = [];
  for (let i = 0; i < n; i++) A.push(new Array(n + 1).fill(0));
  amostras.forEach((a, k) => {
    const x = (a.t - t0) / h;
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] += Math.pow(x, i + j); A[i][n] += Math.pow(x, i) * ys[k]; }
  });
  for (let i = 0; i < n; i++) {                               // eliminação de Gauss com pivô
    let mx = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[mx][i])) mx = r;
    [A[i], A[mx]] = [A[mx], A[i]];
    for (let r = i + 1; r < n; r++) { const k = A[r][i] / A[i][i]; for (let c = i; c <= n; c++) A[r][c] -= k * A[i][c]; }
  }
  const c = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = A[i][n]; for (let j = i + 1; j < n; j++) s -= A[i][j] * c[j]; c[i] = s / A[i][i]; }
  return (ms) => { const x = (ms - t0) / h; let y = 0; for (let i = n - 1; i >= 0; i--) y = y * x + c[i]; return rzNorm360(y); };
}

/* ---------- Fortuna ---------- */
/* Fortuna num instante: dia (Sol acima do horizonte) = Asc + Lua − Sol; noite = Asc + Sol − Lua. sol/lua: funções ms → longitude. */
function rzFortunaEm(ms, lat, lon, sol, lua) {
  const { asc } = rzAngulos(ms, lat, lon);
  const s = sol(ms), l = lua(ms);
  const diurno = rzNorm360(s - asc) >= 180;                 // Sol entre o Descendente e o Ascendente, passando pelo Meio do Céu = acima do horizonte
  return { lon: rzNorm360(diurno ? asc + l - s : asc + s - l), diurno };
}

/* Quando a Fortuna entrou no signo em que está em ms e quando sai dele (procura até `maxMs` pra cada lado; null se não achar) */
function rzFortunaTroca(ms, lat, lon, sol, lua, maxMs) {
  const limite = maxMs || 6 * 3600000, passo = 20000;
  const signo0 = rzSignoDe(rzFortunaEm(ms, lat, lon, sol, lua).lon);
  const ache = (dir) => {
    for (let dt = passo; dt <= limite; dt += passo) {
      const t = ms + dir * dt;
      if (rzSignoDe(rzFortunaEm(t, lat, lon, sol, lua).lon) !== signo0) {
        let a = ms + dir * (dt - passo), b = t;                // a: ainda no signo; b: já fora
        for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (rzSignoDe(rzFortunaEm(m, lat, lon, sol, lua).lon) === signo0) a = m; else b = m; }
        return (a + b) / 2;
      }
    }
    return null;
  };
  return { entra: ache(-1), sai: ache(1) };
}

/* ---------- Motor (Swiss Ephemeris, motor-astrologia) ---------- */
const RZ_MOTOR_URL = 'https://motor-astrologia.vercel.app';

/* Pergunta ao motor o céu num instante UT (ms). A API recebe data e HH:MM com fuso 0, então a consulta é sempre em UT, arredondada ao minuto.
   Devolve uma função async (ms) → JSON do motor (com cache por minuto). fetchFn: padrão `fetch`. */
function rzMotorHttp(lat, lon, base, fetchFn) {
  const cache = new Map();
  const f = fetchFn || ((typeof fetch === 'function') ? fetch.bind(globalThis) : null);
  return function consultar(ms) {
    const min = Math.round(ms / 60000);
    if (cache.has(min)) return cache.get(min);
    const d = new Date(min * 60000);
    const p2 = (n) => String(n).padStart(2, '0');
    const url = `${base || RZ_MOTOR_URL}/api/index?data=${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}&hora=${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}&fuso=0&lat=${lat}&lon=${lon}`;
    const prom = f(url).then(r => { if (!r.ok) throw new Error('Motor de astrologia indisponível (' + r.status + ')'); return r.json(); })
      .then(j => { if (!j || j.sucesso === false) throw new Error((j && j.erro) || 'Erro no motor de astrologia'); return j; });
    prom.catch(() => cache.delete(min));
    cache.set(min, prom);
    return prom;
  };
}

/* ---------- Cálculo completo ----------
   Parte SEMPRE de um mapa salvo, com o horário dele (aproximado): a sizígia, a posição dos planetas, o Ascendente e o Meio do Céu
   aproximados e o signo que sobe saem desse horário. O resultado é o horário em que o Ascendente (ou o Meio do Céu, pela regra de
   Ptolomeu e Hefestião) chega ao grau do planeta, buscado no signo que sobe no horário do mapa.
   entrada: { ano, mes, dia, hora, min (data e hora LOCAIS do mapa), lat, lon (lon leste +), fuso (horas, ex.: -3) }
   motor: async (ms UT) → JSON do motor (rzMotorHttp). Devolve o resultado com tudo que a tela mostra. */
async function rzCalcular(entrada, motor) {
  const { ano, mes, dia, hora, min, lat, lon, fuso } = entrada;
  const tMs = Date.UTC(ano, mes - 1, dia, hora, min, 0) - fuso * 3600000;
  const avisos = [];
  if (Math.abs(lat) > 66) avisos.push('Latitude acima do círculo polar: o Ascendente pode não subir em ordem; confira os horários.');

  // 1) última sizígia antes do nascimento, e o céu no horário do mapa
  const jT = await motor(tMs);
  const sT = jT.sizigia;
  if (!sT || sT.jd_ut === undefined) throw new Error('O motor não devolveu a sizígia');
  const sizMs = (sT.jd_ut - 2440587.5) * 86400000;

  // 2) ponto da sizígia. Lua nova: a conjunção, sem escolha. Lua cheia: o luminar que está ACIMA do horizonte no instante da sizígia, no local de
  //    nascimento (Ptolomeu III.2: "a das duas que está acima da Terra"); há sempre um só, porque estão opostos. Lua acima = lugar da Lua;
  //    Lua abaixo = lugar do Sol (grau oposto). O horizonte do mapa natal não entra nessa escolha.
  const angT = rzAngulos(tMs, lat, lon);
  const sizAng = rzAngulos(sizMs, lat, lon);
  const luaNaSizigia = rzNorm360(sT.grau_absoluto);
  const nova = sT.tipo === 'Lua Nova';
  let luminar = 'Lua', pontoLon = luaNaSizigia;
  const luaAcima = rzNorm360(luaNaSizigia - sizAng.asc) >= 180;
  if (!nova && !luaAcima) { luminar = 'Sol'; pontoLon = rzNorm360(luaNaSizigia + 180); }
  const sizigia = { tipo: sT.tipo, ms: sizMs, luminar, lon: pontoLon, luaLon: luaNaSizigia, luaAcima, valensNoLugarDaLua: !nova ? luaNaSizigia : null };

  // 3) posição dos planetas no horário do mapa
  const posicoes = {}, retro = {};
  RZ_ORDEM.forEach(id => { const o = jT.planetas[RZ_PLANETAS[id].motor]; posicoes[id] = rzNorm360(o.grau_absoluto); retro[id] = !!o.retrogrado; });

  // 4) candidatos pelas duas regras
  const contagem = rzContagem(posicoes, pontoLon);
  const valens = rzValens(pontoLon);

  // 5) o planeta define só o GRAU (grau e minutos). O signo é o mais próximo do horário informado (= do Ascendente presumido, em ascensões):
  //    calcula-se o horário em que o grau sobe (ou culmina) em CADA um dos 12 signos e escolhe-se o que cai mais perto do horário do mapa.
  const quando = (tipo, grau) => {
    const todos = rzCruzamentos(tipo, grau, tMs - 12 * 3600000, tMs + 12 * 3600000, lat, lon);   // 24 h: cada signo aparece ao menos uma vez
    const porSigno = new Map();
    todos.forEach(c => { const ant = porSigno.get(c.signo); if (!ant || Math.abs(c.ms - tMs) < Math.abs(ant.ms - tMs)) porSigno.set(c.signo, c); });
    const lista = Array.from(porSigno.values()).sort((x, y) => x.ms - y.ms);
    const escolhido = lista.slice().sort((x, y) => Math.abs(x.ms - tMs) - Math.abs(y.ms - tMs))[0] || null;
    return { escolhido, lista };
  };
  const candidatos = [];
  const regras = [{ regra: 'ptolomeu', ids: contagem.vencedores }, { regra: 'valens', ids: [valens.termo, valens.signo] }];
  regras.forEach(q => {
    const vistos = new Set();
    q.ids.forEach(id => {
      if (vistos.has(id)) return; vistos.add(id);
      const lonPl = posicoes[id], grau = lonPl % 30;
      // Ptolomeu/Hefestião: planeta perto do Meio do Céu (pela posição no zodíaco) = o grau dele vale pro Meio do Céu; senão, pro Ascendente. Valens: só o Ascendente
      const distAsc = rzDistAng(lonPl, angT.asc), distMc = rzDistAng(lonPl, angT.mc);
      const tipo = (q.regra === 'ptolomeu' && distMc < distAsc) ? 'mc' : 'asc';
      const c = quando(tipo, grau);
      candidatos.push({ regra: q.regra, id, lon: lonPl, retro: retro[id], grau, distAsc, distMc, tipo, horario: c.escolhido ? { ms: c.escolhido.ms, signo: c.escolhido.signo } : null, signos: c.lista });
    });
  });

  // 6) desempate de Ptolomeu (Tetrabiblos III.2), só quando há empate nos votos:
  //    1º vale o planeta cujo horário cai mais perto do horário informado (grau mais perto do que está nascendo, pelas ascensões);
  //    2º se ficarem próximos (RZ_LIMITE_PROXIMO_MIN), vale o mais ligado aos centros e à seita. Onde isso não decide, ficam todos para o astrólogo escolher.
  let desempate = null;
  if (contagem.vencedores.length > 1) {
    const diurno = rzNorm360(posicoes.Sun - angT.asc) >= 180;
    const signoAsc = rzSignoDe(angT.asc);
    const seitaDe = (id) => {
      if (id === 'Mercury') return (rzNorm360(posicoes.Sun - posicoes.Mercury) < 180) === diurno;   // matutino = diurno, vespertino = noturno
      return (id === 'Sun' || id === 'Jupiter' || id === 'Saturn') === diurno;
    };
    const itens = candidatos.filter(c => c.regra === 'ptolomeu').map(c => {
      const casa = (rzSignoDe(c.lon) - signoAsc + 12) % 12;
      return { c, id: c.id, ms: c.horario ? c.horario.ms : null, distMin: c.horario ? Math.abs(c.horario.ms - tMs) / 60000 : null,
        centro: [0, 3, 6, 9].includes(casa), casa: casa + 1, seita: seitaDe(c.id), ficou: false };
    });
    const comHora = itens.filter(i => i.ms !== null).sort((x, y) => x.distMin - y.distMin);
    let criterio = 'escolher';
    if (comHora.length) {
      const melhor = comHora[0].distMin;
      const proximos = comHora.filter(i => i.distMin - melhor <= RZ_LIMITE_PROXIMO_MIN);
      if (proximos.length === 1) { proximos[0].ficou = true; criterio = 'distancia'; }
      else {
        const fortes = proximos.filter(i => i.centro && i.seita);
        if (fortes.length === 1) { fortes[0].ficou = true; criterio = 'centro-seita'; }
        else { (fortes.length ? fortes : proximos).forEach(i => { i.ficou = true; }); criterio = 'escolher'; }
      }
    } else itens.forEach(i => { i.ficou = true; });
    const fora = new Set(itens.filter(i => !i.ficou).map(i => i.c));
    for (let k = candidatos.length - 1; k >= 0; k--) if (fora.has(candidatos[k])) candidatos.splice(k, 1);
    desempate = { criterio, diurno, limiteMin: RZ_LIMITE_PROXIMO_MIN, itens: itens.map(i => ({ id: i.id, ms: i.ms, distMin: i.distMin, centro: i.centro, casa: i.casa, seita: i.seita, ficou: i.ficou })) };
  }

  // detalhes de cada horário: Asc, MC, Fortuna e quando a Fortuna muda de signo (Sol e Lua ajustados às amostras do motor)
  const lista = candidatos.filter(c => c.horario);
  let solFn = null, luaFn = null;      // curvas do Sol e da Lua ajustadas às amostras do motor (a Fortuna de qualquer horário perto dos candidatos)
  if (lista.length) {
    const todosMs = lista.map(c => c.horario.ms);
    const de = Math.min.apply(null, todosMs) - 7 * 3600000, ate = Math.max.apply(null, todosMs) + 7 * 3600000;
    const passo = Math.max(90 * 60000, (ate - de) / 24);
    const tempos = []; for (let t = de; t <= ate + 1; t += passo) tempos.push(Math.round(t / 60000) * 60000);
    const js = await Promise.all(tempos.map(t => motor(t)));
    const serie = (chave) => rzAjustePoli(tempos.map((t, i) => ({ t, lon: js[i].planetas[chave].grau_absoluto })), 3);
    const sol = serie('Sol'), lua = serie('Lua');
    solFn = sol; luaFn = lua;
    lista.forEach(c => {
      const h = c.horario, a = rzAngulos(h.ms, lat, lon), f = rzFortunaEm(h.ms, lat, lon, sol, lua);
      h.asc = a.asc; h.mc = a.mc; h.fortuna = f.lon; h.diurno = f.diurno;
      h.fortunaTroca = rzFortunaTroca(h.ms, lat, lon, sol, lua);
      const cerca = (g) => rzCruzamentos(c.tipo, g % 30, h.ms - 40 * 60000, h.ms + 40 * 60000, lat, lon).filter(x => x.signo === h.signo || g === Math.floor(c.grau) + 1)[0];
      const i0 = cerca(Math.floor(c.grau)), i1 = cerca(Math.floor(c.grau) + 1);
      h.faixaGrauInteiro = (i0 && i1) ? { de: i0.ms, ate: i1.ms } : null;
    });
  }

  return { entrada, tMs, avisos, sizigia, posicoes, retro, contagem, desempate, valens, angulosT: angT, candidatos, sol: solFn, lua: luaFn };
}

/* "10:45:14" no fuso dado (comSegundos) a partir de ms UT; com data se comData */
function rzFmtHora(ms, fuso, comData) {
  const d = new Date(Math.round(ms / 1000) * 1000 + fuso * 3600000);
  const p2 = (n) => String(n).padStart(2, '0');
  const h = `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())}`;
  return comData ? `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${h}` : h;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { rzAngulos, rzNutacao, rzCruzamentos, rzAjustePoli, rzFortunaEm, rzFortunaTroca, rzVias, rzContagem, rzValens, rzTermoSenhor,
    rzCalcular, rzMotorHttp, rzFmtPos, rzFmtHora, rzSignoDe, RZ_SIGNOS };
}


/* ==========================================
   TELA — sem formulário: calcula sozinha a partir do mapa que está em tela (a Mandala)
   ========================================== */
let rzUltimo = null;              // último resultado calculado
let rzFinalSel = null;            // horário final do relatório: { idx (em rzUltimo.candidatos), ajusteMin (ajuste fino, em minutos) }
let rzAssinatura = '';            // identifica o mapa/horário calculado: se não mudou ao reabrir a ferramenta, as escolhas (candidato, fatos, anexos) continuam
let rzConclusao = '';             // texto da conclusão (ainda não é salvo)
let rzAnexos = [];                // anexos escolhidos: 'ferramenta|índice da captura'
let rzOrigemHorario = '';         // 'origem do horário' (texto do astrólogo; ainda não é salvo)

/* qualquer escolha do astrólogo mudou: salva (retificacao-ficha.js) */
function rzMudou() { if (typeof rzAgendarSalvar === 'function') rzAgendarSalvar(); }
if (typeof window !== 'undefined') window.rzMudou = rzMudou;

function rzP2(n) { return String(n).padStart(2, '0'); }

/* Ícone do planeta / do signo no padrão do software: sempre o ícone; o nome ao lado só com os rótulos ligados. */
function rzPlanetaHtml(id, tam) {
  return (typeof planetaComNome === 'function') ? planetaComNome(id, tam || 20) : RZ_PLANETAS[id].nome;
}
function rzSignoHtml(idx, tam) {
  if (typeof signoComNome === 'function' && typeof getSignSvgHtmlDec === 'function') return signoComNome(getSignSvgHtmlDec(idx, tam || 20), idx);
  return RZ_SIGNOS[idx];
}
/* "7°57′" + ícone do signo, a partir de uma longitude */
function rzPosHtml(lon, tam) {
  const txt = rzFmtPos(lon);
  const grau = txt.slice(0, txt.indexOf('′') + 1);
  const signo = RZ_SIGNOS.indexOf(txt.slice(grau.length + 1));
  return `<span style="display:inline-flex; align-items:center; gap:4px; vertical-align:middle; white-space:nowrap;">${grau}${rzSignoHtml(signo, tam)}</span>`;
}
function rzAnguloHtml(tipo, tam) {
  const chave = tipo === 'asc' ? 'ASC' : 'MC';
  return (typeof getAnguloCirculoSVG === 'function') ? `<span title="${tipo === 'asc' ? 'Ascendente' : 'Meio do Céu'}" style="display:inline-flex; vertical-align:middle;">${getAnguloCirculoSVG(chave, tam || 24)}</span>` : (tipo === 'asc' ? 'Asc' : 'MC');
}
function rzFortunaHtml(tam) {
  const ico = (typeof getIconeSVG === 'function') ? getIconeSVG('lote', 'fortune', tam || 22) : '';
  return ico || 'Fortuna';
}
/* Sizígia (lunação pré-natal): ícone próprio; o nome ao lado só com os rótulos ligados */
function rzSizigiaHtml(tam) {
  const ico = (typeof getIconeSVG === 'function') ? getIconeSVG('outro', 'sizigia', tam || 22) : '';
  if (!ico) return 'Sizígia';
  return (window.mostrarRotulosGlifos === false) ? ico : `<span class="com-nome">${ico}<span class="nome-glifo">Sizígia</span></span>`;
}
/* Ícone do aspecto (o mesmo da Matriz de Visibilidade, por signos inteiros); o nome só com os rótulos ligados */
function rzAspectoHtml(nome, lonA, lonB) {
  if (!nome) return '·';
  const ico = (typeof getAspectoMatrizSVG === 'function') ? getAspectoMatrizSVG(rzNorm360(lonA), rzNorm360(lonB)).replace(/width="\d+" height="\d+"/, 'width="20" height="20"') : '';
  if (!ico) return nome;
  return (window.mostrarRotulosGlifos === false) ? ico : `<span class="com-nome">${ico}<span class="nome-glifo">${nome}</span></span>`;
}
/* ℞ de retrógrado: vermelho, junto do PLANETA (logo depois do ícone) (quem fica retrógrado é o planeta) */
function rzRetroHtml(r, id) { return r.retro[id] ? '<span title="Retrógrado" style="color:var(--terracota); font-weight:700; margin-left:4px;">℞</span>' : ''; }
function rzPlanetaRetroHtml(r, id, tam) { return `<span style="display:inline-flex; align-items:center;">${rzPlanetaHtml(id, tam)}${rzRetroHtml(r, id)}</span>`; }

function iniciarModuloRetificacaoSizigia() {
  const container = document.getElementById('mandala-container');
  if (!container) return;
  rzUltimo = null; rzFocoId = null; rzFocoRef = null;
  container.innerHTML = `
    <style>
      #rz-container .rz-rolagem { overflow-x: auto; }
      #rz-container table { width: 100%; }
      #rz-container .rz-escolhido { color: var(--terracota); font-weight: 700; }
      #rz-container .rz-fonte { font-size: 11.5px; line-height: 1.55; }
      /* os blocos se separam pela divisa dupla do software (<hr class="divisa">); nunca uma linha solta além dela: a última linha de uma tabela e o cartão no fim do bloco não repetem a linha da divisa */
      #rz-container details.rz-sanfona table:last-child tr:last-child > * { border-bottom: 0; }
      #rz-container details.rz-sanfona .cartao:first-child { border-top: 0; }
      #rz-container details.rz-sanfona .cartao:last-child { border-bottom: 0; }
      #rz-container details.rz-sanfona > summary { font-weight: 800; font-size: 14px; letter-spacing: .2em; text-transform: uppercase; color: var(--terracota); padding: 8px 0; margin: 0 0 6px; cursor: pointer; }
      /* campos como no resto do software (componentes.css, .janela): de uma linha = só a linha embaixo; textarea = contorno fino; nunca cantos arredondados */
      #rz-container input[type="text"], #rz-container input[type="date"] { background: transparent; color: var(--preto-tinta); font-family: inherit; font-size: 13px; padding: 6px 0; border: 0; border-bottom: var(--contorno-fino) solid var(--azul-egipcio-claro); border-radius: 0; outline: none; -webkit-appearance: none; appearance: none; box-sizing: border-box; }
      #rz-container input[type="text"]:focus, #rz-container input[type="date"]:focus { border-bottom-color: var(--terracota); }
      #rz-container textarea { width: 100%; min-height: 54px; resize: none; overflow: hidden; line-height: 1.5; background: transparent; color: var(--preto-tinta); font-family: inherit; font-size: 13px; padding: 6px 8px; border: var(--contorno-fino) solid var(--azul-egipcio-claro); border-radius: 0; outline: none; box-sizing: border-box; }
      #rz-container textarea:focus { border-color: var(--terracota); }

      #rz-container input[type="date"] { min-height: 36px; min-width: 160px; }   /* no iPad, data vazia sem isso some */

      #rz-container .rz-tec { margin-top: 6px; }
      #rz-container .botao-texto.rz-sel { border-top-width: 3px; border-bottom-width: 3px; }
      #rz-container .rz-prog { display: flex; align-items: center; gap: 10px; margin: 0 0 12px; font-size: 13px; font-weight: 700; color: var(--azul-egipcio-escuro); }
      #rz-container .rz-prog-pct { color: var(--azul-egipcio-claro); }
      #rz-container .rz-prog-n { color: var(--azul-egipcio-claro); }
      #rz-container .rz-prog-barra { flex: 1; height: 10px; border: var(--contorno-fino) solid var(--azul-egipcio-claro); box-sizing: border-box; position: relative; }
      #rz-container .rz-prog-barra > span { position: absolute; left: 0; top: 0; bottom: 0; background: var(--azul-egipcio-claro); }
      #rz-container input[type="checkbox"].rz-feito { -webkit-appearance: none; appearance: none; background: transparent; width: 18px; height: 18px; margin: 0 0 0 10px; cursor: pointer; flex: 0 0 auto; border: 1.5px solid var(--azul-egipcio-escuro); border-radius: 0; position: relative; vertical-align: middle; }
      #rz-container input[type="checkbox"].rz-feito:checked::after { content: ''; position: absolute; left: 5px; top: 0; width: 4px; height: 10px; border: solid var(--terracota); border-width: 0 2px 2px 0; transform: rotate(45deg); }
      #rz-container .rz-fato { padding: 10px 0; }
      #rz-container .rz-fato + .rz-fato { border-top: var(--contorno-fino) solid var(--azul-egipcio-claro); }
      #rz-container .rz-num { display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 22px; padding: 0 5px; box-sizing: border-box; border: 2px solid var(--ocre); color: var(--terracota); border-radius: 11px; font-size: 12px; font-weight: 700; background: transparent; }
      /* fundo OPACO (senão o que está atrás aparece por baixo): cor lisa + o papiro por cima no Tema Céu */
      #rzFoco, #rzPainel.rz-painel { isolation: isolate; background-color: var(--fundo-creme, #fff); color: var(--preto-tinta); }
      body.tema-ceu #rzFoco, body.tema-ceu #rzPainel.rz-painel { background-color: #E6D3A0; }
      body.tema-ceu #rzFoco::before, body.tema-ceu #rzPainel.rz-painel::before { content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none; background: var(--papiro-fundo); }
      /* um fato por vez, em tela cheia */
      #rzFoco { position: fixed; z-index: 1000; top: 0; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; padding: 4px 10px; box-sizing: border-box; overscroll-behavior: contain;
        /* a tela cheia é uma TELA: leva a sua própria moldura fechada (em cima, embaixo e dos lados), por cima de tudo */
        border-style: solid; border-width: var(--moldura-v, 32px) var(--moldura-h, 20px); border-image: var(--moldura-img, url(moldura-redes.svg?v=1)) 130 80 round; }
      #rzFoco .rz-foco-barra { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; }
      #rzFoco .rz-foco-corpo { flex: 1; min-height: 0; display: flex; gap: 16px; margin: 8px 0; }
      #rzFoco .rz-foco-fato { flex: 1 1 52%; min-width: 0; overflow-y: auto; padding-right: 6px; }
      #rzFoco .rz-foco-mand { flex: 1 1 48%; min-width: 0; display: flex; flex-direction: column; overflow: hidden; }
      #rzFoco .rz-foco-mand .rz-tile img { max-height: calc(100vh - 2 * var(--moldura-v, 32px) - 230px); }
      #rzFoco button[onclick^="rzFatoAlternar"] { display: none; }
      #rzFoco textarea { min-height: 150px; font-size: 15px; line-height: 1.5; overflow: hidden; resize: none; }
      #rzFoco .rz-linha-tecnica { font-size: 13.5px; }
      @media (max-width: 899px) {
        #rzFoco .rz-foco-corpo { flex-direction: column; overflow-y: auto; gap: 8px; }
        #rzFoco .rz-foco-mand { order: -1; flex: 0 0 auto; }
        #rzFoco .rz-foco-fato { flex: 0 0 auto; overflow: visible; }
        #rzFoco .rz-foco-mand .rz-tile img { max-height: 34vh; }
      }
      /* painel fixo das duas mandalas: preso na tela (position: fixed), ao lado dos dados em tela larga e embaixo em tela estreita */
      #rz-container.rz-com-painel { width: auto !important; margin-right: calc(46vw + 8px); }
      #rzPainel.rz-painel { position: fixed; z-index: 20; top: var(--rz-topo, 80px); right: calc(var(--moldura-h, 20px) + 8px); width: calc(46vw - var(--moldura-h, 20px)); height: calc(100vh - var(--rz-topo, 80px) - var(--moldura-v, 32px) - 8px); box-sizing: border-box; padding: 8px; overflow: hidden; display: flex; flex-direction: column; border: var(--contorno-fino) solid var(--azul-egipcio-claro); }
      #rzPainel .rz-seletor .rz-painel-abas, #rzPainel .rz-painel-abas, #rzFocoMand .rz-painel-abas { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; margin-bottom: 6px; }
      #rzPainel .botao-texto.rz-sel, #rzFocoMand .botao-texto.rz-sel { border-top-width: 3px; border-bottom-width: 3px; }
      #rzPainel .rz-tiles, #rzFocoMand .rz-tiles { flex: 1; min-height: 0; display: flex; gap: 8px; align-items: flex-start; justify-content: center; }
      #rzPainel .rz-tile, #rzFocoMand .rz-tile { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; }
      #rzPainel .rz-tile img, #rzFocoMand .rz-tile img { display: block; width: 100%; max-height: calc(100vh - var(--rz-topo, 80px) - 90px); object-fit: contain; cursor: pointer; }
      @media (max-width: 899px) {
        #rz-container.rz-com-painel { margin-right: 0; padding-bottom: 44vh; }
        #rzPainel.rz-painel { top: auto; bottom: 0; left: 0; right: 0; width: auto; height: 42vh; }
        #rzPainel .rz-tile img, #rzFocoMand .rz-tile img { max-height: calc(42vh - 80px); }
      }
      #rz-container .rz-linha-tecnica { font-size: 12.5px; line-height: 1.7; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin-top: 4px; }
      #rz-container details > summary { cursor: pointer; font-weight: 700; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: var(--azul-egipcio-escuro); padding: 6px 0; }
    </style>
    <div style="width: 100%; display: flex; flex-direction: column;">
      <div id="rz-container" class="painel" style="width: 100%;">
        <div class="cabeca-ferramenta"><h3 class="titulo-ferramenta">Achador de horário pela sizígia</h3><div class="acoes-ferramenta">
          <button type="button" onclick="salvarRetificacaoSizigiaNaGaleria()" title="Salvar o resultado como imagem na galeria (com título e cabeçalho)" class="botao-icone">
            <svg class="icone" viewBox="0 0 64 64"><rect x="6" y="10" width="52" height="44" rx="4"/><circle cx="21" cy="25" r="5"/><path d="M6,46 L22,32 L34,43 L44,34 L58,47"/></svg>
          </button>
          <button type="button" onclick="capturarRetificacaoSizigiaParaRelatorio()" title="Adicionar ao Relatório (sem cabeçalho)" class="botao-icone">
            <svg class="icone" viewBox="0 0 64 64"><path d="M14,4 H40 L50,14 V60 H14 Z"/><path d="M40,4 V14 H50"/><line x1="21" y1="28" x2="43" y2="28"/><line x1="21" y1="38" x2="43" y2="38"/><line x1="21" y1="48" x2="35" y2="48"/></svg>
          </button>
        </div></div>
        <div style="text-align:center; margin-bottom:8px;"><span class="selo">ferramenta de teste</span></div>
        <div id="rzSalvoStatus" class="texto-apagado" style="text-align:center; font-size:11.5px; min-height:16px;"></div>
        <div id="rzCabecalho">${(typeof montarCabecalhoMandalaImagemHTML === 'function' && typeof currentCalculatedData !== 'undefined' && currentCalculatedData) ? montarCabecalhoMandalaImagemHTML(currentCalculatedData, null, { tintaSobreFolha: true }) : ''}</div>
        <hr class="divisa">
        <div id="rzResultado"></div>
        <hr class="divisa-fim">
      </div>
    </div>`;
  rzExecutar();
}
if (typeof window !== 'undefined') window.iniciarModuloRetificacaoSizigia = iniciarModuloRetificacaoSizigia;

/* Toda caixa de texto cresce até mostrar o texto INTEIRO: nunca rolagem por dentro da caixinha. */
function rzAutoCrescer(raiz) {
  (raiz || document).querySelectorAll('#rz-container textarea, #rzFoco textarea').forEach(t => {
    if (!t.offsetParent) return;                       // fechada (sanfona): mede quando abrir
    t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px';
  });
}
function rzAutoCrescerLigar() {
  const c = document.getElementById('rz-container'); if (!c || c.__rzAuto) return; c.__rzAuto = true;
  c.addEventListener('input', (ev) => { if (ev.target && ev.target.tagName === 'TEXTAREA') rzAutoCrescer(ev.target.parentNode); });
  c.addEventListener('toggle', () => rzAutoCrescer(), true);
  window.addEventListener('resize', () => rzAutoCrescer());
}
function rzMensagem(texto) { return `<div style="font-size:13px; font-weight:600; text-align:center; padding:16px 0;">${escapeHtml(texto)}</div>`; }

/* lê o mapa em tela → entrada do cálculo (ou { erro }) */
function rzLerMapa() {
  if (typeof currentCalculatedData === 'undefined' || !currentCalculatedData || typeof currentMapaId === 'undefined' || !currentMapaId) return { erro: 'Abra um mapa salvo no menu lateral.' };
  if (window.mapaTemHorario === false) return { erro: 'O método precisa de um horário aproximado.' };
  const m = currentMoment, g = currentGeo;
  const fuso = (g.fuso !== undefined) ? g.fuso : (typeof calcularFusoPreciso === 'function' ? calcularFusoPreciso(g.lat, g.lon, m.getFullYear(), m.getMonth() + 1, m.getDate(), m.getHours(), m.getMinutes()) : Math.round(g.lon / 15));
  return { ano: m.getFullYear(), mes: m.getMonth() + 1, dia: m.getDate(), hora: m.getHours(), min: m.getMinutes(), lat: g.lat, lon: g.lon, fuso, cidade: g.city || '' };
}

async function rzExecutar() {
  const area = document.getElementById('rzResultado');
  if (!area) return;
  const painelVelho = document.getElementById('rzPainel'); if (painelVelho) painelVelho.remove();
  const contRz = document.getElementById('rz-container'); if (contRz) contRz.classList.remove('rz-com-painel');
  const e = rzLerMapa();
  if (e.erro) { area.innerHTML = rzMensagem(e.erro); return; }
  area.innerHTML = `<div class="texto-apagado" style="font-size:12.5px;">Calculando...</div>`;
  try {
    const r = await rzCalcular(e, rzMotorHttp(e.lat, e.lon));
    const assinatura = JSON.stringify(r.entrada);
    const mesmoMapa = assinatura === rzAssinatura && rzFinalSel && r.candidatos[rzFinalSel.idx] && r.candidatos[rzFinalSel.idx].horario;
    rzUltimo = r;
    if (!mesmoMapa) {
      // outro mapa: recomeça (escolha do candidato, fatos, conclusão, anexos e a mandala gerada não valem mais)
      rzAssinatura = assinatura;
      rzFinalSel = rzSelecaoPadrao(r);
      rzMapaFinalSvg = null;
      rzAbertas = {}; rzFeitos = {}; rzFatos = [rzFatoVazio(++rzFatoSeq)]; rzConclusao = ''; rzAnexos = []; rzOrigemHorario = ''; rzFichaInfo = null; rzClienteEm = null;
      if (typeof rzCarregarFicha === 'function') await rzCarregarFicha(r);      // o que já foi salvo para este cliente (e os fatos que ele enviou)
    } else if (typeof rzAtualizarFatosDoCliente === 'function') {
      await rzAtualizarFatosDoCliente();      // mesmo mapa: o cliente pode ter enviado os fatos enquanto a ferramenta estava aberta
    }
    area.innerHTML = rzMontarResultado(r);
    rzPainelMontar();
    rzAutoCrescerLigar(); rzAutoCrescer();
    const cab = document.getElementById('rzCabecalho');
    if (cab && rzMapaFinalSvg && rzMapaFinalSvg.cabecalho) cab.innerHTML = rzMapaFinalSvg.cabecalho;    // reabriu: o cabeçalho segue mostrando o horário retificado
  } catch (err) {
    console.error(err);
    area.innerHTML = `<div style="color:var(--terracota); font-weight:700; font-size:13px;">Não foi possível calcular: ${escapeHtml(err.message || String(err))}</div>`;
  }
}
if (typeof window !== 'undefined') window.rzExecutar = rzExecutar;

function rzFmtFuso(f) { const sn = f < 0 ? '−' : '+'; const a = Math.abs(f); const h = Math.floor(a), m = Math.round((a - h) * 60); return `UTC${sn}${h}${m ? ':' + rzP2(m) : ''}`; }

/* ---------- montagem do resultado ---------- */
function rzMontarResultado(r) {
  const fuso = r.entrada.fuso;
  const hora = (ms) => `<strong>${rzFmtHora(ms, fuso)}</strong>`;
  const s = r.sizigia;
  const aviso = r.avisos.map(a => `<div style="color:var(--terracota); font-weight:700; font-size:12.5px; margin-bottom:8px;">${escapeHtml(a)}</div>`).join('');
  // uma linha por candidato: planeta, grau e horário; os detalhes ficam recolhidos
  const linha = (c) => {
    const h = c.horario;
    const cabeca = `<div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px 12px; font-size:14px;">
        ${rzPlanetaRetroHtml(r, c.id, 22)} ${c.regra === 'ptolomeu' ? `<span class="texto-apagado" style="font-size:12px;">${r.contagem.max} ${r.contagem.max === 1 ? 'voto' : 'votos'}</span>` : ''} ${rzPosHtml(c.lon, 18)} <span>→</span> ${h ? `${rzAnguloHtml(c.tipo, 26)} ${hora(h.ms)}` : '<span>sem horário nesse signo</span>'}
      </div>`;
    if (!h) return `<div style="padding:8px 0; border-top: var(--contorno-fino) solid var(--azul-egipcio-claro);">${cabeca}</div>`;
    const item = (ico, html) => `<span style="display:inline-flex; align-items:center; gap:6px;">${ico}${html}</span>`;
    const f = h.fortunaTroca;
    const troca = (f.entra ? `entrou às ${rzFmtHora(f.entra, fuso)}` : 'entrou há mais de 6 h') + ' · ' + (f.sai ? `muda de signo às ${rzFmtHora(f.sai, fuso)}` : 'não muda em 6 h');
    const regraMc = c.regra === 'ptolomeu' ? `<div class="texto-apagado" style="font-size:12px; margin-bottom:6px;">Regra do Meio do Céu: o planeta está em ${rzPosHtml(c.lon, 16)}, o ${rzAnguloHtml('asc', 22)} aproximado em ${rzPosHtml(r.angulosT.asc, 16)} e o ${rzAnguloHtml('mc', 22)} aproximado em ${rzPosHtml(r.angulosT.mc, 16)}. Está mais perto do ${rzAnguloHtml(c.tipo, 22)}.</div>` : '';
    return `<div style="padding:8px 0; border-top: var(--contorno-fino) solid var(--azul-egipcio-claro);">
      ${cabeca}
      <details style="margin-top:2px;"><summary>ver detalhes</summary>
        ${regraMc}
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px 18px; font-size:13px;">
          ${item(rzAnguloHtml('asc', 24), rzPosHtml(h.asc, 18))}
          ${item(rzAnguloHtml('mc', 24), rzPosHtml(h.mc, 18))}
          ${item(rzFortunaHtml(22), rzPosHtml(h.fortuna, 18) + ` <small>${h.diurno ? 'de dia' : 'de noite'}</small>`)}
        </div>
        <div class="texto-apagado" style="font-size:11.5px; margin-top:6px;">Horário em que o grau chega em cada signo, o escolhido é o mais perto do horário do mapa:</div>
        <div style="display:flex; flex-wrap:wrap; gap:4px 16px; font-size:12.5px; margin-top:2px;">
          ${c.signos.map(x => `<span class="${x.signo === h.signo ? 'rz-escolhido' : ''}" style="display:inline-flex; align-items:center; gap:4px;">${rzSignoHtml(x.signo, 16)} ${rzFmtHora(x.ms, fuso)}${x.signo === h.signo ? ' escolhido' : ''}</span>`).join('')}
        </div>
        ${h.faixaGrauInteiro ? `<div class="texto-apagado" style="font-size:11.5px; margin-top:4px;">grau inteiro ${Math.floor(c.grau)}°: ${rzFmtHora(h.faixaGrauInteiro.de, fuso)} → ${rzFmtHora(h.faixaGrauInteiro.ate, fuso)}</div>` : ''}
        <div class="texto-apagado" style="font-size:11.5px; margin-top:4px;">${rzFortunaHtml(16)} ${troca}</div>
      </details>
    </div>`;
  };
  const doRegra = (regra) => r.candidatos.filter(c => c.regra === regra).map(linha).join('');

  const blocoHorarios = `
    <h3 class="titulo-secao" style="margin-top:18px;">Horários encontrados</h3>
    <div class="cartao">
      <div class="rotulo">Ptolomeu e Hefestião</div>
      <div class="texto-apagado rz-fonte" style="margin:4px 0 6px;">Fonte: Ptolomeu, Tetrabiblos III.2; Hefestião, Apotelesmatika II.2.</div>
      <div style="font-size:13px; margin:2px 0 6px; font-weight:700;">${r.contagem.vencedores.length === 1 ? 'Ganhou nos votos:' : `Empate nos votos (${r.contagem.vencedores.length} planetas com ${r.contagem.max} ${r.contagem.max === 1 ? 'voto' : 'votos'}):`} ${r.contagem.vencedores.map(id => `<span style="display:inline-block; margin-right:6px;">${rzPlanetaRetroHtml(r, id, 20)}</span>`).join('')}</div>
      ${doRegra('ptolomeu')}
    </div>
    <div class="cartao" style="border-top:0;">
      <div class="rotulo">Valens</div>
      <div class="texto-apagado rz-fonte" style="margin:4px 0 6px;">Fonte: Valens, Antologias I.5. Valem o senhor do termo e o senhor do signo do ponto da sizígia.</div>
      ${doRegra('valens')}
    </div>`;

  const blocoSizigia = `
    <hr class="divisa">
    <h3 class="titulo-secao">Última sizígia antes do nascimento</h3>
    <div class="cartao" style="font-size:13px; line-height:1.9;">
      <div>${rzSizigiaHtml(24)} · <strong>${s.tipo}</strong> em ${rzFmtHora(s.ms, fuso, true)}</div>
      <div>Luminar usado: ${rzPlanetaHtml(s.luminar === 'Lua' ? 'Moon' : 'Sun', 22)} ${s.tipo === 'Lua Nova' ? '(conjunção: Sol e Lua no mesmo grau)' : (s.luaAcima ? '(a Lua estava acima do horizonte na sizígia)' : '(a Lua estava abaixo do horizonte na sizígia, então vale o Sol, no grau oposto ao da Lua)')}</div>
      <div>Ponto da sizígia: <strong>${rzPosHtml(s.lon)}</strong></div>
      ${s.valensNoLugarDaLua !== null ? `<div class="texto-apagado" style="font-size:11.5px;">Nos exemplos de Valens (Antologias I.9) a lua cheia é sempre marcada no lugar da Lua: ${rzPosHtml(s.valensNoLugarDaLua, 16)}.</div>` : ''}
      <div class="texto-apagado rz-fonte">Fonte: Ptolomeu, Tetrabiblos III.2; Valens, Antologias I.9.</div>
    </div>`;

  const tabela = `
    <div class="rz-rolagem"><table class="tabela-epoca">
      <tr><th>Planeta</th><th>Posição</th><th class="centro">Triplicidade</th><th class="centro">Domicílio</th><th class="centro">Exaltação</th><th class="centro">Termo</th><th>Aspecto</th><th class="centro">Votos</th></tr>
      ${r.contagem.linhas.map(l => {
        const venc = r.contagem.vencedores.includes(l.id);
        const x = (b) => b ? '✓' : '·';
        return `<tr class="${venc ? 'rz-escolhido' : ''}"><td>${rzPlanetaRetroHtml(r, l.id)}</td><td>${rzPosHtml(l.lon, 18)}</td><td class="centro">${x(l.vias.triplicidade)}</td><td class="centro">${x(l.vias.domicilio)}</td><td class="centro">${x(l.vias.exaltacao)}</td><td class="centro">${x(l.vias.termo)}</td><td>${rzAspectoHtml(l.vias.aspecto, l.lon, s.lon)}</td><td class="centro"><strong>${l.vias.total}</strong></td></tr>`;
      }).join('')}
    </table></div>`;
  const d = r.desempate;
  const fmtDist = (m) => m === null ? '—' : (m < 1 ? 'menos de 1 min' : `${Math.round(m)} min`);
  const textoCriterio = { 'distancia': 'Decidiu: horário mais perto do informado', 'centro-seita': 'Decidiu: signo de centro e da seita', 'escolher': 'Não decidiu: escolha entre os que ficaram' };
  const blocoDesempate = !d ? '' : `
    <div style="font-size:13px; margin:12px 0 6px; font-weight:700;">Desempate (${d.itens.length} planetas empatados)</div>
    <div class="texto-apagado rz-fonte" style="margin-bottom:8px;">Fonte: Ptolomeu, Tetrabiblos III.2. Primeiro vale o planeta cujo horário fica mais perto do horário informado. Se ficarem próximos (até ${d.limiteMin} min de diferença), vale o mais ligado aos centros e à seita. Mapa ${d.diurno ? 'diurno' : 'noturno'}.</div>
    <div class="rz-rolagem"><table class="tabela-epoca">
      <tr><th>Planeta</th><th>Horário</th><th class="centro">Distância do informado</th><th class="centro">Signo de centro</th><th class="centro">Da seita</th><th class="centro">Resultado</th></tr>
      ${d.itens.map(i => `<tr class="${i.ficou ? 'rz-escolhido' : ''}"><td>${rzPlanetaRetroHtml(r, i.id)}</td><td>${i.ms === null ? '—' : rzFmtHora(i.ms, fuso)}</td><td class="centro">${fmtDist(i.distMin)}</td><td class="centro">${i.centro ? '✓ casa ' + i.casa : '·'}</td><td class="centro">${i.seita ? '✓' : '·'}</td><td class="centro">${i.ficou ? 'fica' : 'sai'}</td></tr>`).join('')}
    </table></div>
    <div style="font-size:13px; margin:8px 0;"><strong>${textoCriterio[d.criterio]}.</strong></div>`;
  const blocoVotos = `
    <hr class="divisa">
    <details open>
      <summary>Contagem de votos</summary>
      <div class="texto-apagado rz-fonte" style="margin-bottom:8px;">Fonte: Ptolomeu, Tetrabiblos III.2; Hefestião, Apotelesmatika II.2. O ponto da sizígia está em ${rzPosHtml(s.lon, 16)}. Cada planeta recebe um voto por dignidade que tem nesse ponto: triplicidade, domicílio, exaltação e termo. Na triplicidade vale qualquer dos três senhores, pela tabela de Doroteu. Recebe mais um voto se aspecta o ponto. Ganha quem tem mais votos. No empate, desempata o horário mais perto do informado e, se ficarem próximos, o signo de centro e da seita.</div>
      ${tabela}
      <div style="font-size:13px; margin:8px 0;">${r.contagem.vencedores.length > 1 ? 'Empate entre' : 'Vencedor:'} ${r.contagem.vencedores.map(id => `<span style="display:inline-block; margin-right:8px;">${rzPlanetaRetroHtml(r, id, 20)}</span>`).join('')} (${r.contagem.max} votos).</div>
      ${blocoDesempate}
    </details>`;

  const rodape = `
    <hr class="divisa">
    <div class="texto-apagado rz-fonte">
      <strong>Margem.</strong> Cerca de 4 minutos de tempo por grau: um erro de 1° na posição do astro muda o horário em torno de 4 minutos. O horário vale para o grau e os minutos do planeta, calculado ao segundo; a precisão real do método é a do texto antigo, não a do cálculo.<br>
      <strong>Fontes.</strong> Ptolomeu, <em>Tetrabiblos</em> III.2: candidatos pelos votos das dignidades e do aspecto, grau do planeta como grau do Ascendente, regra do Meio do Céu. Hefestião, <em>Apotelesmatika</em> II.2: repete Ptolomeu, e as frações do grau marcam a hora. Valens, <em>Antologias</em> I.5: senhores do termo e do signo; I.9: exemplos, com a lua cheia no lugar da Lua.<br>
      <strong>Como foi calculado.</strong> Swiss Ephemeris (motor do site), zodíaco tropical, signos inteiros, termos egípcios, a partir do horário do mapa. Ascendente e Meio do Céu por tempo sideral aparente e obliquidade verdadeira, conferidos contra o Swiss Ephemeris. Fortuna: Asc + Lua − Sol de dia, Asc + Sol − Lua de noite, com dia quando o Sol está acima do horizonte pelo grau. Posições do motor com 0,01°, cerca de 1 segundo no horário. Fuso: ${rzFmtFuso(fuso)}.<br>
      <strong>Fora do escopo.</strong> Os métodos aproximados do Ascendente sem hora (Hefestião II.1 e II.2, Anúbio), porque o texto pode estar corrompido e todos os nascidos no mesmo dia dariam o mesmo Ascendente, e o cálculo da concepção, que é quase circular e não distingue horários.
    </div>`;

  // Seções em sanfona (abrem e fecham), sem números. O que já existia na ferramenta é mantido e encaixado.
  const sem = (h) => h.replace('<hr class="divisa">', '').replace(/<h3 class="titulo-secao">[^<]*<\/h3>/, '');
  let primeira = true;   // o 1º bloco já vem logo depois da divisa que fecha o cabeçalho: sem divisa extra
  const sanfona = (titulo, corpo) => `${primeira ? (primeira = false, '') : '<hr class="divisa">'}<details class="rz-sanfona" ${rzAberto('sec|' + titulo)} ontoggle="rzAbriu('sec|${titulo}', this.open)"><summary>${titulo}${RZ_ETAPAS.includes(titulo) ? `<input type="checkbox" class="rz-feito" title="Marcar esta etapa como feita" ${rzFeitos['sec|' + titulo] ? 'checked' : ''} onclick="event.stopPropagation()" onchange="rzMarcarEtapa(this.parentNode.firstChild.textContent, this.checked)">` : ''}</summary>${corpo}</details>`;
  return aviso
    + `<div id="rzProgresso" class="rz-prog">${rzProgressoHtml()}</div>`
    + sanfona('Dados de entrada', rzMontarDadosEntrada(r))
    + sanfona('A sizígia pré-natal', sem(blocoSizigia))
    + sanfona('O cálculo', blocoVotos.replace('<hr class="divisa">', '') + blocoHorarios)
    + sanfona('Horário retificado', '<div id="rzFinal">' + rzMontarHorarioFinal(r) + '</div>')
    + sanfona('Fatos da vida', '<div id="rzFatos">' + rzMontarFatos(r) + '</div>')
    + sanfona('Visão geral', '<div id="rzVisaoGeral">' + rzVgHtml + '</div>')
    + sanfona('O mapa final', rzMontarMapaFinal(r))
    + sanfona('Conclusão e anexos', '<div id="rzConclusaoAnexos">' + (typeof rzMontarConclusaoAnexos === 'function' ? rzMontarConclusaoAnexos() : '') + '</div>')
    + rodape;
}

/* ---------- Seção 1: dados de entrada (tudo vem do mapa em tela, menos a origem do horário) ---------- */
function rzMontarDadosEntrada(r) {
  const e = r.entrada;
  const nome = (typeof currentSubjectName !== 'undefined' && currentSubjectName) ? currentSubjectName : '';
  const linha = (rot, val) => `<tr><td><strong>${rot}</strong></td><td>${val}</td></tr>`;
  return `<div class="rz-rolagem"><table class="tabela-epoca">
    ${linha('Nome', escapeHtml(nome) || '—')}
    ${linha('Data de nascimento', `${rzP2(e.dia)}/${rzP2(e.mes)}/${e.ano}`)}
    ${linha('Cidade', escapeHtml(e.cidade || '—'))}
    ${linha('Horário estimado', `${rzP2(e.hora)}:${rzP2(e.min)} <span class="texto-apagado">(${rzFmtFuso(e.fuso)})</span>`)}
    ${linha('Origem do horário', `<input type="text" id="rzOrigemHorario" value="${escapeHtml(rzOrigemHorario)}" placeholder="certidão, memória da família, hospital que arredondou..." oninput="rzOrigemHorario = this.value; rzMudou()" style="width:100%;">`)}
  </table></div>`;
}

/* ---------- Seção 4: horário final = um candidato + ajuste fino ---------- */
function rzSelecaoPadrao(r) {
  const comHorario = (c) => c.horario;
  let idx = r.candidatos.findIndex(c => c.regra === 'ptolomeu' && comHorario(c));
  if (idx < 0) idx = r.candidatos.findIndex(comHorario);
  return idx < 0 ? null : { idx, ajusteMin: 0 };
}
/* Horário final = o do candidato arredondado ao minuto + o ajuste fino em minutos (o software trabalha em hora e minuto, sem segundos) */
function rzMsFinal(r, sel) { return Math.round(r.candidatos[sel.idx].horario.ms / 60000) * 60000 + sel.ajusteMin * 60000; }

function rzMontarHorarioFinal(r) {
  const sel = rzFinalSel;
  if (!sel) return `<div class="texto-apagado" style="font-size:12.5px;">Nenhum candidato com horário nesse mapa.</div>`;
  const fuso = r.entrada.fuso, e = r.entrada;
  const nomeRegra = { ptolomeu: 'Ptolomeu e Hefestião', valens: 'Valens' };
  const opcoes = r.candidatos.map((c, i) => c.horario ? `
    <label style="display:flex; align-items:center; gap:8px; padding:4px 0; font-size:13px; cursor:pointer;">
      <input type="radio" name="rzCand" ${i === sel.idx ? 'checked' : ''} onchange="rzEscolherCandidato(${i})">
      ${rzPlanetaRetroHtml(r, c.id, 20)} <span class="texto-apagado">${nomeRegra[c.regra]}${c.regra === 'ptolomeu' ? ', ' + r.contagem.max + (r.contagem.max === 1 ? ' voto' : ' votos') : ''}</span> ${rzAnguloHtml(c.tipo, 22)} <strong>${rzFmtHora(c.horario.ms, fuso)}</strong>
    </label>` : '').join('');
  const ms = rzMsFinal(r, sel);
  const a = rzAngulos(ms, e.lat, e.lon);
  const orig = Date.UTC(e.ano, e.mes - 1, e.dia, e.hora, e.min, 0) - fuso * 3600000;
  const dif = Math.round((ms - orig) / 60000);
  const difTxt = dif === 0 ? 'o mesmo horário' : `${dif > 0 ? 'mais' : 'menos'} ${Math.abs(dif)} min`;
  return `
    <div class="texto-apagado rz-fonte" style="margin-bottom:6px;">Escolha o candidato que os fatos da vida sustentam. O método dá um horário aproximado: o ajuste fino, em minutos, é feito abaixo.</div>
    <div class="cartao">${opcoes}</div>
    <div class="cartao" style="border-top:0;">
      <div class="rz-rolagem"><table class="tabela-epoca">
        <tr><td><strong>Horário retificado</strong></td><td><strong class="rz-escolhido">${rzFmtHora(ms, fuso).slice(0, 5)}</strong></td></tr>
        <tr><td><strong>Diferença para o horário estimado</strong></td><td>${difTxt}</td></tr>
        <tr><td><strong>${rzAnguloHtml('asc', 22)} Ascendente</strong></td><td>${rzPosHtml(a.asc, 18)}</td></tr>
        <tr><td><strong>${rzAnguloHtml('mc', 22)} Meio do Céu</strong></td><td>${rzPosHtml(a.mc, 18)}</td></tr>
      </table></div>
    </div>`;
}
function rzRedesenharFinal() {
  const el = document.getElementById('rzFinal'); if (el && rzUltimo) el.innerHTML = rzMontarHorarioFinal(rzUltimo);
  const m = document.getElementById('rzMapaFinal'); if (m && rzUltimo) m.innerHTML = rzMontarMapaFinalCorpo(rzUltimo, true);   // o horário mudou: a mandala gerada ficou velha
  rzRedesenharFatos();
  rzPainelPintar(); rzPainelAtualizar();
}
function rzEscolherCandidato(i) { if (!rzUltimo || !rzUltimo.candidatos[i] || !rzUltimo.candidatos[i].horario) return; rzFinalSel = { idx: i, ajusteMin: 0 }; rzRedesenharFinal(); rzMudou(); }
function rzAjustar(min) { if (!rzFinalSel) return; rzFinalSel.ajusteMin += min; rzRedesenharFinal(); rzMudou(); }
if (typeof window !== 'undefined') { window.rzEscolherCandidato = rzEscolherCandidato; window.rzAjustar = rzAjustar; }

/* ---------- Seção 5: fatos da vida × Circumambulação e Liberação, no horário final em teste ----------
   Os fatos (data + o que aconteceu) vêm do cliente (formulário, ainda a fazer) ou são digitados aqui. CADA FATO tem a sua lista de técnicas: o astrólogo
   adiciona Circumambulação e/ou Liberação e escolhe, em cada uma, de que ponto ela parte (afeta ou lote). O que fica configurado é o que vai para o relatório.
   O cálculo é COPIADO de direcoes.js/liberacao.js (retificacao-calculos.js). Mudou o horário final → tudo se recalcula. */
const RZ_LOTES = ['fortune', 'spirit', 'venus', 'mercury', 'mars', 'jupiter', 'saturn'];
const RZ_LOTE_ICONE = { fortune: 'fortune', spirit: 'spirit', venus: 'eros', mercury: 'necessity', mars: 'courage', jupiter: 'victory', saturn: 'nemesis' };
const RZ_LOTE_NOME = { fortune: 'Fortuna', spirit: 'Espírito', venus: 'Eros', mercury: 'Necessidade', mars: 'Coragem', jupiter: 'Vitória', saturn: 'Nêmesis' };
const RZ_AFETA_NOME = Object.assign({ ASC: 'Ascendente', Sun: 'Sol', Moon: 'Lua', seita: 'Luminar da seita', Syz: 'Sizígia' }, RZ_LOTE_NOME);
/* os nomes que as ferramentas usam no seletor (direcoes.js / liberacao.js) */
const RZ_AFETA_TITULO = { ASC: 'Ascendente', Sun: 'Sol', Moon: 'Lua', Syz: 'Sizígia Prenatal', fortune: 'Lote da Fortuna', spirit: 'Lote do Espírito', venus: 'Lote de Eros', mercury: 'Lote da Necessidade', mars: 'Lote da Coragem', jupiter: 'Lote da Vitória', saturn: 'Lote de Nêmesis' };
/* na Liberação, Eros e Necessidade são os de Valens: ícone em selo (liberacao.js) e nome próprio */
const RZ_ZR_VALENS = { venus: 'Eros (Valens)', mercury: 'Necessidade (Valens)' };
function rzIconeZR(chave, tam) { return (RZ_ZR_VALENS[chave] && typeof getLotIconSVG === 'function') ? getLotIconSVG(chave) : rzIconeAfeta(chave, tam); }
const RZ_AFETAS = ['ASC', 'Sun', 'Moon', 'Syz'].concat(RZ_LOTES);   // o luminar da seita é o Sol (de dia) ou a Lua (de noite): já estão na lista, o nome só avisa qual é
let rzDiurnoAtual = true;         // o horário em teste é diurno? (decide o luminar da seita)

/* Um fato novo já nasce com as duas técnicas mais usadas (Circumambulação pelo Ascendente, Liberação pela Fortuna); o astrólogo troca ou remove. */
function rzFatoVazio(id) { return { id, data: '', ate: '', periodo: false, texto: '', conf: '', tecnicas: [{ tipo: 'circ', chave: 'ASC' }, { tipo: 'zr', chave: 'fortune' }] }; }
let rzFatos = [rzFatoVazio(1)];   // ainda não é salvo
let rzFatoSeq = 1;

/* o ícone do seletor: o MESMO das ferramentas (Circumambulação: planeta 3D, ângulo, sizígia, lote; Liberação: ícone do lote) */
function rzIconeSeletor(chave, tipo) {
  if (tipo === 'zr' && typeof getLotIconSVG === 'function') return getLotIconSVG(chave);
  if (chave === 'seita') chave = rzDiurnoAtual ? 'Sun' : 'Moon';
  if ((chave === 'Sun' || chave === 'Moon') && typeof getPlanet3DSVGDir === 'function') return getPlanet3DSVGDir(chave);
  if (typeof getItemSVGDir === 'function' && chave !== 'Sun' && chave !== 'Moon') return getItemSVGDir(chave === 'Syz' ? 'Sizígia' : chave);
  return rzIconeAfeta(chave, 22);
}

/* ícone de um ponto de partida (afeta): ângulo, luminar, sizígia ou lote */
function rzIconeAfeta(chave, tam) {
  if (chave === 'seita') chave = rzDiurnoAtual ? 'Sun' : 'Moon';       // o luminar da seita: Sol de dia, Lua de noite
  if (chave === 'ASC') return rzAnguloHtml('asc', tam);
  if (chave === 'Sun') return rzPlanetaHtml('Sun', tam);
  if (chave === 'Moon') return rzPlanetaHtml('Moon', tam);
  if (chave === 'Syz') return rzSizigiaHtml(tam);
  if (RZ_LOTE_ICONE[chave] && typeof getIconeSVG === 'function') return getIconeSVG('lote', RZ_LOTE_ICONE[chave], tam) || RZ_LOTE_NOME[chave];
  return RZ_AFETA_NOME[chave] || chave;
}

function rzDataBR(d) { return `${rzP2(d.getDate())}/${rzP2(d.getMonth() + 1)}/${d.getFullYear()}`; }
/* relógio local do mapa (no fuso dele) a partir de ms UT, como Date comum (mesmo jeito que a Mandala guarda o momento) */
function rzRelogioLocal(ms, fuso) { const d = new Date(ms + fuso * 3600000); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes()); }
function rzDataDoFato(f) { const q = f.data.split('-').map(Number); return new Date(q[0], q[1] - 1, q[2], 12, 0); }
/* fim do período (null se o fato é de um dia só ou ainda não tem a segunda data; nunca antes do começo) */
function rzDataFimDoFato(f) {
  if (!f.periodo || !f.ate || !f.data) return null;
  const q = f.ate.split('-').map(Number), e = new Date(q[0], q[1] - 1, q[2], 12, 0);
  return e > rzDataDoFato(f) ? e : null;
}
/* o fato como marcador das tabelas/pautas */
function rzMarcadorDoFato(f, n) { return { n, d: rzDataDoFato(f), dFim: rzDataFimDoFato(f) }; }
/* para as tabelas por data: um período vira duas entradas (começo e fim) com o mesmo número */
function rzExpandirPeriodos(fatos) { return fatos.flatMap(x => x.dFim ? [{ n: x.n, d: x.d }, { n: x.n, d: x.dFim }] : [x]); }

/* tudo o que depende do horário em teste: pontos (Asc, Sol, Lua, sizígia, lotes), nascimento e, sob demanda, as tabelas de cada técnica */
function rzContextoFatos(r) {
  if (!rzFinalSel || typeof rqCircumambulacao !== 'function' || typeof calculateSevenLots !== 'function') return null;
  const e = r.entrada, ms = rzMsFinal(r, rzFinalSel);
  const asc = rzAngulos(ms, e.lat, e.lon).asc;
  const cand = r.candidatos[rzFinalSel.idx];
  const nasc = rzRelogioLocal(ms, e.fuso);
  // Sol e Lua no horário em teste (a Lua anda ~0,5° por hora); os demais planetas ficam como no horário do mapa (minutos não os movem)
  const sol = r.sol ? rzNorm360(r.sol(ms)) : r.posicoes.Sun, lua = r.lua ? rzNorm360(r.lua(ms)) : r.posicoes.Moon;
  const po = {}; RZ_ORDEM.forEach(id => { po[id] = { abs: r.posicoes[id] }; });
  po.Sun = { abs: sol }; po.Moon = { abs: lua };
  const diurno = rzNorm360(sol - asc) >= 180;
  rzDiurnoAtual = diurno;
  const pontos = { ASC: asc, Sun: sol, Moon: lua, seita: diurno ? sol : lua, Syz: r.sizigia.luaLon };
  calculateSevenLots(asc, diurno, po).forEach(l => { pontos[l.key] = l.deg; });
  if (cand.horario && !(r.sol && r.lua)) pontos.fortune = cand.horario.fortuna;
  // Liberação por Eros e Necessidade: os de VALENS (a mesma conta de liberacao.js, mandala.js). A Circumambulação segue com os pontos de cima.
  const pontosZR = Object.assign({}, pontos);
  calculateValensLots(asc, diurno, po).forEach(l => { pontosZR[l.key] = l.deg; });
  const memo = {}, memoRaios = {};
  const planetas = { Sun: sol, Moon: lua, Mercury: r.posicoes.Mercury, Venus: r.posicoes.Venus, Mars: r.posicoes.Mars, Jupiter: r.posicoes.Jupiter, Saturn: r.posicoes.Saturn };
  return {
    nasc, asc, pontos, diurno, ms,
    raios: (chave) => memoRaios[chave] || (memoRaios[chave] = rqRaiosAspectos(planetas, pontos[chave] !== undefined ? pontos[chave] : asc, nasc, e.lat)),
    circ: (chave) => memo[chave] || (memo[chave] = rqCircumambulacao(pontos[chave] !== undefined ? pontos[chave] : asc, nasc, e.lat)),
    // Liberação: o L1 começa no signo do lote; no Espírito, se cai no mesmo signo da Fortuna, começa no signo seguinte (Valens IV.V, como liberacao.js)
    signoZR: (lote) => { const sg = rzSignoDe(pontosZR[lote]); return (lote === 'spirit' && sg === rzSignoDe(pontos.fortune)) ? (sg + 1) % 12 : sg; }
  };
}

/* a linha de UMA técnica de UM fato (data d) */
function rzLinhaTecnica(ctx, t, d, n, paraRelatorio, dFim) {
  if (dFim) {
    const um = (dd, rot) => `<div><span class="texto-apagado">${rot}</span> ${rzLinhaTecnica(ctx, t, dd, n, false)}</div>`;
    const ico0 = t.tipo === 'zr' ? rzIconeZR(t.chave, 18) : rzIconeAfeta(t.chave, 18);
    return `${paraRelatorio ? `${ico0} <strong>${t.tipo === 'circ' ? 'Circumambulação' : 'Liberação'}</strong>` : ''}${um(d, 'No começo')}${um(dFim, 'No fim')}`;
  }
  const ico = t.tipo === 'zr' ? rzIconeZR(t.chave, 18) : rzIconeAfeta(t.chave, 18);
  const cab = (nomeTec) => paraRelatorio ? `${ico} <strong>${nomeTec}</strong>` : '';     // na tela o seletor já mostra o ícone e o nome: não repetir
  if (t.tipo === 'circ') {
    // por fato: o signo e o termo em texto (como a Liberação); o desenho da linha do signo (pauta) fica na Visão geral
    const lc = rqLinhaCircumambulacao(ctx.circ(t.chave), d);
    return lc
      ? `${cab('Circumambulação')} ${rzSignoHtml(lc.signIdx, 18)} ${lc.termStartDeg}°–${lc.termEndDeg}° <span class="texto-apagado">termo de</span> ${rzPlanetaHtml(lc.termPlanetId, 18)} <span class="texto-apagado">de ${rzDataBR(lc.startDate)} a ${rzDataBR(lc.endDate)}</span>`
      : `${cab('Circumambulação')} <span class="texto-apagado">nenhum período cobre essa data</span>`;
  }
  const z = rqLiberacaoEm(ctx.signoZR(t.chave), ctx.nasc, d);
  const niv = (n, x) => x ? `<span class="texto-apagado">nível ${n}</span> ${rzSignoHtml(x.signIdx, 18)} <span class="texto-apagado">${rzDataHoraZR(x.start, n >= 4 || (n >= 3 && x.end - x.start < 3 * 86400000))} a ${rzDataHoraZR(x.end, n >= 4 || (n >= 3 && x.end - x.start < 3 * 86400000))}</span>` : '';
  return z
    ? `${cab('Liberação')} ${niv(1, z.l1)} ${z.l2 ? '→ ' + niv(2, z.l2) : ''} ${z.l3 ? '→ ' + niv(3, z.l3) : ''} ${z.l4 ? '→ ' + niv(4, z.l4) : ''}`
    : `${cab('Liberação')} <span class="texto-apagado">nenhum período cobre essa data</span>`;
}

function rzMontarFatos(r) {
  const ctx = rzContextoFatos(r);
  if (!ctx) { rzVgHtml = ''; return `<div class="texto-apagado rz-fonte">Escolha um horário acima.</div>`; }
  const ordenados = rzFatos.slice().sort((a, b) => (a.data || '9999') < (b.data || '9999') ? -1 : (a.data || '9999') > (b.data || '9999') ? 1 : a.id - b.id);
  const numero = {}; ordenados.forEach((f, i) => { numero[f.id] = i + 1; });   // 1, 2, 3... na ordem de data
  const seletor = (f, k, t) => {
    const lista = (t.tipo === 'circ' ? RZ_AFETAS : RZ_LOTES).filter(c => typeof loteLiberadoNaRoda !== 'function' || loteLiberadoNaRoda(c)); // só lote que está na mandala
    const rotulo = (c) => c === 'seita' ? `Luminar da seita (${ctx.diurno ? 'Sol' : 'Lua'})` : (t.tipo === 'zr' && RZ_ZR_VALENS[c]) ? (c === 'venus' ? 'Lote de ' : 'Lote da ') + RZ_ZR_VALENS[c] : (RZ_AFETA_TITULO[c] || RZ_AFETA_NOME[c]);
    const idMenu = `rzMenu_${f.id}_${k}`;
    const linhasMenu = lista.map(c => `<div onclick="rzTecTrocar(${f.id}, ${k}, '${c}')" title="${escapeHtml(rotulo(c))}" style="padding: 4px 0; cursor: pointer; display: flex; justify-content: center;${t.tipo === 'zr' ? ' color: var(--azul-egipcio-escuro);' : ''}">${rzIconeSeletor(c, t.tipo)}</div>`).join('');
    return `<div style="position: relative; flex-shrink: 0;">
      <button type="button" class="botao-icone" onclick="const m=document.getElementById('${idMenu}'); m.style.display = m.style.display === 'none' ? 'block' : 'none';" title="${t.tipo === 'circ' ? 'Afeta direcionado' : 'Lote'}: ${escapeHtml(rotulo(t.chave))}">${rzIconeSeletor(t.chave, t.tipo)}</button>
      <div id="${idMenu}" class="menu-flutuante" style="display: none; position: absolute; top: 40px; left: 0; z-index: 9999; width: 44px; box-sizing: border-box;${t.tipo === 'zr' ? ' max-height: 260px; overflow-y: auto;' : ''}">${linhasMenu}</div>   <!-- Circumambulação: o menu abre inteiro, sem rolagem (igual a direcoes.js); Liberação: igual a liberacao.js -->
    </div>`;
  };
  const htmlFato = (f, foco) => {
    const d = f.data ? rzDataDoFato(f) : null;
    const dFim = d ? rzDataFimDoFato(f) : null;
    const antes = d && d < ctx.nasc;
    const tecnicas = f.tecnicas.map((t, k) => `
      <div class="rz-tec">
        <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">${seletor(f, k, t)}<span style="font-size:13px; font-weight:700;">${t.tipo === 'circ' ? 'Circumambulação' : 'Liberação'}</span>
          <button type="button" class="botao-icone" onclick="rzTecRemover(${f.id}, ${k})" title="Tirar esta técnica do fato" style="margin-left:auto;"><svg class="icone" viewBox="0 0 64 64"><line x1="14" y1="14" x2="50" y2="50"/><line x1="50" y1="14" x2="14" y2="50"/></svg></button></div>
        ${!d ? '' : antes ? '' : `<div class="rz-linha-tecnica">${rzLinhaTecnica(ctx, t, d, numero[f.id], false, dFim)}</div>`}
      </div>`).join('');
    const aberto = foco || f.aberto !== false;
    const resumoF = (d ? rzDataBR(d) + (dFim ? ' a ' + rzDataBR(dFim) : '') : 'sem data') + (f.texto ? ' · ' + (f.texto.length > 60 ? f.texto.slice(0, 60) + '…' : f.texto) : '');
    return `
    <div class="rz-fato">
      <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:6px;">
        <button type="button" onclick="rzFatoAlternar(${f.id})" title="${aberto ? 'Fechar este fato' : 'Abrir este fato'}" style="background:none; border:0; padding:4px; cursor:pointer; display:inline-flex; align-items:center;"><svg viewBox="0 0 12 12" width="14" height="14" style="transform:rotate(${aberto ? 90 : 0}deg);"><polygon points="2,1 11,6 2,11" fill="var(--azul-egipcio-escuro)"/></svg></button>
        <span class="rz-num" title="Fato ${numero[f.id]}">${numero[f.id]}</span>
        ${foco ? '' : `<button type="button" class="botao-texto janela-sec" onclick="rzFocoAbrir(${f.id})" title="Abrir só este fato, em tela cheia, com as duas mandalas">Ver inteiro</button>`}
        <input type="checkbox" class="rz-feito" title="Marcar este fato como feito" ${f.feito ? 'checked' : ''} onchange="rzFatoFeito(${f.id}, this.checked)">
        <span style="display:inline-flex; align-items:center; gap:6px; color:var(--azul-egipcio-escuro);" title="Data do fato"><svg viewBox="0 0 64 64" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="flex:none;"><rect x="8" y="12" width="48" height="44" rx="3"/><line x1="8" y1="26" x2="56" y2="26"/><line x1="20" y1="6" x2="20" y2="18"/><line x1="44" y1="6" x2="44" y2="18"/></svg><input type="date" value="${f.data}"${f.doCliente ? ' disabled' : ''} onchange="rzFatoData(${f.id}, this.value)" onblur="rzFatoDataFechou()"></span>
        <button type="button" class="botao-texto${f.periodo ? ' rz-sel' : ''}"${f.doCliente ? ' disabled' : ''} onclick="rzFatoPeriodo(${f.id})" title="O fato durou um período (de uma data a outra)">Período</button>
        ${f.periodo ? `<span style="color:var(--azul-egipcio-escuro);">até</span><span style="display:inline-flex; align-items:center; gap:6px; color:var(--azul-egipcio-escuro);" title="Fim do período"><svg viewBox="0 0 64 64" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="flex:none;"><rect x="8" y="12" width="48" height="44" rx="3"/><line x1="8" y1="26" x2="56" y2="26"/><line x1="20" y1="6" x2="20" y2="18"/><line x1="44" y1="6" x2="44" y2="18"/></svg><input type="date" value="${f.ate}"${f.doCliente ? ' disabled' : ''} onchange="rzFatoAte(${f.id}, this.value)" onblur="rzFatoDataFechou()"></span>` : ''}
        ${f.doCliente ? '' : `<button type="button" class="botao-icone" onclick="rzFatoRemover(${f.id})" title="Remover este fato" style="margin-left:auto;"><svg class="icone" viewBox="0 0 64 64"><line x1="14" y1="14" x2="50" y2="50"/><line x1="50" y1="14" x2="14" y2="50"/></svg></button>`}
      </div>
      ${aberto ? '' : `<div class="texto-apagado" style="font-size:12.5px;">${escapeHtml(resumoF)}</div>`}
      <div style="${aberto ? '' : 'display:none;'}">
      <textarea placeholder="O que aconteceu nessa data"${f.doCliente ? ' readonly title="Texto enviado pelo cliente: não se edita"' : ''} oninput="rzFatoTexto(${f.id}, this.value)">${escapeHtml(f.texto)}</textarea>
      ${!d ? '<div class="texto-apagado rz-fonte">Preencha a data para ver as linhas.</div>' : antes ? '<div class="rz-linha-tecnica texto-apagado">Data anterior ao nascimento.</div>' : `<div class="texto-apagado" style="font-size:11.5px;">${rqIdade(ctx.nasc, d)}${dFim ? ' a ' + rqIdade(ctx.nasc, dFim) : ''}</div>`}
      ${tecnicas}
      <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">
        <button type="button" class="botao-texto" onclick="rzTecAdd(${f.id}, 'circ')">+ Circumambulação</button>
        <button type="button" class="botao-texto" onclick="rzTecAdd(${f.id}, 'zr')">+ Liberação</button>
      </div>
      </div>
    </div>`;
  };
  const linhas = ordenados.map(f => htmlFato(f, false)).join('');
  // uma tabela por técnica + ponto de partida usados, com os fatos que a usam
  const grupos = new Map();
  ordenados.forEach(f => { if (!f.data) return; f.tecnicas.forEach(t => { const k = t.tipo + '|' + t.chave; if (!grupos.has(k)) grupos.set(k, { t, fatos: [] }); const g = grupos.get(k); if (!g.fatos.some(x => x.n === numero[f.id])) g.fatos.push(rzMarcadorDoFato(f, numero[f.id])); }); });
  const ordemG = Array.from(grupos.values()).sort((x, y) => (x.t.tipo === y.t.tipo ? 0 : x.t.tipo === 'circ' ? -1 : 1));
  const tabelas = ordemG.map(g => g.t.tipo === 'circ' ? rzMontarPautasCirc(ctx, g.t.chave, g.fatos) : rzMontarTabelaZR(ctx, g.t.chave, g.fatos)).join('');
  const resumo = '';
  rzVgHtml = tabelas ? `<div class="texto-apagado rz-fonte" style="margin-bottom:8px;">Todas as linhas da Circumambulação e da Liberação em que os fatos caem, cada uma com o número dos fatos.</div>${tabelas}` : `<div class="texto-apagado rz-fonte">Preencha a data de um fato para ver as linhas.</div>`;
  const resumoFato = (f) => {
    const d = f.data ? rzDataDoFato(f) : null, dFim = d ? rzDataFimDoFato(f) : null, antes = d && d < ctx.nasc;
    const tec = (!d || antes) ? '' : f.tecnicas.map(t => `<div class="rz-tec"><div style="display:flex; gap:8px; align-items:center; font-size:13px; font-weight:700;"><span style="display:inline-flex; width:24px;">${rzIconeSeletor(t.chave, t.tipo)}</span>${t.tipo === 'circ' ? 'Circumambulação' : 'Liberação'}</div><div class="rz-linha-tecnica">${rzLinhaTecnica(ctx, t, d, numero[f.id], false, dFim)}</div></div>`).join('');
    return `<div class="rz-fato">
      <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;"><span class="rz-num">${numero[f.id]}</span>
        <strong>${d ? rzDataBR(d) + (dFim ? ' a ' + rzDataBR(dFim) : '') : 'sem data'}</strong>${d && !antes ? `<span class="texto-apagado" style="font-size:12px;">${rqIdade(ctx.nasc, d)}${dFim ? ' a ' + rqIdade(ctx.nasc, dFim) : ''}</span>` : ''}</div>
      <div style="white-space:pre-wrap; font-size:14px; margin:6px 0;">${escapeHtml(f.texto) || '<span class="texto-apagado">sem texto</span>'}</div>
      ${tec}
      <div style="margin-top:6px;"><button type="button" class="botao-texto janela-sec" onclick="rzFocoAbrir(${f.id})">Abrir este fato</button></div>
    </div>`;
  };
  rzFocoRef = { ordenados, numero, htmlFato, resumoFato, resumoConf: resumo };
  return `
    ${typeof rzFichaAviso === 'function' ? rzFichaAviso() : ''}
    <div class="texto-apagado rz-fonte" style="margin-bottom:6px;">Horário em teste: ${rzFmtHora(ctx.ms, rzUltimo.entrada.fuso).slice(0, 5)}. Cada fato tem as técnicas que você escolher, cada uma partindo do ponto que você escolher. Os fatos aparecem em ordem de data. Ajuste o horário acima e tudo se recalcula.</div>
    ${ordenados.length ? `<div style="margin-bottom:8px;"><button type="button" class="botao-texto janela-sec" onclick="rzFocoAbrir(${ordenados[0].id})">Começar pelo primeiro fato (tela cheia)</button></div>` : ''}
    <div style="display:flex; gap:6px; margin-bottom:4px;"><button type="button" class="botao-texto janela-sec" onclick="rzFatosAbrirTodos(true)">Abrir todos</button><button type="button" class="botao-texto janela-sec" onclick="rzFatosAbrirTodos(false)">Fechar todos</button></div>
    ${linhas}
    <div style="margin-top:8px;"><button type="button" class="botao-texto" onclick="rzFatoNovo()">+ Adicionar fato</button></div>
    ${resumo}
`;
}

/* Circumambulação a partir de um ponto: as pautas de signo (as mesmas da ferramenta) do primeiro ao último fato, com o número de cada fato.
   Sem os ajudantes de desenho, cai na tabela de texto. */
function rzMontarPautasCirc(ctx, chave, fatos) {
  const svgs = (typeof rzPautasDosFatos === 'function') ? rzPautasDosFatos(ctx, chave, fatos) : [];
  if (!svgs.length) return rzMontarTabelaCirc(ctx, chave, fatos);
  return `<details ${rzAberto('circ|${chave}')} ontoggle="rzAbriu('circ|${chave}', this.open)" style="margin-bottom:10px;"><summary>${rzIconeAfeta(chave, 16)} Circumambulação (${RZ_AFETA_NOME[chave]}): onde cada fato cai</summary>${svgs.join('')}</details>`;
}

/* Circumambulação a partir de um ponto: os períodos (termo a termo) do primeiro ao último fato, com o número de cada fato onde cai. fatos: [{ n, d }] */
function rzMontarTabelaCirc(ctx, chave, fatos) {
  fatos = rzExpandirPeriodos(fatos);
  const linhas = ctx.circ(chave).filter(l => l.startDate && l.endDate);
  const caiem = fatos.map(x => ({ n: x.n, i: linhas.findIndex(l => x.d >= l.startDate && x.d < l.endDate) })).filter(x => x.i >= 0);
  if (!caiem.length) return '';
  const de = Math.min.apply(null, caiem.map(x => x.i)), ate = Math.max.apply(null, caiem.map(x => x.i));
  const corpo = linhas.slice(de, ate + 1).map((l, k) => {
    const nums = caiem.filter(x => x.i === de + k).map(x => `<span class="rz-num">${x.n}</span>`).join(' ');
    return `<tr><td>${rzSignoHtml(l.signIdx, 16)}</td><td>${l.termStartDeg}°–${l.termEndDeg}°</td><td>${rzPlanetaHtml(l.termPlanetId, 16)}</td><td>${rzDataBR(l.startDate)} a ${rzDataBR(l.endDate)}</td><td>${nums}</td></tr>`;
  }).join('');
  return `<details ${rzAberto('circ|${chave}')} ontoggle="rzAbriu('circ|${chave}', this.open)" style="margin-bottom:10px;"><summary>${rzIconeAfeta(chave, 16)} Circumambulação (${RZ_AFETA_NOME[chave]}): onde cada fato cai</summary>
    <div class="rz-rolagem"><table class="tabela-epoca"><tr><th>Signo</th><th>Termo</th><th>Planeta</th><th>Período</th><th>Fatos</th></tr>${corpo}</table></div></details>`;
}

/* Data (e hora, nos períodos curtos) de um limite de período da Liberação */
function rzDataHoraZR(dt, comHora) { return rzDataBR(dt) + (comHora ? ` ${rzP2(dt.getHours())}:${rzP2(dt.getMinutes())}` : ''); }

/* Liberação a partir de um lote: para cada fato, os 4 níveis em que ele cai. Cada nível é uma barra do período inteiro (começo e fim embaixo)
   com a marca do fato exatamente no dia em que ele cai. O fato não tem horário (conta-se ao meio-dia): no nível 4 o horário é aproximado. */
function rzZrBlocoFato(ctx, lote, n, d, rotulo) {
  const z = rqLiberacaoEm(ctx.signoZR(lote), ctx.nasc, d);
  const cab = `<div style="display:flex; align-items:center; gap:8px; margin:0 0 4px;"><span class="rz-num">${n}</span><strong>${rzDataBR(d)}</strong>${rotulo ? `<span class="texto-apagado">${rotulo}</span>` : ''}<span class="texto-apagado">${rqIdade(ctx.nasc, d)}</span></div>`;
  if (!z) return `<div class="rz-zr-fato" style="margin:0 0 14px;">${cab}<div class="texto-apagado">nenhum período cobre essa data</div></div>`;
  const linha = (nivel, x) => {
    if (!x) return '';
    const dur = x.end.getTime() - x.start.getTime();
    const curto = nivel >= 4 || dur < 3 * 86400000;
    const pct = Math.max(0, Math.min(100, (d.getTime() - x.start.getTime()) / dur * 100));
    return `<div style="display:flex; align-items:flex-start; gap:8px; margin:0 0 5px;">
      <div style="width:44px; flex:none; display:flex; align-items:center; gap:4px;"><span class="texto-apagado" style="font-size:11px; width:10px;">${nivel}</span>${rzSignoHtml(x.signIdx, 18)}</div>
      <div style="flex:1; min-width:0;">
        <div style="position:relative; height:14px; border:1px solid var(--azul-egipcio-escuro, #1034A6); box-sizing:border-box;"><div style="position:absolute; top:-3px; bottom:-3px; left:${pct.toFixed(2)}%; width:3px; margin-left:-1.5px; background:var(--terracota, #A03E25);"></div></div>
        <div style="display:flex; justify-content:space-between; gap:8px; font-size:10.5px; margin-top:1px;" class="texto-apagado"><span>${rzDataHoraZR(x.start, curto)}</span><span>${rzDataHoraZR(x.end, curto)}</span></div>
      </div></div>`;
  };
  return `<div class="rz-zr-fato" style="margin:0 0 14px;">${cab}${linha(1, z.l1)}${linha(2, z.l2)}${linha(3, z.l3)}${linha(4, z.l4)}</div>`;
}
/* os blocos (um por fato; período = começo e fim) */
function rzZrBlocos(ctx, lote, fatos) {
  const blocos = [];
  fatos.slice().sort((x, y) => x.n - y.n).forEach(f => {
    if (f.dFim) { blocos.push(rzZrBlocoFato(ctx, lote, f.n, f.d, 'começo')); blocos.push(rzZrBlocoFato(ctx, lote, f.n, f.dFim, 'fim')); }
    else blocos.push(rzZrBlocoFato(ctx, lote, f.n, f.d, ''));
  });
  return blocos;
}
function rzZrTitulo(lote) { return `${rzIconeZR(lote, 16)} Liberação (${RZ_ZR_VALENS[lote] || RZ_LOTE_NOME[lote]}): onde cada fato cai`; }
function rzMontarTabelaZR(ctx, lote, fatos) {
  return `<details ${rzAberto('zr|${lote}')} ontoggle="rzAbriu('zr|${lote}', this.open)" style="margin-bottom:10px;"><summary>${rzZrTitulo(lote)}</summary>
    <div style="padding-top:6px;">${rzZrBlocos(ctx, lote, fatos).join('')}</div></details>`;
}

/* Quais sanfonas estão abertas/fechadas (seções, técnicas da Visão geral): o que foi fechado continua fechado ao recarregar (vai na ficha, junto com o resto do trabalho) */
let rzAbertas = {};
/* "Feito": o astrólogo marca à mão cada etapa (seção) e cada fato quando termina de analisar. A barra do topo só conta o que foi marcado. */
let rzFeitos = {};
const RZ_ETAPAS = ['Dados de entrada', 'A sizígia pré-natal', 'O cálculo', 'Horário retificado', 'Visão geral', 'O mapa final', 'Conclusão e anexos'];
function rzProgressoCalc() { const e = RZ_ETAPAS.filter(t => rzFeitos['sec|' + t]).length, f = rzFatos.filter(x => x.feito).length; return { feitos: e + f, total: RZ_ETAPAS.length + rzFatos.length }; }
function rzProgressoHtml() {
  const { feitos, total } = rzProgressoCalc(), pct = total ? Math.round(feitos / total * 100) : 0;
  return `<span class="rz-prog-pct">${pct}%</span><span class="rz-prog-barra"><span style="width:${pct}%;"></span></span><span class="rz-prog-n">${feitos}/${total}</span>`;
}
function rzAtualizarProgresso() { const el = document.getElementById('rzProgresso'); if (el) el.innerHTML = rzProgressoHtml(); }
function rzMarcarEtapa(titulo, v) { if (v) rzFeitos['sec|' + titulo] = true; else delete rzFeitos['sec|' + titulo]; rzAtualizarProgresso(); rzMudou(); }
function rzFatoFeito(id, v) { const f = rzFatoPorId(id); if (f) f.feito = !!v; rzAtualizarProgresso(); rzMudou(); }
function rzAberto(chave) { return rzAbertas[chave] === false ? '' : 'open'; }
function rzAbriu(chave, aberto) { if ((rzAbertas[chave] !== false) === aberto) return; rzAbertas[chave] = aberto; rzMudou(); }
let rzVgHtml = '';   // o conteúdo da seção "Visão geral" (calculado junto com os fatos)
function rzRedesenharFatos() {
  const el = document.getElementById('rzFatos'); if (!el || !rzUltimo) return;
  el.innerHTML = rzMontarFatos(rzUltimo);
  const vg = document.getElementById('rzVisaoGeral'); if (vg) vg.innerHTML = rzVgHtml;
  rzAtualizarProgresso();
  rzFocoPintar();
  rzAutoCrescer();
}
function rzFatoPorId(id) { return rzFatos.find(f => f.id === id); }
function rzFatoNovo() { rzFatos.push(rzFatoVazio(++rzFatoSeq)); rzRedesenharFatos(); rzMudou(); }
function rzFatoRemover(id) { const fc = rzFatoPorId(id); if (fc && fc.doCliente) return; rzFatos = rzFatos.filter(f => f.id !== id); if (!rzFatos.length) rzFatos.push(rzFatoVazio(++rzFatoSeq)); rzRedesenharFatos(); rzMudou(); }
/* Mudou a data: só guarda. Redesenhar na hora destruiria a caixa e fecharia o calendário no iPad (ele abre, "escolhe" hoje e fecha). Redesenha quando o calendário fecha. */
let rzDataTimer = null;
function rzFatoData(id, v) {
  const f = rzFatoPorId(id); if (f) f.data = v;
  rzMudou();
  clearTimeout(rzDataTimer);
  rzDataTimer = setTimeout(() => { const a = document.activeElement; if (!a || a.type !== 'date') rzRedesenharFatos(); }, 1200);
}
function rzFatoAte(id, v) {
  const f = rzFatoPorId(id); if (f) f.ate = v;
  rzMudou();
  clearTimeout(rzDataTimer);
  rzDataTimer = setTimeout(() => { const a = document.activeElement; if (!a || a.type !== 'date') rzRedesenharFatos(); }, 1200);
}
function rzFatoPeriodo(id) { const f = rzFatoPorId(id); if (f && !f.doCliente) { f.periodo = !f.periodo; rzRedesenharFatos(); } rzMudou(); }
function rzFatoAlternar(id) { const f = rzFatoPorId(id); if (f) { f.aberto = f.aberto === false; rzRedesenharFatos(); } rzMudou(); }
function rzFatosAbrirTodos(aberto) { rzFatos.forEach(f => { f.aberto = aberto; }); rzRedesenharFatos(); rzMudou(); }
function rzFatoDataFechou() { clearTimeout(rzDataTimer); setTimeout(() => { const a = document.activeElement; if (!a || a.type !== 'date') rzRedesenharFatos(); }, 150); }
function rzFatoTexto(id, v) { const f = rzFatoPorId(id); if (f && !f.doCliente) f.texto = v; rzMudou(); }
function rzFatoConf(id, v) { const f = rzFatoPorId(id); if (f) { f.conf = (f.conf === v) ? '' : v; rzRedesenharFatos(); } rzMudou(); }
function rzTecAdd(id, tipo) { const f = rzFatoPorId(id); if (f) { f.tecnicas.push({ tipo, chave: tipo === 'circ' ? 'ASC' : 'fortune' }); rzRedesenharFatos(); } rzMudou(); }
function rzTecRemover(id, k) { const f = rzFatoPorId(id); if (f) { f.tecnicas.splice(k, 1); rzRedesenharFatos(); } rzMudou(); }
function rzTecTrocar(id, k, chave) { const f = rzFatoPorId(id); if (f && f.tecnicas[k]) { f.tecnicas[k].chave = chave; rzRedesenharFatos(); } rzMudou(); }
if (typeof window !== 'undefined') Object.assign(window, { rzTecAdd, rzTecRemover, rzTecTrocar, rzFatoNovo, rzFatoRemover, rzFatoAlternar, rzFatosAbrirTodos, rzAbriu, rzFatoData, rzFatoAte, rzFatoPeriodo, rzFatoDataFechou, rzFatoTexto, rzFatoConf });


/* ---------- Um fato por vez, em tela cheia (Anterior / Próximo) ----------
   Fato inteiro e legível à esquerda (data, texto, técnicas, "o horário confirma?"), as duas mandalas à direita, e no fim o resumo de todos. */
let rzFocoId = null;      // id do fato aberto, 'resumo' ou null (fechado)
let rzFocoRef = null;     // { ordenados, numero, htmlFato, resumoFato, resumoConf } da última montagem dos fatos
function rzFocoAbrir(id) {
  const cont = document.getElementById('rz-container'); if (!cont) return;
  rzFocoId = id;
  if (!document.getElementById('rzFoco')) { const o = document.createElement('div'); o.id = 'rzFoco'; o.className = 'rz-foco'; cont.appendChild(o); }
  rzRedesenharFatos();
}
function rzFocoFechar() { rzFocoId = null; const o = document.getElementById('rzFoco'); if (o) o.remove(); }
function rzFocoIr(delta) {
  const ref = rzFocoRef; if (!ref) return;
  const ids = ref.ordenados.map(f => f.id);
  if (rzFocoId === 'resumo') { if (delta < 0 && ids.length) rzFocoAbrir(ids[ids.length - 1]); return; }
  const i = ids.indexOf(rzFocoId) + delta;
  rzFocoAbrir(i >= ids.length ? 'resumo' : ids[Math.max(0, i)]);
}
function rzFocoPintar() {
  const o = document.getElementById('rzFoco'), ref = rzFocoRef;
  if (!o) return;
  if (rzFocoId === null || !ref) { o.remove(); return; }
  const ids = ref.ordenados.map(f => f.id);
  const resumo = rzFocoId === 'resumo';
  const f = resumo ? null : rzFatoPorId(rzFocoId);
  if (!resumo && !f) { rzFocoFechar(); return; }
  const i = resumo ? ids.length : ids.indexOf(f.id);
  const barra = `<div class="rz-foco-barra">
      <button type="button" class="botao-texto janela-sec" style="color:var(--terracota);" onclick="rzFocoFechar()">← Voltar</button>
      <span class="rotulo-fixo">${resumo ? 'Resumo de todos os fatos' : `Fato ${i + 1} de ${ids.length}`}</span>
      <span style="display:flex; gap:6px;">
        <button type="button" class="botao-texto janela-sec" ${i === 0 && !resumo ? 'disabled style="opacity:.4;"' : ''} onclick="rzFocoIr(-1)">‹ Anterior</button>
        ${resumo ? '<button type="button" class="botao-texto janela-sec" onclick="rzFocoFechar()">Fechar</button>' : `<button type="button" class="botao-texto janela-sec" onclick="rzFocoIr(1)">${i === ids.length - 1 ? 'Ver o resumo ›' : 'Próximo ›'}</button>`}
      </span></div>`;
  const corpo = resumo
    ? `<div class="rz-foco-corpo"><div class="rz-foco-fato" style="flex:1 1 100%;">${ref.resumoConf || ''}${ref.ordenados.map(ref.resumoFato).join('')}</div></div>`
    : `<div class="rz-foco-corpo"><div class="rz-foco-fato">${ref.htmlFato(f, true)}</div><div class="rz-foco-mand" id="rzFocoMand"></div></div>`;
  o.innerHTML = barra + corpo + barra;
  o.querySelectorAll('textarea').forEach(t => {
    const cresce = () => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
    cresce(); t.addEventListener('input', cresce);
  });
  rzPainelPintar();
}
if (typeof window !== 'undefined') Object.assign(window, { rzFocoAbrir, rzFocoFechar, rzFocoIr });
if (typeof document !== 'undefined') document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && rzFocoId !== null) rzFocoFechar(); });

/* ---------- Seção 6: mandala no horário final ----------
   Não mexe no mapa em tela: guarda o estado global (momento, local, céu, lotes), calcula o céu do horário final (motor, hh:mm), pede o
   desenho à roda central (roda.js) e devolve tudo como estava. A roda e o cabeçalho saem com o horário retificado. */
let rzMapaFinalSvg = null;        // { url, ms } da última mandala gerada
function rzMontarMapaFinal(r) { return `<div id="rzMapaFinal">${rzMontarMapaFinalCorpo(r, false)}</div>`; }
function rzMontarMapaFinalCorpo(r, velha) {
  if (!rzFinalSel) return '';
  if (velha && rzMapaFinalSvg) rzMapaFinalSvg = null;
  const hhmm = rzFmtHora(rzMsFinal(r, rzFinalSel), r.entrada.fuso).slice(0, 5);
  return `
    <div class="texto-apagado rz-fonte" style="margin-bottom:8px;">Gera a mandala no horário final (${hhmm}). O mapa que está aberto no menu não muda.</div>
    <div style="margin-bottom:8px;"><button type="button" class="botao-texto" id="rzBtnMandala" onclick="rzGerarMandalaFinal()">Gerar mandala no horário final</button></div>
    <div style="margin-bottom:8px;"><button type="button" class="botao-texto" onclick="rzAbrirSalvarMapa()">Salvar este mapa na lista de clientes</button></div>
    <div id="rzMandalaFinal">${rzMapaFinalSvg ? `<img src="${rzMapaFinalSvg.url}" alt="Mandala no horário retificado" style="display:block; width:100%; max-width:760px; margin:0 auto;">` : ''}</div>`;
}

/* Abre a janela de "Novo mapa" (a mesma da lista de clientes) já preenchida com o horário retificado: nome, código, data, horário, cidade, pasta e tipo
   continuam editáveis (pode ser outro tipo de mapa, outra pasta). O mapa salvo leva a marca "Retificado". */
function rzAbrirSalvarMapa() {
  const r = rzUltimo; if (!r || !rzFinalSel) return;
  if (typeof abrirModalNovoMapa !== 'function' || !document.getElementById('modalOverlay')) { alert('A janela de salvar mapa não está disponível.'); return; }
  const e = r.entrada, d = new Date(rzMsFinal(r, rzFinalSel) + e.fuso * 3600000);   // relógio local do mapa, lido em UTC
  abrirModalNovoMapa();
  const campo = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  campo('modalCodigo', (typeof currentCustomCode !== 'undefined' && currentCustomCode) ? currentCustomCode : '');
  campo('modalNome', (typeof currentSubjectName !== 'undefined' && currentSubjectName && currentSubjectName !== 'Agora') ? currentSubjectName : '');
  campo('modalData', `${rzP2(d.getUTCDate())}/${rzP2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`);
  campo('modalHora', `${rzP2(d.getUTCHours())}:${rzP2(d.getUTCMinutes())}`);
  campo('modalCidadeInput', e.cidade || '');
  selectedCityGeo = { lat: e.lat, lon: e.lon, fuso: e.fuso, name: e.cidade || '' };
  if (typeof activeFolder !== 'undefined' && activeFolder) campo('modalPasta', activeFolder);
  campo('modalTipoMapa', window.currentMapType || 'Natal');
  window.__novoMapaRetificado = true;   // depois do abrirModalNovoMapa, que zera a marca
}
/* Desenha a mandala de um horário (ms em UT) sem mexer no mapa em tela. Devolve { png, cabecalho }; lança erro com o motivo se não der. */
async function rzMandalaPng(minutos, retificado) {
  const r = rzUltimo;
  if (!r) throw new Error('sem cálculo');
  if (typeof executarCalculo !== 'function' || typeof desenharRodaSVG !== 'function') throw new Error('A mandala não está disponível nesta tela.');
  if (window.__calculosEmAndamento > 0) throw new Error('Espere o cálculo atual terminar e tente de novo.');
  const e = r.entrada;
  const d = new Date(minutos + e.fuso * 3600000);          // relógio local do mapa, lido em UTC
  const salvo = { dados: currentCalculatedData, momento: currentMoment, geo: currentGeo, lotes: window.currentLotes, capa: window.ceuFundoCapaUltimo };
  let roda = null, cabecalho = null;
  try {
    currentMoment = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes());
    currentGeo = Object.assign({}, currentGeo, { fuso: e.fuso });
    if (!(await executarCalculo({ soCalcular: true }))) throw new Error('o motor não respondeu');
    const papiro = window.temaMandala === 'ceu';
    // 'claro' + sem fundo: o mesmo que a Mandala manda pro Relatório (no Tema Céu, a roda em tinta sobre papiro)
    roda = papiro ? desenharRodaSVG({ estiloForcado: 'claro', fundoTransparente: true, tintaPapiro: true }) : desenharRodaSVG({ estiloForcado: 'claro', fundoTransparente: true });
    if (typeof montarCabecalhoMandalaImagemHTML === 'function') cabecalho = montarCabecalhoMandalaImagemHTML(currentCalculatedData, null, { tintaSobreFolha: true, retificado: !!retificado });
  } finally {
    currentCalculatedData = salvo.dados; currentMoment = salvo.momento; currentGeo = salvo.geo; window.currentLotes = salvo.lotes; window.ceuFundoCapaUltimo = salvo.capa;
  }
  // imagem PNG (dataURL): o PDF é montado no servidor, que não enxerga endereços blob:
  const png = await new Promise(resolve => {
    const url = URL.createObjectURL(new Blob([roda.svg], { type: 'image/svg+xml;charset=utf-8' }));
    const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = roda.width * 2; c.height = roda.height * 2; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); resolve(c.toDataURL('image/png')); };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
  if (!png) throw new Error('Não foi possível desenhar a mandala.');
  return { png, cabecalho };
}
async function rzGerarMandalaFinal() {
  const r = rzUltimo, sel = rzFinalSel;
  const alvo = document.getElementById('rzMandalaFinal'), btn = document.getElementById('rzBtnMandala');
  if (!r || !sel || !alvo) return;
  const minutos = rzMsFinal(r, sel);
  if (btn) btn.disabled = true;
  alvo.innerHTML = `<div class="texto-apagado" style="font-size:12.5px;">Gerando...</div>`;
  try {
    const x = await rzMandalaPng(minutos, true);
    rzMapaFinalSvg = { url: x.png, ms: minutos, cabecalho: x.cabecalho };
    alvo.innerHTML = `<img src="${x.png}" alt="Mandala no horário retificado" style="display:block; width:100%; max-width:760px; margin:0 auto;">`;
    const cab = document.getElementById('rzCabecalho');
    if (cab && x.cabecalho) cab.innerHTML = x.cabecalho;           // o cabeçalho do topo passa a mostrar o horário retificado
    rzPainelPintar();
  } catch (err) {
    console.error('Mandala no horário final:', err);
    alvo.innerHTML = `<div style="color:var(--terracota); font-weight:700; font-size:13px;">Não foi possível gerar a mandala: ${escapeHtml(err.message || String(err))}</div>`;
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* ---------- Painel fixo com as duas mandalas (horário estimado e horário retificado) lado a lado ----------
   Fica preso na tela (position: fixed, como a barra do editor do Relatório: nada de sticky) e acompanha a rolagem, pra comparar sem subir e descer.
   Gera sozinho: a do horário estimado ao abrir, a do retificado a cada ajuste (depois de 0,5 s parado). */
let rzMandalaEst = null;          // { ms, url } da mandala no horário estimado
let rzPainelModo = 'dois';        // 'dois' | 'est' | 'ret'
let rzPainelErro = '';
let rzPainelT = null, rzFila = Promise.resolve(), rzPainelOuvindo = false;
function rzPainelMontar() {
  const velho = document.getElementById('rzPainel'); if (velho) velho.remove();
  const cont = document.getElementById('rz-container'); if (!cont) return;
  const el = document.createElement('aside');
  el.id = 'rzPainel'; el.className = 'rz-painel';
  cont.parentNode.appendChild(el);
  cont.classList.add('rz-com-painel');
  if (!rzPainelOuvindo) {
    rzPainelOuvindo = true;
    const pos = () => rzPainelPosicionar();
    window.addEventListener('scroll', pos, { passive: true }); window.addEventListener('resize', pos);
  }
  rzPainelPintar(); rzPainelPosicionar(); rzPainelAtualizar(true);
}
function rzPainelPosicionar() {
  const tb = document.getElementById('top-bar');
  const topo = Math.max(0, tb ? tb.getBoundingClientRect().bottom : 0) + 6;
  document.documentElement.style.setProperty('--rz-topo', topo + 'px');
}
/* Escolha do horário retificado, sempre à vista (no painel e na tela cheia): um botão por candidato e o ajuste em minutos. Nada é escolhido sozinho depois que você escolhe. */
let rzPasso = 1;      // quanto o stepper avança, em minutos (só da tela; não é salvo)
function rzSeletorHorario() {
  const r = rzUltimo, sel = rzFinalSel; if (!r || !sel) return '';
  const fuso = r.entrada.fuso, nome = { ptolomeu: 'Ptolomeu', valens: 'Valens' };
  const linhas = r.candidatos.map((c, i) => c.horario ? `<label style="display:flex; align-items:center; gap:8px; padding:3px 0; font-size:13px; cursor:pointer;"><input type="radio" name="rzCandPainel" ${i === sel.idx ? 'checked' : ''} onchange="rzEscolherCandidato(${i})"> <span>${nome[c.regra]}</span> ${rzPlanetaRetroHtml(r, c.id, 20)} <strong>${rzFmtHora(c.horario.ms, fuso).slice(0, 5)}</strong></label>` : '').join('');
  const aj = sel.ajusteMin;
  const opc = [[1, '1 minuto'], [5, '5 minutos'], [10, '10 minutos'], [30, '30 minutos'], [60, '1 hora']].map(([v, t]) => `<option value="${v}"${v === rzPasso ? ' selected' : ''}>${t}</option>`).join('');
  return `<div class="rz-seletor" style="margin-bottom:8px;">
    <div style="display:flex; flex-wrap:wrap; gap:4px 24px; align-items:center; justify-content:center;">
      <div>${linhas}</div>
      <div style="text-align:center;">
        <div class="rotulo-fixo">Horário retificado: ${rzFmtHora(rzMsFinal(r, sel), fuso).slice(0, 5)}</div>
        <div class="time-stepper" style="justify-content:center;">
          <button type="button" class="botao-icone" onclick="rzAjustar(-rzPasso)" title="Voltar no tempo"><svg class="icone" viewBox="0 0 64 64" width="22" height="22" aria-hidden="true"><polyline points="40,12 20,32 40,52"/></svg></button>
          <select class="time-select" onchange="rzPasso = Number(this.value)" title="Quanto andar em cada passo">${opc}</select>
          <button type="button" class="botao-icone" onclick="rzAjustar(rzPasso)" title="Avançar no tempo"><svg class="icone" viewBox="0 0 64 64" width="22" height="22" aria-hidden="true"><polyline points="24,12 44,32 24,52"/></svg></button>
          <button type="button" class="botao-icone" onclick="rzSalvarMandalasLadoALado()" title="Salvar as duas mandalas lado a lado como imagem na galeria"><svg class="icone" viewBox="0 0 64 64" width="22" height="22"><rect x="6" y="10" width="52" height="44" rx="4"/><circle cx="21" cy="25" r="5"/><path d="M6,46 L22,32 L34,43 L44,34 L58,47"/></svg></button>
        </div>
        ${aj ? `<div class="texto-apagado" style="font-size:12px;">ajuste ${aj > 0 ? '+' : '−'}${Math.abs(aj)} min</div>` : ''}
      </div>
    </div></div>`;
}

/* Salva as duas mandalas (horário estimado e horário retificado) lado a lado numa imagem só, na galeria. */
function rzSalvarMandalasLadoALado() {
  const r = rzUltimo, sel = rzFinalSel;
  if (!r || !sel) return;
  const e = r.entrada, fuso = e.fuso;
  const estMs = Date.UTC(e.ano, e.mes - 1, e.dia, e.hora, e.min, 0) - fuso * 3600000, retMs = rzMsFinal(r, sel);
  if (!rzMandalaEst || rzMandalaEst.ms !== estMs || !rzMapaFinalSvg || rzMapaFinalSvg.ms !== retMs) { alert('As duas mandalas ainda estão sendo geradas. Espere um instante e tente de novo.'); return; }
  const hh = (ms) => rzFmtHora(ms, fuso).slice(0, 5);
  const carrega = (url) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('imagem')); i.src = url; });
  const nome = (typeof currentSubjectName !== 'undefined' && currentSubjectName) ? currentSubjectName : 'mapa';
  capturarESalvarNaGaleria(async () => {
    const [a, b] = await Promise.all([carrega(rzMandalaEst.url), carrega(rzMapaFinalSvg.url)]);
    const m = 40, topo = 90, w = Math.max(a.width, b.width), h = Math.max(a.height, b.height);
    const c = document.createElement('canvas'); c.width = w * 2 + m * 3; c.height = h + topo + m;
    const ctx = c.getContext('2d');
    if (window.temaMandala !== 'ceu') { ctx.fillStyle = '#F5EFE0'; ctx.fillRect(0, 0, c.width, c.height); }   // no Tema Céu o papiro vai por baixo
    ctx.fillStyle = '#1A1410'; ctx.textAlign = 'center'; ctx.font = '700 34px Cinzel, Georgia, serif';
    ctx.fillText('Horário estimado · ' + hh(estMs), m + w / 2, 56);
    ctx.fillText('Horário retificado · ' + hh(retMs), m * 2 + w * 1.5, 56);
    ctx.drawImage(a, m + (w - a.width) / 2, topo + (h - a.height) / 2);
    ctx.drawImage(b, m * 2 + w + (w - b.width) / 2, topo + (h - b.height) / 2);
    return c;
  }, `Astro_Hellenic_Retificacao_${nome.replace(/\s+/g, '_')}_${hh(estMs).replace(':', 'h')}_e_${hh(retMs).replace(':', 'h')}.png`);
}
if (typeof window !== 'undefined') window.rzSalvarMandalasLadoALado = rzSalvarMandalasLadoALado;
function rzPainelModoTrocar(m) { rzPainelModo = m; rzPainelPintar(); }
function rzPainelPintar() {
  const el = document.getElementById('rzPainel'), r = rzUltimo; if (!el || !r || !rzFinalSel) return;
  const alvos = [el, document.getElementById('rzFocoMand')].filter(Boolean);
  const e = r.entrada, fuso = e.fuso;
  const estMs = Date.UTC(e.ano, e.mes - 1, e.dia, e.hora, e.min, 0) - fuso * 3600000;
  const retMs = rzMsFinal(r, rzFinalSel);
  const hh = (ms) => rzFmtHora(ms, fuso).slice(0, 5);
  const aguarda = rzPainelErro ? `<div style="color:var(--terracota); font-weight:700; font-size:12px;">${escapeHtml(rzPainelErro)}</div>` : `<div class="texto-apagado" style="font-size:12.5px; padding:30px 0; text-align:center;">Gerando...</div>`;
  const tile = (modo, rot, ms, url) => `<div class="rz-tile"><div class="rotulo-fixo" style="text-align:center;">${rot} · ${hh(ms)}</div>${url ? `<img src="${url}" alt="${rot}" onclick="rzPainelModoTrocar('${rzPainelModo === 'dois' ? modo : 'dois'}')">` : aguarda}</div>`;
  const tEst = tile('est', 'Horário estimado', estMs, rzMandalaEst && rzMandalaEst.ms === estMs ? rzMandalaEst.url : null);
  const tRet = tile('ret', 'Horário retificado', retMs, rzMapaFinalSvg && rzMapaFinalSvg.ms === retMs ? rzMapaFinalSvg.url : null);
  const htmlPainel = `${rzSeletorHorario()}
    <div class="rz-tiles">${rzPainelModo !== 'ret' ? tEst : ''}${rzPainelModo !== 'est' ? tRet : ''}</div>`;
  alvos.forEach(a => { a.innerHTML = htmlPainel; });
}
function rzPainelAtualizar(logo) {
  if (!document.getElementById('rzPainel')) return;
  rzPainelErro = '';
  clearTimeout(rzPainelT);
  rzPainelT = setTimeout(() => { rzFila = rzFila.then(rzPainelGerar).catch(() => {}); }, logo ? 50 : 500);
}
async function rzPainelGerar(tentativa) {
  const r = rzUltimo, sel = rzFinalSel; if (!r || !sel || !document.getElementById('rzPainel')) return;
  const e = r.entrada;
  const estMs = Date.UTC(e.ano, e.mes - 1, e.dia, e.hora, e.min, 0) - e.fuso * 3600000;
  const retMs = rzMsFinal(r, sel);
  try {
    if (!rzMandalaEst || rzMandalaEst.ms !== estMs) { rzMandalaEst = { ms: estMs, url: (await rzMandalaPng(estMs, false)).png }; rzPainelPintar(); }
    if (!rzMapaFinalSvg || rzMapaFinalSvg.ms !== retMs) {
      const x = await rzMandalaPng(retMs, true);
      rzMapaFinalSvg = { url: x.png, ms: retMs, cabecalho: x.cabecalho };
      const cab = document.getElementById('rzCabecalho'); if (cab && x.cabecalho) cab.innerHTML = x.cabecalho;
      const alvo = document.getElementById('rzMandalaFinal');
      if (alvo) alvo.innerHTML = `<img src="${x.png}" alt="Mandala no horário retificado" style="display:block; width:100%; max-width:760px; margin:0 auto;">`;
      rzPainelPintar();
    }
  } catch (err) {
    console.error('Painel das mandalas:', err);
    if (tentativa !== 2) { await new Promise(res => setTimeout(res, 1500)); return rzPainelGerar(2); }
    rzPainelErro = 'Não foi possível gerar: ' + (err.message || err); rzPainelPintar();
  }
}
if (typeof window !== 'undefined') Object.assign(window, { rzPainelModoTrocar });
if (typeof window !== 'undefined') window.rzGerarMandalaFinal = rzGerarMandalaFinal; window.rzAbrirSalvarMapa = rzAbrirSalvarMapa;

/* ---------- Salvar na galeria e adicionar ao Relatório (mesmo padrão das outras ferramentas) ---------- */
function salvarRetificacaoSizigiaNaGaleria() {
  const area = document.getElementById('rzResultado');
  if (!area || !rzUltimo) { alert('Calcule primeiro.'); return; }
  capturarESalvarNaGaleria(
    () => gerarImagemHtmlComCabecalho(area, { titulo: 'ACHADOR DE HORÁRIO PELA SIZÍGIA', comCabecalho: true, papiro: true }),
    `Astro_Hellenic_Achador_de_Horario_${(currentSubjectName || 'mapa').replace(/\s+/g, '_')}.png`
  );
}
if (typeof window !== 'undefined') window.salvarRetificacaoSizigiaNaGaleria = salvarRetificacaoSizigiaNaGaleria;

async function capturarRetificacaoSizigiaParaRelatorio() {
  const area = document.getElementById('rzResultado');
  if (!area || !rzUltimo) { alert('Calcule primeiro.'); return; }
  try {
    const papiro = window.temaMandala === 'ceu';
    const modoEscuro = !papiro && document.documentElement.classList.contains('tema-escuro');
    const fundo = papiro ? null : (modoEscuro ? '#1c1917' : fundoPainelClaro()); // Tema Céu: imagem sem fundo
    const canvas = recortarCanvasAoConteudo(await gerarImagemHtmlComCabecalho(area, { comCabecalho: false, papiro: true }), fundo);
    const total = adicionarCapturaRelatorio('retificacaoSizigia', canvas.toDataURL('image/png'));
    alert(`"Achador de horário pela sizígia" foi adicionado ao relatório (${total}ª imagem desta ferramenta). Gere o relatório novamente para ver essa página atualizada.`);
  } catch (err) {
    console.error('Erro ao adicionar o Achador de horário ao relatório:', err);
    alert('Não foi possível adicionar esta tela ao relatório.');
  }
}
if (typeof window !== 'undefined') window.capturarRetificacaoSizigiaParaRelatorio = capturarRetificacaoSizigiaParaRelatorio;
