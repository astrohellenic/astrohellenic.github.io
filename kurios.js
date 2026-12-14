/* ==========================================
   KURIOS (Senhor da Natividade) — FERRAMENTA DE TESTE, só admin
   Mostra o CÁLCULO, sem texto explicativo: os candidatos, os pontos de cada um e o escolhido.
   Método (Porfírio, cap. 30; definição de Antíoco e Hefestião: o que tem mais domínio): monta a lista de candidatos e cada dignidade vale 1 ponto
   (domicílio, exaltação, triplicidade, termo); vence quem soma mais; empate = o oriental (matutino).
   Face/decanato NÃO é dignidade e não conta. Casas e aspectos por signo inteiro, sem orbe.
   Candidatos: senhor do Ascendente, planeta no signo do Ascendente, senhor da Lua, senhor do Meio do Céu, senhor da Fortuna,
   planeta que faz fase (nascer, ocaso ou estação) até 7 dias do nascimento, senhor do termo da lunação pré-natal.
   Método simples (Brennan, a partir de Porfírio): senhor do Meio do Céu se estiver em ângulo; senão o planeta no Meio do Céu (casa 10); senão o da casa 11.

   Divisão: 1) cálculo sem tela (roda em Node: module.exports no fim)   2) tela (iniciarModuloKurios)
   ========================================== */

const KU_IDS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
const KU_NOMES = { Sun: 'Sol', Moon: 'Lua', Mercury: 'Mercúrio', Venus: 'Vênus', Mars: 'Marte', Jupiter: 'Júpiter', Saturn: 'Saturno' };
const KU_SIGNOS = ['Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem', 'Libra', 'Escorpião', 'Sagitário', 'Capricórnio', 'Aquário', 'Peixes'];
const KU_DOMICILIO = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
/* exaltação: índice do signo */
const KU_EXALTACAO = { Sun: 0, Moon: 1, Mercury: 5, Venus: 11, Mars: 9, Jupiter: 3, Saturn: 6 };
/* triplicidade (Doroteu): os três senhores de cada elemento (diurno, noturno, participante); elemento = índice do signo % 4 (fogo, terra, ar, água) */
const KU_TRIPLICIDADE = [['Sun', 'Jupiter', 'Saturn'], ['Venus', 'Moon', 'Mars'], ['Saturn', 'Mercury', 'Jupiter'], ['Venus', 'Mars', 'Moon']];
const KU_SIMBOLO_TERMO = { '♃': 'Jupiter', '♀': 'Venus', '☿': 'Mercury', '♂': 'Mars', '♄': 'Saturn' };
const KU_PAPEIS = { asc: 'Ascendente', signoAsc: 'no signo do Ascendente', lua: 'Lua', mc: 'Meio do Céu', fortuna: 'Fortuna', fase: 'fase', sizigia: 'termo da lunação' };
const KU_DIGNIDADES = { dom: 'domicílio', exa: 'exaltação', tri: 'triplicidade', termo: 'termo' };

const kuNorm = (x) => ((x % 360) + 360) % 360;
const kuSigno = (lon) => Math.floor(kuNorm(lon) / 30);

/* senhor do termo (tabela egípcia de mandala.js: EGYPTIAN_TERMS) */
function kuTermoSenhor(lon, termos) {
  const l = kuNorm(lon), linha = termos[Math.floor(l / 30)], g = l % 30;
  for (const t of linha) if (g < t.deg) return KU_SIMBOLO_TERMO[t.p];
  return KU_SIMBOLO_TERMO[linha[linha.length - 1].p];
}

/* dignidades do planeta no lugar em que está */
function kuDignidades(id, lon, termos) {
  const s = kuSigno(lon), d = [];
  if (KU_DOMICILIO[s] === id) d.push('dom');
  if (KU_EXALTACAO[id] === s) d.push('exa');
  if (KU_TRIPLICIDADE[s % 4].indexOf(id) >= 0) d.push('tri');
  if (kuTermoSenhor(lon, termos) === id) d.push('termo');
  return d;
}

/* matutino = atrás do Sol no zodíaco (oriental) */
function kuMatutino(lon, lonSol) { const a = kuNorm(lon - lonSol); return !(a > 0 && a < 180); }

