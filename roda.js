/* RODA CENTRAL — o desenho da mandala (SVG), em UM lugar só.
   Cada ESTILO de mandala (francês, Astro Hellenic, e os que vierem) é uma entrada em RODA_ESTILOS; cores e ícones NÃO são do
   estilo — vêm do tema (claro, escuro, papiro, Céu). Chamada por renderMandala (mandala.js), que só cuida da tela/PNG/cache.
   Etapa 1 do plano "função global da mandala": as cópias do desenho na Profecção, Sinastria e Liberação ainda não usam esta função. */

/* Cada estilo é só um conjunto de "botões" de formato lidos por desenharRodaSVG. Estilo novo = entrada nova aqui
   (se precisar de uma geometria que não cabe nesses botões, o código correspondente em desenharRodaSVG ganha um ramo novo). */
const RODA_ESTILOS = {
  frances: {
    nome: 'Estilo francês',
    // Anéis (decanos por dentro, termos no meio, dodecatemória por fora; cada um liga/desliga em Configurações): largura de cada um, de onde cresce e onde ficam os lotes
    aneis: { larg: 70 / 3, ancora: 'dentro', base: 215, lotes: ['Termos', 14] }, // o anel dos signos fica em 215 e a borda de fora cresce (285 com os três)
    raios: { Aspects: 110, SignSector: 215, Termos: 285 },
    faixaZodiaco: false,          // signos num anel por dentro (números das casas e glifos), divisas em linha cheia até o miolo
    aneisTracejados: false,
    eixosTracejados: false,       // ASC-DSC / MC-IC em traço liso
    reticulosTracejados: false,   // sem tracejado em volta dos ícones calculados (nodos, sizígia, lotes, ângulos)
    raioLotes: 299,               // (calculado a partir de 'aneis')
    raioDestaque: 399,            // até onde vão as fatias e as etiquetas de destaque de signo das ferramentas (Profecção, Sinastria)
    fioPlanetaDe: 'Termos',       // o fio dos planetas/lotes sai do anel dos termos...
    planetaComDesvio: true        // ...e conjunções coladas são empurradas (aShift/rOffset)
  },
  astrohellenic: {
    nome: 'Estilo Astro Hellenic',
    // Anéis de dentro pra fora: DECANOS, TERMOS e DODECATEMÓRIA (cada um liga/desliga em Configurações); a borda de fora fica sempre em 280 e o anel dos signos acompanha
    aneis: { larg: 70 / 3, ancora: 'fora', base: 280, lotes: ['SignSector', -24] },
    raios: { Aspects: 110, SignSector: 210, Termos: 280 },
    faixaZodiaco: true,           // faixa do zodíaco na eclíptica, com os planetas dentro
    aneisTracejados: true,
    eixosTracejados: true,
    reticulosTracejados: true,    // tracejado em volta dos ícones que não são do céu de verdade (nodos, sizígia, lotes, ângulos) — em qualquer tema
    raioLotes: 186,               // (calculado a partir de 'aneis') lotes por dentro, ENCOSTADOS nos dentinhos de graus do anel SignSector (que apontam pro miolo)
    fioLoteDe: 'SignSector',      // o fio dos lotes vai até esses dentinhos
    aneisPorSigno: true,          // termos e dodecatemória no campo de cada signo, na cor dele (vale pro tracejado e pro reto)
    reguaTermosPraFora: true,     // dentinhos do anel dos termos apontam pra FORA, na direção dos planetas
    raioDestaque: 498,            // por fora da faixa do zodíaco (pR + 9 graus de latitude)
    fioPlanetaDe: 'Termos',       // o fio dos planetas/eclíptica vai até os dentinhos do anel dos termos
    planetaComDesvio: false       // planeta sempre na posição real
  }
};
/* "Astro Hellenic" de linhas retas: a MESMA roda do tracejado (a chave 'astrohellenic' ficou sendo a tracejada porque é a que já estava
   salva no Supabase e é o padrão do Céu), só que com todos os traços lisos — anéis, divisas, eixos, retículos e divisas da faixa do zodíaco. */
RODA_ESTILOS.astrohellenic.nome = 'Estilo Astro Hellenic Tracejado';
RODA_ESTILOS.astrohellenic.faixaLinhaUnica = true;   // duas linhas coladas entre os signos, cada uma na cor do elemento (sem o vão); o reto herda
RODA_ESTILOS.astrohellenic.faixaLinhaLargura = 3;    // espessura da peça do signo (laterais, arco de cima e arco do miolo), crescendo pra DENTRO do signo; os termos não mudam
RODA_ESTILOS.astrohellenic.mioloPorElemento = true; // círculo do miolo em arcos na cor do elemento de cada signo (todos os estilos Astro Hellenic; o reto herda)
/* "Comum" (a mandala de sempre dos sites por aí): signos num anel único por dentro (linha única, como no francês) e termos + dodecatemória por fora da faixa dos
   planetas (termos mais perto, dodecatemória na borda). Os raios dos anéis de fora e do anel dos signos são deste estilo. */
RODA_ESTILOS.astrohellenic_reto = Object.assign({}, RODA_ESTILOS.astrohellenic, {
  nome: 'Estilo Astro Hellenic',
  aneisTracejados: false,
  eixosTracejados: false,
  retas: true                     // retículos e divisas da faixa do zodíaco também em traço liso
});
RODA_ESTILOS.comum = Object.assign({}, RODA_ESTILOS.astrohellenic_reto, {
  nome: 'Estilo comum',
  invertido: true,
  aneis: { larg: 23, ancora: 'fora', base: 498, lotes: ['borda', -26], angulos: -33 }, // anéis de fora, a borda de fora fica sempre em 498 (régua de graus na borda de dentro)
  aneisPorSigno: false,           // o comum tem os anéis inteiros
  reguaTermosPraFora: false,      // o comum tem a sua própria régua (borda de dentro dos termos, pra dentro)
  fioLoteDe: null,
  reticulosTracejados: false,     // sem a sombra embaixo dos ícones calculados: só os ícones normais
  faixaZodiaco: false,            // sem a faixa dupla na cor do elemento: signos em linha única, como no francês
  raios: { Aspects: 150, SignSector: 233, Dodec: 256, Termos: 280 }, // miolo maior
  signos: { fora: 300, numero: 176, glifo: 216, glifoTam: 42 },   // número da casa e glifo logo depois do miolo: a cunha inteira entre duas divisas é o signo e a casa  // anel dos signos (de raios.SignSector até 'fora')
  raioLotes: 403,                 // pontos calculados (lotes, nodos, sizígia) encostados nos dentinhos da régua de graus (446, dentinhos de até 12)
  raioAngulos: 396,               // ASC/DSC/MC/IC também encostados nos dentinhos
  raioPlanetas: 343,             // eclíptica dos planetas: entre o anel dos signos (até 300) e os termos (a partir de 446)
  raioDestaque: 498
});
/* "Astro Hellenic comum": o comum (termos e dodecatemória por fora, régua de graus, miolo e signos por dentro, sem sombra embaixo dos ícones calculados)
   com a faixa de signos do Astro Hellenic na eclíptica (contorno na cor do elemento, planetas dentro). Número da casa e glifo ficam por dentro, como no comum;
   só a linha da eclíptica é tracejada, o resto é traço liso. */
RODA_ESTILOS.astrohellenic_comum = Object.assign({}, RODA_ESTILOS.comum, {
  nome: 'Estilo Astro Hellenic comum',
  faixaZodiaco: true,
  faixaSemGlifos: true,           // glifo e número do signo ficam por dentro (desenhados pelo bloco do comum), não na faixa
  signos: { fora: 300, numero: 204, glifo: 232, glifoTam: 34 }, // de dentro pra fora: lotes (172), número da casa, glifo do signo, faixa
  raioLotes: 172,                 // lotes encostados no miolo (onde ficava o número da casa)
  aneis: Object.assign({}, RODA_ESTILOS.comum.aneis, { lotes: ['Aspects', 22] }), // lotes ENCOSTADOS no miolo (150 + 22), não na régua de fora
  fioLoteDe: 'Aspects',           // o fio dos lotes vai até a borda do miolo
  faixaMeia: 86,                  // meia largura da faixa (px): cabe entre o anel dos signos e os termos (446)
  eclipticaTracejada: true        // só a linha da eclíptica é tracejada
});

/* "Astro Hellenic colorido": o Astro Hellenic COMUM com cada signo PINTADO, em transparência, na cor do seu elemento (do miolo até o arco de cima da faixa). */
RODA_ESTILOS.astrohellenic_colorido = Object.assign({}, RODA_ESTILOS.astrohellenic_comum, {
  nome: 'Estilo Astro Hellenic colorido',
  preenchimentoSigno: 0.2         // opacidade da cor do elemento por cima do papel/céu
});

/* Estilo da mandala escolhido em Configurações → Aparência (carregado do Supabase depois do login, ver
   carregarEstiloMandala em supabase.js): 'frances', 'astrohellenic' (tracejado) ou 'astrohellenic_reto'. Sem escolha ainda: o padrão de sempre — a pintura do
   Céu já nasceu no desenho Astro Hellenic; todas as outras (claro, escuro, papiro, tinta do relatório) são no francês. */
/* O estilo é escolha do APARELHO e vale por tema (papiro, céu, sulfite, claro, escuro): no localStorage, chave astro_estilo_mandala = { tema: estilo }.
   Aparelho sem escolha pra aquele tema: vale o que estava salvo na conta antes (window.estiloMandala, vindo do Supabase), depois o padrão de sempre. */
function temaDoEstiloMandala() {
  if (window.temaPapiro) return 'papiro';
  if (window.temaMandala === 'ceu' || window.temaMandala === 'sulfite') return window.temaMandala;
  return document.documentElement.classList.contains('tema-escuro') ? 'escuro' : 'claro';
}
function lerEstilosMandalaAparelho() {
  try { return JSON.parse(localStorage.getItem('astro_estilo_mandala') || '{}') || {}; } catch (e) { return {}; }
}
function guardarEstiloMandalaAparelho(estilo, tema) {
  const m = lerEstilosMandalaAparelho();
  m[tema || temaDoEstiloMandala()] = estilo;
  try { localStorage.setItem('astro_estilo_mandala', JSON.stringify(m)); } catch (e) {}
}
/* ANÉIS DE FORA DA MANDALA (decanos, termos, dodecatemória): cada um liga/desliga em Configurações → Aparência; qualquer combinação, inclusive nenhum.
   Escolha do APARELHO (localStorage astro_aneis_mandala), como o estilo da mandala. Padrão: os três ligados. */
function aneisMandalaAtual() {
  let m = {};
  try { m = JSON.parse(localStorage.getItem('astro_aneis_mandala') || '{}') || {}; } catch (e) {}
  const livre = k => typeof aneisLiberadoNoPlano !== 'function' || aneisLiberadoNoPlano(k); // Básico: só os termos (a escolha guardada não é apagada)
  return { decanos: m.decanos !== false && livre('decanos'), termos: m.termos !== false, dodec: m.dodec !== false && livre('dodec') };
}
/* LOTES NA MANDALA: a Fortuna sempre aparece; os outros seis (espírito, eros, necessidade, coragem, vitória, nêmesis) cada um liga/desliga em Configurações → Aparência.
   Escolha do APARELHO (localStorage astro_lotes_mandala); padrão: todos ligados. Só esconde o ponto na roda: o cálculo e a Casa 1 pelo lote seguem iguais. */
const LOTES_MANDALA_OPCOES = ['spirit', 'venus', 'mercury', 'mars', 'jupiter', 'saturn'].map(chave => ({ chave })); // os nomes vêm de ROTULOS_LOTE_CASA1 (mandala.js)
function lotesMandalaAtual() {
  let m = {};
  try { m = JSON.parse(localStorage.getItem('astro_lotes_mandala') || '{}') || {}; } catch (e) {}
  const r = { fortune: true };
  LOTES_MANDALA_OPCOES.forEach(o => { r[o.chave] = m[o.chave] !== false && (typeof lotesLiberadoNoPlano !== 'function' || lotesLiberadoNoPlano(o.chave)); }); // plano Básico: só Fortuna e Espírito
  return r;
}
/* LOTES EXTRAS NA MANDALA: os lotes da Calculadora de Lotes que a roda não desenha sozinha (Casamento, Filhos, Pai, Mãe, Religião, Dívida, Base,
   Roubo, Engano, Exaltação, Inimigos e os salvos da Calculadora Livre). O astrólogo liga e desliga pelo botão de lotes da barra da mandala.
   Escolha do APARELHO (localStorage astro_lotes_mandala_extras = lista de chaves ligadas); padrão: nenhum. Só desenham o ponto (círculo com a sigla,
   como os de Valens): o cálculo mora SÓ em lotes-calculadora.js (computeAllLotesPrecalculados), aqui não há cópia. Valem em TODAS as mandalas. */
function lotesExtrasMandalaAtual() {
  let l = [];
  try { l = JSON.parse(localStorage.getItem('astro_lotes_mandala_extras') || '[]') || []; } catch (e) {}
  return new Set(Array.isArray(l) ? l : []);
}
function guardarLotesExtrasMandalaAparelho(conjunto) {
  try { localStorage.setItem('astro_lotes_mandala_extras', JSON.stringify(Array.from(conjunto))); } catch (e) {}
}
/* Todos os lotes extras que existem agora pro mapa em tela: [{ key, nome, abbrev, deg, custom }]. */
function lotesExtrasDisponiveis(data, isDay) {
  if (typeof computeAllLotesPrecalculados !== 'function' || !data) return [];
  const jaNaRoda = new Set(['fortuna', 'espirito', 'necessidade', 'coragem', 'vitoria', 'nemesis']); // os herméticos que a roda já desenha, com seus próprios liga/desliga; Eros e Necessidade de Valens são extras, com liga/desliga próprio
  const fixos = computeAllLotesPrecalculados(data, isDay).filter(l => !jaNaRoda.has(l.key)).map(l => ({ key: l.key, nome: l.nome, abbrev: l.abbrev, deg: l.deg }));
  const salvos = (typeof lotesCustomSalvos !== 'undefined' ? lotesCustomSalvos : []).map(c => ({ key: c.id, nome: c.nome, abbrev: String(c.nome || '').replace(/[^A-Za-zÀ-ÿ0-9]/g, '').slice(0, 3).toUpperCase() || 'LOT', deg: c.deg, custom: true }));
  return fixos.concat(salvos);
}
function lotesExtrasParaDesenhar(data, isDay) {
  if (typeof lotesLiberadoNoPlano === 'function' && !lotesLiberadoNoPlano('extra')) return []; // plano Básico: só Fortuna e Espírito
  const ligados = lotesExtrasMandalaAtual();
  if (!ligados.size) return [];
  return lotesExtrasDisponiveis(data, isDay).filter(l => ligados.has(l.key)).map(l => ({ key: 'extra:' + l.key, label: l.abbrev, type: 'extra', selo: l.abbrev, deg: l.deg }));
}
/* O lote só pode ser USADO (girar a Casa 1, escolher na Liberação, na Circumambulação, nas calculadoras...) se está na mandala: vale pras 7 chaves
   (fortune, spirit, venus, mercury, mars, jupiter, saturn); qualquer outra coisa (ASC, planetas...) passa. */
function loteLiberadoNaRoda(chave) {
  const m = lotesMandalaAtual();
  return !(chave in m) || m[chave];
}
/* Se a Casa 1 estava girada num lote que saiu da mandala (ou do plano), volta pro Ascendente. */
function normalizarLoteCasa1() {
  if (typeof selectedHouse1Lot !== 'undefined' && selectedHouse1Lot !== 'ASC' && !loteLiberadoNaRoda(selectedHouse1Lot)) selectedHouse1Lot = 'ASC';
}
function guardarLoteMandalaAparelho(chave, ligado) {
  let m = {};
  try { m = JSON.parse(localStorage.getItem('astro_lotes_mandala') || '{}') || {}; } catch (e) {}
  m[chave] = !!ligado;
  try { localStorage.setItem('astro_lotes_mandala', JSON.stringify(m)); } catch (e) {}
}
function guardarAneisMandalaAparelho(chave, ligado) {
  const m = aneisMandalaAtual();
  m[chave] = !!ligado;
  try { localStorage.setItem('astro_aneis_mandala', JSON.stringify(m)); } catch (e) {}
}
function estiloMandalaAtual(naPinturaCeu) {
  const local = lerEstilosMandalaAparelho()[temaDoEstiloMandala()];
  if (RODA_ESTILOS[local]) return local;
  if (RODA_ESTILOS[window.estiloMandala]) return window.estiloMandala;
  return naPinturaCeu ? 'astrohellenic' : 'frances';
}

/* Desenha a roda e devolve { svg, width, height, papiroNaTela, ceuParams }. Lê o estado global (mapa aberto, momento, Casa 1...)
   como a renderMandala sempre leu; "o" traz só as opções de pintura de cada chamada (as mesmas de renderMandala). */
/* COR DE CADA NÍVEL nas mandalas (destaque de signo): a mesma em toda ferramenta — Nível 1 verde (o do WhatsApp), Nível 2 ocre, Nível 3 azul egípcio
   claro, Nível 4 cinza (o do elemento ar). Sempre com transparência (alfa), pra a mandala aparecer por baixo. Versão do modo (claro/escuro) automática. */
/* Cor dos níveis escolhida em Configurações → Aparência (window.coresNiveis: 'verde' | 'violeta' | 'ocre'; sem escolha = verde).
   Nas rampas uma cor só vai do mais FLUIDO (nível 1, o plano de fundo) ao mais DENSO (nível 4, o que está acontecendo na prática). */