/* planetas que fazem fase na janela. dias = [{ sol: lon, p: { Mercury: { lon, vel }, ... } }, ...] em ordem de tempo, de 1 em 1 dia.
   nascer/ocaso = a distância ao Sol cruza 15°; estação = a velocidade troca de sinal (ou zera). */
function kuFases(dias) {
  const achados = {}, LIM = 15;
  const dist = (l, s) => { const a = kuNorm(l - s); return a > 180 ? 360 - a : a; };
  for (let i = 1; i < dias.length; i++) {
    const a = dias[i - 1], b = dias[i];
    ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'].forEach(id => {
      if (!a.p[id] || !b.p[id]) return;
      const d0 = dist(a.p[id].lon, a.sol), d1 = dist(b.p[id].lon, b.sol);
      if ((d0 - LIM) * (d1 - LIM) <= 0 && d0 !== d1) {
        const saindo = d1 > d0;
        achados[id] = achados[id] || [];
        achados[id].push(saindo ? (kuMatutino(b.p[id].lon, b.sol) ? 'nascer' : 'ocaso') : (kuMatutino(b.p[id].lon, b.sol) ? 'ocaso' : 'nascer'));
      }
      const v0 = a.p[id].vel, v1 = b.p[id].vel;
      if (typeof v0 === 'number' && typeof v1 === 'number' && (v0 === 0 || v1 === 0 || (v0 < 0) !== (v1 < 0))) {
        achados[id] = achados[id] || [];
        achados[id].push('estação');
      }
    });
  }
  Object.keys(achados).forEach(id => { achados[id] = Array.from(new Set(achados[id])); });
  return achados;
}

/* entrada: { asc, mc, pos: { Sun..Saturn: lon }, sizigia: lon, fases: { id: [tipos] } (opcional), termos }  */
function kuCalcular(e) {
  const { asc, mc, pos, termos } = e;
  const diurno = kuNorm(pos.Sun - asc) >= 180;
  const fortuna = kuNorm(diurno ? (asc + pos.Moon - pos.Sun) : (asc + pos.Sun - pos.Moon));
  const sAsc = kuSigno(asc), sMc = kuSigno(mc);
  const cand = {};
  const poe = (id, papel, extra) => { (cand[id] = cand[id] || { id, papeis: [] }).papeis.push(Object.assign({ papel }, extra || {})); };

  poe(KU_DOMICILIO[sAsc], 'asc');
  KU_IDS.forEach(id => { if (kuSigno(pos[id]) === sAsc) poe(id, 'signoAsc'); });
  poe(KU_DOMICILIO[kuSigno(pos.Moon)], 'lua');
  poe(KU_DOMICILIO[sMc], 'mc');
  poe(KU_DOMICILIO[kuSigno(fortuna)], 'fortuna');
  if (e.fases) Object.keys(e.fases).forEach(id => poe(id, 'fase', { tipos: e.fases[id] }));
  if (typeof e.sizigia === 'number') poe(kuTermoSenhor(e.sizigia, termos), 'sizigia');

  /* Sob os raios do Sol (a menos de 15°) o planeta não consegue sair de sob os raios, que é o teste do Porfírio para o kurios: fica na lista, mas fora da disputa. O Sol não conta contra si mesmo. */
  const distSol = (id) => { const a = kuNorm(pos[id] - pos.Sun); return a > 180 ? 360 - a : a; };
  const lista = Object.keys(cand).map(id => {
    const c = cand[id], dig = kuDignidades(id, pos[id], termos);
    return Object.assign(c, { dig, pontos: dig.length, matutino: id === 'Sun' ? false : kuMatutino(pos[id], pos.Sun), signo: kuSigno(pos[id]), casa: (kuSigno(pos[id]) - sAsc + 12) % 12 + 1, sobRaios: id !== 'Sun' && distSol(id) < 15 });
  }).sort((a, b) => (a.sobRaios - b.sobRaios) || b.pontos - a.pontos || (b.matutino - a.matutino) || KU_IDS.indexOf(a.id) - KU_IDS.indexOf(b.id));

  const aptos = lista.filter(c => !c.sobRaios);
  const topo = aptos.length ? aptos[0] : null;
  const empatados = topo ? aptos.filter(c => c.pontos === topo.pontos && c.matutino === topo.matutino) : [];
  const escolhido = empatados.length === 1 ? topo : null;

  /* método simples: senhor do Meio do Céu em ângulo (casa 1, 4, 7 ou 10 por signo, ou no signo de um dos quatro ângulos); senão quem está na casa 10; senão na 11 */
  const casaDe = (lon) => (kuSigno(lon) - sAsc + 12) % 12 + 1;
  const signosAng = [sAsc, sMc, (sAsc + 6) % 12, (sMc + 6) % 12];
  const senhorMc = KU_DOMICILIO[sMc];
  let simples = null;
  if ([1, 4, 7, 10].indexOf(casaDe(pos[senhorMc])) >= 0 || signosAng.indexOf(kuSigno(pos[senhorMc])) >= 0) simples = { ids: [senhorMc], como: 'senhor do Meio do Céu em ângulo' };
  else {
    const n10 = KU_IDS.filter(id => casaDe(pos[id]) === 10), n11 = KU_IDS.filter(id => casaDe(pos[id]) === 11);
    if (n10.length) simples = { ids: n10, como: 'planeta na casa 10' };
    else if (n11.length) simples = { ids: n11, como: 'planeta na casa 11' };
  }

  return { diurno, fortuna, lista, escolhido, empatados, simples, senhorMc };
}

/* ---------- Texto explicativo: o que é o Kurios e o que ele diz NESTE mapa ----------
   Tudo vem da apostila do Módulo 7 ("A estrutura do mapa", capítulo 10, O kurios), que se apoia em Porfírio e Valens. Kurios NÃO é oikodespotes (outro capítulo, outro cargo).
   Nenhuma frase aqui é invenção: nada de natureza de planeta nem de assunto de casa (isso é do Módulo 3 e de cada casa, não do kurios). */
const KU_TEXTO_O_QUE_E = [
  'Kurios é uma palavra grega que quer dizer "senhor". É o senhor da natividade: o planeta que tem autoridade sobre quem nasceu (Porfírio).',
  'É o planeta da ação e da ocupação: o que a pessoa faz no mundo, o ofício e a posição que ocupa. Porfírio diz que o planeta no Meio do Céu comanda a ação "do alto da cidadela do nascimento", e Valens diz que o Meio do Céu é o lugar da ação e da ocupação.',
  'O kurios mostra o campo da ação, e a casa onde ele está diz o assunto que faz esse campo render. Quando o campo do kurios se junta ao assunto da casa dele, a ação vira profissão e posição.'
];
const KU_ANGULARES = [1, 4, 7, 10];
const kuVe = (sA, sB) => [2, 3, 4, 6].indexOf(Math.min((sA - sB + 12) % 12, (sB - sA + 12) % 12)) >= 0;