const CORES_NIVEIS = {
  verde:   { nome: 'Verde',   base: '#2F6B45', tons: ['#A9CDB3', '#76AE88', '#3F8A5C', '#173F2A'] },
  violeta: { nome: 'Violeta', base: '#5E3A85', tons: ['#C9B3DD', '#A07CC4', '#7A4FA3', '#3F1F66'] },
  ocre:    { nome: 'Ocre',    base: '#B5852F', tons: ['#EAD9A8', '#D9BD6E', '#B5852F', '#6B4A0E'] }
};
const ALFA_NIVEL_RAMPA = [0.16, 0.30, 0.48, 0.70]; // opacidade do preenchimento de cada nível (sobre o padrão de 0,40)
window.CORES_NIVEIS = CORES_NIVEIS;
function corNivelMandala(nivel, alfa) {
  // Plano Básico: só o verde (a escolha guardada na conta não é apagada; volta sozinha se o plano subir). Violeta e ocre são do Essencial pra cima.
  const escolhida = (typeof coresNiveisLiberadoNoPlano === 'function' && !coresNiveisLiberadoNoPlano(window.coresNiveis)) ? 'verde' : window.coresNiveis;
  const rampa = CORES_NIVEIS[escolhida] || CORES_NIVEIS.verde; // sem escolha salva: verde
  const i = Math.max(1, Math.min(4, nivel)) - 1;
  if (alfa === undefined) return rampa.tons[i];
  const n = parseInt(rampa.base.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.min(1, ALFA_NIVEL_RAMPA[i] * alfa / 0.40).toFixed(2)})`;
}
window.corNivelMandala = corNivelMandala;

/* MANCHA DE COMBUSTÃO / SOB OS RAIOS do Sol — as mesmas cores em todo lugar (paleta de época): de 0° a 9° (combusto, 60% do raio) é o ocre,
   de 9° a 15° (sob os raios) é o laranja do fogo; cada um na versão do modo (claro/escuro). Nada muda por tema além da versão do modo. */
function combustaoStopsSVG(escuro, papiro) {
  const pal = paletaEpoca(!!escuro);
  const [a0, a1, l0] = [0.75, 0.42, 0.42]; // mesmos valores em TODOS os temas: no papiro ela só parece mais opaca porque a folha por baixo é opaca
  return `<stop offset="0%" stop-color="${pal.ocre}" stop-opacity="${a0}" /><stop offset="60%" stop-color="${pal.ocre}" stop-opacity="${a1}" /><stop offset="60%" stop-color="${pal.laranja}" stop-opacity="${l0}" /><stop offset="100%" stop-color="${pal.laranja}" stop-opacity="0" />`;
}
function combustaoStopsAuto() { return combustaoStopsSVG(document.documentElement.classList.contains('tema-escuro'), false); }

let __combustaoPapiroN = 0; // contador pros ids do gradiente da mancha do Sol no papiro
function desenharRodaSVG(o) {
  const { estiloForcado, corCabecalhoForcada, corCirculoForcada, papiroCabecalho, espacoTransparente, tintaPapiro } = o;
  let fundoTransparente = o.fundoTransparente;
  /* o.ferramenta: a roda como ela é desenhada DENTRO de uma ferramenta (Profecção, Sinastria, Liberação) — sem cabeçalho nem céu,
     canvas quadrado, no mapa que a ferramenta passa. Campos: dados, abertura({canvasSize,fundoDisco}) (a tag <svg> + defs + fundo, como a
     ferramenta sempre fez), fundoEscuro (cor do cartão no tema escuro), fragmentoPlaneta(id), glowSol(pos, raio, tinta),
     loteCasa1 (chave do lote na Casa 1; sem ela, o Ascendente), folgaCanvas (px além do raio dos destaques; padrão 40), rCanvasMinimo (canvas mínimo,
     pra igualar o tamanho de duas rodas lado a lado; a função devolve rCanvasNatural = o que ESTA roda pediria sozinha),
     destaques { fatias:[{signIdx,cor}], faixas:[{signIdx,cor,de,ate}], coroas:[{rulerId, rotulo?:{texto,cor}, preenchimento, contorno, espessura, ponto}],
     discosPlanetas:[{id,raio,cor}] (disco em volta do planeta, por baixo de tudo, como as fatias; o maior primeiro) e marcasPlanetas:[{id,cor,de,ate,largura}] (traço na borda de fora,
     na altura do planeta, da espessura das faixas e com a largura dada), para ferramentas em que o nível é um PLANETA e não um signo (Decênios),
     depoisDasFaixas(ctx) (SVG extra da ferramenta, entre as etiquetas e a mancha do Sol; ctx = {cx,cy,house1RefAbs,raioDestaque,lotes,tinta}) }. */
  const ferr = o.ferramenta || null;
  /* Modo claro/escuro do MENU/BARRA (Configurações > Aparência, ver
     index.html). Como este SVG vira imagem (Blob -> <img>, ver abaixo),
     variável CSS (var(--x)) NÃO funciona aqui dentro (confirmado com teste
     isolado antes de mexer) — teria que existir dentro do próprio SVG. Por
     isso as cores vêm resolvidas em hexadecimal, no par exato usado em
     :root/:root.tema-escuro (index.html) quando o papel é o mesmo (fundo
     creme, dourado, azul-marinho); e em tons novos, pensados só pra esse
     desenho, quando o papel é diferente (linhas de aspecto, elementos dos
     signos etc. — ver "tinta" logo abaixo).

     "estiloForcado" ('claro'/'escuro', opcional) IGNORA esse menu e decide
     sozinho — usado só pelo módulo de Relatório (ver renderizarMandalasDoPreset
     em relatorio.js) pra desenhar a mandala que vai virar PNG dentro de um
     PDF/imagem exportada, que não pode variar conforme o tema do
     navegador/app está ligado ou não bem na hora em que o astrólogo aperta
     "Gerar Relatório" — isso já causou capa branca com a mandala saindo com
     fundo preto por baixo (o "papel" da mandala seguia o Tema Escuro do
     menu, sem relação nenhuma com a cor da capa escolhida no modelo).
     Sem esse parâmetro (uso normal, a mandala ao vivo na tela), o
     comportamento é o de sempre: segue o Tema Escuro do menu.

     "fundoTransparente" (opcional, também só usado pelo Relatório) tira o
     retângulo de fundo que cobre a imagem inteira (ver o <rect> logo
     depois de "</defs>" mais abaixo) — sem ele, o PNG fica com um
     "quadrado" de cor sólida atrás da mandala que só combinava por
     coincidência com a capa branca "Clássico" (fundoDisco === '#ffffff'
     por acaso igual à cor de fundo da capa); em qualquer outra cor de
     capa (inclusive um "creme" quase branco, ou a variante 'escuro'
     tentando aproximar um fundo escuro qualquer) sobrava uma borda/
     retângulo visivelmente de cor diferente da capa ao redor. Com o
     fundo transparente, a mandala encaixa direto na cor que a própria
     capa já tem (ver --rel-capa-bg em relatorio.js), sem precisar
     acertar cor nenhuma. Também some com o fundo dos círculos internos
     menores (mascaram cruzamento de linha atrás de ícone de planeta/
     eixo, e o círculo grande da área de aspectos no meio do disco) —
     sem isso sobrava um "miolinho" sólido no centro da mandala mesmo
     com o retângulo grande já transparente.

     "corCabecalhoForcada" (opcional, hex "#rrggbb", só pra capa) troca
     só o fundo da caixinha de nome/data/cidade — independente de
     modoEscuro/tinta, porque o astrólogo pode querer uma cor pra essa
     caixinha diferente da paleta clara/escura calculada pro resto do
     disco (ver corCabecalho no bloco "__capa__", relatorio.js). A
     legibilidade do texto/borda dentro dela é decidida pela luminância
     DESSA cor específica, não pelo modoEscuro geral. */
  const modoEscuro = estiloForcado ? (estiloForcado === 'escuro') : document.documentElement.classList.contains('tema-escuro');
  /* "tintaPapiro" (opcional, só as PÁGINAS DO CORPO do Relatório com o Tema Céu): a roda sai "tinta sobre o
     papiro" — sem céu, sem fundo, azul-tinta + terracota + preto (a mesma pintura das rodas secundárias:
     Profecção/Liberação/Sinastria). O céu fica só na capa. Mesmo desenho e mesmos tamanhos da roda clássica. */
  const temaEhCeu = typeof window.temaMandala !== 'undefined' && window.temaMandala === 'ceu';
  /* "papiroNaTela": a mandala AO VIVO (sem estiloForcado, ou seja, não é uma cópia pro Relatório) desenhada em
     tinta sobre uma folha de papiro, no lugar do céu — escolhido pelo botão da barra da Mandala
     (alternarMandalaPapiro), só no Tema Céu. É o mesmo desenho "tinta sobre papiro" das páginas do Relatório. */
  const papiroNaTela = !ferr && !estiloForcado && !tintaPapiro && temaEhCeu && !!window.mandalaPapiroTela;
  const papiro = (!!tintaPapiro || papiroNaTela) && temaEhCeu;
  // Cores de época (temas.css): a MESMA paleta no claro, no escuro (versão adaptada) e no papiro. Ninguém decide cor por tela.
  const pal = paletaEpoca(papiro ? false : modoEscuro);
  const epoca = papiro || !temaEhCeu; // tinta de época: qualquer roda que não seja o céu de verdade
  const AZ_TINTA = pal.azulEscuro, TERRACOTA = pal.terracota, PRETO_TINTA = pal.pretoTinta; // PRETO_TINTA: lotes, nodos e sizígia (no escuro, o cinza claro)
  const rgbaHex = (hex, a) => `rgba(${parseInt(hex.slice(1,3),16)},${parseInt(hex.slice(3,5),16)},${parseInt(hex.slice(5,7),16)},${a})`;
  if (papiro && !ferr) fundoTransparente = true; // (as ferramentas pintam o próprio fundo: tinta.fundoDisco)
  const HEX_RE_MANDALA = /^#[0-9a-fA-F]{6}$/;
  /* "papiroCabecalho" (opcional, só o Relatório com o tema Céu): pinta a
     caixinha de nome/data/cidade como papiro (ver coresCabecalhoPapiro) —
     só cor/textura, o layout do cabeçalho não muda. */
  /* Mandala ao vivo no Tema Céu (a imagem que vai pra galeria): o cabeçalho é o de PAPIRO com moldura (regra do Céu), com a altura
     certa do papiro (antes saía cortado); as margens da imagem ficam só no céu (ver mandala.js). */
  const papiroCab = papiroCabecalho || (temaEhCeu && !papiro && !estiloForcado && !espacoTransparente && !ferr);
  const corCabecalhoPng = papiro ? coresCabecalhoTinta() : papiroCab ? coresCabecalhoPapiro() : coresCabecalhoMandala(modoEscuro, corCabecalhoForcada);

  /* TINTA DO DISCO EM SI (casas, planetas, graus, eixos, aspectos). No
     Tema Claro é exatamente a paleta de sempre (nada muda). No Tema
     Escuro, o fundo do disco também escurece — o que obriga a inverter o
     "halo": os textos de grau/eixo/casa usam paint-order="stroke fill"
     com um contorno pra continuar legíveis por cima de linhas/glifos
     coloridos atrás deles, não por cima do fundo da página. Contorno
     branco atrás de tinta escura (Tema Claro) vira contorno escuro atrás
     de tinta clara (Tema Escuro) — sem isso, o halo brilha como uma
     mancha branca em volta de cada número no meio do disco escuro. */
  const tinta = {
    fundoDisco: papiro ? 'none' : (ferr && ferr.fundoDisco) || (modoEscuro ? ((ferr && ferr.fundoEscuro) || '#1c1917') : fundoPainelClaro()),
    dourado: pal.azulEscuro, douradoCasas: pal.terracota,
    halo: papiro ? 'none' : (ferr && ferr.fundoDisco) || (modoEscuro ? ((ferr && ferr.fundoEscuro) || '#1c1917') : fundoPainelClaro()),
    inkForte: pal.azulEscuro, inkPlaneta: pal.pretoTinta, navio: pal.azulEscuro, linhaConectora: rgbaHex(pal.azulEscuro, 0.55),
    aspectoOposicao: pal.laranja, aspectoTrigono: pal.azulEscuro, aspectoQuadratura: pal.terracota, aspectoSextil: pal.azulClaro, // os mesmos em TODOS os temas
    elementoFogo: pal.laranja, elementoTerra: pal.marrom, elementoAr: pal.cinza, elementoAgua: pal.azulClaro,
    dodecatemoriaLinha: rgbaHex(pal.azulEscuro, 0.45),
  };

  /* Usado em todo "fill" que hoje seria tinta.fundoDisco (o retângulo
     grande de fundo E os círculos menores que mascaram cruzamento de
     linha atrás de ícone/eixo/área de aspectos) — com fundoTransparente,
     nenhum deles pinta nada, senão sobrava um "miolinho" sólido no meio
     do disco mesmo com o fundo grande já transparente. Não mexe em
     tinta.halo (o contorno do texto): esse é só uma linha fina, não um
     bloco sólido, então não cria o mesmo problema de "quadrado" visível. */
  const fundoDiscoEfetivo = fundoTransparente ? 'transparent' : tinta.fundoDisco;

  /* Sombra só das siglas ELEMENT_SIGN_COLORS usada NESTA função — não é o
     mesmo objeto global (const ELEMENT_SIGN_COLORS lá em cima, fora da
     função), que continua intocado porque liberacao.js também lê ele
     direto e ainda não faz parte desta etapa. */
  const ELEMENT_SIGN_COLORS = { fire: tinta.elementoFogo, earth: tinta.elementoTerra, air: tinta.elementoAr, water: tinta.elementoAgua };

  const data = ferr ? ferr.dados : currentCalculatedData;
  /* Kurios do mapa natal (kurios.js): o K aparece embaixo do planeta em TODAS as mandalas que desenham o mapa natal (a principal e as das
     ferramentas, que passam uma cópia dos dados dele). Mandala de outro mapa (revolução, trânsito...) não leva a marca. */
  const mesmoMapaNatal = (a, b) => !!(a && b && a.Ascendente && b.Ascendente && a.Sol && b.Sol && a.Ascendente.grau_absoluto === b.Ascendente.grau_absoluto && a.Sol.grau_absoluto === b.Sol.grau_absoluto);
  const kuriosId = (data && data.kurios) || (typeof currentCalculatedData !== 'undefined' && currentCalculatedData && currentCalculatedData.kurios && mesmoMapaNatal(data, currentCalculatedData) ? currentCalculatedData.kurios : null);
  /* Estrelas fixas que marcam o mapa (estrelas-fixas.js): pontinho de luz (ou de tinta) com o nome embaixo, em TODAS as mandalas do mapa natal. */
  const estrelasMarcadas = (data && data.estrelas) || (typeof currentCalculatedData !== 'undefined' && currentCalculatedData && currentCalculatedData.estrelas && mesmoMapaNatal(data, currentCalculatedData) ? currentCalculatedData.estrelas : []);
  const ascAbs = data.Ascendente.grau_absoluto;
  const mcAbs = data.MC ? data.MC.grau_absoluto : (ascAbs + 270) % 360;
  const nodeAbs = data.Nodo_Norte ? data.Nodo_Norte.grau_absoluto : 0;
  const syzAbs = data.Sizigia ? data.Sizigia.grau_absoluto : 0;

  const pObj = {};
  PLANETS_DEF.forEach(p => {
    const item = data[p.key];
    pObj[p.id] = { abs: item ? item.grau_absoluto : 0, symbol: p.symbol, name: p.name, retro: item ? Boolean(item.retro) : false };
  });

  const isDay = ((pObj.Sun.abs - ascAbs + 360) % 360) >= 180;
  // "Natividade" é só do mapa natal; os outros tipos levam "Mapa diurno/noturno" (mesma regra do cabeçalho em mandala.js)
  const ehNatal = !window.currentMapType || window.currentMapType === 'Natal';
  const sectText = ehNatal ? (isDay ? "• Natividade Diurna" : "• Natividade Noturna") : (isDay ? "• Mapa diurno" : "• Mapa noturno");

  const lotes = calculateSevenLots(ascAbs, isDay, pObj);
  if (!ferr) window.currentLotes = lotes;

  let house1RefAbs = ascAbs;
  if (!ferr) normalizarLoteCasa1();
  const loteCasa1Efetivo = ferr ? (ferr.loteCasa1 || null) : (selectedHouse1Lot !== "ASC" ? selectedHouse1Lot : null);
  if (loteCasa1Efetivo) {
    const targetLot = lotes.find(l => l.key === loteCasa1Efetivo);
    if (targetLot) house1RefAbs = targetLot.deg;
  }

  const diasSemanaMap = [
    { text: "Dom", sym: "☉" },
    { text: "Seg", sym: "☽" },
    { text: "Ter", sym: "♂" },
    { text: "Qua", sym: "☿" },
    { text: "Qui", sym: "♃" },
    { text: "Sex", sym: "♀" },
    { text: "Sáb", sym: "♄" }
  ];
   
  const dayInfo = diasSemanaMap[currentMoment.getDay()];
  const diaSemanaFormatted = dayInfo.text;

  const fusoVal = (currentGeo && currentGeo.fuso !== undefined) ? currentGeo.fuso : calcularFusoPorLongitude(currentGeo.lon);
  const fusoFormatted = `UTC${fusoVal >= 0 ? '+' + fusoVal : fusoVal}`;

  const ano = currentMoment.getFullYear();
  const mes = String(currentMoment.getMonth() + 1).padStart(2, '0');
  const dia = String(currentMoment.getDate()).padStart(2, '0');
  const hora = String(currentMoment.getHours()).padStart(2, '0');
  const min = String(currentMoment.getMinutes()).padStart(2, '0');

  const goldColor = tinta.dourado;
  /* Tema "Céu" (padrão "Claro" se ainda não carregado, ou se o usuário
     nunca escolheu) — controla só a decoração de céu/espaço sideral. O
     tamanho e o layout do desenho continuam iguais nos dois temas. */
  const temaCeu = !papiro && (typeof window.temaMandala !== 'undefined' ? window.temaMandala : 'claro') === 'ceu';
  /* ESTILO DA MANDALA (Configurações → Aparência): só o FORMATO do desenho — onde cada coisa fica. "astrohellenic" = o
     desenho que nasceu no Tema Céu (anéis maiores, faixa do zodíaco na eclíptica com os planetas dentro, divisas
     tracejadas, lotes por dentro); "frances" = o de sempre. Cores e ícones NÃO dependem disso: seguem o tema
     (temaCeu/papiro/claro/escuro). Por isso há duas bandeiras separadas: temaCeu = pintura/decoração de céu,
     estiloRoda = posição das coisas (cada estilo é uma entrada de RODA_ESTILOS). */
  const estiloRoda = Object.assign({}, RODA_ESTILOS[estiloMandalaAtual(temaCeu)]); // (cópia: a geometria dos anéis é calculada a cada desenho) // FORMATO (posição das coisas) — ver RODA_ESTILOS no topo deste arquivo
  const pRCeu = 390; // raio de referência (o do Astro Hellenic) pro TAMANHO total da roda: todo estilo ocupa o mesmo espaço
  const pR = estiloRoda.raioPlanetas || pRCeu; // raio da eclíptica onde ficam os planetas (o invertido põe os anéis de fora dentro do mesmo tamanho, então a faixa dos planetas é mais estreita)

  /* UNIFICANDO TODOS OS ITENS DA ÓRBITA EXTERNA (Planetas + Eixos + Nodos + Sizígia + Lotes).
     Precisa vir antes do layout vertical (mais abaixo): o tamanho da faixa
     de céu/espaço depende de o quão longe os planetas acabam sendo
     empurrados (latitude + empilhamento radial). */
  const outerRingItems = [];

  /* 1. Adiciona os 7 Planetas */
    PLANETS_DEF.forEach(p => {
    const item = data[p.key];
    const absDeg = item ? item.grau_absoluto : 0;
    outerRingItems.push({
      type: "planet",
      id: p.id,
      symbol: p.symbol,
      deg: absDeg,
      retro: item ? Boolean(item.retro) : false,
      eclLat: item ? (item.lat || 0) : 0,
      aScreen: eclToScreenAngle(absDeg, house1RefAbs),
      /* M (matutino) ou V (vespertino), mais "est" quando o planeta está parado, ao lado do grau e do ℞, em todas as mandalas (fases.js) */
      fase: (typeof faseDoPlaneta === 'function') ? faseLetras(faseDoPlaneta(p.id, absDeg, pObj.Sun.abs, item ? Boolean(item.retro) : false, item ? item.vel : undefined)) : ''
    });
  });

  /* 3. Adiciona Nodos */
  if (nodeAbs > 0) {
    outerRingItems.push({ type: "node", label: "☊", deg: nodeAbs, color: tinta.inkForte, aScreen: eclToScreenAngle(nodeAbs, house1RefAbs) });
    outerRingItems.push({ type: "node", label: "☋", deg: (nodeAbs + 180) % 360, color: tinta.inkForte, aScreen: eclToScreenAngle((nodeAbs + 180) % 360, house1RefAbs) });
  }

  /* 4. Adiciona Sizígia */
  if (syzAbs > 0) {
    outerRingItems.push({ type: "syzygy", label: "SIZ", deg: syzAbs, color: tinta.inkForte, aScreen: eclToScreenAngle(syzAbs, house1RefAbs) });
  }

  /* 5. Adiciona os 7 Lotes */
  const lotesNaRoda = lotesMandalaAtual();
  const lotesDesenhados = lotes; // Eros e Necessidade de Valens são extras com liga/desliga próprio, em TODAS as mandalas (inclusive a Liberação)
  lotesDesenhados.push(...lotesExtrasParaDesenhar(data, isDay)); // os extras que o astrólogo ligou no botão de lotes: em TODAS as mandalas
  lotesDesenhados.filter(lot => lotesNaRoda[lot.type] !== false).forEach(lot => { // a Fortuna sempre; os outros conforme a escolha do aparelho
    outerRingItems.push({
      selo: lot.selo,
      type: "lot",
      label: lot.label,
      lotType: lot.type,
      sym: lot.sym,
      deg: lot.deg,
      color: goldColor,
      aScreen: eclToScreenAngle(lot.deg, house1RefAbs)
    });
  });

  /* SEPARA CONJUNÇÕES COLADAS EMPILHANDO POR RAIO, SEM MEXER NO ÂNGULO REAL */
  aplicarEmpilhamentoRadial(outerRingItems, 7.5);

  /* LATITUDE DOS PLANETAS: a escala (px por grau) cabe DENTRO da roda — o planeta de maior latitude possível (LAT_MAX_GRAUS) para
     antes da borda onde começam os termos/dodecatemória (estilos invertidos) ou da borda de fora da faixa do zodíaco, já contando o ícone
     e o grau escrito (MARGEM_ICONE). Tudo proporcional: só a escala encolhe, igual pra todos os planetas. Francês (sem nada por fora): 12 de sempre.
     LAT_PX_FAIXA (12) continua sendo só a LARGURA da faixa do zodíaco (±9°), não a escala dos planetas. */
  const LAT_PX_FAIXA = 12, LAT_MAX_GRAUS = 9.5, MARGEM_ICONE = 32;
  let latPxPerGrau = LAT_PX_FAIXA;
  if (estiloRoda.invertido || estiloRoda.faixaZodiaco) {
    const cfgLat = estiloRoda.aneis;
    const nLat = ['decanos', 'termos', 'dodec'].filter(k => aneisMandalaAtual()[k]).length;
    const rLimiteLat = estiloRoda.invertido ? cfgLat.base - nLat * cfgLat.larg : pR + (estiloRoda.faixaMeia || 9 * LAT_PX_FAIXA);
    latPxPerGrau = Math.max(0, Math.min(LAT_PX_FAIXA, (rLimiteLat - pR - MARGEM_ICONE) / LAT_MAX_GRAUS));
  }

  /* Raio externo da faixa de céu/espaço: precisa cobrir o ponto mais
     distante que qualquer planeta (ou a mancha de combustão) possa
     alcançar nesse mapa específico, senão o planeta "escapa" do céu. */
  const degToPxPR = (2 * Math.PI * pRCeu) / 360;
  const rSobRaiosGlow = degToPxPR * 15;
  let maxRaioItens = pRCeu + rSobRaiosGlow;
  outerRingItems.forEach(item => {
    if (item.type === 'lot') return; // lotes ficam bem mais perto do centro, nunca definem o máximo
    const base = item.type === 'planet' ? pRCeu + (item.eclLat * latPxPerGrau) : pRCeu;
    const raio = base + (item.rOffset || 0);
    if (raio > maxRaioItens) maxRaioItens = raio;
  });

  // Estrelas fixas ficam por FORA da roda (não estão na eclíptica): o canvas cresce só quando há estrela marcada.
  const PX_LAT_ESTRELA = 5; // px por grau de latitude eclíptica: a distância da estrela à roda é relativa à distância dela à eclíptica
  // Fica sempre fora da roda, mas DENTRO do espaço que a mandala já tem: a estrela nunca aumenta a tela nem encolhe o desenho.
  const raioEstrelaDe = est => (inv ? bordaFora : (estiloRoda.raioDestaque || 498)) + 14 + Math.min(Math.abs(est.lat || 0) * PX_LAT_ESTRELA, 50);
  // Ângulo da estrela na tela: pela altura dela no céu ao nascer (sem altura, no grau dela).
  const angEstrelaDe = est => {
    let ang = eclToScreenAngle(est.lon, house1RefAbs);
    if (typeof est.alt === 'number') {
      const aRef = (eclToScreenAngle(ascAbs, house1RefAbs) + (est.oeste ? 180 : 0)) % 360;
      const aAlvo = eclToScreenAngle(est.alt >= 0 ? mcAbs : (mcAbs + 180) % 360, house1RefAbs);
      const dif = (((aAlvo - aRef + 540) % 360) - 180);
      ang = (aRef + dif * Math.min(1, Math.abs(est.alt) / 90) + 360) % 360;
    }
    return ang;
  };
  const largNomeEstrela = est => Math.max(est.nome.length * 11.5, 70) + 14;
  const R_Ceu = maxRaioItens + 20; // folga visual (ícone + rótulo de grau)

  /* Rotação do céu/espaço junto com o botão "casa 1" (ASC ou um lote): o
     ASC-DSC (horizonte real) só fica exatamente horizontal quando a casa 1
     está no próprio ASC. Girando a mesma quantidade que o ASC girou em
     relação a essa referência horizontal, o céu acompanha o horizonte
     verdadeiro em vez de ficar sempre travado na horizontal. */
  const ascScreenAngle = eclToScreenAngle(ascAbs, house1RefAbs);
  const skyRotation = ascScreenAngle - 180;

  /* Espaço extra no topo (e até o cabeçalho) para a faixa de céu/espaço
     (raio R_Ceu) e a mancha de combustão do Sol nunca serem cortadas. */
  const margemVertical = 10;
  const R_OuterLine = 399;
  // Ferramentas (Profecção...): canvas QUADRADO, sem cabeçalho nem céu. A folga acompanha o raio dos destaques do estilo.
  const R_canvasFerrNatural = Math.max(maxRaioItens + 50, Math.max(R_OuterLine, estiloRoda.raioDestaque) + ((ferr && ferr.folgaCanvas) || 40));
  // rCanvasMinimo: duas rodas lado a lado (Sinastria) usam o MESMO canvas (o maior dos dois) pra ficarem do mesmo tamanho na tela.
  const R_canvasFerr = Math.max(R_canvasFerrNatural, (ferr && ferr.rCanvasMinimo) || 0);
  const cy = ferr ? R_canvasFerr : R_Ceu + margemVertical;
  const headerY = cy + R_Ceu + margemVertical;
  const headerH = (!ferr && !papiro && papiroCab && typeof CABECALHO_PAPIRO_ALTURA !== 'undefined') ? CABECALHO_PAPIRO_ALTURA - 5 : 75; // papiro com moldura é mais alto
  const headerGapBottom = 20;
  /* A largura também precisa acompanhar R_Ceu: sem isso, o céu (que agora
     varia de tamanho por mapa) pode passar dos 480px de raio e ser cortado
     nas laterais pelo próprio SVG, antes mesmo de chegar no navegador —
     nunca menor que 960 (largura original), só cresce quando precisa. */
  const cx = ferr ? R_canvasFerr : Math.max(480, R_Ceu + margemVertical);
  const width = cx * 2, height = ferr ? width : headerY + headerH + headerGapBottom;
  // Tema Céu: os anéis de termos (fora) e dodecatemória (dentro) ficam logo ABAIXO da faixa dos
  // signos (que começa no raio 282); os lotes ficam abaixo deles e a Terra no centro.
  const R = Object.assign({}, estiloRoda.raios);
  // Anéis da dodecatemória e dos termos: nos estilos de sempre ficam logo por fora do SignSector (dodecatemória por dentro, termos por fora);
  // no "invertido" ficam por fora da faixa dos planetas (termos por dentro, dodecatemória na borda).
  const inv = !!estiloRoda.invertido;
  /* ANÉIS DE FORA — decanos (por dentro), termos (no meio) e dodecatemória (por fora): o astrólogo liga/desliga cada um em Configurações (aneisMandalaAtual).
     Cada anel ligado ocupa uma fatia de largura fixa; a borda de fora (ou, no francês, a de dentro) fica onde o estilo manda e o resto se ajusta. */
  const aneisOn = ['decanos', 'termos', 'dodec'].filter(k => aneisMandalaAtual()[k]);
  const cfgA = estiloRoda.aneis, nA = aneisOn.length;
  let r0; // borda de dentro do conjunto de anéis
  if (inv) r0 = cfgA.base - nA * cfgA.larg;
  else if (cfgA.ancora === 'fora') { R.Termos = cfgA.base; R.SignSector = cfgA.base - nA * cfgA.larg; r0 = R.SignSector; }
  else { R.SignSector = cfgA.base; R.Termos = cfgA.base + nA * cfgA.larg; r0 = R.SignSector; }
  const faixaAnel = k => { const i = aneisOn.indexOf(k); return i < 0 ? null : [r0 + i * cfgA.larg, r0 + (i + 1) * cfgA.larg]; };
  const aDec = faixaAnel('decanos'), aTer = faixaAnel('termos'), aDod = faixaAnel('dodec');
  const bordasAneis = [r0].concat(aneisOn.map((k, i) => r0 + (i + 1) * cfgA.larg)); // n+1 círculos (um só, se nenhum anel está ligado)
  const rPilhaDentro = r0, rPilhaFora = bordasAneis[nA]; // o conjunto de anéis (decanos, termos, dodecatemória) ocupa de r0 até aqui, só os ligados
  /* Raio de onde o fio guia parte: o fio atravessa TODOS os anéis ligados, saindo da borda do conjunto oposta ao ponto (ponto por fora → parte da borda de dentro;
     ponto por dentro → parte da borda de fora), pra se ver em que decano, termo e dodecatemória cada ponto cai. Sem anel ligado, fica como o estilo manda. */
  const rFioAtravessa = (rPonto, rPadrao) => nA === 0 ? rPadrao : (rPonto >= rPilhaFora ? rPilhaDentro : rPonto <= rPilhaDentro ? rPilhaFora : rPadrao);
  const aBordaDentro = inv ? r0 : null; // invertido: a borda de dentro de todos os anéis de fora (régua de graus, onde chegam os fios)
  const bordaFora = inv ? bordasAneis[nA] : null;
  { const [refL, dL] = cfgA.lotes; estiloRoda.raioLotes = (refL === 'SignSector' ? R.SignSector : refL === 'Termos' ? R.Termos : refL === 'Aspects' ? R.Aspects : r0) + dL; }
  if (inv) { estiloRoda.raioAngulos = r0 + cfgA.angulos; if (estiloRoda.faixaMeia) estiloRoda.faixaMeia = Math.min(120, r0 - pR - 5); }

  /* LOTES SE SEPARAM À PARTE, DESVIANDO NO ÂNGULO (SEM MUDAR DE RAIO) */
  // distância mínima entre lotes em GRAUS, pelo tamanho do ícone (+ grau escrito) no raio onde eles ficam: nunca um em cima do outro, e quanto mais por dentro, mais se esticam pelo círculo
  const distLoteMin = Math.min(40, 2 * Math.asin(Math.min(1, 36 / (2 * estiloRoda.raioLotes))) * 180 / Math.PI);
  aplicarDesvioLateralLotes(outerRingItems, distLoteMin);

  /* Roda com os lotes na mesma altura dos ângulos (comum, Astro Hellenic comum e colorido): os lotes se afastam de ASC, DSC, MC e IC
     (e entre si), desviando só no ângulo; o fio continua indo ao grau verdadeiro (usa aScreen). */
  if (estiloRoda.invertido && estiloRoda.aneis.lotes[0] === 'borda') { // só quando os lotes ficam na altura dos ângulos (lotes no miolo não encostam neles)
    const angsEixos = [ascAbs, (ascAbs + 180) % 360, mcAbs, (mcAbs + 180) % 360].map(d => eclToScreenAngle(d, house1RefAbs));
    const distEixo = Math.max(7, distLoteMin), distLote = distLoteMin;
    const dif = (x, y) => ((x - y + 540) % 360) - 180; // x - y no intervalo -180..180
    const ls = outerRingItems.filter(it => it.type === 'lot');
    for (let pass = 0; pass < 400; pass++) {
      let mexeu = false;
      ls.forEach(l => angsEixos.forEach(ae => {
        const d = dif(l.aShift, ae);
        if (Math.abs(d) < distEixo - 0.01) { l.aShift = ae + (d < 0 ? -distEixo : distEixo); mexeu = true; }
      }));
      for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) {
        const d = dif(ls[j].aShift, ls[i].aShift);
        if (Math.abs(d) < distLote - 0.01) {
          const o = (distLote - Math.abs(d)) / 2, sg = d < 0 ? -1 : 1;
          ls[i].aShift -= sg * o; ls[j].aShift += sg * o; mexeu = true;
        }
      }
      if (!mexeu) break;
    }
    ls.forEach(l => { l.aShift = (l.aShift + 360) % 360; });
  }


  /* CÉU DO TEMA CÉU — ver montarCeuMandalaSVG. A posição do Sol (altura
     aproximada acima do horizonte ASC-DSC) decide a cor do céu. */
  const solAngulo = ((pObj.Sun.abs - ascAbs + 360) % 360) * Math.PI / 180;
  const ceuParams = (temaCeu || papiroNaTela) ? { // no modo papiro o céu não aparece, mas segue pintado por baixo da folha
    cx, cy, width, height, termos: R.Aspects, raioCeu: R_Ceu, skyRotation,
    elevacao: -Math.sin(solAngulo), ladoSol: Math.cos(solAngulo),
    corDisco: 'none' // sem disco branco: o miolo é uma janela pro céu (ver montarTerraCeuSVG)
  } : null;
  if (ceuParams) { const t = Math.max(0, Math.min(1, (ceuParams.elevacao + 0.10) / 0.60)); ceuParams.dia = t * t * (3 - 2 * t); }
  // Tema Céu: cor dos pontos calculados conforme dia/noite NO LUGAR onde ele está (acima do
  // horizonte, de dia -> azul-marinho; à noite ou no espaço -> branco-azulado).
  const corCalculadoCeu = (px, py) => {
    const rad = -skyRotation * Math.PI / 180, dx = px - cx, dy = py - cy;
    const yRot = dx * Math.sin(rad) + dy * Math.cos(rad);
    return misturarHexCeu('#dbe6ff', '#1d3a66', (yRot < 0) ? ceuParams.dia : 0);
  };
  /* CORES DOS ELEMENTOS no Tema Céu: onde o fundo é escuro (abaixo do horizonte, ou acima dele à noite) vale a versão ESCURA da paleta
     (laranja, marrom, cinza, azul egípcio claro do modo escuro); acima do horizonte de dia o céu clareia e a cor vai passando pra versão
     CLARA conforme o dia (ceuParams.dia). Peças que cruzam o horizonte são desenhadas duas vezes, recortadas pelas metades (elemDuplo);
     glifos usam a cor do lugar onde estão (corElemPos). */
  const CHAVE_ELEM = { fire: 'laranja', earth: 'marrom', air: 'cinza', water: 'azulClaro' };
  const corElemCeu = (elem, acima) => {
    const k = CHAVE_ELEM[elem], esc = paletaEpoca(true)[k];
    return (acima && ceuParams) ? misturarHexCeu(esc, paletaEpoca(false)[k], ceuParams.dia) : esc;
  };
  const elemDuplo = (elem, fn) => temaCeu
    ? `<g clip-path="url(#ceuMeiaTela)">${fn(corElemCeu(elem, true))}</g><g clip-path="url(#ceuMeiaTelaBaixo)">${fn(corElemCeu(elem, false))}</g>`
    : fn(ELEMENT_SIGN_COLORS[elem]);
  const corElemPos = (elem, px, py) => {
    if (!temaCeu) return ELEMENT_SIGN_COLORS[elem];
    const rad = -skyRotation * Math.PI / 180, dx = px - cx, dy = py - cy;
    return corElemCeu(elem, (dx * Math.sin(rad) + dy * Math.cos(rad)) < 0);
  };
  const ceuMandala = temaCeu ? montarCeuMandalaSVG(Object.assign({}, ceuParams, { soHalo: !!espacoTransparente })) : { defs: '', corpo: '' };
  /* CAPA do Relatório (espacoTransparente + Tema Céu): além da roda "só com halo", guarda o MESMO céu da tela
     (mesmo Sol, mesma rotação do horizonte, mesmo brilho no lado do Sol), enorme, pra a capa usar de fundo,
     alinhado ao centro da roda (ver relatorio.js, .rel-ceu-fundo). Data URL (não blob): o HTML da capa vai
     inteiro pro gerador de PDF no servidor, que não enxerga blobs do navegador. */
  if (!ferr) window.ceuFundoCapaUltimo = null;
  if (temaCeu && espacoTransparente) {
    const EXT_CAPA = 2800;
    const svgFundo = montarFundoCeuSVG(Object.assign({}, ceuParams, { fatorEstrela: 3, densidadeEstrela: 0.11 }), EXT_CAPA);
    // 'url' é preenchida logo antes do onReady (ver rasterizarFundoCeuCapa): o céu vira uma imagem JPEG comum
    // (e não um SVG enorme), que o Safari/iPad desenha igual ao Chrome — incluindo as estrelas — e que abre
    // rápido no PDF. Se a rasterização falhar, cai no próprio SVG embutido.
    window.ceuFundoCapaUltimo = { svg: svgFundo, url: null, cx, cy, width, height, ext: EXT_CAPA };
  }

  let svg = ferr ? ferr.abertura({ canvasSize: width, fundoDisco: tinta.fundoDisco }) : `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <!-- BRILHO DE COMBUSTÃO / SOB OS RAIOS (halo ao redor do Sol) -->
      <radialGradient id="combustionGlow" cx="50%" cy="50%" r="50%">
        ${combustaoStopsSVG(modoEscuro, false)}
      </radialGradient>

      ${temaCeu ? ceuMandala.defs : ''}
    </defs>

    <rect width="${width}" height="${height}" fill="${espacoTransparente ? 'transparent' : fundoDiscoEfetivo}"/>
    ${HEX_RE_MANDALA.test(corCirculoForcada) ? `
    <!-- "MEDALHÃO" ATRÁS DA MANDALA (ver corCirculoForcada, só usado pela
         capa do Relatório) — desenhado exatamente em (cx, cy), o MESMO
         centro matemático que toda a roda (casas, signos, aspectos) já
         usa, com raio R_Ceu (já calculado acima grande o bastante pra
         sempre cobrir o planeta/glow mais distante deste mapa, mais uma
         folga de 12%). Faz de propósito ANTES de qualquer elemento da
         roda ("svg +=" só começa depois desta linha), então fica
         garantidamente por trás de tudo. Nunca fica descentralizado da
         roda (diferente de tentar centralizar um círculo por CSS em
         cima da imagem já pronta): não há adivinhação de posição
         nenhuma — é literalmente o centro que o resto do desenho usa.
         Raio = R_Ceu exato (sem folga extra): o SVG não tem margem
         sobrando além dos "margemVertical" (10) já embutidos no cálculo
         de cx/cy logo acima — um raio maior que R_Ceu passaria do
         viewBox e cortaria o círculo nas laterais (o <svg> corta
         conteúdo fora do viewBox por padrão). R_Ceu já é grande o
         bastante pra cobrir até o planeta/glow mais distante do mapa
         (é pra isso que ele foi calculado, mais acima). -->
    <circle cx="${cx}" cy="${cy}" r="${R_Ceu}" fill="${corCirculoForcada}"/>` : ''}