/* devolve { quem, linhas: [frases] } ou null. e = entrada do cálculo (asc, mc, pos) */
function kuExplicar(r, id, metodo, e) {
  const c = r.lista.find(x => x.id === id);
  if (!c) return null;
  const nome = KU_NOMES[id], signo = KU_SIGNOS[c.signo];
  let casaTxt = `casa ${c.casa}`;
  if (e && c.casa === 9 && c.signo === kuSigno(e.mc)) casaTxt = 'casa 9, e como é o signo do Meio do Céu vale também como casa 10';
  const quem = `${nome} em ${signo}, ${casaTxt}`;
  const linhas = [];

  /* como foi achado */
  if (metodo === 'mc' && r.simples) linhas.push(`Achado pelo Meio do Céu: ${r.simples.como}.`);
  else {
    const papeis = c.papeis.map(p => KU_PAPEIS[p.papel] + (p.tipos ? ' (' + p.tipos.join(', ') + ')' : '')).join(', ');
    const dig = c.dig.length ? c.dig.map(d => KU_DIGNIDADES[d]).join(' e ') : 'nenhuma dignidade';
    linhas.push(`Achado pelos candidatos: entrou como ${papeis}. Soma ${c.pontos} ponto${c.pontos === 1 ? '' : 's'} (${dig}).`);
    const riscados = r.lista.filter(x => x.sobRaios).map(x => KU_NOMES[x.id]);
    if (riscados.length) linhas.push(`Riscado por estar sob os raios do Sol (a menos de 15°): ${riscados.join(', ')}.`);
  }

  /* fase */
  const fase = c.papeis.find(p => p.papel === 'fase');
  if (fase) linhas.push(`Faz fase até 7 dias do nascimento (${fase.tipos.join(', ')}). A fase intensifica o planeta: ele está em evidência no mapa.`);

  /* o campo e a casa */
  linhas.push(`O campo da ação é o de ${nome}; a casa ${c.casa} diz o assunto que faz esse campo render.`);

  /* posição */
  const emAngulo = KU_ANGULARES.indexOf(c.casa) >= 0 || (e && [kuSigno(e.asc), kuSigno(e.mc), (kuSigno(e.asc) + 6) % 12, (kuSigno(e.mc) + 6) % 12].indexOf(c.signo) >= 0);
  linhas.push(emAngulo ? 'Está em ângulo: ação em evidência.' : 'Não está em ângulo: o kurios age com mais discrição, mas continua valendo (pelos candidatos todo mapa tem um).');

  /* aspectos: vê o Ascendente ou a Lua? (signo inteiro, sem orbe) */
  if (e) {
    const sAsc = kuSigno(e.asc), sMoon = kuSigno(e.pos.Moon), vistos = [];
    if (c.signo === sAsc) vistos.push('está no signo do Ascendente');
    else if (kuVe(c.signo, sAsc)) vistos.push('vê o Ascendente');
    if (id !== 'Moon') { if (c.signo === sMoon) vistos.push('está no signo da Lua'); else if (kuVe(c.signo, sMoon)) vistos.push('vê a Lua'); }
    linhas.push(vistos.length ? `Para julgar: ${vistos.join(' e ')}.` : 'Para julgar: não vê o Ascendente nem a Lua.');
  }
  return { quem, linhas };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { kuExplicar, kuCalcular, kuFases, kuDignidades, kuTermoSenhor, kuMatutino, KU_DOMICILIO };
}

/* ---------------------------------------------------------------- TELA ---------------------------------------------------------------- */
const KU_DIAS_JANELA = 7;
let kuUltimo = null;
let kuEntradaAtual = null;   // dados do mapa usados no último cálculo (pro texto)

/* lê os dados do mapa em tela (salvo ou não) */
function kuLerDados() {
  if (typeof currentCalculatedData === 'undefined' || !currentCalculatedData) return { erro: 'Abra um mapa.' };
  if (window.mapaTemHorario === false) return { erro: 'O Kurios precisa do horário do mapa.' };
  const d = currentCalculatedData, pos = {};
  const chaves = { Sun: 'Sol', Moon: 'Lua', Mercury: 'Mercúrio', Venus: 'Vênus', Mars: 'Marte', Jupiter: 'Júpiter', Saturn: 'Saturno' };
  KU_IDS.forEach(id => { pos[id] = d[chaves[id]] ? d[chaves[id]].grau_absoluto : 0; });
  return { asc: d.Ascendente.grau_absoluto, mc: d.MC.grau_absoluto, pos, sizigia: d.Sizigia ? d.Sizigia.grau_absoluto : undefined };
}
function kuLerMapa() {
  if (typeof currentMapaId === 'undefined' || !currentMapaId) return { erro: 'Abra um mapa salvo no menu lateral.' };
  return kuLerDados();
}

/* fases em até 7 dias: pergunta ao motor o céu de 1 em 1 dia, no horário do nascimento */
const kuFasesMemoria = {};
async function kuBuscarFases() {
  const ass = kuAssinatura();
  if (ass && kuFasesMemoria[ass]) return kuFasesMemoria[ass];
  const prom = kuBuscarFasesSemCache();
  if (ass) { kuFasesMemoria[ass] = prom; prom.catch(() => { delete kuFasesMemoria[ass]; }); }
  return prom;
}
async function kuBuscarFasesSemCache() {
  if (typeof rzMotorHttp !== 'function') return null;
  const m = currentMoment, g = currentGeo;
  const fuso = (g.fuso !== undefined) ? g.fuso : Math.round(g.lon / 15);
  const t0 = Date.UTC(m.getFullYear(), m.getMonth(), m.getDate(), m.getHours(), m.getMinutes()) - fuso * 3600000;
  const motor = rzMotorHttp(g.lat, g.lon);
  const chaves = { Mercury: 'Mercurio', Venus: 'Venus', Mars: 'Marte', Jupiter: 'Jupiter', Saturn: 'Saturno' };
  const respostas = [];
  for (let k = -KU_DIAS_JANELA; k <= KU_DIAS_JANELA; k++) respostas.push(motor(t0 + k * 86400000));
  const js = await Promise.all(respostas);
  const dias = js.map(j => {
    const p = {};
    Object.keys(chaves).forEach(id => {
      const o = j.planetas[chaves[id]];
      if (o) p[id] = { lon: kuNorm(o.grau_absoluto), vel: parseFloat(o.velocidade) };
    });
    return { sol: kuNorm(j.planetas.Sol.grau_absoluto), p };
  });
  return kuFases(dias);
}

function kuIcone(id, tam) { return (typeof planetaComNome === 'function') ? planetaComNome(id, tam || 22) : KU_NOMES[id]; }
function kuSignoHtml(i) {
  return (typeof signoComNome === 'function' && typeof getSignSvgHtmlDec === 'function') ? signoComNome(getSignSvgHtmlDec(i, 18), i) : KU_SIGNOS[i];
}

/* ---------- A escolha do astrólogo ----------
   Há dois jeitos de achar o kurios: pelos PONTOS (Porfírio: cada dignidade vale 1 ponto) e pelo MEIO DO CÉU (o senhor do Meio do Céu se está em ângulo; senão quem
   está na casa 10; senão na 11). Ele escolhe qual vale e, se der empate dentro do jeito escolhido, qual planeta recebe a marca. Fica guardada no mapa
   (mapas.kurios_escolha): { metodo: 'pontos' | 'mc', planeta: id | null }. */
let kuEscolha = { metodo: 'pontos', planeta: null };
let kuEscolhaDoMapa = null;
function kuConjuntos(r) { return { pontos: r.escolhido ? [r.escolhido.id] : r.empatados.map(c => c.id), mc: r.simples ? r.simples.ids : [] }; }
function kuIdEscolhido(r, esc) {
  const c = kuConjuntos(r)[esc.metodo === 'mc' ? 'mc' : 'pontos'];
  if (c.length === 1) return c[0];
  if (c.length > 1) return c.indexOf(esc.planeta) >= 0 ? esc.planeta : null;
  return null;
}
async function kuCarregarEscolha() {
  const idMapa = (typeof currentMapaId !== 'undefined' && currentMapaId) ? String(currentMapaId) : '';
  if (kuEscolhaDoMapa === idMapa) return;
  kuEscolhaDoMapa = idMapa;
  kuEscolha = { metodo: 'pontos', planeta: null };
  if (!idMapa) return;
  try {
    const { data, error } = await supabaseClient.from('mapas').select('kurios_escolha').eq('id', currentMapaId).maybeSingle();
    if (error) throw error;
    if (kuEscolhaDoMapa !== idMapa) return;   // outro mapa chegou enquanto lia
    if (data && data.kurios_escolha) kuEscolha = Object.assign({ metodo: 'pontos', planeta: null }, data.kurios_escolha);
  } catch (err) { console.warn('Kurios: não foi possível ler a escolha do mapa', err); }
}
async function kuSalvarEscolha() {
  if (typeof currentMapaId === 'undefined' || !currentMapaId) return;   // mapa sem salvar: vale só enquanto estiver aberto
  const { error } = await supabaseClient.from('mapas').update({ kurios_escolha: kuEscolha }).eq('id', currentMapaId);
  if (error) { console.error(error); alert('Não foi possível guardar a escolha do Kurios neste mapa: ' + (error.message || error)); }
}
function kuEscolherMetodo(m) { kuEscolha.metodo = m; kuAposEscolha(); }
function kuEscolherPlaneta(m, id) { kuEscolha.metodo = m; kuEscolha.planeta = id; kuAposEscolha(); }
function kuAposEscolha() {
  kuSalvarEscolha();
  const area = document.getElementById('kuResultado');
  if (area && kuUltimo) area.innerHTML = kuMontarResultado(kuUltimo);
  if (kuUltimo) kuAplicarMarca(kuUltimo);
}