${temaCeu ? ceuMandala.corpo : ''}`;

  const headerTitle = currentSubjectName;

  const tipoAtual = (typeof window.currentMapType !== 'undefined' && window.currentMapType) ? window.currentMapType : 'Natal';
  const tipoFormatado = tipoAtual === 'Natal' ? 'Mapa Natal' : `Mapa de ${tipoAtual}`;

  /* CABEÇALHO (nome, data, local, zodíaco, natividade, Dia/Hora) — o mesmo
     desenho usado por TODAS as ferramentas (ver montarCabecalhoMandalaGrupoSVG). */
  // marcadores: na TELA o cabeçalho não fica na imagem (vive na barra inferior, ver atualizarCabecalhoBarraMandala); no PNG do Relatório continua
  if (!ferr) svg += '<!--CAB-->' + montarCabecalhoMandalaGrupoSVG(data, headerY, corCabecalhoPng, (typeof selectedHouse1Lot !== 'undefined' && selectedHouse1Lot !== 'ASC') ? selectedHouse1Lot : null) + '<!--/CAB-->';

  /* DESTAQUES DE SIGNO das ferramentas (Profecção, Sinastria): fatia inteira, do centro até raioDestaque do estilo, por baixo de tudo;
     etiquetas em faixa e coroa mais adiante. A ferramenta decide signos e cores; a posição é do estilo. */
  const destaques = (ferr && ferr.destaques) || null;
  const fatiaDestaque = (signIdx, cor) => {
    if (signIdx === null || signIdx === undefined) return '';
    const angInicial = eclToScreenAngle(signIdx * 30, house1RefAbs);
    const passos = 15;
    let d = `M ${cx} ${cy} `;
    for (let s = 0; s <= passos; s++) {
      const p = polarToCart(cx, cy, estiloRoda.raioDestaque, angInicial - (30 * s / passos));
      d += `L ${p.x} ${p.y} `;
    }
    d += 'Z';
    return `<path d="${d}" fill="${cor}"/>`;
  };
  const faixaDestaque = (signIdx, cor, rInterno, rExterno) => {
    if (signIdx === null || signIdx === undefined) return '';
    const angInicial = eclToScreenAngle(signIdx * 30, house1RefAbs);
    const passos = 15;
    const pontosFora = [];
    for (let s = 0; s <= passos; s++) pontosFora.push(polarToCart(cx, cy, rExterno, angInicial - (30 * s / passos)));
    const pontosDentro = [];
    for (let s = passos; s >= 0; s--) pontosDentro.push(polarToCart(cx, cy, rInterno, angInicial - (30 * s / passos)));
    const pontos = pontosFora.concat(pontosDentro);
    const d = pontos.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
    return `<path d="${d}" fill="${cor}"/>`;
  };
  /* A mancha vai ANTES de qualquer linha da roda: é o fundo de tudo, nada do que está embaixo dela pode ficar apagado. */
  const sunItem = outerRingItems.find(it => it.type === 'planet' && it.id === 'Sun');
  if (sunItem && !papiro) {
    const degToPx = (2 * Math.PI * pR) / 360;
    const rSobRaios = degToPx * 15;
    const sunGlowPos = polarToCart(cx, cy, pR, sunItem.aScreen);
    if (ferr) svg += ferr.glowSol(sunGlowPos, rSobRaiosGlow, tinta);
    else svg += `<circle cx="${sunGlowPos.x}" cy="${sunGlowPos.y}" r="${rSobRaios}" fill="url(#combustionGlow)"/>`;
  }
  /* Sol sob os raios no PAPIRO: a mesma mancha, mas "pintada na folha" — uma lavagem de tinta ocre/terracota translúcida (sem o branco-amarelado
     do céu, que não existe no papel). Vale pra toda roda em papiro (Mandala, Profecção, Liberação, Sinastria, Relatório, capa). Raio = o de referência
     (rSobRaiosGlow = 15° do Sol), igual em todos os estilos; a parte de dentro, mais amarela, vai até 9° (combusto: 9/15 = 60% do raio) e a de fora, terracota, de 9° a 15° (sob os raios). Cada mancha leva o próprio gradiente (id único) pra Sinastria desenhar duas rodas na mesma tela. */
  else if (sunItem && papiro) {
    const gid = `combustaoPapiro_${++__combustaoPapiroN}`;
    const posSol = polarToCart(cx, cy, pR, sunItem.aScreen);
    svg += `<defs><radialGradient id="${gid}" cx="50%" cy="50%" r="50%">
        ${combustaoStopsSVG(false, true)}
      </radialGradient></defs><circle cx="${posSol.x}" cy="${posSol.y}" r="${rSobRaiosGlow}" fill="url(#${gid})"/>`;
  }
  if (estiloRoda.preenchimentoSigno) { // cada signo (do miolo ao arco de cima da faixa) pintado em transparência na cor do elemento (por baixo das fatias de nível, que ficam por cima)
    const rF = pR + (estiloRoda.faixaMeia || 9 * LAT_PX_FAIXA) - 4 - (estiloRoda.faixaLinhaLargura || 0);
    const signosComNivel = new Set(((destaques && destaques.fatias) || []).map(f => f.signIdx).filter(v => v !== null && v !== undefined)); // signo com nível já leva a cor do nível: não leva a do elemento
    for (let i = 0; i < 12; i++) {
      if (signosComNivel.has(i)) continue;
      const A = eclToScreenAngle(i * 30, house1RefAbs), a1 = polarToCart(cx, cy, R.Aspects, A), a2 = polarToCart(cx, cy, R.Aspects, A - 30), b1 = polarToCart(cx, cy, rF, A), b2 = polarToCart(cx, cy, rF, A - 30), am = polarToCart(cx, cy, (rF + R.Aspects) / 2, A - 15);
      const corF = temaCeu ? corElemPos(SIGN_ELEMENTS[i], am.x, am.y) : ELEMENT_SIGN_COLORS[SIGN_ELEMENTS[i]];
      svg += `<path d="M${a1.x.toFixed(1)} ${a1.y.toFixed(1)} L${b1.x.toFixed(1)} ${b1.y.toFixed(1)} A${rF} ${rF} 0 0 0 ${b2.x.toFixed(1)} ${b2.y.toFixed(1)} L${a2.x.toFixed(1)} ${a2.y.toFixed(1)} A${R.Aspects} ${R.Aspects} 0 0 1 ${a1.x.toFixed(1)} ${a1.y.toFixed(1)} Z" fill="${corF}" fill-opacity="${estiloRoda.preenchimentoSigno}" stroke="none"/>`;
    }
  }
  if (destaques) (destaques.fatias || []).forEach(f => { svg += fatiaDestaque(f.signIdx, f.cor); });
  /* Onde o planeta está desenhado (mesma conta da coroa da Liberação): serve ao disco e ao traço dos destaques por PLANETA. */
  const posicaoPlanetaDestaque = (id) => {
    const it = outerRingItems.find(x => x.type === 'planet' && x.id === id);
    if (!it) return null;
    const r = pR + (it.eclLat * latPxPerGrau) + (estiloRoda.planetaComDesvio ? (it.rOffset || 0) : 0);
    const ang = estiloRoda.planetaComDesvio ? it.aShift : it.aScreen;
    return { r, ang, p: polarToCart(cx, cy, r, ang) };
  };
  if (destaques) (destaques.discosPlanetas || []).forEach(d => {
    const pos = posicaoPlanetaDestaque(d.id);
    if (pos) svg += `<circle cx="${pos.p.x.toFixed(1)}" cy="${pos.p.y.toFixed(1)}" r="${d.raio}" fill="${d.cor}"/>`;
  });

  if (estiloRoda.faixaZodiaco) {
    // Faixa do zodíaco na eclíptica (por trás de tudo). Fora do Tema Céu a linha da eclíptica é de uma cor só.
    svg += montarBandaZodiacoCeuSVG({
      cx, cy, pR, meia: estiloRoda.faixaMeia || 9 * LAT_PX_FAIXA, ref: house1RefAbs, skyRotation, dia: ceuParams ? ceuParams.dia : 1, tinta,
      elemCores: ELEMENT_SIGN_COLORS, elemCeu: temaCeu ? { duplo: elemDuplo, pos: corElemPos } : null, signElem: SIGN_ELEMENTS, glifos: MONOLINE_ZODIAC_SVGS,
      rTerra: R.Aspects, rAneis: (estiloRoda.faixaMeia ? pR - estiloRoda.faixaMeia + 4 : R.SignSector), semGlifos: !!estiloRoda.faixaSemGlifos, linhaUnica: !!estiloRoda.faixaLinhaUnica, rTermos: estiloRoda.faixaMeia ? null : R.Termos, linhaLargura: window.__linhaLarguraTeste || estiloRoda.faixaLinhaLargura, eclipticaTracejada: !!estiloRoda.eclipticaTracejada, corUnica: temaCeu ? null : goldColor,
      corNumero: temaCeu ? corCalculadoCeu : null, reto: !!estiloRoda.retas // números das casas: o mesmo branco/azul-escuro dos ícones calculados
    });
  }
  if (temaCeu) {
    // Tema Céu: a Terra no miolo (decoração de céu — não existe fora dele, lá o miolo é o disco liso de sempre)
    svg += montarTerraCeuSVG(cx, cy, R.Aspects, 'none', ceuParams.dia, skyRotation); // o contorno do disco é desenhado mais abaixo, na cor adaptativa
  } else {
    svg += `<circle cx="${cx}" cy="${cy}" r="${R.Aspects}" fill="${fundoDiscoEfetivo}"${estiloRoda.mioloPorElemento ? '' : ` stroke="${goldColor}" stroke-width="2"`}/>`;
  }

  const occupiedSigns = new Set();
  PLANETS_DEF.forEach(p => { occupiedSigns.add(Math.floor(pObj[p.id].abs / 30)); });
  occupiedSigns.add(Math.floor((((house1RefAbs % 360) + 360) % 360) / 30)); // a Casa 1 (Ascendente, ou o lote que a ocupa ao girar o mapa) sempre entra nos aspectos, com ou sem planeta nela
  const occupiedArray = Array.from(occupiedSigns);
  for (let i = 0; i < occupiedArray.length; i++) {
    for (let j = i + 1; j < occupiedArray.length; j++) {
      let diff = Math.abs(occupiedArray[i] - occupiedArray[j]);
      if (diff > 6) diff = 12 - diff;
      let col = null;
      if (diff === 6) col = tinta.aspectoOposicao;      // Oposição (laranja)
else if (diff === 4) col = tinta.aspectoTrigono; // Trígono (azul egípcio escuro)
else if (diff === 3) col = tinta.aspectoQuadratura; // Quadratura (terracota)
else if (diff === 2) col = tinta.aspectoSextil; // Sextil (azul egípcio claro)

      if (col) {
        const pt1 = polarToCart(cx, cy, R.Aspects - 4, eclToScreenAngle(occupiedArray[i] * 30 + 15, house1RefAbs));
        const pt2 = polarToCart(cx, cy, R.Aspects - 4, eclToScreenAngle(occupiedArray[j] * 30 + 15, house1RefAbs));
        if (temaCeu) {
          // sobre o chão escuro e o céu claro: as MESMAS cores dos outros temas, com um contorno escuro fininho por baixo
          const corCeu = col;
          svg += `<line x1="${pt1.x}" y1="${pt1.y}" x2="${pt2.x}" y2="${pt2.y}" stroke="rgba(8,14,40,.55)" stroke-width="3.8" stroke-linecap="round"/>`;
          svg += `<line x1="${pt1.x}" y1="${pt1.y}" x2="${pt2.x}" y2="${pt2.y}" stroke="${corCeu}" stroke-width="1.9" stroke-linecap="round"/>`;
        } else {
        svg += `<line x1="${pt1.x}" y1="${pt1.y}" x2="${pt2.x}" y2="${pt2.y}" stroke="${col}" stroke-width="1.8" opacity="0.9"/>`;
        }
      }
    }
  }

  // Tema Céu: as divisas dos termos e da dodecatemória são tracejadas (foram postas ali, não são do céu); os dentinhos ficam sólidos.
  const porSigno = !!estiloRoda.aneisPorSigno; // anéis/dentinhos/divisas de termos e dodecatemória no CAMPO de cada signo, na cor dele
  const tracejadoCeu = estiloRoda.aneisTracejados ? ' stroke-dasharray="6 4"' : '';
  const tracejadoFinoCeu = estiloRoda.aneisTracejados ? ' stroke-dasharray="3 3"' : '';
  /* No Céu os tracejados (anéis, divisas da dodecatemória e dos termos) são BRANCOS — o mesmo "branco" dos ícones calculados: branco-azulado
     abaixo do horizonte (noite) e azul-marinho escuro sobre o céu claro de dia (acima do horizonte), pra continuar legível. Cada peça é
     desenhada duas vezes, uma recortada pela metade de cima do horizonte e outra pela de baixo (os mesmos recortes da linha da eclíptica). */
  const tracejadoAdaptativo = temaCeu; // no Céu TODO traço da estrutura (círculos, divisas dos signos, termos, dodecatemória, dentinhos), em qualquer estilo, usa o branco/azul-tinta adaptativo — nunca o amarelo antigo
  const tintaCimaCeu = tracejadoAdaptativo ? misturarHexCeu('#e6eeff', '#1d3a66', ceuParams.dia) : null;
  const emitirTracejado = (fn, corPadrao) => tracejadoAdaptativo
    ? `<g clip-path="url(#ceuMeiaTela)">${fn(tintaCimaCeu)}</g><g clip-path="url(#ceuMeiaTelaBaixo)">${fn('#e6eeff')}</g>`
    : fn(corPadrao);
  if (!porSigno) svg += emitirTracejado(cor =>
    (nA === 0 ? [[r0, 2]] : bordasAneis.map((rr, k, l) => [rr, (k > 0 && k < l.length - 1) ? 1.5 : 2])
    ).map(([rr, sw]) => `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="none" stroke="${cor}" stroke-width="${sw}"${tracejadoCeu}/>`).join(''), goldColor);

  /* ORDEM DE CAMADAS DA RODA (pedido do astrólogo, 28/09/2026): a
     estrutura da mandala (círculos, raios, dentinhos) sempre por trás
     de tudo; depois as linhas pretas dos eixos ASC/DSC/MC/IC; depois
     todos os ícones por cima. Antes disso a ordem seguia a ordem em
     que cada trecho tinha sido escrito, sem critério — dava pra ver um
     dentinho cortando por cima do triângulo do ASC, por exemplo. Por
     isso os loops que desenhavam linha+ícone juntos (dodecatemória,
     termos) foram separados em duas passadas: uma só de linha aqui,
     outra só de ícone lá embaixo, depois das linhas dos eixos. */

  if (!estiloRoda.faixaZodiaco) { // com a faixa do zodíaco as divisas dos signos são os tracejados da faixa; sem ela (francês, invertido) são estas linhas
  svg += emitirTracejado(cor => {
    let out = '';
    for (let i = 0; i < 12; i++) {
      const pt1 = polarToCart(cx, cy, R.Aspects, eclToScreenAngle(i * 30, house1RefAbs));
      const pt2 = polarToCart(cx, cy, inv ? aBordaDentro : R_OuterLine, eclToScreenAngle(i * 30, house1RefAbs));
      out += `<line x1="${pt1.x}" y1="${pt1.y}" x2="${pt2.x}" y2="${pt2.y}" stroke="${cor}" stroke-width="1.8"/>`;
    }
    return out;
  }, goldColor);
  }
  // Astro Hellenic comum: o círculo do miolo é pintado em 12 arcos, cada signo na cor do seu elemento
  if (estiloRoda.mioloPorElemento) {
    const W = window.__linhaLarguraTeste || estiloRoda.faixaLinhaLargura || 1.6, rA = R.Aspects + W; // arco do miolo com o DOBRO da espessura de cada divisa (as duas vizinhas coladas parecem uma linha só, do dobro); // a linha de baixo do signo faz parte da peça: mesma espessura das laterais, crescendo pra dentro do signo
    for (let i = 0; i < 12; i++) {
      const A = eclToScreenAngle(i * 30, house1RefAbs), q1 = polarToCart(cx, cy, rA, A), q2 = polarToCart(cx, cy, rA, A - 30), qm = polarToCart(cx, cy, rA, A - 15);
      const corArco = temaCeu ? corElemPos(SIGN_ELEMENTS[i], qm.x, qm.y) : ELEMENT_SIGN_COLORS[SIGN_ELEMENTS[i]];
      svg += `<path d="M${q1.x.toFixed(1)} ${q1.y.toFixed(1)} A${rA} ${rA} 0 0 0 ${q2.x.toFixed(1)} ${q2.y.toFixed(1)}" fill="none" stroke="${corArco}" stroke-width="${W * 2}"/>`;
    }
  }
  // contorno do disco do miolo (Céu): mesma cor adaptativa das divisas
  if (temaCeu && !estiloRoda.mioloPorElemento) svg += emitirTracejado(cor => `<circle cx="${cx}" cy="${cy}" r="${R.Aspects}" fill="none" stroke="${cor}" stroke-width="2"/>`, goldColor);

  if (!porSigno && aDod) svg += emitirTracejado(cor => {
    let out = '';
    for (let i = 0; i < 12; i++) {
      for (let d = 0; d < 12; d++) {
        const pt1 = polarToCart(cx, cy, aDod[0], eclToScreenAngle((i * 30) + (d * 2.5), house1RefAbs));
        const pt2 = polarToCart(cx, cy, aDod[1], eclToScreenAngle((i * 30) + (d * 2.5), house1RefAbs));
        out += `<line x1="${pt1.x}" x2="${pt2.x}" y1="${pt1.y}" y2="${pt2.y}" stroke="${cor}"${tracejadoAdaptativo && !inv ? ' stroke-opacity=".75"' : ''} stroke-width="${inv ? 1.2 : 0.8}"${tracejadoFinoCeu}/>`; // invertido: divisas da dodecatemória na mesma cor e espessura das outras linhas
      }
    }
    return out;
  }, inv ? goldColor : tinta.dodecatemoriaLinha);

  if (!porSigno && aTer) svg += emitirTracejado(cor => {
    let out = '';
    for (let s = 0; s < 12; s++) {
      let prev = 0;
      EGYPTIAN_TERMS[s].forEach(term => {
        const pt1 = polarToCart(cx, cy, aTer[0], eclToScreenAngle((s * 30) + prev, house1RefAbs));
        const pt2 = polarToCart(cx, cy, aTer[1], eclToScreenAngle((s * 30) + prev, house1RefAbs));
        out += `<line x1="${pt1.x}" y1="${pt1.y}" x2="${pt2.x}" y2="${pt2.y}" stroke="${cor}" stroke-width="1.2"${tracejadoFinoCeu}/>`;
        prev = term.deg;
      });
    }
    return out;
  }, goldColor);

  if (aDec && !porSigno) svg += emitirTracejado(cor => { // divisas dos decanos (de 10° em 10°)
    let out = '';
    for (let k = 0; k < 36; k++) {
      const ang = eclToScreenAngle(k * 10, house1RefAbs), a = polarToCart(cx, cy, aDec[0], ang), b = polarToCart(cx, cy, aDec[1], ang);
      out += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${cor}" stroke-width="1.2"${tracejadoFinoCeu}/>`;
    }
    return out;
  }, goldColor);

  // Régua de graus. No invertido ela faz parte do círculo da borda de dentro dos termos, então tem a MESMA cor dele (no Céu, o branco/azul-tinta
  // adaptativo); nos outros estilos continua na cor de sempre.
  const reguaTermos = cor => {
    let out = '';
    for (let deg = 0; deg < 360; deg++) {
      const aScreen = eclToScreenAngle(deg, house1RefAbs);
      const tickLen = inv ? ((deg % 10 === 0) ? 18 : ((deg % 5 === 0) ? 12 : 7)) : ((deg % 10 === 0) ? 12 : ((deg % 5 === 0) ? 8 : 4));
      const rRegua = inv ? aBordaDentro : R.Termos; // invertido: a régua de graus fica na borda de dentro dos termos, dentinhos pra dentro (os fios dos planetas chegam nela)
      const p1 = polarToCart(cx, cy, rRegua, aScreen);
      const p2 = polarToCart(cx, cy, estiloRoda.reguaTermosPraFora ? rRegua + tickLen : rRegua - tickLen, aScreen);
      out += `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${cor}" stroke-width="${deg % 10 === 0 ? 1.5 : 0.8}"/>`;
    }
    return out;
  };
  if (!porSigno) svg += emitirTracejado(reguaTermos, goldColor); // dentinho = mesma cor da linha a que pertence (nos Astro Hellenic e no Comum, no Céu, o branco/azul-tinta adaptativo)

  // Régua do anel SignSector (dentinhos pra dentro): no invertido não existe; nos Astro Hellenic tem a mesma cor do círculo (adaptativo no Céu)
  const reguaSignos = cor => {
    let out = '';
    for (let deg = 0; deg < 360; deg++) {
      const aScreen = eclToScreenAngle(deg, house1RefAbs);
      const tickLen = (deg % 10 === 0) ? 10 : ((deg % 5 === 0) ? 6 : 3);
      const p1 = polarToCart(cx, cy, R.SignSector, aScreen);
      const p2 = polarToCart(cx, cy, R.SignSector - tickLen, aScreen);
      out += `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${cor}" stroke-width="${deg % 10 === 0 ? 1.2 : 0.6}"/>`;
    }
    return out;
  };
  if (!inv && !porSigno) svg += emitirTracejado(reguaSignos, goldColor);

  /* TERMOS E DODECATEMÓRIAS POR SIGNO (esboço): eles fazem parte do signo, então ficam no CAMPO dele, na cor do elemento, e acompanham o contorno
     da faixa do zodíaco (que deixa INS graus de folga de cada lado — o "vãozinho" entre um signo e o outro). Tudo que cai nessa folga não é desenhado. */
  if (porSigno) {
    const INS = 0; // sem vão entre os signos: os campos se encostam e as duas laterais ficam coladas, cada uma na cor do seu signo
    for (let i = 0; i < 12; i++) {
      const blocoSigno = (cor) => { let svg = ''; // (svg local: a peça do signo sai inteira, numa cor só, e no Céu é desenhada uma vez por metade)
      const A = eclToScreenAngle(i * 30, house1RefAbs), a1 = A - INS, a2 = A - 30 + INS;
      const P = (rr, a) => polarToCart(cx, cy, rr, a);
      // contorno do campo: arcos (borda de dentro, entre os anéis e borda de fora) e as duas laterais
      (nA === 0 ? [r0] : bordasAneis).forEach((rr, k, lista) => {
        const s = P(rr, a1), e = P(rr, a2);
        svg += `<path d="M${s.x.toFixed(1)} ${s.y.toFixed(1)} A${rr} ${rr} 0 0 0 ${e.x.toFixed(1)} ${e.y.toFixed(1)}" fill="none" stroke="${cor}" stroke-width="${(k > 0 && k < lista.length - 1) ? 1.5 : 2}"${tracejadoCeu}/>`;
      });
      // divisas dos decanos (10° e 20° do signo)
      if (aDec) for (let d = 1; d < 3; d++) { const ang = eclToScreenAngle(i * 30 + d * 10, house1RefAbs), s = P(aDec[0], ang), e = P(aDec[1], ang); svg += `<line x1="${s.x.toFixed(1)}" y1="${s.y.toFixed(1)}" x2="${e.x.toFixed(1)}" y2="${e.y.toFixed(1)}" stroke="${cor}" stroke-width="1.2"${tracejadoFinoCeu}/>`; }
      [[a1, a2], [a2, a1]].forEach(([ang, pra]) => { // cada lateral deslocada meia largura pra dentro do signo (a vizinha faz o mesmo do outro lado): coladas, sem vão
        const s = P(R.SignSector, ang), e = P(R.Termos, ang), n = Math.hypot(e.x - s.x, e.y - s.y) || 1;
        let nx = -(e.y - s.y) / n, ny = (e.x - s.x) / n;
        const l1 = P(R.SignSector + 20, pra), l0 = P(R.SignSector + 20, ang);
        if ((l1.x - l0.x) * nx + (l1.y - l0.y) * ny < 0) { nx = -nx; ny = -ny; }
        svg += `<line x1="${(s.x + nx).toFixed(1)}" y1="${(s.y + ny).toFixed(1)}" x2="${(e.x + nx).toFixed(1)}" y2="${(e.y + ny).toFixed(1)}" stroke="${cor}" stroke-width="2"${tracejadoCeu}/>`; });
      // divisas da dodecatemória (de 2,5° em 2,5°, só as de dentro do signo)
      if (aDod) for (let d = 1; d < 12; d++) { const ang = eclToScreenAngle(i * 30 + d * 2.5, house1RefAbs), s = P(aDod[0], ang), e = P(aDod[1], ang); svg += `<line x1="${s.x.toFixed(1)}" y1="${s.y.toFixed(1)}" x2="${e.x.toFixed(1)}" y2="${e.y.toFixed(1)}" stroke="${cor}" stroke-width="1.2"${tracejadoFinoCeu}/>`; }
      // divisas dos termos (só as de dentro do signo)
      let prev = 0;
      if (aTer) EGYPTIAN_TERMS[i].forEach(term => { if (prev > 0) { const ang = eclToScreenAngle(i * 30 + prev, house1RefAbs), s = P(aTer[0], ang), e = P(aTer[1], ang); svg += `<line x1="${s.x.toFixed(1)}" y1="${s.y.toFixed(1)}" x2="${e.x.toFixed(1)}" y2="${e.y.toFixed(1)}" stroke="${cor}" stroke-width="1.2"${tracejadoFinoCeu}/>`; } prev = term.deg; });
      // dentinhos de grau: os dos graus 1 a 29 (o 0 cai na folga entre os signos); de dentro (pra dentro) e de fora (pra fora)
      for (let g = 1; g < 30; g++) {
        const ang = eclToScreenAngle(i * 30 + g, house1RefAbs);
        const lenT = (g % 10 === 0) ? 12 : ((g % 5 === 0) ? 8 : 4), lenS = (g % 10 === 0) ? 10 : ((g % 5 === 0) ? 6 : 3);
        const t1 = P(R.Termos, ang), t2 = P(R.Termos + lenT, ang), s1 = P(R.SignSector, ang), s2 = P(R.SignSector - lenS, ang);
        svg += `<line x1="${t1.x}" y1="${t1.y}" x2="${t2.x}" y2="${t2.y}" stroke="${cor}" stroke-width="${g % 10 === 0 ? 1.5 : 0.8}"/>`;
        svg += `<line x1="${s1.x}" y1="${s1.y}" x2="${s2.x}" y2="${s2.y}" stroke="${cor}" stroke-width="${g % 10 === 0 ? 1.2 : 0.6}"/>`;
      }
      return svg; };
      svg += elemDuplo(SIGN_ELEMENTS[i], blocoSigno);
    }
  }


  const rPontaEixo = inv ? bordaFora : (estiloRoda.raioDestaque || R_OuterLine); // os eixos vão até o fim do desenho, não param na eclíptica
  const ascPt = polarToCart(cx, cy, rPontaEixo, eclToScreenAngle(ascAbs, house1RefAbs));
  const dscPt = polarToCart(cx, cy, rPontaEixo, (eclToScreenAngle(ascAbs, house1RefAbs) + 180) % 360);
  svg += `<line x1="${ascPt.x}" y1="${ascPt.y}" x2="${dscPt.x}" y2="${dscPt.y}" stroke="${temaCeu ? '#ffffff' : (epoca ? pal.ocre : tinta.inkForte)}" stroke-width="2.5"${estiloRoda.eixosTracejados ? ' stroke-dasharray="9 6"' : ''}/>`; // Tema Céu: branca tracejada (não faz parte do céu, foi "posta" por cima)

  const mcPt = polarToCart(cx, cy, rPontaEixo, eclToScreenAngle(mcAbs, house1RefAbs));
  const icPt = polarToCart(cx, cy, rPontaEixo, (eclToScreenAngle(mcAbs, house1RefAbs) + 180) % 360);
  svg += `<line x1="${mcPt.x}" y1="${mcPt.y}" x2="${icPt.x}" y2="${icPt.y}" stroke="${temaCeu ? '#ffffff' : (epoca ? pal.ocre : tinta.inkForte)}" stroke-width="2.5"${estiloRoda.eixosTracejados ? ' stroke-dasharray="9 6"' : ''}/>`;

  /* A PARTIR DAQUI SÓ ÍCONE — nada de linha/dentinho novo abaixo disso,
     pra manter a estrutura da roda sempre por trás. */

     /* DESENHO DOS 4 EIXOS NA PARTE INTERNA (ENCUSTADOS NO ANEL) */
  const rEixoInterno = inv ? estiloRoda.raioAngulos : R.SignSector - 12; // Posiciona as bolinhas encostadas por dentro do anel dos signos (aprox. 203px)

  const eixosInternos = [
    { label: "ASC", deg: ascAbs, color: epoca ? TERRACOTA : tinta.inkForte },
    { label: "DSC", deg: (ascAbs + 180) % 360, color: epoca ? TERRACOTA : tinta.inkForte },
    { label: "MC",  deg: mcAbs, color: epoca ? TERRACOTA : tinta.inkForte },
    { label: "IC",  deg: (mcAbs + 180) % 360, color: epoca ? TERRACOTA : tinta.inkForte }
  ];

  /* Icone novo: um triangulo so (getIconeFragmento('outro','angulo')),
     desenhado por padrao apontando pra esquerda (180deg) - por isso a
     rotacao aplicada e sempre (aScreen - 180), pra ele apontar pro
     angulo certo de CADA mapa (ASC/DSC nem sempre caem exatamente em
     180/0deg quando a casa 1 usa um Lote como referencia em vez do
     ASC, e MC/IC quase nunca caem exatamente em 270/90deg). */

  /* Retículo tracejado em volta dos ícones calculados (não são corpos do céu): faz parte do ESTILO, em qualquer tema. No Céu os
     ícones já o desenham (iconeCalculadoCeuSVG/iconeAnguloCeuSVG, que recebem semReticulo); nos outros temas desenha-se aqui, na tinta do tema. */
  /* No estilo reto o retículo tracejado vira uma SOMBRA translúcida embaixo do ícone (dois discos leves, sem filtro/blur pra sair igual em PNG e PDF):
     no papiro, o azul-quase-preto da tinta de escrever; nos outros temas, a própria tinta do tema. */
  const sombraIcone = (r, cor) => `<circle cx="0" cy="0" r="${r + 3}" fill="${cor}" fill-opacity=".07"/><circle cx="0" cy="0" r="${r}" fill="${cor}" fill-opacity=".13"/>`;
  const reticuloTinta = (r, cor) => !estiloRoda.reticulosTracejados ? '' : estiloRoda.retas ? sombraIcone(r, papiro ? (cor === PRETO_TINTA ? PRETO_TINTA : COR_TINTA_SOMBRA) : cor) : `<circle cx="0" cy="0" r="${r}" fill="none" stroke="${cor}" stroke-opacity=".75" stroke-width="1.3" stroke-dasharray="3 4"/>`;
  const semReticuloCeu = estiloRoda.reticulosTracejados ? (estiloRoda.retas ? 'reto' : false) : true; // true = sem retículo; 'reto' = retículo em traço liso

  eixosInternos.forEach(eixo => {
    const aScreen = eclToScreenAngle(eixo.deg, house1RefAbs);
    const pPos = polarToCart(cx, cy, rEixoInterno, aScreen);
    if (temaCeu) {
      // mesmo estilo dos nodos/lotes: triângulo em traço claro dentro de um retículo tracejado
      const cor = corCalculadoCeu(pPos.x, pPos.y);
      svg += `<g transform="translate(${pPos.x}, ${pPos.y})">${iconeAnguloCeuSVG(aScreen, cor, eixo.label, semReticuloCeu)}
        <text x="0" y="29" font-size="8" font-weight="bold" fill="${tinta.inkPlaneta}" text-anchor="middle" stroke="${tinta.halo}" stroke-width="3" paint-order="stroke fill">${formatDegMin(eixo.deg)}</text>
      </g>`;
      return;
    }
    const anguloFrag = getIconeFragmento('outro', 'angulo', undefined, papiro ? COR_TINTA_OCRE : undefined);
    const anguloFundo = papiro ? '' : getIconeFundoSilhueta('outro', 'angulo', fundoPainelClaro());

    svg += `<g transform="translate(${pPos.x}, ${pPos.y})">${reticuloTinta(21, papiro ? COR_TINTA_OCRE : tinta.inkForte)}
      <g transform="scale(0.4) translate(-50, -50) rotate(${aScreen - 180} 50 50)">${anguloFundo}${anguloFrag}</g>
      <text x="0" y="3.5" font-size="6.5" font-weight="900" fill="${eixo.color}" text-anchor="middle" stroke="${tinta.halo}" stroke-width="1.8" paint-order="stroke fill">${eixo.label}</text>
      <text x="0" y="24" font-size="8" font-weight="bold" fill="${tinta.inkPlaneta}" text-anchor="middle" stroke="${tinta.halo}" stroke-width="3" paint-order="stroke fill">${formatDegMin(eixo.deg)}</text>
    </g>`;
  });

  const refSignIdx = Math.floor(house1RefAbs / 30);
  if (!estiloRoda.faixaZodiaco || estiloRoda.faixaSemGlifos) { // com a faixa do zodíaco os números e glifos dos signos ficam na faixa (exceto no Astro Hellenic comum, onde ficam por dentro)
  for (let i = 0; i < 12; i++) {
    const aMid = eclToScreenAngle((i * 30) + 15, house1RefAbs);
    const pNum = polarToCart(cx, cy, inv ? estiloRoda.signos.numero : 122, aMid);
    svg += `<text x="${pNum.x}" y="${pNum.y + 5}" font-family="'Architects Daughter'" font-size="15" font-weight="bold" fill="${temaCeu ? corCalculadoCeu(pNum.x, pNum.y) : tinta.douradoCasas}" text-anchor="middle" stroke="${tinta.halo}" stroke-width="4" paint-order="stroke fill">${((i - refSignIdx + 12) % 12) + 1}</text>`;

    const pSym = polarToCart(cx, cy, inv ? estiloRoda.signos.glifo : 166, aMid);
    const gT = inv ? estiloRoda.signos.glifoTam : 34;
    svg += `<svg x="${pSym.x - gT / 2}" y="${pSym.y - gT / 2}" width="${gT}" height="${gT}" viewBox="0 0 64 64" style="color: ${corElemPos(SIGN_ELEMENTS[i], pSym.x, pSym.y)};">${MONOLINE_ZODIAC_SVGS[i]}</svg>`;
  }
  }

  if (aDod) for (let i = 0; i < 12; i++) {
    for (let d = 0; d < 12; d++) {
      const pDod = polarToCart(cx, cy, (aDod[0] + aDod[1]) / 2, eclToScreenAngle((i * 30) + (d * 2.5) + 1.25, house1RefAbs));
      svg += `<svg x="${pDod.x - 5.5}" y="${pDod.y - 5.5}" width="11" height="11" viewBox="0 0 64 64" style="color: ${corElemPos(SIGN_ELEMENTS[(i + d) % 12], pDod.x, pDod.y)};">${MONOLINE_ZODIAC_SVGS[(i + d) % 12]}</svg>`;
    }
  }

  /* term.p e so o glifo Unicode ("♃" etc) - de-para pro id do planeta
     que o icone novo dos termos usa. So os 5 regentes de termo egipcio
     (nunca Sol/Lua) entram aqui. */
  const TERMO_PLANET_BY_SYMBOL = { '♃': 'Jupiter', '♀': 'Venus', '☿': 'Mercury', '♂': 'Mars', '♄': 'Saturn' };
  const termoIconTamanho = 18;

  if (aTer) for (let s = 0; s < 12; s++) {
    let prev = 0;
    EGYPTIAN_TERMS[s].forEach(term => {
      const pTerm = polarToCart(cx, cy, (aTer[0] + aTer[1]) / 2, eclToScreenAngle((s * 30) + (prev + term.deg) / 2, house1RefAbs));
      const termoPlanetId = TERMO_PLANET_BY_SYMBOL[term.p];
      // papiro: ícones dos termos em ocre (como os eixos); Céu: o amarelo de sempre
      const termoSvg = getIconeTermoSVG(termoPlanetId, termoIconTamanho, epoca ? pal.ocre : goldColor)
        .replace('<svg ', `<svg x="${pTerm.x - termoIconTamanho / 2}" y="${pTerm.y - termoIconTamanho / 2}" `);
      svg += termoSvg;
      prev = term.deg;
    });
  }

  /* DECANOS: 36 ícones (3 por signo) no anel mais interno, os planetas na ordem caldaica a partir de Marte no 1º decano de Áries
     (Marte, Sol, Vênus, Mercúrio, Lua, Saturno, Júpiter, e de novo). Mesma cor dos ícones dos termos. */
  if (aDec) {
    const DECANO_PLANETAS = ['Mars', 'Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter'];
    const decanoIconTamanho = 16;
    for (let k = 0; k < 36; k++) {
      const pDec = polarToCart(cx, cy, (aDec[0] + aDec[1]) / 2, eclToScreenAngle(k * 10 + 5, house1RefAbs));
      svg += getIconeTermoSVG(DECANO_PLANETAS[k % 7], decanoIconTamanho, epoca ? pal.ocre : goldColor)
        .replace('<svg ', `<svg x="${pDec.x - decanoIconTamanho / 2}" y="${pDec.y - decanoIconTamanho / 2}" `);
    }
  }

  /* ETIQUETAS: faixas sólidas na borda externa, uma ao lado da outra (de/ate = deslocamento a partir de raioDestaque). */
  if (destaques) (destaques.faixas || []).forEach(f => { svg += faixaDestaque(f.signIdx, f.cor, estiloRoda.raioDestaque + f.de, estiloRoda.raioDestaque + f.ate); });
  if (destaques) (destaques.marcasPlanetas || []).forEach(m => {
    const pos = posicaoPlanetaDestaque(m.id);
    if (!pos) return;
    const rI = estiloRoda.raioDestaque + m.de, rE = estiloRoda.raioDestaque + m.ate;
    const meio = (m.largura / ((rI + rE) / 2)) * 180 / Math.PI / 2; // meia largura, em graus, na altura do traço
    const passos = 6, pf = [], pd = [];
    for (let s = 0; s <= passos; s++) pf.push(polarToCart(cx, cy, rE, pos.ang - meio + (2 * meio * s / passos)));
    for (let s = passos; s >= 0; s--) pd.push(polarToCart(cx, cy, rI, pos.ang - meio + (2 * meio * s / passos)));
    svg += `<path d="${pf.concat(pd).map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')} Z" fill="${m.cor}"/>`;
  });
  if (destaques && destaques.depoisDasFaixas) svg += destaques.depoisDasFaixas({ cx, cy, house1RefAbs, raioDestaque: estiloRoda.raioDestaque, lotes, tinta });


  /* item.lotType vem de calculateSevenLots() como o planeta regente do
     lote ("venus", "mercury"...) pra fortune/spirit, que ja tem nome
     proprio. Os icones novos (planetIcons.js) usam o nome do lote em
     si, entao precisa desse de-para. */
  const LOTE_ICON_KEY = {
    fortune: 'fortune', spirit: 'spirit', venus: 'eros',
    mercury: 'necessity', mars: 'courage', jupiter: 'victory', saturn: 'nemesis'
  };

  const corCalc = epoca ? PRETO_TINTA : tinta.inkForte; // cor dos pontos calculados (lotes, nodos, sizígia)

  /* NÚMEROS DOS GRAUS SEM SE SOBREPOR: os ícones ficam sempre no lugar exato (mostram onde cada um está); só o número do grau procura
     outro lugar perto (do lado, mais abaixo, em cima) quando o de baixo bateria em outro número ou em outro ícone. Quem não bate fica como sempre. */
  {
    const discos = [], caixas = [], pos = [];
    outerRingItems.forEach((item, i) => {
      let p, r, fs, dy0;
      if (item.type === 'planet') {
        const rP = pR + (item.eclLat * latPxPerGrau) + (estiloRoda.planetaComDesvio ? (item.rOffset || 0) : 0);
        p = polarToCart(cx, cy, rP, estiloRoda.planetaComDesvio ? item.aShift : item.aScreen); r = temaCeu ? 14 : 18; fs = 10.5; dy0 = 27;
      } else {
        p = polarToCart(cx, cy, (item.type === 'lot' ? estiloRoda.raioLotes : pR) + (item.rOffset || 0), item.aShift); r = 12; fs = 8;
        dy0 = item.type === 'lot' ? 17 : item.type === 'syzygy' ? 21 : 19;
      }
      pos[i] = { p, r, fs, dy0 };
      discos.push({ x: p.x, y: p.y, r, i });
    });
    eixosInternos.forEach(e => {
      const a = polarToCart(cx, cy, rEixoInterno, eclToScreenAngle(e.deg, house1RefAbs));
      discos.push({ x: a.x, y: a.y, r: 14, i: -1 });
      caixas.push({ x1: a.x - 20, x2: a.x + 20, y1: a.y + 29 - 9, y2: a.y + 29 + 3 });
    });
    const bate = (c, dono) => caixas.some(b => c.x1 < b.x2 && c.x2 > b.x1 && c.y1 < b.y2 && c.y2 > b.y1) ||
      discos.some(d => d.i !== dono && Math.max(c.x1 - d.x, 0, d.x - c.x2) ** 2 + Math.max(c.y1 - d.y, 0, d.y - c.y2) ** 2 < d.r * d.r);
    const ordem = outerRingItems.map((it, i) => i).sort((a, b) => (outerRingItems[a].type === 'planet' ? 0 : 1) - (outerRingItems[b].type === 'planet' ? 0 : 1));
    ordem.forEach(i => {
      const it = outerRingItems[i], q = pos[i];
      const txt = formatDegMin(it.deg) + (it.retro ? ' ℞' : '') + (it.fase ? ' ' + it.fase : '');
      const w = txt.length * q.fs * 0.6 + 4;
      const cands = [];
      [0, 12, 24, 36].forEach(ex => [0, 1, -1, 2, -2, 3, -3, 4, -4].forEach(k => cands.push({ dx: k * 12, dy: q.dy0 + ex })));
      cands.push({ dx: 0, dy: -(q.r + 8) }, { dx: 12, dy: -(q.r + 8) }, { dx: -12, dy: -(q.r + 8) });
      cands.forEach(c => { c.custo = Math.abs(c.dx) * 0.8 + Math.abs(c.dy - q.dy0); });
      cands.sort((a, b) => a.custo - b.custo);
      let esc = cands.find(c => {
        const x = q.p.x + c.dx, y = q.p.y + c.dy;
        return !bate({ x1: x - w / 2, x2: x + w / 2, y1: y - q.fs, y2: y + 3 }, i);
      }) || cands[0];
      it.rotDx = esc.dx; it.rotDy = esc.dy;
      const x = q.p.x + esc.dx, y = q.p.y + esc.dy;
      caixas.push({ x1: x - w / 2, x2: x + w / 2, y1: y - q.fs, y2: y + 3 });
    });
  }
  outerRingItems.forEach(item => {
    if (item.type === 'planet') return;

    const raioEfetivo = (item.type === 'lot' ? estiloRoda.raioLotes : pR) + (item.rOffset || 0);

    // Fio do ponto até os dentinhos de grau: lotes → régua do anel indicado em fioLoteDe (se o estilo tiver); o resto → régua do anel dos termos
    const fioLoteMiolo = inv && item.type === 'lot' && estiloRoda.fioLoteDe; // lotes do Astro Hellenic comum: encostados no miolo, fio pra dentro
    const rFioPadrao = fioLoteMiolo ? R[estiloRoda.fioLoteDe] : inv ? aBordaDentro : R[(item.type === 'lot' && estiloRoda.fioLoteDe) ? estiloRoda.fioLoteDe : estiloRoda.fioPlanetaDe];
    const rFio = fioLoteMiolo ? rFioPadrao : rFioAtravessa(raioEfetivo, rFioPadrao); // lotes colados no miolo não chegam aos anéis: ficam como estão
    const fioPraFora = (inv && !fioLoteMiolo && rFio < raioEfetivo) || rFio > raioEfetivo; // anel por fora do ponto: o fio sai pra fora; por dentro: pra dentro
    const p1 = polarToCart(cx, cy, rFio, item.aScreen);
    const dFio = item.type === 'lot' ? 12 : 19;
    const p2 = polarToCart(cx, cy, fioPraFora ? raioEfetivo + dFio : raioEfetivo - dFio, item.aShift); // invertido: o fio vai pra fora, até o dentinho do grau
    svg += `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${epoca ? PRETO_TINTA : item.color}" stroke-width="1.2"/>`; // lotes/nodos/sizígia: preto sobre papiro

    const pPos = polarToCart(cx, cy, raioEfetivo, item.aShift);

    /* Fundo clarinho fixo (não muda com o tema) atrás dos ícones simples:
       vários deles (Necessidade/Eros, os nodos, o ângulo) têm partes só
       de contorno, sem preenchimento — sem esse fundo, um traço azul
       escuro fica invisível em cima do disco escuro do tema escuro, ou
       da faixa roxa do tema "Ver Céu" mesmo no tema claro. */
    if (item.type === "node") {
      const nodeKey = (item.label === '☊') ? 'northNode' : 'southNode';
      svg += `<g transform="translate(${pPos.x}, ${pPos.y})">
        ${temaCeu ? iconeCalculadoCeuSVG('outro', nodeKey, corCalculadoCeu(pPos.x, pPos.y), true, semReticuloCeu) : `${reticuloTinta(14, corCalc)}${papiro ? '' : '<circle cx="0" cy="0" r="11" fill="' + fundoPainelClaro() + '"/>'}
        <g transform="scale(0.22) translate(-50, -50)">${getIconeFragmento('outro', nodeKey, undefined, papiro ? PRETO_TINTA : undefined)}</g>`}
        <text x="${item.rotDx}" y="${item.rotDy}" font-size="8" font-weight="bold" fill="${corCalc}" text-anchor="middle" stroke="${tinta.halo}" stroke-width="3" paint-order="stroke fill">${formatDegMin(item.deg)}</text>
      </g>`;
    } else if (item.type === "syzygy") {
      svg += `<g transform="translate(${pPos.x}, ${pPos.y})">
        ${temaCeu ? iconeCalculadoCeuSVG('outro', 'sizigia', corCalculadoCeu(pPos.x, pPos.y), true, semReticuloCeu) : `${reticuloTinta(14, corCalc)}${papiro ? '' : '<circle cx="0" cy="0" r="11" fill="' + fundoPainelClaro() + '"/>'}
        <g transform="scale(0.22) translate(-50, -50)">${getIconeFragmento('outro', 'sizigia', undefined, papiro ? PRETO_TINTA : undefined)}</g>`}
        <text x="${item.rotDx}" y="${item.rotDy}" font-size="8" font-weight="bold" fill="${corCalc}" text-anchor="middle" stroke="${tinta.halo}" stroke-width="3" paint-order="stroke fill">${formatDegMin(item.deg)}</text>
      </g>`;
    } else if (item.type === "lot" && item.selo) { // lotes de Valens: círculo com o nome escrito dentro (como os selos da Calculadora de Lotes)
      const corSelo = temaCeu ? corCalculadoCeu(pPos.x, pPos.y) : corCalc;
      svg += `<g transform="translate(${pPos.x}, ${pPos.y})">
        <circle cx="0" cy="0" r="11" fill="${(temaCeu || papiro) ? 'none' : fundoPainelClaro()}" stroke="${corSelo}" stroke-width="1.5"/>
        <text x="0" y="2.6" font-size="${item.selo.length > 3 ? 7 : 8.4}" font-weight="800" font-family="'Architects Daughter'" fill="${corSelo}" text-anchor="middle">${item.selo}</text>
        <text x="${item.rotDx}" y="${item.rotDy}" font-size="8" font-weight="bold" fill="${corCalc}" text-anchor="middle" stroke="${tinta.halo}" stroke-width="3" paint-order="stroke fill">${formatDegMin(item.deg)}</text>
      </g>`;
    } else if (item.type === "lot") {
      const loteKey = LOTE_ICON_KEY[item.lotType] || 'fortune';
      svg += `<g transform="translate(${pPos.x}, ${pPos.y})">
        ${temaCeu ? iconeCalculadoCeuSVG('lote', loteKey, corCalculadoCeu(pPos.x, pPos.y), false, semReticuloCeu) : `${reticuloTinta(14, corCalc)}${papiro ? '' : '<circle cx="0" cy="0" r="11" fill="' + fundoPainelClaro() + '"/>'}
        <g transform="scale(0.22) translate(-50, -50)">${getIconeFragmento('lote', loteKey, undefined, papiro ? PRETO_TINTA : undefined)}</g>`}
        <text x="${item.rotDx}" y="${item.rotDy}" font-size="8" font-weight="bold" fill="${corCalc}" text-anchor="middle" stroke="${tinta.halo}" stroke-width="3" paint-order="stroke fill">${formatDegMin(item.deg)}</text>
      </g>`;
    }
  });

  /* 3. CAMADA 3: OS 7 PLANETAS CLÁSSICOS, NA ORDEM CALDAICA
     (do mais distante da Terra para o mais próximo). Assim, quando um
     planeta está "sob os raios" e por isso sobreposto ao Sol (ou a outro
     planeta), quem fica na frente é sempre o corpo mais próximo da Terra —
     exatamente como no céu real, onde o mais distante fica encoberto. */
  const ORDEM_CALDAICA = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];

  outerRingItems
    .filter(item => item.type === 'planet')
    .sort((a, b) => ORDEM_CALDAICA.indexOf(a.id) - ORDEM_CALDAICA.indexOf(b.id))
    .forEach(item => {
      const corMarca = epoca ? TERRACOTA : '#dc2626'; // ℞ e M/V: o mesmo vermelho
      let retroSymbol = (item.retro ? `<tspan fill="${corMarca}" font-weight="900"> ℞</tspan>` : '') + (item.fase ? `<tspan fill="${corMarca}" font-weight="900"> ${item.fase}</tspan>` : '');
      const estiloGrau = `font-size="10.5" font-weight="800" fill="${tinta.inkPlaneta}" text-anchor="middle" stroke="${tinta.halo}" stroke-width="3.5" paint-order="stroke fill"`;

      /* POSIÇÃO (formato): no estilo Astro Hellenic o planeta fica sempre na posição real (ângulo da longitude, raio da
         latitude), sem desvio nem empilhamento, e o fio sai do disco do miolo (R.Aspects); no francês ele pode ser
         empurrado (aShift/rOffset, pra conjunções coladas) e o fio sai do anel dos termos (R.Termos). */
      const rPonto = pR + (item.eclLat * latPxPerGrau) + (estiloRoda.planetaComDesvio ? (item.rOffset || 0) : 0);
      const aPonto = estiloRoda.planetaComDesvio ? item.aShift : item.aScreen;
      const pPonto = polarToCart(cx, cy, rPonto, aPonto);
      const recuoFio = temaCeu ? 10 : 19; // o ponto de luz é menor que o ícone
      const p1c = polarToCart(cx, cy, rFioAtravessa(rPonto, inv ? aBordaDentro : R[estiloRoda.fioPlanetaDe]), item.aScreen);
      const p2c = polarToCart(cx, cy, inv ? rPonto + recuoFio : rPonto - recuoFio, aPonto);
      if (!inv || rPonto + recuoFio < aBordaDentro) svg += `<line x1="${p1c.x}" y1="${p1c.y}" x2="${p2c.x}" y2="${p2c.y}" stroke="${tinta.linhaConectora}" stroke-width="1.2"/>`;

      /* PINTURA (tema): no Céu o planeta é um ponto de luz com o glifo ACIMA e o grau ABAIXO; nos outros temas é o
         ícone do tema (esférico/simples/tinta) com o grau abaixo. */
      if (temaCeu) {
        const pGlifo = { x: pPonto.x, y: pPonto.y - 34 };
        // Acima do horizonte (metade de cima do referencial girado) vale o dia/noite do Sol.
        const rad = -skyRotation * Math.PI / 180, dx = pPonto.x - cx, dy = pPonto.y - cy;
        const yRot = dx * Math.sin(rad) + dy * Math.cos(rad);
        const elong = (((pObj.Moon.abs - pObj.Sun.abs) % 360) + 360) % 360;
        svg += desenharPlanetaCeuSVG({
          id: item.id, x: pPonto.x, y: pPonto.y, gx: pGlifo.x, gy: pGlifo.y,
          dia: ceuParams.dia, noCeu: yRot < 0, elevacao: ceuParams.elevacao,
          luaFrac: (1 - Math.cos(elong * Math.PI / 180)) / 2, luaCrescente: elong < 180,
          luaInvertida: (currentGeo && currentGeo.lat < 0)
        });
        svg += `<text x="${(pPonto.x + item.rotDx).toFixed(1)}" y="${(pPonto.y + item.rotDy).toFixed(1)}" ${estiloGrau}>${formatDegMin(item.deg)}${retroSymbol}</text>`;
        if (kuriosId === item.id) svg += marcaKuriosSVG(pPonto.x + item.rotDx, pPonto.y + item.rotDy + 14, 20, corAzulEgipcioClaro(), tinta.halo);
        return;
      }

      svg += `<g transform="translate(${pPonto.x}, ${pPonto.y})">
        <g transform="scale(0.36) translate(-50, -50)">${papiro ? getIconeFragmento('planeta', item.id, data) : (ferr ? ferr.fragmentoPlaneta(item.id) : planetIconFragment(item.id))}</g>
        <text x="${item.rotDx}" y="${item.rotDy}" ${estiloGrau}>${formatDegMin(item.deg)}${retroSymbol}</text>
        ${kuriosId === item.id ? marcaKuriosSVG(item.rotDx, item.rotDy + 14, 20, corAzulEgipcioClaro(), tinta.halo) : ''}
      </g>`;
    });

  estrelasMarcadas.forEach(est => {
    const rBorda = estiloRoda.raioDestaque || 498;
    const raioEstrelaFora = raioEstrelaDe(est);
    // O ponto e o nome (2 linhas ao lado) têm que caber na área da roda, acima do cabeçalho: se a latitude da estrela a jogaria para fora, ela chega mais perto da roda, nunca para dentro dela.
    const angE = angEstrelaDe(est);
    let rEst = raioEstrelaFora;
    const cabe = (r, baixo) => { const q = polarToCart(cx, cy, r, angE); return q.y - 12 >= 2 && q.y + baixo <= headerY - 2 && q.x >= 8 && q.x <= cx * 2 - 8; };
    const rMin = rBorda + 14;
    let doisLinhas = true;
    while (rEst > rMin && !cabe(rEst, 30)) rEst -= 2;
    if (!cabe(rEst, 30)) { doisLinhas = false; rEst = Math.max(rMin, raioEstrelaFora); while (rEst > rMin && !cabe(rEst, 10)) rEst -= 2; } // sem altura para duas linhas (ponto embaixo): nome e grau na mesma linha
    const pE = polarToCart(cx, cy, rEst, angE);
    // O traço da estrela vai até a borda da roda, no grau dela, como o dos planetas.
    const pL = polarToCart(cx, cy, (inv ? aBordaDentro : R[estiloRoda.fioPlanetaDe]) || rBorda, eclToScreenAngle(est.lon, house1RefAbs)); // onde chega o fio dos planetas: a régua de graus do anel dos termos
    svg += `<line x1="${pE.x.toFixed(1)}" y1="${pE.y.toFixed(1)}" x2="${pL.x.toFixed(1)}" y2="${pL.y.toFixed(1)}" stroke="${epoca ? PRETO_TINTA : (temaCeu ? '#fffbe9' : tinta.inkForte)}" stroke-width="1.2"/>`;
    // O nome e o grau ficam ao lado da estrela, no sentido oposto à roda, na horizontal. Uma cor só, sem contorno.
    const dx = (pE.x - cx) / rEst, dy = (pE.y - cy) / rEst;
    // Sempre do lado de FORA da roda (nunca por cima dela). Sempre na horizontal.
    const lado = dx >= 0 ? 1 : -1;
    const ty = pE.y + 5;
    const claro = temaCeu && ceuParams && ceuParams.dia > 0.5 && ty < cy;
    const corTxt = temaCeu ? (claro ? '#0b1d4d' : '#fffbe9') : tinta.inkForte;
    const atr = `font-size="18" font-weight="800" fill="${corTxt}"`;
    const grauTxt = formatDegMin(est.lon % 30);
    // A tela não muda de tamanho: a letra só diminui o que for preciso para o nome caber do lado de fora da roda.
    const sobra = lado > 0 ? cx * 2 - 4 - (pE.x + 9) : pE.x - 9 - 4;
    const nChar = doisLinhas ? Math.max(est.nome.length, grauTxt.length) : est.nome.length + 1 + grauTxt.length;
    const fs = Math.max(8, Math.min(18, sobra / (nChar * 0.7)));
    const atr2 = `font-size="${fs.toFixed(1)}" font-weight="800" fill="${corTxt}"`;
    const anc = lado > 0 ? 'start' : 'end', tx = pE.x + lado * 9;
    const tyy = pE.y + fs * 0.3;
    let rotulo = doisLinhas
      ? `<text x="${tx.toFixed(1)}" y="${tyy.toFixed(1)}" text-anchor="${anc}" ${atr2}>${est.nome}</text><text x="${tx.toFixed(1)}" y="${(tyy + fs * 1.1).toFixed(1)}" text-anchor="${anc}" ${atr2}>${grauTxt}</text>`
      : `<text x="${tx.toFixed(1)}" y="${tyy.toFixed(1)}" text-anchor="${anc}" ${atr2}>${est.nome} ${grauTxt}</text>`;
    // Nos lados (Ascendente/Descendente) a margem ao lado do ponto é fina demais: o nome sobe ou desce, ainda na horizontal e fora da roda, onde o canto da imagem tem espaço, ligado ao ponto por um fio.
    if (fs < 13) {
      const fl = 14, larg = Math.max(est.nome.length, grauTxt.length) * 0.7 * fl, alt = fl * 2.2;
      const x1 = lado > 0 ? cx * 2 - 6 : 6 + larg, x0 = x1 - larg; // texto encostado na borda da imagem
      let achou = null;
      for (let d = 0; d <= cy && !achou; d += 4) for (const sg of [1, -1]) {
        const yc = pE.y + sg * d, ya = yc - fl, yb = ya + alt;
        if (ya < 2 || yb > headerY - 2) continue;
        // os 4 cantos do texto têm que ficar fora da roda (borda + folga)
        const fora = [[x0, ya], [x1, ya], [x0, yb], [x1, yb]].every(([qx, qy]) => Math.hypot(qx - cx, qy - cy) > rBorda + 8);
        if (fora) { achou = { yc }; break; }
      }
      if (achou) {
        const txx = lado > 0 ? x0 : x1, ancL = lado > 0 ? 'start' : 'end', atr3 = `font-size="${fl}" font-weight="800" fill="${corTxt}"`;
        const lx = lado > 0 ? x0 - 3 : x1 + 3;
        rotulo = `<line x1="${pE.x.toFixed(1)}" y1="${pE.y.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${(achou.yc - fl * 0.3).toFixed(1)}" stroke="${corTxt}" stroke-width="0.8"/><text x="${txx.toFixed(1)}" y="${achou.yc.toFixed(1)}" text-anchor="${ancL}" ${atr3}>${est.nome}</text><text x="${txx.toFixed(1)}" y="${(achou.yc + fl * 1.1).toFixed(1)}" text-anchor="${ancL}" ${atr3}>${grauTxt}</text>`;
      }
    }
    svg += `<circle cx="${pE.x.toFixed(1)}" cy="${pE.y.toFixed(1)}" r="3.4" fill="${temaCeu ? '#fffbe9' : tinta.inkForte}"/>${temaCeu ? `<circle cx="${pE.x.toFixed(1)}" cy="${pE.y.toFixed(1)}" r="7" fill="#fff6d8" opacity="0.28"/>` : ''}${rotulo}`;
  });

  /* COROAS sobre o regente de cada signo destacado (Profecção: uma; Liberação: uma por regente, com o número dos níveis em cima). */
  if (destaques) (destaques.coroas || []).forEach(c => {
    const rulerItem = outerRingItems.find(it => it.type === 'planet' && it.id === c.rulerId);
    if (!rulerItem) return;
    const rCoroa = pR + (rulerItem.eclLat * latPxPerGrau) + (estiloRoda.planetaComDesvio ? (rulerItem.rOffset || 0) : 0);
    const pCoroa = polarToCart(cx, cy, rCoroa, estiloRoda.planetaComDesvio ? rulerItem.aShift : rulerItem.aScreen);
    const rotulo = c.rotulo ? `<text x="0" y="-11" font-size="9" font-weight="900" fill="${c.rotulo.cor}" text-anchor="middle" stroke="${tinta.halo}" stroke-width="2.5" paint-order="stroke fill">${c.rotulo.texto}</text>` : '';
    svg += `<g transform="translate(${pCoroa.x}, ${pCoroa.y - 17})">
                    ${rotulo}<path d="M -9,5 L -9,-2 L -4.5,2.5 L 0,-7 L 4.5,2.5 L 9,-2 L 9,5 Z" fill="${c.preenchimento}" stroke="${c.contorno}" stroke-width="${c.espessura}" stroke-linejoin="round"/>
                    <circle cx="0" cy="-7" r="1.6" fill="${c.ponto}"/>
                    <circle cx="-9" cy="-2" r="1.3" fill="${c.ponto}"/>
                    <circle cx="9" cy="-2" r="1.3" fill="${c.ponto}"/>
                </g>`;
  });

  svg += `</svg>`;
  svg = aplicarFonteSVG(svg); // a roda é uma imagem isolada: as fontes do software vão dentro dela
  return { svg, width, height, headerY, headerH, papiroNaTela, ceuParams, rCanvasNatural: R_canvasFerrNatural };
}