function kuLinha(c, destaque, ativo, aoTocar) {
  const papeis = c.papeis.map(p => KU_PAPEIS[p.papel] + (p.tipos ? ' (' + p.tipos.join(', ') + ')' : '')).join(' · ');
  const dig = c.sobRaios ? 'sob os raios' : (c.dig.length ? c.dig.map(d => KU_DIGNIDADES[d]).join(' · ') : '—');
  const apagado = c.sobRaios ? ' opacity:.55;' : '';
  return `<div class="cartao${ativo ? ' ativo' : ''}"${aoTocar ? ` onclick="${aoTocar}" style="cursor:pointer;${apagado} display:flex; flex-wrap:wrap; align-items:center; gap:6px 14px; padding:10px 14px; font-size:13px;${destaque ? ' font-weight:700;' : ''}"` : ` style="${apagado} display:flex; flex-wrap:wrap; align-items:center; gap:6px 14px; padding:10px 14px; font-size:13px;${destaque ? ' font-weight:700;' : ''}"`}>
      <span style="min-width:110px; display:inline-flex; align-items:center;">${kuIcone(c.id)}</span>
      <span style="min-width:60px; display:inline-flex; align-items:center;">${kuSignoHtml(c.signo)}</span>
      <span class="texto-apagado" style="flex:1; min-width:160px;">${papeis}</span>
      <span class="texto-apagado" style="min-width:120px;">${dig}</span>
      <span style="min-width:24px; text-align:right; color:var(--terracota);">${c.sobRaios ? '—' : c.pontos}</span>
    </div>`;
}

function kuMontarResultado(r) {
  const conj = kuConjuntos(r), ativoM = kuEscolha.metodo === 'mc' ? 'mc' : 'pontos', escolhido = kuIdEscolhido(r, kuEscolha);
  const topo = 'border-top: var(--contorno-fino) solid var(--azul-egipcio-claro);';
  const rotulo = (m, nome) => `<div class="rotulo" onclick="kuEscolherMetodo('${m}')" style="cursor:pointer; margin:0 0 6px 8px;">${ativoM === m ? '●' : '○'} ${nome}</div>`;
  /* pelos pontos: o escolhido, ou os empatados (toca no que recebe a marca) */
  const linhasPontos = conj.pontos.length
    ? r.lista.filter(c => conj.pontos.indexOf(c.id) >= 0).map(c => kuLinha(c, true, conj.pontos.length > 1 && ativoM === 'pontos' && escolhido === c.id, conj.pontos.length > 1 ? `kuEscolherPlaneta('pontos','${c.id}')` : `kuEscolherMetodo('pontos')`)).join('')
    : '<div class="cartao texto-apagado">—</div>';
  /* pelo Meio do Céu */
  const linhaMc = (id) => {
    const ativo = conj.mc.length > 1 && ativoM === 'mc' && escolhido === id;
    return `<div class="cartao${ativo ? ' ativo' : ''}" onclick="${conj.mc.length > 1 ? `kuEscolherPlaneta('mc','${id}')` : `kuEscolherMetodo('mc')`}" style="cursor:pointer; font-size:13px; display:flex; align-items:center; gap:8px; padding:10px 14px;">${kuIcone(id)}<span class="texto-apagado">${r.simples.como}</span></div>`;
  };
  const linhasMc = conj.mc.length ? conj.mc.map(linhaMc).join('') : '<div class="cartao texto-apagado">—</div>';
  const ex = escolhido ? kuExplicar(r, escolhido, ativoM, kuEntradaAtual) : null;
  const par = 'font-size:13px; line-height:1.5; margin:0 0 8px 14px;';
  const blocoMapa = ex
    ? `<h3 class="titulo-secao">Neste mapa</h3>
       <div class="texto-apagado" style="${par} font-weight:700;">${ex.quem}</div>
       ${ex.linhas.map(f => `<div class="texto-apagado" style="${par}">${f}</div>`).join('')}`
    : `<h3 class="titulo-secao">Neste mapa</h3><div class="texto-apagado" style="${par}">Há empate: toque em um dos planetas acima para dizer qual é o kurios, e o texto aparece.</div>`;
  return `
    <h3 class="titulo-secao">O que é o Kurios</h3>
    <div style="margin-bottom:20px;">${KU_TEXTO_O_QUE_E.map(f => `<div class="texto-apagado" style="${par}">${f}</div>`).join('')}</div>
    <h3 class="titulo-secao">Candidatos</h3>
    <div class="grade-linhas" style="margin-bottom:22px; ${topo}">${r.lista.map(c => kuLinha(c, false)).join('')}</div>
    <h3 class="titulo-secao">Kurios</h3>
    ${rotulo('pontos', 'Pelos pontos')}
    <div class="grade-linhas" style="margin-bottom:18px; ${topo}">${linhasPontos}</div>
    ${rotulo('mc', 'Pelo Meio do Céu')}
    <div class="grade-linhas" style="margin-bottom:22px; ${topo}">${linhasMc}</div>
    ${blocoMapa}`;
}

/* ---------- Kurios nas mandalas ----------
   O kurios escolhido vai para currentCalculatedData.kurios (id do planeta); roda.js desenha o K embaixo dele em todas as mandalas. Só para a conta
   que tem a ferramenta (admin). A busca de fases pede ~15 consultas ao motor, então o resultado fica guardado por mapa/horário. */
const kuMemoria = {};
let kuAssinaturaAtual = null;
function kuAssinatura() {
  if (typeof currentMoment === 'undefined' || !currentMoment || typeof currentGeo === 'undefined' || !currentGeo) return null;
  return [currentMoment.getTime(), currentGeo.lat, currentGeo.lon, currentGeo.fuso].join('|');
}
function kuAplicarMarca(r) {
  const dados = currentCalculatedData, ass = kuAssinatura();
  if (!dados || !ass || ass !== kuAssinaturaAtual) return;   // outro mapa chegou enquanto calculava
  const id = kuIdEscolhido(r, kuEscolha);
  const mudou = (dados.kurios || null) !== (id || null);
  dados.kurios = id || null;
  if (!mudou) return;
  if (typeof descartarModulosGuardados === 'function') descartarModulosGuardados();
  const mod = window.moduloTecnicoAtivo || 'mandala';
  if ((mod === 'mandala' || mod === 'radix') && typeof renderMandala === 'function') renderMandala();
}
async function kuriosAtualizarMapa() {
  if (typeof usuarioEhAdmin === 'function' && !usuarioEhAdmin()) return;
  const dados = currentCalculatedData, ass = kuAssinatura();
  if (!dados || !ass) return;
  kuAssinaturaAtual = ass;
  await kuCarregarEscolha();
  if (ass in kuMemoria) { kuAplicarMarca(kuMemoria[ass]); return; }
  const e = kuLerDados();
  if (e.erro) return;
  e.termos = (typeof EGYPTIAN_TERMS !== 'undefined') ? EGYPTIAN_TERMS : null;
  try {
    try { e.fases = await kuBuscarFases(); } catch (err) { console.warn('Kurios: fases indisponíveis', err); e.fases = null; }
    const r = kuCalcular(e);
    if (e.fases) kuMemoria[ass] = r;      // sem a busca de fases o resultado é provisório: não guarda
    kuAplicarMarca(r);
  } catch (err) { console.warn('Kurios: não foi possível marcar na mandala', err); }
}

async function kuExecutar() {
  const area = document.getElementById('kuResultado');
  if (!area) return;
  const e = kuLerMapa();
  if (e.erro) { area.innerHTML = `<div style="font-size:13px; font-weight:600; text-align:center; padding:16px 0;">${escapeHtml(e.erro)}</div>`; return; }
  kuAssinaturaAtual = kuAssinatura();
  await kuCarregarEscolha();
  e.termos = (typeof EGYPTIAN_TERMS !== 'undefined') ? EGYPTIAN_TERMS : null;
  try {
    kuEntradaAtual = e; kuUltimo = kuCalcular(e);
    area.innerHTML = kuMontarResultado(kuUltimo);          // já mostra sem as fases, que dependem do motor
    try { e.fases = await kuBuscarFases(); } catch (err) { console.warn('Kurios: fases indisponíveis', err); e.fases = null; }
    if (document.getElementById('kuResultado') === area) {
      kuEntradaAtual = e; kuUltimo = kuCalcular(e);
      area.innerHTML = kuMontarResultado(kuUltimo);
      if (e.fases) { kuMemoria[kuAssinaturaAtual] = kuUltimo; kuAplicarMarca(kuUltimo); }
    }
  } catch (err) {
    console.error(err);
    area.innerHTML = `<div style="color:var(--terracota); font-weight:700; font-size:13px;">Não foi possível calcular: ${escapeHtml(err.message || String(err))}</div>`;
  }
}

function iniciarModuloKurios() {
  const container = document.getElementById('mandala-container');
  if (!container) return;
  container.innerHTML = `
    <div style="width: 100%; display: flex; flex-direction: column;">
      <div id="ku-container" class="painel" style="width: 100%;">
        <div class="cabeca-ferramenta"><h3 class="titulo-ferramenta">Kurios</h3><div class="acoes-ferramenta">
          <button type="button" onclick="salvarKuriosNaGaleria()" title="Salvar o resultado como imagem na galeria (com título e cabeçalho)" class="botao-icone">
            <svg class="icone" viewBox="0 0 64 64"><rect x="6" y="10" width="52" height="44" rx="4"/><circle cx="21" cy="25" r="5"/><path d="M6,46 L22,32 L34,43 L44,34 L58,47"/></svg>
          </button>
          <button type="button" onclick="capturarKuriosParaRelatorio()" title="Adicionar ao Relatório (sem cabeçalho)" class="botao-icone">
            <svg class="icone" viewBox="0 0 64 64"><path d="M14,4 H40 L50,14 V60 H14 Z"/><path d="M40,4 V14 H50"/><line x1="21" y1="28" x2="43" y2="28"/><line x1="21" y1="38" x2="43" y2="38"/><line x1="21" y1="48" x2="35" y2="48"/></svg>
          </button>
        </div></div>
        <div style="text-align:center; margin-bottom:8px;"><span class="selo">ferramenta de teste</span></div>
        ${(typeof montarCabecalhoMandalaImagemHTML === 'function' && typeof currentCalculatedData !== 'undefined' && currentCalculatedData) ? montarCabecalhoMandalaImagemHTML(currentCalculatedData, null, { tintaSobreFolha: true }) : ''}
        <hr class="divisa">
        <div id="kuResultado"></div>
        <hr class="divisa-fim">
      </div>
    </div>`;
  kuUltimo = null;
  kuExecutar();
}

/* ---------- Salvar na galeria e adicionar ao Relatório (mesmo padrão das outras ferramentas) ---------- */
function salvarKuriosNaGaleria() {
  const area = document.getElementById('kuResultado');
  if (!area || !kuUltimo) { alert('Abra um mapa salvo primeiro.'); return; }
  capturarESalvarNaGaleria(
    () => gerarImagemHtmlComCabecalho(area, { titulo: 'KURIOS', comCabecalho: true, papiro: true }),
    `Astro_Hellenic_Kurios_${(currentSubjectName || 'mapa').replace(/\s+/g, '_')}.png`
  );
}

async function capturarKuriosParaRelatorio() {
  const area = document.getElementById('kuResultado');
  if (!area || !kuUltimo) { alert('Abra um mapa salvo primeiro.'); return; }
  try {
    const papiro = window.temaMandala === 'ceu';
    const modoEscuro = !papiro && document.documentElement.classList.contains('tema-escuro');
    const fundo = papiro ? null : (modoEscuro ? '#1c1917' : fundoPainelClaro());
    const canvas = recortarCanvasAoConteudo(await gerarImagemHtmlComCabecalho(area, { comCabecalho: false, papiro: true }), fundo);
    const total = adicionarCapturaRelatorio('kurios', canvas.toDataURL('image/png'));
    alert(`"Kurios" foi adicionado ao relatório (${total}ª imagem desta ferramenta). Gere o relatório novamente para ver essa página atualizada.`);
  } catch (err) {
    console.error('Erro ao adicionar o Kurios ao relatório:', err);
    alert('Não foi possível adicionar esta tela ao relatório.');
  }
}
if (typeof window !== 'undefined') Object.assign(window, { kuEscolherMetodo, kuEscolherPlaneta, kuriosAtualizarMapa, iniciarModuloKurios, kuExecutar, salvarKuriosNaGaleria, capturarKuriosParaRelatorio });
