/* ==========================================
   PÁGINA DE CONFIGURAÇÕES — página inteira (módulo "configuracoes")
   Antes as configurações viviam no menu lateral, estreito (320px), uma tela por vez. Agora são uma página
   própria, que ocupa a área principal como as ferramentas: botão na barra superior (data-modulo-key=
   "configuracoes", com posição escolhida em Aparência), navegação por seções à esquerda (no celular vira
   uma fileira de abas no topo) e cartões que se reorganizam sozinhos conforme a largura.

   Pra acrescentar uma configuração nova: ou entra num cartão de uma seção existente, ou vira uma seção nova
   em CONFIG_SECOES (id, título, ícone, descrição, html() e, se precisar buscar dados, depois()). O estilo
   fica em configuracoes.css (classes .cfg-*, com o Tema Céu junto). Nada aqui depende de mapa aberto.

   O que continua em supabase.js: o que o resto do software usa fora desta página (carregar tema/estilo dos
   planetas/ordem dos botões depois do login, salvarAparencia etc.). Aqui ficam as telas e os salvamentos
   que só existem pra elas.
   ========================================== */

const CONFIG_SECOES = [
  { id: 'plano', titulo: 'Assinatura', icone: 'coroa',
    descricao: 'Seu plano, o que cada um traz e a gestão da assinatura.',
    html: () => htmlCfgPlano() },
  { id: 'aparencia', titulo: 'Aparência', icone: 'aparencia',
    descricao: 'Como o software é exibido neste aparelho: tema, ícones dos planetas e a barra superior.',
    html: () => htmlCfgAparencia() },
  { id: 'relatorios', titulo: 'Relatórios', icone: 'relatorio',
    descricao: 'Seus dados de contato e o logo que aparecem nos relatórios gerados.',
    html: () => htmlCfgRelatorios(), depois: () => carregarConfiguracoesRelatorio() },
  { id: 'servicos', titulo: 'Serviços', icone: 'servicos',
    descricao: 'Os serviços que você oferece, com área, valor e duração. Daqui saem os modelos de relatório, a agenda e o financeiro.',
    html: () => htmlCfgServicos(), depois: () => carregarServicos() },
  { id: 'captacao', titulo: 'Captação de Clientes', icone: 'captacao',
    descricao: 'O formulário externo de coleta de dados dos seus clientes.',
    html: () => htmlCfgCaptacao(), depois: () => carregarConfiguracoesCaptacao() },
  { id: 'agenda', titulo: 'Agenda', icone: 'agenda',
    descricao: 'Os dias e horários que você atende e quais pastas de clientes entram no agendamento.',
    html: () => '<div id="cfgAgendaConteudo" class="cfg-grid"><div class="cfg-carregando">Carregando...</div></div>',
    depois: () => carregarConfiguracoesAgenda() },
  { id: 'seguranca', titulo: 'Segurança e Conta', icone: 'seguranca',
    descricao: 'Sua conta, a senha e a sessão neste aparelho.',
    html: () => htmlCfgSeguranca(), depois: () => carregarEmailContaConfiguracoes() }
];

/* Seção aberta. Só vale enquanto a página não é recarregada (é "onde eu estava", não preferência). */
window.configSecaoAtiva = window.configSecaoAtiva || 'plano';

/* Abre a página de Configurações (opcionalmente já numa seção). Usado também pelos avisos de outras telas
   ("configure em Configurações → Agenda"). */
function abrirConfiguracoes(secao) {
  if (secao && CONFIG_SECOES.some(s => s.id === secao)) window.configSecaoAtiva = secao;
  if (typeof abrirModuloTecnica === 'function') abrirModuloTecnica('configuracoes');
}
window.abrirConfiguracoes = abrirConfiguracoes;

/* PONTO DE ENTRADA DO MÓDULO — chamado por abrirModuloTecnica('configuracoes') (supabase.js) */
function iniciarModuloConfiguracoes() {
  const container = document.getElementById('mandala-container');
  if (!container) return;

  const navHtml = CONFIG_SECOES.map(s => `
    <button type="button" class="cfg-nav-item" data-secao="${s.id}" onclick="mostrarSecaoConfiguracoes('${s.id}')">
      ${s.id === 'plano' ? (planoEhAssinante() ? coroaPlanoSvg(20) : menuIcone('seguranca', 20)) : menuIcone(s.icone, 20)}<span>${s.titulo}</span>
    </button>`).join('');

  container.innerHTML = `
    <div id="configuracoes-container" class="painel">
      <div class="cabeca-ferramenta">
        <h3 class="titulo-ferramenta">Configurações</h3>
      </div>
      <hr class="divisa">
      <div class="cfg-layout">
        <div class="cfg-nav-wrap">
          <button type="button" class="barra-seta barra-seta-esq" id="cfgSetaEsq" aria-label="Mais seções à esquerda"><svg viewBox="0 0 64 64" width="20" height="20" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><polyline points="40,12 20,32 40,52"/></svg></button>
          <button type="button" class="barra-seta barra-seta-dir" id="cfgSetaDir" aria-label="Mais seções à direita"><svg viewBox="0 0 64 64" width="20" height="20" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><polyline points="24,12 44,32 24,52"/></svg></button>
          <nav id="cfgNav" class="cfg-nav" aria-label="Seções das configurações">${navHtml}</nav>
        </div>
        <section id="cfgConteudo" class="cfg-conteudo"></section>
      </div>
    </div>
  `;
  mostrarSecaoConfiguracoes(window.configSecaoAtiva);
  // celular: a fileira de seções rola — setinhas avisam que tem mais (as mesmas das barras da mandala; só aparecem quando transborda)
  if (typeof ligarSetasDeRolagem === 'function') ligarSetasDeRolagem(document.getElementById('cfgNav'), document.getElementById('cfgSetaEsq'), document.getElementById('cfgSetaDir'));
}

/* Mostra uma seção (só o conteúdo é refeito — a navegação fica como está) */
function mostrarSecaoConfiguracoes(id) {
  const secao = CONFIG_SECOES.find(s => s.id === id) || CONFIG_SECOES[0];
  window.configSecaoAtiva = secao.id;
  const conteudo = document.getElementById('cfgConteudo');
  if (!conteudo) return;

  document.querySelectorAll('#cfgNav .cfg-nav-item').forEach(b => b.classList.toggle('ativa', b.dataset.secao === secao.id));
  conteudo.innerHTML = `
    <h3 class="titulo-secao cfg-secao-titulo">${secao.titulo}</h3>
    <p class="cfg-secao-desc">${secao.descricao}</p>
    ${secao.html()}
  `;
  if (secao.depois) {
    try { Promise.resolve(secao.depois()).catch(e => console.error('Erro ao carregar a seção ' + secao.id + ':', e)); }
    catch (e) { console.error('Erro ao carregar a seção ' + secao.id + ':', e); }
  }
}

/* Redesenha a seção aberta mantendo a rolagem (chamado depois de salvar algo que muda o que a tela mostra:
   tema, ícones, ordem dos botões). Não faz nada se a página de Configurações não está na tela. */
function atualizarTelaConfiguracoes() {
  if (window.moduloTecnicoAtivo !== 'configuracoes' || !document.getElementById('cfgConteudo')) return;
  const y = window.scrollY;
  mostrarSecaoConfiguracoes(window.configSecaoAtiva);
  window.scrollTo(0, y);
}
window.atualizarTelaConfiguracoes = atualizarTelaConfiguracoes;

/* ==========================================
   SEÇÃO: APARÊNCIA
   Tema (Céu/Claro/Escuro/Automático) e ordem dos botões: ver salvarAparencia, moverBotaoTopo etc. em supabase.js.
   ========================================== */
function htmlCfgAparencia() {
  const estiloAtual = window.estiloPlanetas || 'simples';
  const estiloMandalaEscolhido = (typeof estiloMandalaAtual === 'function') ? estiloMandalaAtual(window.temaMandala === 'ceu') : 'frances'; // sem escolha salva: o padrão de sempre do tema
  let modo = 'auto';
  try { modo = localStorage.getItem('astro_modo_cor') || 'auto'; } catch (e) {}
  // Uma escolha só: o Céu vence os outros; Claro/Escuro/Automático só valem fora dele.
  const escolha = window.temaPapiro ? 'papiro' : ((window.temaMandala === 'ceu' || window.temaMandala === 'sulfite') ? window.temaMandala : modo);

  const opcao = (acao, ativa, iconeHtml, titulo, desc) => `
    <button type="button" class="cfg-opcao${ativa ? ' ativa' : ''}" onclick="${acao}">
      <span class="cfg-opcao-corpo">
        ${iconeHtml}
        <span><span class="cfg-opcao-nome">${titulo}</span><span class="cfg-opcao-desc">${desc}</span></span>
      </span>
      ${ativa ? `<span class="cfg-opcao-check">${menuIcone('checkCirculo', 20)}</span>` : ''}
    </button>`;
  // cada tema mostra a miniatura de como ele é (tema-<chave>.png)
  const miniTema = (chave) => `<span class="cfg-opcao-icone" style="width:auto"><img src="tema-${chave}.png?v=1" alt="" width="100" height="64" style="display:block"></span>`;
  const fa = (nome) => `<span class="cfg-opcao-icone">${menuIcone(nome, 22)}</span>`;
  // Estilo da mandala: cada opção mostra o desenho pequeno do próprio estilo (mandala-estilo-<chave>.png)
  const miniMandala = (chave) => `<span class="cfg-opcao-icone" style="width:auto"><img src="mandala-estilo-${chave}.png?v=1" alt="" width="84" height="84" style="display:block"></span>`;
  // Cor dos níveis: cada opção mostra os 4 níveis lado a lado (quadrados, do nível 1 ao 4), pra ver a cor que está escolhendo
  const coresNivelAtual = window.CORES_NIVEIS && window.CORES_NIVEIS[window.coresNiveis] ? window.coresNiveis : 'verde';
  const opcaoNivel = (chave, titulo, desc) => {
    const tons = window.CORES_NIVEIS[chave].tons;
    const faixa = `<span class="cfg-opcao-icone" style="width:auto;display:inline-flex;gap:2px;align-items:center">${tons.map((t, i) => `<span style="display:inline-block;width:20px;height:26px;background:${t}" title="Nível ${i + 1}"></span>`).join('')}</span>`;
    return opcao(`salvarCoresNiveis('${chave}')`, (coresNiveisLiberadoNoPlano(window.coresNiveis) ? coresNivelAtual : 'verde') === chave, faixa, titulo, desc + (coresNiveisLiberadoNoPlano(chave) ? '' : ' — plano Essencial ou Pro'));
  };

  const ordem = completarOrdemBotoesTopo(window.ordemBotoesTopo).filter(chave => chave !== 'configuracoes'); /* a engrenagem fica travada à direita, fora da ordem */
  const itensOrdem = ordem.map((chave, idx) => !ferramentaLiberada(chave) ? '' : `
    <div class="cfg-ordem-item">
      <span class="cfg-ordem-nome"><span class="cfg-ordem-pos">${idx + 1}</span>${escapeHtml(ROTULOS_BOTOES_TOPO[chave] || chave)}</span>
      <span class="cfg-ordem-setas">
        <button type="button" class="cfg-seta" onclick="moverBotaoTopo('${chave}', -1)" ${idx === 0 ? 'disabled' : ''} title="Mover para o começo da barra">${menuIcone('voltar', 16)}</button>
        <button type="button" class="cfg-seta" onclick="moverBotaoTopo('${chave}', 1)" ${idx === ordem.length - 1 ? 'disabled' : ''} title="Mover para o fim da barra">${menuIcone('avancar', 16)}</button>
      </span>
    </div>`).join('');

  return `
    <div class="cfg-grid">
      <div class="cfg-card cfg-card-largo">
        <h4 class="cfg-card-titulo">Tema</h4>
        <p class="cfg-card-desc">Uma escolha só: ao escolher uma opção, as outras ficam desmarcadas. O <strong>Automático</strong> acompanha o aparelho (claro quando o aparelho está claro, escuro quando está escuro) e nunca escolhe o Céu. Fica salvo neste aparelho — cada aparelho ou navegador tem o seu.</p>
        <div class="cfg-opcoes">
          ${opcao("salvarAparencia('ceu')", escolha === 'ceu', miniTema('ceu'), 'Céu', 'Papiro e tinta sobre o céu' + (temaLiberadoNoPlano('ceu') ? '' : ' — plano Essencial ou Pro'))}
          ${opcao("salvarAparencia('papiro')", escolha === 'papiro', miniTema('papiro'), 'Papiro', 'Papiro em tudo, sem céu' + (temaLiberadoNoPlano('papiro') ? '' : ' — plano Essencial ou Pro'))}
          ${opcao("salvarAparencia('sulfite')", escolha === 'sulfite', miniTema('sulfite'), 'Sulfite', 'Folha branca, escrito à mão com caneta' + (temaLiberadoNoPlano('sulfite') ? '' : ' — plano Essencial ou Pro'))}
          ${opcao("salvarAparencia('claro')", escolha === 'claro', miniTema('claro'), 'Claro', 'Sempre com fundo claro, não importa o aparelho' + (temaLiberadoNoPlano('claro') ? '' : ' — plano Essencial ou Pro'))}
          ${opcao("salvarAparencia('escuro')", escolha === 'escuro', miniTema('escuro'), 'Escuro', 'Sempre com fundo escuro, não importa o aparelho' + (temaLiberadoNoPlano('escuro') ? '' : ' — plano Essencial ou Pro'))}
          ${opcao("salvarAparencia('auto')", escolha === 'auto', miniTema('auto'), 'Automático', 'Acompanha o tema claro/escuro configurado neste aparelho' + (temaLiberadoNoPlano('auto') ? '' : ' — plano Essencial ou Pro'))}
        </div>
      </div>

      ${['claro', 'escuro', 'auto'].includes(escolha) ? `<div class="cfg-card cfg-card-largo">
        <h4 class="cfg-card-titulo">Ícones dos planetas</h4>
        <div class="cfg-opcoes">
          ${opcao("salvarEstiloPlanetas('simples')", estiloAtual === 'simples', fa('planetaSimples'), 'Ícones metálicos', 'Glifos planetários dourados' + (estiloPlanetasLiberadoNoPlano('simples') ? '' : ' — plano Essencial ou Pro'))}
          ${opcao("salvarEstiloPlanetas('esferico')", estiloAtual === 'esferico', fa('planetaEsferico'), 'Ícones esféricos', 'Ilustrações 3D com gradiente para cada planeta' + (estiloPlanetasLiberadoNoPlano('esferico') ? '' : ' — plano Essencial ou Pro'))}
          ${opcao("salvarEstiloPlanetas('seita')", estiloAtual === 'seita', fa('planetaSeita'), 'Ícones por seita', 'Planetas da seita em vermelho, os outros em azul' + (estiloPlanetasLiberadoNoPlano('seita') ? '' : ' — plano Essencial ou Pro'))}
        </div>
      </div>

` : ''}
      <div class="cfg-card cfg-card-largo">
        <h4 class="cfg-card-titulo">Rótulos dos glifos</h4>
        <p class="cfg-card-desc">Escreve o nome ao lado do glifo dos planetas e dos signos (Sol, Lua, Áries, Touro...). Ajuda quando você mostra o mapa para alguém que não conhece os símbolos. Aparece em todas as ferramentas, <strong>menos dentro das mandalas</strong>, onde não há espaço.</p>
        <div class="cfg-opcoes">
          ${opcao("salvarMostrarRotulosGlifos(true)", window.mostrarRotulosGlifos !== false, fa('fonte'), 'Rótulos ativados', 'Glifos com o nome ao lado')}
          ${opcao("salvarMostrarRotulosGlifos(false)", window.mostrarRotulosGlifos === false, fa('olhoCortado'), 'Rótulos desativados', 'Só os glifos')}
        </div>
      </div>

      <div class="cfg-card cfg-card-largo">
        <h4 class="cfg-card-titulo">Anéis da mandala</h4>
        <p class="cfg-card-desc">Escolha o que aparece nos anéis de fora. Pode ligar os três, dois, um ou nenhum.</p>
        <div class="cfg-opcoes">
          ${opcao("salvarAneisMandala('decanos')", aneisMandalaAtual().decanos, '', 'Decanos', 'Os 36 decanos, na ordem caldaica a partir de Marte em Áries' + (aneisLiberadoNoPlano('decanos') ? '' : ' — plano Essencial ou Pro'))}
          ${opcao("salvarAneisMandala('termos')", aneisMandalaAtual().termos, '', 'Termos', 'Os termos egípcios')}
          ${opcao("salvarAneisMandala('dodec')", aneisMandalaAtual().dodec, '', 'Dodecatemória', 'As 12 partes de 2°30′ de cada signo' + (aneisLiberadoNoPlano('dodec') ? '' : ' — plano Essencial ou Pro'))}
        </div>
      </div>

      <div class="cfg-card cfg-card-largo">
        <h4 class="cfg-card-titulo">Lotes da mandala</h4>
        <p class="cfg-card-desc">O lote da Fortuna sempre aparece. Escolha quais dos outros aparecem na roda: só os lotes que estão na mandala podem ser usados nas ferramentas (girar a Casa 1, Liberação, Circumambulação...).</p>
        <div class="cfg-opcoes">
          ${LOTES_MANDALA_OPCOES.map(o => opcao("salvarLoteMandala('" + o.chave + "')", lotesMandalaAtual()[o.chave], '', ROTULOS_LOTE_CASA1[o.chave], lotesLiberadoNoPlano(o.chave) ? '' : 'Plano Essencial ou Pro')).join('')}
        </div>
      </div>

      <div class="cfg-card cfg-card-largo">
        <h4 class="cfg-card-titulo">Estilo da mandala</h4>
        <p class="cfg-card-desc">Só o <strong>formato</strong> do desenho — onde cada coisa fica. As cores e os ícones não mudam: seguem o tema (Céu, Claro, Escuro, papiro).</p>
        <div class="cfg-opcoes">
          ${opcao("salvarEstiloMandala('astrohellenic_reto')", estiloMandalaEscolhido === 'astrohellenic_reto', miniMandala('astrohellenic_reto'), 'Estilo Astro Hellenic', 'Faixa do zodíaco com os planetas dentro, linhas retas')}
          ${opcao("salvarEstiloMandala('comum')", estiloMandalaEscolhido === 'comum', miniMandala('comum'), 'Estilo comum', 'Signos e casas por dentro, planetas na eclíptica, régua de graus com termos e dodecatemória por fora')}
          ${opcao("salvarEstiloMandala('astrohellenic_colorido')", estiloMandalaEscolhido === 'astrohellenic_colorido', miniMandala('astrohellenic_colorido'), 'Estilo Astro Hellenic colorido', 'O Astro Hellenic comum com cada signo pintado, em transparência, na cor do elemento')}
          ${opcao("salvarEstiloMandala('astrohellenic_comum')", estiloMandalaEscolhido === 'astrohellenic_comum', miniMandala('astrohellenic_comum'), 'Estilo Astro Hellenic comum', 'Faixa dos signos na eclíptica, signos por dentro, termos e dodecatemória por fora')}
          ${opcao("salvarEstiloMandala('astrohellenic')", estiloMandalaEscolhido === 'astrohellenic', miniMandala('astrohellenic'), 'Estilo Astro Hellenic Tracejado', 'O mesmo desenho, com divisas e eixos tracejados')}
          ${opcao("salvarEstiloMandala('frances')", estiloMandalaEscolhido === 'frances', miniMandala('frances'), 'Estilo francês', 'O desenho clássico: signos num anel por dentro, planetas por fora')}
        </div>
      </div>

      <div class="cfg-card cfg-card-largo">
        <h4 class="cfg-card-titulo">Cor dos níveis</h4>
        <p class="cfg-card-desc">As cores dos níveis da Liberação e da Profecção, em todas as mandalas. O nível 1 é o mais <strong>fluido</strong> (o plano de fundo) e o nível 4 o mais <strong>denso</strong> (o que está acontecendo na prática).</p>
        <div class="cfg-opcoes">
          ${opcaoNivel('verde', 'Verde', 'Do verde mais claro ao mais profundo')}
          ${opcaoNivel('violeta', 'Violeta', 'Do violeta mais claro ao mais profundo')}
          ${opcaoNivel('ocre', 'Ocre', 'Do ocre mais claro ao mais profundo')}
        </div>
      </div>

      <div class="cfg-card cfg-card-largo">
        <h4 class="cfg-card-titulo">Barra superior</h4>
        <p class="cfg-card-desc">A ordem dos botões de ferramenta, na mesma ordem em que aparecem na barra (da esquerda para a direita). Use as setas para mover cada um — o botão de <strong>Configurações</strong> também: coloque onde for mais fácil de achar. No celular a barra rola de lado.</p>
        <div class="cfg-ordem">${itensOrdem}</div>
        <div class="cfg-acoes">
          <button type="button" class="cfg-btn" onclick="salvarOrdemBotoesTopo(ORDEM_BOTOES_TOPO_PADRAO)">Restaurar ordem padrão</button>
        </div>
      </div>
    </div>`;
}

/* ==========================================
   SEÇÃO: RELATÓRIOS (perfil do astrólogo nos relatórios)
   Os modelos de relatório ficam na própria tela do Relatório.
   ========================================== */
function htmlCfgRelatorios() {
  return `
    <div class="cfg-grid">
      <div class="cfg-card cfg-card-largo">
        <h4 class="cfg-card-titulo">Seu perfil nos relatórios</h4>
        <p class="cfg-card-desc">Logo e dados de contato que aparecem nos relatórios gerados — podem ser diferentes do logo usado na Captação de Clientes.</p>
        <div class="cfg-duas-colunas">
          <div>
            <div id="relCfgLogoPreviewContainer" class="cfg-logo-preview" style="display: none;">
              <img id="relCfgLogoPreview" src="" alt="Prévia do logo">
            </div>
            <input type="file" id="relCfgLogoFile" accept="image/*" onchange="fazerUploadLogoRelatorio(this)" style="display: none;">
            <button type="button" class="cfg-btn cfg-btn-tracejado cfg-btn-bloco" onclick="document.getElementById('relCfgLogoFile').click()">
              ${menuIcone('enviar', 16)} <span id="relCfgBtnUploadText">Selecionar Logo do Relatório</span>
            </button>
            <input type="hidden" id="relCfgLogoUrl">
          </div>
          <div class="cfg-campos">
            <div class="cfg-campo-largo">
              <label class="cfg-rotulo" for="relCfgNome">Seu nome / marca</label>
              <input type="text" id="relCfgNome" class="modal-input" placeholder="Ex: Cassio Farias - Astrólogo">
            </div>
            <div>
              <label class="cfg-rotulo" for="relCfgTelefone">Telefone / WhatsApp</label>
              <input type="text" id="relCfgTelefone" class="modal-input" placeholder="Ex: 11970404508">
            </div>
            <div>
              <label class="cfg-rotulo" for="relCfgEmail">E-mail</label>
              <input type="email" id="relCfgEmail" class="modal-input" placeholder="Ex: contato@email.com">
            </div>
          </div>
        </div>
        <div class="cfg-acoes">
          <button type="button" class="cfg-btn cfg-btn-primario" onclick="salvarPerfilRelatorio()">Salvar perfil</button>
        </div>
      </div>

      <div class="cfg-card cfg-card-largo">
        <h4 class="cfg-card-titulo">Relatório de retificação</h4>
        <p class="cfg-card-desc">O relatório gerado na ferramenta de retificação é uma extensão do Relatório: aqui você escolhe o estilo dele (com papiro ou sem, capa Céu, Papiro ou cores), as mesmas escolhas do editor de modelos, e qual mandala vai na capa.</p>
        <div class="cfg-campos">
          <div class="cfg-campo-largo" id="cfgRetifEstiloWrap" onchange="agendarSalvarRelatorioRetificacao()" onclick="agendarSalvarRelatorioRetificacao()"></div>
          <div class="cfg-campo-largo">
            <label class="cfg-rotulo">Mandala na capa</label>
            <label class="cfg-checkbox"><input type="radio" name="cfgRetifCapaMandala" value="retificado" onchange="salvarRelatorioRetificacaoConfig()"> Mapa retificado</label>
            <label class="cfg-checkbox"><input type="radio" name="cfgRetifCapaMandala" value="estimado" onchange="salvarRelatorioRetificacaoConfig()"> Mapa com o horário estimado</label>
            <label class="cfg-checkbox"><input type="radio" name="cfgRetifCapaMandala" value="nenhuma" onchange="salvarRelatorioRetificacaoConfig()"> Nenhuma mandala</label>
          </div>
        </div>
        <hr class="divisa">
        <div class="cfg-campos">
          <div class="cfg-campo-largo">
            <label class="cfg-rotulo" for="cfgRetifEncerramento">Texto da última página</label>
            <textarea id="cfgRetifEncerramento" class="modal-input" rows="6" placeholder="Mensagem que encerra o relatório. Deixe uma linha em branco entre os parágrafos. Seu nome, telefone e e-mail (do perfil acima) entram sozinhos no rodapé." onchange="salvarRelatorioRetificacaoConfig()"></textarea>
          </div>
        </div>
        <div id="cfgRetifRelStatus" class="cfg-card-desc" style="margin:6px 0 0;"></div>
      </div>

      <div class="cfg-card cfg-card-largo">
        <p class="cfg-card-desc" style="margin: 0;">Os modelos de relatório (quais textos e ferramentas entram, e a edição de cada um) ficam na própria tela do <strong>Relatório</strong>, junto de onde você escolhe qual usar — assim tem mais espaço de tela pra editar os textos.</p>
      </div>
    </div>`;
}

/* ==========================================
   SEÇÃO: CAPTAÇÃO DE CLIENTES (formulário externo + serviços oferecidos)
   ========================================== */
function htmlCfgCaptacao() {
  return `
    <div class="cfg-grid">
      <div class="cfg-card">
        <h4 class="cfg-card-titulo">Formulário externo</h4>
        <p class="cfg-card-desc">Configure o formulário externo de coleta de dados dos seus clientes.</p>

        <label class="cfg-rotulo">Logotipo do formulário</label>
        <div id="logoPreviewContainer" class="cfg-logo-preview" style="display: none;">
          <img id="cfgLogoPreview" src="" alt="Prévia do logo">
        </div>
        <input type="file" id="cfgLogoFile" accept="image/*" onchange="fazerUploadLogo(this)" style="display: none;">
        <button type="button" class="cfg-btn cfg-btn-tracejado cfg-btn-bloco" onclick="document.getElementById('cfgLogoFile').click()">
          ${menuIcone('enviar', 16)} <span id="btnUploadText">Selecionar Imagem do Logo</span>
        </button>
        <input type="hidden" id="cfgLogoUrl">

        <div class="cfg-campos cfg-campos-topo">
          <div class="cfg-campo-largo">
            <label class="cfg-rotulo" for="cfgPublicFormUrl">Link geral do formulário (sem serviço)</label>
            <div class="cfg-linha-campo">
              <input type="text" id="cfgPublicFormUrl" class="modal-input" readonly>
              <button type="button" class="cfg-btn" onclick="copiarLinkFormulario()">Copiar</button>
            </div>
          </div>
          <div class="cfg-campo-largo">
            <label class="cfg-rotulo">Links por serviço (um para cada serviço cadastrado — use no redirecionamento do pagamento)</label>
            <div id="cfgLinksServicos" class="cfg-lista"><div class="cfg-carregando">Carregando serviços...</div></div>
            <p class="cfg-card-desc">Cada link já leva o nome do serviço, que chega ao webhook e ao link de redirecionamento como <code>{SERVICO}</code>. Serviço com "sinastria" no nome abre o formulário duplo.</p>
          </div>
          </div>
          <div class="cfg-campo-largo">
            <label class="cfg-rotulo" for="cfgWebhookUrl">URL do webhook (integração)</label>
            <input type="url" id="cfgWebhookUrl" class="modal-input" placeholder="https://hook.make.com/...">
            <p class="cfg-card-desc">Avisado quando o cliente confirma o horário na agenda, com os dados do formulário (nome, WhatsApp, e-mail, nascimento, cidade), o horário e o serviço (<code>&amp;servico=...</code> no link do formulário).</p>
          </div>
          <div class="cfg-campo-largo">
            <label class="cfg-rotulo" for="cfgRedirectUrl">Link de redirecionamento</label>
            <input type="url" id="cfgRedirectUrl" class="modal-input" placeholder="https://wa.me/55...">
            <p class="cfg-card-desc">Quer uma página de agradecimento no seu site? Escreva no link as variáveis abaixo e o Astro Hellenic troca pelos dados do cliente quando ele confirma o horário. Ex.: <code>https://seusite.com/obrigado?nome={NOME}&amp;data={DATA}&amp;hora={HORA}</code><br>Variáveis: <code>{NOME}</code> (primeiro nome), <code>{DATA}</code> (13/10/2026), <code>{DATA_ISO}</code> (2026-10-13), <code>{HORA}</code> (11:00), <code>{FUSO}</code> (America/Sao_Paulo), <code>{DURACAO}</code> (minutos), <code>{SERVICO}</code> (o nome que você puser em <code>&amp;servico=...</code> no link do formulário).</p>
          </div>
        </div>

        <label class="cfg-checkbox">
          <input type="checkbox" id="cfgFormAbrirAgenda" onchange="mostrarAvisoAgendaRedirect()"> Depois do envio, abrir a minha agenda em seguida
        </label>
        <p class="cfg-card-desc">Marcado, o cliente vai direto para a sua agenda assim que enviar os dados — vale para os links que você já copiou, sem trocar nada. É só salvar. O link de redirecionamento, se houver, abre depois da escolha do horário. Desmarcado, o formulário termina como sempre.</p>
        <p class="cfg-card-desc" id="cfgAvisoAgendaRedirect" style="display:none"><strong>Atenção:</strong> com a caixinha marcada, o link de redirecionamento acima não abre depois do formulário: ele abre depois que o cliente escolher o horário na agenda.</p>

        <div class="cfg-campo-largo">
          <label class="cfg-rotulo">Relatório de retificação: fatos da vida do cliente</label>
          <label class="cfg-checkbox"><input type="checkbox" id="cfgRetifMinLigado" onchange="atualizarCamposRetifFatos()"> Exigir um mínimo de fatos</label>
          <input type="number" id="cfgRetifMin" class="modal-input" min="1" max="100" step="1" style="max-width:140px;" placeholder="Mínimo">
          <label class="cfg-checkbox"><input type="checkbox" id="cfgRetifMaxLigado" onchange="atualizarCamposRetifFatos()"> Limitar a um máximo de fatos</label>
          <input type="number" id="cfgRetifMax" class="modal-input" min="1" max="100" step="1" style="max-width:140px;" placeholder="Máximo">
          <p class="cfg-card-desc">Vale para o formulário de quem contrata a retificação (link do serviço com "retificação" no nome). Sem mínimo, o cliente envia com quantos fatos tiver; sem máximo, ele adiciona quantos quiser. O formulário só deixa enviar dentro dessa regra.</p>
        </div>

        <label class="cfg-rotulo" for="cfgFormTema">Tema do formulário e da agenda</label>
        <select id="cfgFormTema" class="modal-input">
          <option value="ceu">Céu</option>
          <option value="claro">Claro</option>
          <option value="sulfite">Sulfite</option>
          <option value="escuro">Escuro</option>
          <option value="auto">Automático (segue o aparelho do cliente)</option>
          <option value="embutido">Embutido no seu site (sem visual)</option>
        </select>
        <p class="cfg-card-desc">É o que o cliente vê no formulário e, em seguida, na agenda. "Embutido" é para colocar o formulário dentro de uma página do seu site: vem sem fundo e sem o seu logo, só o que é preciso, e o "powered by Astro Hellenic" continua no rodapé.</p>

        <div class="cfg-acoes">
          <button type="button" class="cfg-btn" onclick="testarPaginaAgendar()">Testar a página de agendar (sem gravar nada)</button>
          <button type="button" class="cfg-btn cfg-btn-primario" onclick="salvarConfiguracoesCaptacao()">Salvar configurações</button>
        </div>
      </div>

    </div>`;
}

/* ==========================================
   SEÇÃO: SERVIÇOS (cartão com a lista; as funções ficam mais abaixo, em "CADASTRO DE SERVIÇOS")
   ========================================== */
function htmlCfgServicos() {
  return `
    <div class="cfg-grid">
      <div class="cfg-card cfg-card-largo">
        <div class="cfg-card-cabecalho">
          <h4 class="cfg-card-titulo">Serviços oferecidos</h4>
          <button type="button" class="cfg-btn cfg-btn-pequeno" onclick="abrirFormServico()">+ Serviço</button>
        </div>
        <p class="cfg-card-desc">Cadastre cada serviço com nome, área, valor e duração. Cada serviço vira também um modelo de relatório (Relatório → Modelos, onde você edita o conteúdo), aparece na Agenda (a duração define o tamanho do horário) e no Financeiro (área e valor já vêm preenchidos).</p>
        <div id="servicosListContainer" class="cfg-lista">
          <div class="cfg-carregando">Carregando serviços...</div>
        </div>
      </div>
    </div>`;
}

/* ==========================================
   SEÇÃO: AGENDA (disponibilidade + pastas visíveis)
   Fica aqui, separado da ferramenta Agenda em si (agendamento.js), que mostra só o formulário de novo
   agendamento e a lista dos já marcados — essas duas coisas são "configura uma vez e não mexe mais".
   AGENDA_DIAS_SEMANA vem de agendamento.js, já carregado na mesma página.
   ========================================== */

/* CARREGA DISPONIBILIDADE + PASTAS VISÍVEIS E RENDERIZA OS DOIS CARTÕES */
async function carregarConfiguracoesAgenda() {
  const container = document.getElementById('cfgAgendaConteudo');
  if (!container) return;

  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) { container.innerHTML = `<div class="cfg-card cfg-card-largo">Sessão não identificada.</div>`; return; }

    const [dispRes, configRes, regrasRes] = await Promise.all([
      supabaseClient.from('agenda_disponibilidade').select('*').eq('user_id', user.id).order('dia_semana', { ascending: true }),
      supabaseClient.from('configuracoes').select('agenda_duracao_padrao_minutos, agenda_intervalo_minutos, agenda_pastas_visiveis').eq('user_id', user.id).maybeSingle(),
      supabaseClient.from('configuracoes').select('agenda_antecedencia_min, agenda_dias_a_frente, agenda_passo_min').eq('user_id', user.id).maybeSingle()
    ]);

    if (dispRes.error) {
      container.innerHTML = `
        <div class="cfg-card cfg-card-largo">
          As tabelas de agenda ainda não existem no Supabase deste projeto. Rode o SQL de configuração (ver agendamento.js) e recarregue a página.
        </div>`;
      return;
    }

    const disponibilidade = dispRes.data || [];
    const duracaoPadrao = (!configRes.error && configRes.data && configRes.data.agenda_duracao_padrao_minutos) || 60;
    const intervaloPadrao = (!configRes.error && configRes.data && configRes.data.agenda_intervalo_minutos) || 0;
    const pastasVisiveis = (!configRes.error && configRes.data && Array.isArray(configRes.data.agenda_pastas_visiveis))
      ? configRes.data.agenda_pastas_visiveis
      : null;
    // regras novas (podem ainda não existir no banco: aí valem os padrões de sempre)
    const rg = (!regrasRes.error && regrasRes.data) ? regrasRes.data : {};
    const antecedenciaHoras = (rg.agenda_antecedencia_min != null ? rg.agenda_antecedencia_min : 120) / 60;
    const diasAFrente = rg.agenda_dias_a_frente != null ? rg.agenda_dias_a_frente : 45;
    const passoMin = rg.agenda_passo_min != null ? rg.agenda_passo_min : '';

    const linhaJanela = (ini, fim) => `
            <div class="cfg-janela">
              <input type="time" class="modal-input agJanInicio" value="${ini}">
              <span>até</span>
              <input type="time" class="modal-input agJanFim" value="${fim}">
              <button type="button" class="cfg-btn-mini" title="Tirar este horário" onclick="removerJanelaAgenda(this)">×</button>
            </div>`;
    const blocoDias = AGENDA_DIAS_SEMANA.map((nomeDia, idx) => {
      const regrasDoDia = disponibilidade.filter(r => r.dia_semana === idx);
      const janelas = (regrasDoDia.length ? regrasDoDia : [{ hora_inicio: '09:00', hora_fim: '18:00' }])
        .map(r => linhaJanela(r.hora_inicio.slice(0, 5), r.hora_fim.slice(0, 5))).join('');
      return `
        <div class="cfg-dia cfg-dia-janelas" data-dia="${idx}">
          <input type="checkbox" id="agDia${idx}" ${regrasDoDia.length ? 'checked' : ''} onchange="document.getElementById('agHoraBloco${idx}').style.display = this.checked ? 'flex' : 'none';">
          <label for="agDia${idx}" class="cfg-dia-nome">${nomeDia}</label>
          <div id="agHoraBloco${idx}" class="cfg-dia-horas" style="display: ${regrasDoDia.length ? 'flex' : 'none'}; flex-direction: column; align-items: flex-start;">
            <div id="agJanelas${idx}">${janelas}</div>
            <button type="button" class="cfg-btn-mini cfg-btn-mini-texto" onclick="adicionarJanelaAgenda(${idx})">+ outro horário</button>
          </div>
        </div>`;
    }).join('');

    const pastasParaExibir = (typeof customFolders !== 'undefined' && Array.isArray(customFolders)) ? customFolders : [];
    const blocoPastas = pastasParaExibir.length
      ? pastasParaExibir.map(pasta => {
          const marcada = !pastasVisiveis || pastasVisiveis.includes(pasta);
          return `
            <label class="cfg-checkbox cfg-pasta">
              <input type="checkbox" class="agPastaCheckbox" value="${escapeHtml(pasta)}" ${marcada ? 'checked' : ''}>
              ${escapeHtml(pasta)}
            </label>`;
        }).join('')
      : '<div class="cfg-card-desc">Nenhuma pasta encontrada.</div>';

    container.innerHTML = `
      <div class="cfg-card cfg-card-largo" id="cfgGoogleAgenda"><div class="cfg-carregando">Carregando Google Agenda...</div></div>

      <div class="cfg-card cfg-card-largo" id="cfgServicosFechaDia">
        <h4 class="cfg-card-titulo">Limites por dia</h4>
        <p class="cfg-card-desc">Dois jeitos de limitar os agendamentos de cada dia (vale pra página de agendar), e você pode usar os dois juntos:</p>
        <p class="cfg-card-desc"><strong>Serviços que contam juntos:</strong> marque os serviços (a caixinha) e diga quantos deles podem ser agendados no mesmo dia. Quando o dia chega no limite, ele fecha pra todos os marcados.</p>
        <p class="cfg-card-desc"><strong>Máximo de um serviço:</strong> no campo ao lado do serviço, diga quantos deles podem ser agendados por dia. Passou disso, fecha só aquele serviço, e os outros continuam abertos. Em branco = sem limite.</p>
        <div class="cfg-campos cfg-campos-topo">
          <div>
            <label class="cfg-rotulo" for="cfgLimiteDia">Quantos dos serviços marcados por dia</label>
            <input type="number" id="cfgLimiteDia" class="modal-input" min="1" max="20" step="1" value="1" style="max-width: 120px" onchange="salvarLimiteDiaServicos(this)">
          </div>
        </div>
        <div id="cfgServicosFechaDiaLista" class="cfg-lista"><div class="cfg-carregando">Carregando serviços...</div></div>
      </div>

      <div class="cfg-card cfg-card-largo" id="cfgExcecoesAgenda">
        <h4 class="cfg-card-titulo">Dias específicos</h4>
        <p class="cfg-card-desc">Feche um dia (feriado, folga) ou use um horário diferente só nesse dia. Vale pra página de agendar e pra ferramenta Agenda. Horários que já estão marcados não são cancelados. Pra dois horários no mesmo dia, adicione o dia duas vezes.</p>
        <div class="cfg-campos cfg-campos-topo">
          <div>
            <label class="cfg-rotulo" for="excData">Data</label>
            <input type="date" id="excData" class="modal-input">
          </div>
        </div>
        <label class="cfg-checkbox"><input type="radio" name="excTipo" id="excFechado" value="fechado" checked onchange="document.getElementById('excHorarios').style.display='none'"> Não atendo neste dia</label>
        <label class="cfg-checkbox"><input type="radio" name="excTipo" id="excOutro" value="outro" onchange="document.getElementById('excHorarios').style.display='flex'"> Atendo em outro horário</label>
        <div id="excHorarios" class="cfg-janela" style="display: none; margin: 6px 0 10px 0;">
          <input type="time" id="excInicio" class="modal-input" value="09:00">
          <span>até</span>
          <input type="time" id="excFim" class="modal-input" value="12:00">
        </div>
        <div class="cfg-acoes"><button type="button" class="cfg-btn cfg-btn-primario" onclick="adicionarExcecaoAgenda()">Adicionar</button></div>
        <div id="cfgExcecoesLista" class="cfg-lista"><div class="cfg-carregando">Carregando...</div></div>
      </div>

      <div class="cfg-card cfg-card-largo">
        <h4 class="cfg-card-titulo">Sua disponibilidade</h4>
        <p class="cfg-card-desc">Marque os dias que você atende e o horário de cada um. Usado para calcular os horários livres na ferramenta Agenda.</p>
        <div class="cfg-dias">${blocoDias}</div>
        <div class="cfg-campos cfg-campos-topo">
          <div>
            <label class="cfg-rotulo" for="agDuracaoPadrao">Duração de cada atendimento (min)</label>
            <input type="number" id="agDuracaoPadrao" class="modal-input" min="5" step="5" value="${duracaoPadrao}">
          </div>
          <div>
            <label class="cfg-rotulo" for="agIntervaloPadrao">Intervalo entre atendimentos (min)</label>
            <input type="number" id="agIntervaloPadrao" class="modal-input" min="0" step="5" value="${intervaloPadrao}">
          </div>
          <div>
            <label class="cfg-rotulo" for="agAntecedencia">Antecedência mínima para marcar (horas)</label>
            <input type="number" id="agAntecedencia" class="modal-input" min="0" step="0.5" value="${antecedenciaHoras}">
          </div>
          <div>
            <label class="cfg-rotulo" for="agDiasAFrente">Pode marcar até quantos dias à frente</label>
            <input type="number" id="agDiasAFrente" class="modal-input" min="1" max="120" step="1" value="${diasAFrente}">
          </div>
          <div>
            <label class="cfg-rotulo" for="agPasso">Mostrar horários a cada (min)</label>
            <input type="number" id="agPasso" class="modal-input" min="5" step="5" value="${passoMin}" placeholder="duração + intervalo">
          </div>
        </div>
        <p class="cfg-card-desc">Exemplo: atendimento de 60 min, mostrando horários a cada 30 min, aparece 9:00, 9:30, 10:00... Em branco, os horários seguem um depois do outro (duração + intervalo).</p>
        <div class="cfg-acoes">
          <button type="button" class="cfg-btn cfg-btn-primario" onclick="salvarDisponibilidadeAgenda()">Salvar disponibilidade</button>
        </div>
      </div>

      <div class="cfg-card">
        <h4 class="cfg-card-titulo">Pastas visíveis no agendamento</h4>
        <p class="cfg-card-desc">Marque só as pastas que têm clientes de verdade — desmarque as que usa para teste etc. Sem marcar nada, mostra clientes de todas as pastas.</p>
        <div class="cfg-pastas">${blocoPastas}</div>
        <div class="cfg-acoes">
          <button type="button" class="cfg-btn cfg-btn-primario" onclick="salvarPastasVisiveisAgenda()">Salvar pastas visíveis</button>
        </div>
      </div>`;
    carregarGoogleAgendaConfig();
    carregarServicosFechaDia();
    carregarExcecoesAgenda();
  } catch (e) {
    console.error('Erro ao carregar configurações de agenda:', e);
    container.innerHTML = `<div class="cfg-card cfg-card-largo">Erro de conexão ao carregar.</div>`;
  }
}

/* ==========================================
   GOOGLE AGENDA (dentro de Configurações → Agenda)
   O astrólogo conecta a conta Google dele (login normal do Google). O software lista TODAS as agendas da conta e ele
   marca quais bloqueiam horário (a que recebe os agendamentos fica como "principal"). Agenda nova na conta dele já
   entra bloqueando; se não quiser, é só desmarcar aqui. Quem faz o trabalho de verdade é o servidor (api/google.js):
   o navegador nunca vê o token do Google. Ver CLAUDE.md ("Agenda ligada à Google Agenda").
   ========================================== */
const GOOGLE_CONEXAO_API = 'https://astrohellenicgithubio.vercel.app/api/google';

/* volta do login do Google (o servidor manda o navegador pra "/?google=conectado"): reabre Configurações → Agenda */
(function () {
  try {
    const params = new URLSearchParams(window.location.search);
    const retorno = params.get('google');
    if (!retorno) return;
    window.googleRetorno = retorno;
    window.configSecaoAtiva = 'agenda';
    localStorage.setItem('astro_ultimo_modulo', 'configuracoes');
    params.delete('google');
    const resto = params.toString();
    history.replaceState(null, '', window.location.pathname + (resto ? '?' + resto : '') + window.location.hash);
  } catch (e) { /* sem isso só não reabre a tela sozinho */ }
})();

async function chamarApiGoogleConexao(corpo) {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session) throw new Error('sem sessão');
  const r = await fetch(GOOGLE_CONEXAO_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...corpo, jwt: session.access_token }) });
  let j = null; try { j = await r.json(); } catch (e) { /* sem JSON */ }
  if (!j) throw new Error('resposta inválida');
  return j;
}

/* DIAS ESPECÍFICOS (feriado, folga ou horário diferente numa data): tabela agenda_excecoes.
   Uma data com linhas aqui NÃO usa a regra do dia da semana: vale só o que está nessas linhas (fechado, ou as janelas). */
function excecaoDataBR(iso) {
  const [a, m, d] = iso.split('-');
  const dia = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][new Date(iso + 'T12:00:00Z').getUTCDay()];
  return `${dia} ${d}/${m}/${a}`;
}

async function carregarExcecoesAgenda() {
  const caixa = document.getElementById('cfgExcecoesLista');
  if (!caixa) return;
  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) { caixa.innerHTML = '<div class="menu-vazio">Sessão não identificada.</div>'; return; }
    const hoje = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10); /* "hoje" no Brasil, sem horário de verão */
    const { data, error } = await supabaseClient.from('agenda_excecoes').select('id, data, fechado, hora_inicio, hora_fim').eq('user_id', user.id).gte('data', hoje).order('data', { ascending: true }).order('hora_inicio', { ascending: true });
    if (error) { caixa.innerHTML = '<div class="menu-vazio">Não foi possível carregar (a tabela "agenda_excecoes" ainda não existe no Supabase).</div>'; return; }
    if (!data || !data.length) { caixa.innerHTML = '<div class="menu-vazio">Nenhum dia específico.</div>'; return; }
    caixa.innerHTML = data.map(e => `
      <div class="cfg-servico">
        <div class="cfg-servico-corpo">
          <div class="cfg-servico-nome">${excecaoDataBR(e.data)}</div>
          <div class="cfg-servico-det">${e.fechado ? 'Não atendo' : (e.hora_inicio.slice(0, 5) + ' às ' + e.hora_fim.slice(0, 5))}</div>
        </div>
        <div class="card-actions">
          <button type="button" class="action-record-btn delete-btn" onclick="removerExcecaoAgenda('${e.id}')" title="Tirar este dia específico">${menuIcone('lixeira', 18)}</button>
        </div>
      </div>`).join('');
  } catch (err) {
    caixa.innerHTML = '<div class="menu-vazio">Não foi possível carregar.</div>';
  }
}

async function adicionarExcecaoAgenda() {
  const data = document.getElementById('excData').value;
  if (!data) { alert('Escolha a data.'); return; }
  const fechado = document.getElementById('excFechado').checked;
  let ini = null, fim = null;
  if (!fechado) {
    ini = document.getElementById('excInicio').value; fim = document.getElementById('excFim').value;
    if (!ini || !fim || ini >= fim) { alert('Informe o horário: o início tem que ser antes do fim.'); return; }
  }
  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user) { alert('Sessão não identificada.'); return; }
  /* "não atendo" substitui tudo da data; um horário novo só tira o "não atendo" (se houver) e soma às outras janelas */
  const apagar = supabaseClient.from('agenda_excecoes').delete().eq('user_id', user.id).eq('data', data);
  const { error: erroApagar } = await (fechado ? apagar : apagar.eq('fechado', true));
  if (erroApagar) { alert('Não foi possível salvar: ' + erroApagar.message); return; }
  if (!fechado) {
    const { data: existentes } = await supabaseClient.from('agenda_excecoes').select('hora_inicio, hora_fim').eq('user_id', user.id).eq('data', data);
    const bate = (existentes || []).some(x => ini < x.hora_fim.slice(0, 5) && x.hora_inicio.slice(0, 5) < fim);
    if (bate) { alert('Esse horário se mistura com outro já cadastrado nesse dia.'); return; }
  }
  const { error } = await supabaseClient.from('agenda_excecoes').insert({ user_id: user.id, data, fechado, hora_inicio: ini, hora_fim: fim });
  if (error) { alert('Não foi possível salvar: ' + error.message); return; }
  await carregarExcecoesAgenda();
}

async function removerExcecaoAgenda(id) {
  const { error } = await supabaseClient.from('agenda_excecoes').delete().eq('id', id);
  if (error) { alert('Não foi possível tirar: ' + error.message); return; }
  await carregarExcecoesAgenda();
}

/* SERVIÇOS QUE FECHAM O DIA (Configurações → Agenda): marca/desmarca relatorio_presets.agenda_fecha_dia na hora, sem botão de salvar */
async function carregarServicosFechaDia() {
  const caixa = document.getElementById('cfgServicosFechaDiaLista');
  if (!caixa) return;
  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) { caixa.innerHTML = '<div class="menu-vazio">Sessão não identificada.</div>'; return; }
    const { data, error } = await supabaseClient.from('relatorio_presets').select('id, nome, agenda_fecha_dia, agenda_max_dia').eq('user_id', user.id).order('nome', { ascending: true });
    try {
      const { data: cfg } = await supabaseClient.from('configuracoes').select('agenda_limite_dia').eq('user_id', user.id).maybeSingle();
      const campoLimite = document.getElementById('cfgLimiteDia');
      if (campoLimite && cfg && cfg.agenda_limite_dia >= 1) campoLimite.value = cfg.agenda_limite_dia;
    } catch (e) { /* coluna ainda não criada: vale 1 */ }
    if (error) { caixa.innerHTML = '<div class="menu-vazio">Não foi possível carregar os serviços (a coluna "agenda_fecha_dia" ainda não existe no Supabase).</div>'; return; }
    if (!data || !data.length) { caixa.innerHTML = '<div class="menu-vazio">Nenhum serviço cadastrado ainda (Configurações → Serviços).</div>'; return; }
    caixa.innerHTML = data.map(sv => `
      <div class="cfg-linha-campo" style="align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 6px;">
        <label class="cfg-checkbox cfg-pasta" style="margin: 0;">
          <input type="checkbox" ${sv.agenda_fecha_dia ? 'checked' : ''} onchange="salvarServicoFechaDia('${sv.id}', this)">
          ${escapeHtml(sv.nome)}
        </label>
        <span style="white-space: nowrap; font-size: 13px;">máx. por dia:
          <input type="number" class="modal-input" min="1" max="20" step="1" placeholder="sem limite" value="${sv.agenda_max_dia ? sv.agenda_max_dia : ''}" style="width: 90px; display: inline-block;" onchange="salvarMaxDiaServico('${sv.id}', this)">
        </span>
      </div>`).join('');
  } catch (e) {
    caixa.innerHTML = '<div class="menu-vazio">Não foi possível carregar os serviços.</div>';
  }
}

async function salvarLimiteDiaServicos(campo) {
  let n = parseInt(campo.value, 10);
  if (!(n >= 1)) n = 1;
  if (n > 20) n = 20;
  campo.value = n;
  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user) return;
  const { error } = await supabaseClient.from('configuracoes').upsert({ user_id: user.id, agenda_limite_dia: n }, { onConflict: 'user_id' });
  if (error) alert('Não foi possível salvar o limite: ' + error.message);
}

async function salvarMaxDiaServico(id, campo) {
  let n = parseInt(campo.value, 10);
  const valor = (n >= 1) ? Math.min(n, 20) : null;
  campo.value = valor === null ? '' : valor;
  const { error } = await supabaseClient.from('relatorio_presets').update({ agenda_max_dia: valor }).eq('id', id);
  if (error) alert('Não foi possível salvar: ' + error.message);
}

async function salvarServicoFechaDia(id, caixinha) {
  const marcado = caixinha.checked;
  const { error } = await supabaseClient.from('relatorio_presets').update({ agenda_fecha_dia: marcado }).eq('id', id);
  if (error) { caixinha.checked = !marcado; alert('Não foi possível salvar: ' + error.message); }
}

async function carregarGoogleAgendaConfig() {
  const card = document.getElementById('cfgGoogleAgenda');
  if (!card) return;
  let aviso = '';
  if (window.googleRetorno === 'conectado') aviso = '<p class="cfg-card-desc"><strong>Conectado!</strong> Escolha abaixo quais agendas bloqueiam horário.</p>';
  else if (window.googleRetorno === 'cancelado') aviso = '<p class="cfg-card-desc">Conexão cancelada.</p>';
  else if (window.googleRetorno === 'erro') aviso = '<p class="cfg-card-desc">Não foi possível conectar. Tente de novo.</p>';
  window.googleRetorno = null;
  try {
    const st = await chamarApiGoogleConexao({ acao: 'status' });
    if (!st.ok) throw new Error(st.erro || 'erro');
    if (!st.conectado) {
      card.innerHTML = `
        <h4 class="cfg-card-titulo">Google Agenda</h4>
        ${aviso}
        <p class="cfg-card-desc">${st.revogado ? 'A permissão foi removida ou expirou. Conecte de novo.' : 'Conecte a sua conta Google para que os horários já ocupados nas suas agendas não apareçam para o cliente, e para cada agendamento virar um evento na sua agenda.'}</p>
        <p class="cfg-card-desc">Antes de conectar, leia o que o software acessa na sua conta Google: <a href="privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a>.</p>
        <label class="cfg-checkbox"><input type="checkbox" id="gAgLiPolitica" onchange="document.getElementById('gAgBotaoConectar').disabled = !this.checked"> Li e concordo com a Política de Privacidade</label>
        <div class="cfg-acoes"><button type="button" class="cfg-btn cfg-btn-primario" id="gAgBotaoConectar" disabled onclick="conectarGoogleAgenda()">Conectar Google Agenda</button></div>`;
      return;
    }
    const linhas = st.agendas.map((a, i) => `
      <div class="cfg-dia">
        <input type="checkbox" class="gAgBloqueia" id="gAgB${i}" value="${escapeHtml(a.id)}" ${a.bloqueia ? 'checked' : ''} ${a.id === st.principal ? 'disabled' : ''}>
        <label for="gAgB${i}" class="cfg-dia-nome" style="flex:1">${escapeHtml(a.nome)}</label>
        <label class="cfg-checkbox"><input type="radio" name="gAgPrincipal" value="${escapeHtml(a.id)}" ${a.id === st.principal ? 'checked' : ''} onchange="document.querySelectorAll('.gAgBloqueia').forEach(c => { c.disabled = (c.value === this.value); if (c.value === this.value) c.checked = true; })"> recebe os agendamentos</label>
      </div>`).join('');
    card.innerHTML = `
      <h4 class="cfg-card-titulo">Google Agenda</h4>
      ${aviso}
      <p class="cfg-card-desc">Conectado como <strong>${escapeHtml(st.email || 'sua conta Google')}</strong>. Marque as agendas que bloqueiam horário: se qualquer uma delas estiver ocupada, o horário não aparece para o cliente. Agenda nova que você criar no Google já aparece aqui bloqueando.</p>
      <div class="cfg-dias">${linhas}</div>
      <div class="cfg-acoes">
        <button type="button" class="cfg-btn cfg-btn-primario" onclick="salvarGoogleAgenda()">Salvar agendas</button>
        <button type="button" class="cfg-btn" onclick="conectarGoogleAgenda()">Reconectar</button>
        <button type="button" class="cfg-btn" onclick="desconectarGoogleAgenda()">Desconectar</button>
      </div>
      <p class="cfg-card-desc">O que o software acessa na sua conta Google: <a href="privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a>.</p>`;
  } catch (e) {
    console.error('Google Agenda (config):', e);
    card.innerHTML = `<h4 class="cfg-card-titulo">Google Agenda</h4><p class="cfg-card-desc">Não foi possível carregar agora. Recarregue a página em instantes.</p>`;
  }
}

async function conectarGoogleAgenda() {
  const li = document.getElementById('gAgLiPolitica');
  if (li && !li.checked) { alert('Leia e aceite a Política de Privacidade para conectar.'); return; }
  try {
    const r = await chamarApiGoogleConexao({ acao: 'iniciar' });
    if (!r.ok || !r.url) { alert(r.erro || 'Não foi possível iniciar a conexão.'); return; }
    window.location.href = r.url;
  } catch (e) { alert('Não foi possível iniciar a conexão.'); }
}

async function salvarGoogleAgenda() {
  const principalEl = document.querySelector('input[name="gAgPrincipal"]:checked');
  const ignoradas = Array.from(document.querySelectorAll('.gAgBloqueia')).filter(c => !c.checked).map(c => c.value);
  try {
    const r = await chamarApiGoogleConexao({ acao: 'salvar', principal: principalEl ? principalEl.value : null, ignoradas });
    if (!r.ok) { alert(r.erro || 'Não foi possível salvar.'); return; }
    alert('Agendas salvas.');
    carregarGoogleAgendaConfig();
  } catch (e) { alert('Não foi possível salvar.'); }
}

async function desconectarGoogleAgenda() {
  if (!confirm('Desconectar a Google Agenda? Os horários ocupados nela deixam de bloquear os agendamentos.')) return;
  try {
    const r = await chamarApiGoogleConexao({ acao: 'desconectar' });
    if (!r.ok) { alert(r.erro || 'Não foi possível desconectar.'); return; }
    carregarGoogleAgendaConfig();
  } catch (e) { alert('Não foi possível desconectar.'); }
}

/* ==========================================
   SEÇÃO: SEGURANÇA E CONTA
   ========================================== */
function htmlCfgSeguranca() {
  let manterLogado = false;
  try { manterLogado = localStorage.getItem('astro_keep_logged') === 'true'; } catch (e) {}
  return `
    <div class="cfg-grid">
      <div class="cfg-card">
        <h4 class="cfg-card-titulo">Conta conectada</h4>
        <div id="cfgEmailConta" class="cfg-conta-email">Carregando...</div>
        <label class="cfg-linha" for="keepLoggedToggle">
          <span>Manter-se logado neste aparelho</span>
          <input type="checkbox" id="keepLoggedToggle" ${manterLogado ? 'checked' : ''} onchange="alternarManterLogado(this.checked)">
        </label>
      </div>

      <div class="cfg-card">
        <h4 class="cfg-card-titulo">Alterar senha</h4>
        <p class="cfg-card-desc">Use pelo menos 6 caracteres.</p>
        <input type="password" id="cfgNewPassword" class="modal-input" placeholder="Nova senha" autocomplete="new-password">
        <div class="cfg-acoes">
          <button type="button" class="cfg-btn cfg-btn-primario" onclick="trocarSenhaUsuario()">Atualizar senha</button>
        </div>
      </div>

      <div class="cfg-card">
        <h4 class="cfg-card-titulo">Sessão</h4>
        <p class="cfg-card-desc">Sai da conta neste aparelho e volta para a tela de login.</p>
        <button type="button" class="cfg-btn cfg-btn-perigo" onclick="fazerLogout()">${menuIcone('sair', 16)} Sair da conta</button>
      </div>
    </div>`;
}

async function carregarEmailContaConfiguracoes() {
  const el = document.getElementById('cfgEmailConta');
  if (!el) return;
  let email = 'Sessão não identificada';
  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    email = (user && user.email) ? user.email : 'Usuário desconectado';
  } catch (e) {}
  const alvo = document.getElementById('cfgEmailConta'); // a seção pode ter mudado enquanto buscava
  if (alvo) alvo.textContent = email;
}

/* ------------------------------------------
   RELATÓRIOS — carregar e salvar o perfil (logo no bucket "logos", arquivo separado do logo da Captação)
   ------------------------------------------ */

/* CARREGA O PERFIL NA TELA DE CONFIGURAÇÕES > RELATÓRIOS */
async function carregarConfiguracoesRelatorio() {
  try {
    carregarRelatorioRetificacaoConfig();
    const perfil = await carregarPerfilRelatorio();
    if (document.getElementById('relCfgNome')) document.getElementById('relCfgNome').value = perfil.nome;
    if (document.getElementById('relCfgTelefone')) document.getElementById('relCfgTelefone').value = perfil.telefone;
    if (document.getElementById('relCfgEmail')) document.getElementById('relCfgEmail').value = perfil.email;
    if (perfil.logo_url) {
      document.getElementById('relCfgLogoUrl').value = perfil.logo_url;
      const previewImg = document.getElementById('relCfgLogoPreview');
      const previewContainer = document.getElementById('relCfgLogoPreviewContainer');
      if (previewImg && previewContainer) {
        previewImg.src = perfil.logo_url;
        previewContainer.style.display = 'block';
      }
      const btnText = document.getElementById('relCfgBtnUploadText');
      if (btnText) btnText.innerText = 'Alterar Logo do Relatório';
    }
  } catch (e) {
    console.error("Erro ao carregar perfil de relatório:", e);
  }
}

/* RELATÓRIO DE RETIFICAÇÃO (Configurações → Relatórios): qual serviço (modelo) dá o estilo e qual mandala vai na capa. Salva na hora, sem botão. */
async function carregarRelatorioRetificacaoConfig() {
  const wrap = document.getElementById('cfgRetifEstiloWrap'); if (!wrap) return;
  try {
    window.relatorioEditorAlvoAtual = null;   // não há editor de modelo aberto aqui: os botões de cor/paleta do Relatório não devem salvar rascunho nenhum
    const { data: { user } } = await supabaseClient.auth.getUser(); if (!user) return;
    const cf = await supabaseClient.from('configuracoes').select('retificacao_capa_bloco, retificacao_capa_mandala, retificacao_encerramento').eq('user_id', user.id).maybeSingle();
    const c = (cf && cf.data) || {};
    // as mesmas escolhas do editor de modelos do Relatório (relatorio.js): com/sem papiro, capa Céu/Papiro, cores, borda, círculo, tamanho do título
    const b = (c.retificacao_capa_bloco && typeof c.retificacao_capa_bloco === 'object') ? c.retificacao_capa_bloco : {};
    const estiloPdf = estiloPdfDoModelo(b), estiloCapa = estiloCapaDoModelo(b);
    wrap.innerHTML = relatorioCapaEstiloHtml(estiloPdf, estiloCapa, b.molduraPaginas === true)
      + relatorioPaletaCapaHtml(b.paletaId || RELATORIO_PALETA_CAPA_PADRAO, b.corFundo, b.corTitulo, b.corCabecalho, b.corBorda, b.temBorda, b.corCirculo, b.temCirculo, b.tamanhoTitulo, estiloCapa);
    const enc = document.getElementById('cfgRetifEncerramento'); if (enc) enc.value = c.retificacao_encerramento || '';
    const v = c.retificacao_capa_mandala || 'retificado';
    document.querySelectorAll('input[name="cfgRetifCapaMandala"]').forEach(r => { r.checked = r.value === v; });
    if (cf && cf.error) { const st = document.getElementById('cfgRetifRelStatus'); if (st) st.textContent = 'Não foi possível ler esta configuração: ' + cf.error.message; }
  } catch (e) { console.error('Configuração do relatório de retificação:', e); }
}
async function salvarRelatorioRetificacaoConfig() {
  const st = document.getElementById('cfgRetifRelStatus');
  try {
    const { data: { user } } = await supabaseClient.auth.getUser(); if (!user) return;
    const marcado = document.querySelector('input[name="cfgRetifCapaMandala"]:checked');
    const { error } = await supabaseClient.from('configuracoes').upsert({
      user_id: user.id,
      retificacao_capa_bloco: (typeof lerEstiloCapaDoFormulario === 'function' && document.getElementById('cfgRetifEstiloWrap') && document.getElementById('cfgRetifEstiloWrap').children.length) ? lerEstiloCapaDoFormulario() : undefined,
      retificacao_capa_mandala: marcado ? marcado.value : 'retificado',
      retificacao_encerramento: (document.getElementById('cfgRetifEncerramento').value || '').trim() || null
    }, { onConflict: 'user_id' });
    if (st) st.textContent = error ? 'Não salvou: ' + error.message : 'Salvo.';
  } catch (e) { if (st) st.textContent = 'Não salvou (sem conexão?).'; }
}
let relatorioRetifTimer = null;
function agendarSalvarRelatorioRetificacao() { clearTimeout(relatorioRetifTimer); relatorioRetifTimer = setTimeout(salvarRelatorioRetificacaoConfig, 700); }
window.agendarSalvarRelatorioRetificacao = agendarSalvarRelatorioRetificacao;
window.salvarRelatorioRetificacaoConfig = salvarRelatorioRetificacaoConfig;

/* PROCESSA O UPLOAD DO LOGO USADO NOS RELATÓRIOS (bucket 'logos', arquivo
   separado do logo da Captação de Clientes) */
async function fazerUploadLogoRelatorio(inputElement) {
  const file = inputElement.files[0];
  if (!file) return;

  const btnText = document.getElementById('relCfgBtnUploadText');
  if (btnText) btnText.innerText = "Enviando imagem...";

  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) {
      alert("Sessão não encontrada.");
      if (btnText) btnText.innerText = "Selecionar Logo do Relatório";
      return;
    }

    const fileExt = file.name.split('.').pop();
    const filePath = `${user.id}-logo-relatorio.${fileExt}`;

    const { error: uploadError } = await supabaseClient.storage
      .from('logos')
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      alert("Erro ao enviar imagem: " + uploadError.message);
      if (btnText) btnText.innerText = "Selecionar Logo do Relatório";
      return;
    }

    const { data: publicUrlData } = supabaseClient.storage
      .from('logos')
      .getPublicUrl(filePath);

    const publicUrl = `${publicUrlData.publicUrl}?t=${Date.now()}`;
    document.getElementById('relCfgLogoUrl').value = publicUrl;

    const previewImg = document.getElementById('relCfgLogoPreview');
    const previewContainer = document.getElementById('relCfgLogoPreviewContainer');
    if (previewImg && previewContainer) {
      previewImg.src = publicUrl;
      previewContainer.style.display = 'block';
    }

    if (btnText) btnText.innerText = "Alterar Logo do Relatório";
  } catch (e) {
    alert("Erro ao processar arquivo de imagem.");
    if (btnText) btnText.innerText = "Selecionar Logo do Relatório";
  }
}

/* SALVA O PERFIL DE RELATÓRIO (nome/telefone/e-mail/logo) NO SUPABASE */
async function salvarPerfilRelatorio() {
  const nome = document.getElementById('relCfgNome').value.trim();
  const telefone = document.getElementById('relCfgTelefone').value.trim();
  const email = document.getElementById('relCfgEmail').value.trim();
  const logoUrl = document.getElementById('relCfgLogoUrl').value.trim();

  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) { alert("Sessão não identificada."); return; }

    const { error } = await supabaseClient
      .from('relatorio_perfil')
      .upsert({ user_id: user.id, nome, telefone, email, logo_url: logoUrl, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });

    if (!error) {
      alert("Perfil de relatório salvo com sucesso!");
    } else {
      alert("Erro ao salvar perfil: " + error.message);
    }
  } catch (e) {
    alert("Erro de conexão ao salvar perfil.");
  }
}

/* ------------------------------------------
   CAPTAÇÃO DE CLIENTES — carregar/salvar o formulário externo
   ------------------------------------------ */

/* CARREGA AS CONFIGURAÇÕES DE CAPTAÇÃO DO SUPABASE E EXIBE PREVIEW */
async function carregarConfiguracoesCaptacao() {
  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) return;

    const { data, error } = await supabaseClient
      .from('configuracoes')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!error && data) {
      if (document.getElementById('cfgLogoUrl')) {
        const logoUrlAntiCache = data.logo_url ? `${data.logo_url.split('?')[0]}?t=${Date.now()}` : '';
document.getElementById('cfgLogoUrl').value = logoUrlAntiCache;
const publicLink = `https://astrohellenic.github.io/formulario.html?u=${user.id}`;
if (document.getElementById('cfgPublicFormUrl')) document.getElementById('cfgPublicFormUrl').value = publicLink;
renderLinksServicosFormulario(publicLink, user.id);
if (document.getElementById('cfgFormAbrirAgenda')) document.getElementById('cfgFormAbrirAgenda').checked = data.formulario_abrir_agenda === true;
mostrarAvisoAgendaRedirect();
if (document.getElementById('cfgRetifMinLigado')) {
  const mn = data.retificacao_fatos_min, mx = data.retificacao_fatos_max;      // null = sem mínimo / sem máximo
  document.getElementById('cfgRetifMinLigado').checked = mn !== null && mn !== undefined;
  document.getElementById('cfgRetifMin').value = (mn !== null && mn !== undefined) ? mn : 5;
  document.getElementById('cfgRetifMaxLigado').checked = mx !== null && mx !== undefined;
  document.getElementById('cfgRetifMax').value = (mx !== null && mx !== undefined) ? mx : '';
  atualizarCamposRetifFatos();
}
        // Atualiza a prévia do logo e o texto do botão se houver URL salva
        if (data.logo_url) {
          const previewImg = document.getElementById('cfgLogoPreview');
          const previewContainer = document.getElementById('logoPreviewContainer');
          const btnText = document.getElementById('btnUploadText');
          if (previewImg && previewContainer) {
            previewImg.src = logoUrlAntiCache;
            previewContainer.style.display = 'block';
          }
          if (btnText) btnText.innerText = 'Alterar Imagem do Logo';
        }
      }
      if (document.getElementById('cfgWebhookUrl')) document.getElementById('cfgWebhookUrl').value = data.webhook_url || '';
      if (document.getElementById('cfgRedirectUrl')) document.getElementById('cfgRedirectUrl').value = data.redirect_url || '';
      if (document.getElementById('cfgFormTema')) document.getElementById('cfgFormTema').value = ['ceu', 'sulfite', 'escuro', 'auto', 'embutido'].includes(data.formulario_tema) ? data.formulario_tema : 'claro';
    }
  } catch (e) {
    console.error("Erro ao carregar configurações de captação:", e);
  }
}

/* AVISO: com "abrir a agenda em seguida" marcado, o link de redirecionamento abre depois do horário escolhido */
function mostrarAvisoAgendaRedirect() {
  const caixa = document.getElementById('cfgFormAbrirAgenda');
  const aviso = document.getElementById('cfgAvisoAgendaRedirect');
  if (aviso) aviso.style.display = caixa && caixa.checked ? 'block' : 'none';
}

/* PROCESSA O UPLOAD DIRETO DA IMAGEM PARA O BUCKET 'LOGOS' */
async function fazerUploadLogo(inputElement) {
  const file = inputElement.files[0];
  if (!file) return;

  const btnText = document.getElementById('btnUploadText');
  if (btnText) btnText.innerText = "Enviando imagem...";

  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) {
      alert("Sessão não encontrada.");
      if (btnText) btnText.innerText = "Selecionar Imagem do Logo";
      return;
    }

    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}-logo.${fileExt}`;
    const filePath = `${fileName}`;

    // Upload do arquivo para o bucket 'logos' no Supabase Storage
    const { error: uploadError } = await supabaseClient.storage
      .from('logos')
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      alert("Erro ao enviar imagem: " + uploadError.message);
      if (btnText) btnText.innerText = "Selecionar Imagem do Logo";
      return;
    }

    // Pega a URL pública gerada pelo Supabase
    const { data: publicUrlData } = supabaseClient.storage
      .from('logos')
      .getPublicUrl(filePath);

    const publicUrl = `${publicUrlData.publicUrl}?t=${Date.now()}`;

    // Atualiza o campo oculto e a interface com a prévia
    document.getElementById('cfgLogoUrl').value = publicUrl;
    
    const previewImg = document.getElementById('cfgLogoPreview');
    const previewContainer = document.getElementById('logoPreviewContainer');
    if (previewImg && previewContainer) {
      previewImg.src = publicUrl;
      previewContainer.style.display = 'block';
    }

    if (btnText) btnText.innerText = "Alterar Imagem do Logo";

  } catch (e) {
    alert("Erro ao processar arquivo de imagem.");
    if (btnText) btnText.innerText = "Selecionar Imagem do Logo";
  }
}

/* UM LINK DE FORMULÁRIO PARA CADA SERVIÇO CADASTRADO (o nome vai em &servico=...) */
async function renderLinksServicosFormulario(publicLink, userId) {
  const el = document.getElementById('cfgLinksServicos');
  if (!el) return;
  const { data, error } = await supabaseClient.from('relatorio_presets').select('nome').eq('user_id', userId).order('nome', { ascending: true });
  if (error || !data || !data.length) { el.innerHTML = '<div class="menu-vazio">Nenhum serviço cadastrado ainda (Configurações → Serviços).</div>'; return; }
  el.innerHTML = data.map((sv, i) => `
    <div class="cfg-servico-link">
      <div class="cfg-servico-nome">${escapeHtml(sv.nome)}</div>
      <div class="cfg-linha-campo">
        <input type="text" id="cfgLinkServ${i}" class="modal-input" readonly value="${escapeHtml(publicLink + '&servico=' + encodeURIComponent(sv.nome))}">
        <button type="button" class="cfg-btn" onclick="copiarLinkFormulario('cfgLinkServ${i}')">Copiar</button>
      </div>
    </div>`).join('');
}

/* COPIA O LINK DO FORMULÁRIO PARA A ÁREA DE TRANSFERÊNCIA */
function copiarLinkFormulario(idCampo) {
  const input = document.getElementById(idCampo || 'cfgPublicFormUrl');
  if (!input || !input.value) return;
  
  navigator.clipboard.writeText(input.value).then(() => {
    alert('Link copiado com sucesso!');
  }).catch(() => {
    input.select();
    document.execCommand('copy');
    alert('Link copiado com sucesso!');
  });
}

/* ABRE A PÁGINA DE AGENDAR EM MODO TESTE (usa um dos seus mapas só pra identificar; nada é gravado) */
async function testarPaginaAgendar() {
  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) { alert("Sessão não identificada."); return; }
    const { data, error } = await supabaseClient.from('mapas').select('id').eq('user_id', user.id).limit(1);
    if (error || !data || !data.length) { alert("Cadastre ao menos um mapa para testar."); return; }
    window.open(`https://astrohellenic.com/agendar.html?u=${encodeURIComponent(user.id)}&c=${encodeURIComponent(data[0].id)}&teste=1`, '_blank');
  } catch (e) {
    alert("Erro ao abrir o teste.");
  }
}

/* Mínimo/máximo de fatos da retificação: o campo do número só vale com a caixinha marcada */
function atualizarCamposRetifFatos() {
  const mn = document.getElementById('cfgRetifMinLigado'), mx = document.getElementById('cfgRetifMaxLigado');
  if (!mn || !mx) return;
  document.getElementById('cfgRetifMin').disabled = !mn.checked;
  document.getElementById('cfgRetifMax').disabled = !mx.checked;
}

/* SALVA AS CONFIGURAÇÕES DE CAPTAÇÃO NO SUPABASE */
async function salvarConfiguracoesCaptacao() {
  const logoUrl = document.getElementById('cfgLogoUrl').value.trim();
  const webhookUrl = document.getElementById('cfgWebhookUrl').value.trim();
  const redirectUrl = document.getElementById('cfgRedirectUrl').value.trim();
  const formularioTema = document.getElementById('cfgFormTema') ? document.getElementById('cfgFormTema').value : 'claro';

  // mínimo e máximo de fatos da retificação (null = sem regra)
  const lerInteiro = (id) => { const v = parseInt(document.getElementById(id).value, 10); return Number.isFinite(v) && v >= 1 ? v : null; };
  const minLigado = !!(document.getElementById('cfgRetifMinLigado') && document.getElementById('cfgRetifMinLigado').checked);
  const maxLigado = !!(document.getElementById('cfgRetifMaxLigado') && document.getElementById('cfgRetifMaxLigado').checked);
  const retifMin = minLigado ? lerInteiro('cfgRetifMin') : null;
  const retifMax = maxLigado ? lerInteiro('cfgRetifMax') : null;
  if (minLigado && retifMin === null) { alert('Informe o número mínimo de fatos (um número inteiro, 1 ou mais).'); return; }
  if (maxLigado && retifMax === null) { alert('Informe o número máximo de fatos (um número inteiro, 1 ou mais).'); return; }
  if (retifMin !== null && retifMax !== null && retifMax < retifMin) { alert('O máximo de fatos não pode ser menor que o mínimo.'); return; }

  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) { alert("Sessão não identificada."); return; }

    const { error } = await supabaseClient
      .from('configuracoes')
      .upsert({
        user_id: user.id,
        logo_url: logoUrl,
        webhook_url: webhookUrl,
        redirect_url: redirectUrl,
        formulario_tema: formularioTema,
        formulario_abrir_agenda: !!(document.getElementById('cfgFormAbrirAgenda') && document.getElementById('cfgFormAbrirAgenda').checked),
        retificacao_fatos_min: retifMin,
        retificacao_fatos_max: retifMax
      }, { onConflict: 'user_id' });

    if (!error) {
      alert("Configurações salvas com sucesso!");
    } else {
      alert("Erro ao salvar configurações: " + error.message);
    }
  } catch (e) {
    alert("Erro de conexão ao salvar configurações.");
  }
}

/* ------------------------------------------
   SERVIÇOS — cadastro (seção "Serviços")
   ------------------------------------------ */

/* ==========================================
   CADASTRO DE SERVIÇOS
   Reaproveita a MESMA tabela que o módulo de Relatório usa pra "Modelo de
   Relatório" (relatorio_presets) — um serviço cadastrado aqui é, no banco, o
   mesmo registro que aparece como modelo em Relatório > Modelos. A tela do
   Relatório (relatorio.js) não é tocada por nada disso: aqui só criamos/
   editamos/apagamos nome, área, valor e duração; o conteúdo (blocos) continua
   sendo editado só lá.

   Colunas de relatorio_presets que esta tela usa além das de sempre:
     valor numeric(12,2), duracao_minutos integer, area_id uuid -> areas(id)
   Quem consome: Financeiro (área e valor ao escolher o serviço numa entrada)
   e Agenda (duração do horário). */

let cachedServicos = [];

/* CARREGA OS SERVIÇOS (=PRESETS DE RELATÓRIO) DO ASTRÓLOGO LOGADO E RENDERIZA A LISTA */
async function carregarServicos() {
  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) return;

    let res = await supabaseClient
      .from('relatorio_presets')
      .select('id, nome, valor, duracao_minutos, area_id, tem_modelo')
      .eq('user_id', user.id)
      .order('nome', { ascending: true });
    // coluna tem_modelo ainda não criada: tenta sem ela
    if (res.error) {
      res = await supabaseClient.from('relatorio_presets').select('id, nome, valor, duracao_minutos, area_id').eq('user_id', user.id).order('nome', { ascending: true });
    }
    // colunas novas ainda não criadas no Supabase: cai pra lista só com nome (não quebra a tela)
    if (res.error) {
      res = await supabaseClient.from('relatorio_presets').select('id, nome').eq('user_id', user.id).order('nome', { ascending: true });
    }
    cachedServicos = (!res.error && Array.isArray(res.data)) ? res.data : [];
  } catch (e) {
    console.error("Erro ao carregar serviços:", e);
    cachedServicos = [];
  }

  // nomes das áreas (cadastradas no Financeiro) pra mostrar na lista
  cachedAreasServicos = [];
  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (user) {
      const ar = await supabaseClient.from('areas').select('id, nome').eq('user_id', user.id).order('ordem', { ascending: true }).order('nome', { ascending: true });
      if (!ar.error && Array.isArray(ar.data)) cachedAreasServicos = ar.data;
    }
  } catch (e) { /* sem áreas: a lista só não mostra o nome delas */ }

  renderServicosList();
}
let cachedAreasServicos = [];

/* RENDERIZA A LISTA DE SERVIÇOS CADASTRADOS */
function renderServicosList() {
  const container = document.getElementById('servicosListContainer');
  if (!container) return;

  if (!cachedServicos || cachedServicos.length === 0) {
    container.innerHTML = `<div class="menu-vazio">Nenhum serviço cadastrado ainda.</div>`;
    return;
  }

  const nomeArea = id => { const a = cachedAreasServicos.find(x => x.id === id); return a ? a.nome : ''; };
  container.innerHTML = cachedServicos.map(servico => {
    const detalhe = [
      nomeArea(servico.area_id),
      (servico.valor !== null && servico.valor !== undefined) ? Number(servico.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '',
      servico.duracao_minutos ? servico.duracao_minutos + ' min' : ''
    ].filter(Boolean).join(' · ');
    return `
    <div class="cfg-servico">
      <div class="cfg-servico-corpo">
        <div class="cfg-servico-nome">${escapeHtml(servico.nome)}</div>
        ${detalhe ? `<div class="cfg-servico-det">${escapeHtml(detalhe)}</div>` : ''}
        ${servico.tem_modelo === false ? `<div class="cfg-servico-det">Sem modelo de relatório · <a href="#" onclick="criarModeloDoServico('${servico.id}'); return false;">Criar modelo</a></div>` : ''}
      </div>
      <div class="card-actions">
        <button type="button" class="action-record-btn edit-btn" onclick="abrirFormServico('${servico.id}')" title="Editar serviço">${menuIcone('editar', 18)}</button>
        <button type="button" class="action-record-btn delete-btn" onclick="apagarServico('${servico.id}', '${escapeHtml(servico.nome).replace(/'/g, "\\'")}')" title="Apagar serviço">${menuIcone('lixeira', 18)}</button>
      </div>
    </div>`;
  }).join('');
}

/* JANELA DE NOVO SERVIÇO / EDIÇÃO (nome, área, valor, duração) */
function abrirFormServico(id) {
  const sv = id ? cachedServicos.find(x => x.id === id) : null;
  if (id && !sv) return;
  const fechar = () => { const o = document.getElementById('servicoFormOverlay'); if (o) o.remove(); };
  fechar();

  const opcoesArea = '<option value="">Sem área</option>' +
    cachedAreasServicos.map(a => `<option value="${a.id}" ${sv && sv.area_id === a.id ? 'selected' : ''}>${escapeHtml(a.nome)}</option>`).join('');
  const lbl = '';
  const overlay = document.createElement('div');
  overlay.id = 'servicoFormOverlay';
  overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(15, 23, 42, 0.5); display: flex; align-items: center; justify-content: center; z-index: 99999999; padding: 16px; box-sizing: border-box;';
  overlay.innerHTML = `
    <div class="janela" style="width: 400px;" role="dialog" aria-modal="true"><div class="janela-corpo">
      <div class="titulo-secao">${sv ? 'Editar serviço' : 'Novo serviço'}</div>
      <label style="${lbl}">Nome</label>
      <input type="text" id="svNome" class="modal-input" placeholder="Ex.: Mapa Natal Clássico" value="${sv ? escapeHtml(sv.nome) : ''}" autocomplete="off">
      <label style="${lbl}">Área</label>
      <select id="svArea" class="modal-select">${opcoesArea}</select>
      <label style="${lbl}">Valor (R$)</label>
      <input type="text" id="svValor" class="modal-input" inputmode="decimal" placeholder="275,00" value="${sv && sv.valor !== null && sv.valor !== undefined ? String(sv.valor).replace('.', ',') : ''}" autocomplete="off">
      <label style="${lbl}">Duração (minutos)</label>
      <input type="text" id="svDuracao" class="modal-input" inputmode="numeric" placeholder="60" value="${sv && sv.duracao_minutos ? sv.duracao_minutos : ''}" autocomplete="off">
      ${sv ? '' : `<label class="janela-check"><input type="checkbox" id="svComModelo" checked> Este serviço tem relatório (cria o modelo de relatório)</label>`}
      <div class="janela-acoes">
        <button type="button" class="botao-texto janela-sec" id="svCancelar">Cancelar</button>
        <button type="button" class="botao-texto" id="svSalvar">Salvar</button>
      </div>
    </div></div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('#svCancelar').onclick = fechar;
  overlay.querySelector('#svSalvar').onclick = async () => { if (await salvarServico(id || null)) fechar(); };
  if (!sv) setTimeout(() => { try { overlay.querySelector('#svNome').focus(); } catch (x) {} }, 30);
}

/* SALVA (CRIA OU ATUALIZA) UM SERVIÇO. Um serviço novo nasce com os blocos padrão (mesma semente de um modelo
   novo em Relatório > Modelos), pra já ser utilizável como modelo. */
async function salvarServico(id) {
  const nome = document.getElementById('svNome').value.trim();
  if (!nome) { alert("Informe o nome do serviço."); return false; }

  const txtValor = document.getElementById('svValor').value.replace(/[R$\s]/g, '');
  let valor = null;
  if (txtValor) {
    const t = txtValor.includes(',') ? txtValor.replace(/\./g, '').replace(',', '.') : txtValor;
    valor = parseFloat(t);
    if (!isFinite(valor) || valor < 0) { alert("Valor inválido (ex.: 275,00)."); return false; }
    valor = Math.round(valor * 100) / 100;
  }
  const txtDur = document.getElementById('svDuracao').value.trim();
  let duracao = null;
  if (txtDur) {
    duracao = parseInt(txtDur, 10);
    if (!(duracao > 0)) { alert("Duração inválida (em minutos, ex.: 60)."); return false; }
  }
  const campos = { nome, valor, duracao_minutos: duracao, area_id: document.getElementById('svArea').value || null };

  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) { alert("Sessão não identificada."); return false; }

    let error;
    if (id) {
      ({ error } = await supabaseClient.from('relatorio_presets').update({ ...campos, updated_at: new Date().toISOString() }).eq('id', id));
    } else {
      const comModelo = !document.getElementById('svComModelo') || document.getElementById('svComModelo').checked;
      const blocosPadrao = (typeof RELATORIO_BLOCOS_PADRAO !== 'undefined') ? RELATORIO_BLOCOS_PADRAO : [];
      ({ error } = await supabaseClient.from('relatorio_presets').insert(comModelo
        ? { user_id: user.id, blocos: blocosPadrao, ...campos }
        : { user_id: user.id, blocos: [], tem_modelo: false, ...campos }));
    }
    if (error) { alert("Erro ao salvar o serviço: " + error.message); return false; }
    await carregarServicos();
    return true;
  } catch (e) {
    alert("Erro de conexão ao salvar o serviço.");
    return false;
  }
}

/* DEVOLVE O MODELO DE RELATÓRIO A UM SERVIÇO QUE ESTAVA SEM (conteúdo padrão, editável em Relatório → Modelos) */
async function criarModeloDoServico(id) {
  try {
    const blocosPadrao = (typeof RELATORIO_BLOCOS_PADRAO !== 'undefined') ? RELATORIO_BLOCOS_PADRAO : [];
    const { error } = await supabaseClient.from('relatorio_presets').update({ tem_modelo: true, blocos: blocosPadrao, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) { alert("Erro ao criar o modelo: " + error.message); return; }
    await carregarServicos();
  } catch (e) {
    alert("Erro de conexão ao criar o modelo.");
  }
}

/* APAGA UM SERVIÇO (COM CONFIRMAÇÃO) — remove a linha de relatorio_presets,
   então some também da lista de modelos em Relatório */
async function apagarServico(id, nome) {
  if (!await astroConfirm(`Tem certeza que deseja apagar o serviço "${nome}"?\n\nIsso também vai apagar o modelo de relatório vinculado a ele (o mesmo usado em Relatório → Modelos). Essa ação não pode ser desfeita.`)) return;

  try {
    const { error } = await supabaseClient.from('relatorio_presets').delete().eq('id', id);
    if (!error) {
      await carregarServicos();
    } else {
      alert("Erro ao apagar serviço: " + error.message);
    }
  } catch (e) {
    alert("Erro de conexão ao apagar serviço.");
  }
}

/* ------------------------------------------
   AGENDA — salvar disponibilidade e pastas visíveis
   ------------------------------------------ */

/* SALVA A DISPONIBILIDADE (substitui todas as regras do usuário pelas
   marcadas agora) + a duração/intervalo padrão (na tabela configuracoes) */
/* mais um horário no mesmo dia (ex.: manhã e tarde, com pausa pro almoço) */
function adicionarJanelaAgenda(dia) {
  const caixa = document.getElementById('agJanelas' + dia);
  if (!caixa) return;
  caixa.insertAdjacentHTML('beforeend', `
    <div class="cfg-janela">
      <input type="time" class="modal-input agJanInicio" value="14:00">
      <span>até</span>
      <input type="time" class="modal-input agJanFim" value="18:00">
      <button type="button" class="cfg-btn-mini" title="Tirar este horário" onclick="removerJanelaAgenda(this)">×</button>
    </div>`);
}
function removerJanelaAgenda(botao) {
  const linha = botao.closest('.cfg-janela');
  const caixa = linha && linha.parentElement;
  if (!caixa) return;
  if (caixa.querySelectorAll('.cfg-janela').length <= 1) { alert('Deixe pelo menos um horário. Para não atender nesse dia, desmarque o dia.'); return; }
  linha.remove();
}

async function salvarDisponibilidadeAgenda() {
  const novasRegras = [];
  for (let dia = 0; dia <= 6; dia++) {
    const checkbox = document.getElementById(`agDia${dia}`);
    if (!checkbox || !checkbox.checked) continue;
    const janelas = Array.from(document.querySelectorAll(`#agJanelas${dia} .cfg-janela`)).map(l => ({
      inicio: l.querySelector('.agJanInicio').value,
      fim: l.querySelector('.agJanFim').value
    })).filter(j => j.inicio && j.fim);
    for (const j of janelas) {
      if (j.inicio >= j.fim) { alert(`No dia ${AGENDA_DIAS_SEMANA[dia]}, o horário final precisa ser depois do inicial.`); return; }
    }
    // dois horários do mesmo dia não podem se misturar
    janelas.sort((a, b) => a.inicio.localeCompare(b.inicio));
    for (let k = 1; k < janelas.length; k++) {
      if (janelas[k].inicio < janelas[k - 1].fim) { alert(`No dia ${AGENDA_DIAS_SEMANA[dia]}, dois horários estão se misturando.`); return; }
    }
    janelas.forEach(j => novasRegras.push({ dia_semana: dia, hora_inicio: j.inicio, hora_fim: j.fim }));
  }

  const duracaoPadrao = parseInt(document.getElementById('agDuracaoPadrao').value, 10) || 60;
  const intervaloPadrao = parseInt(document.getElementById('agIntervaloPadrao').value, 10) || 0;
  const antecedenciaHoras = parseFloat(document.getElementById('agAntecedencia').value);
  const diasAFrente = parseInt(document.getElementById('agDiasAFrente').value, 10);
  const passo = parseInt(document.getElementById('agPasso').value, 10);
  const regrasNovas = {
    agenda_antecedencia_min: Number.isFinite(antecedenciaHoras) && antecedenciaHoras >= 0 ? Math.round(antecedenciaHoras * 60) : 120,
    agenda_dias_a_frente: Number.isFinite(diasAFrente) && diasAFrente >= 1 ? Math.min(diasAFrente, 120) : 45,
    agenda_passo_min: Number.isFinite(passo) && passo >= 5 ? passo : null
  };

  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) { alert("Sessão não identificada."); return; }

    const { error: erroDelete } = await supabaseClient.from('agenda_disponibilidade').delete().eq('user_id', user.id);
    if (erroDelete) { alert("Erro ao salvar disponibilidade: " + erroDelete.message); return; }

    if (novasRegras.length) {
      const { error: erroInsert } = await supabaseClient
        .from('agenda_disponibilidade')
        .insert(novasRegras.map(r => ({ ...r, user_id: user.id })));
      if (erroInsert) { alert("Erro ao salvar disponibilidade: " + erroInsert.message); return; }
    }

    const { error: erroConfig } = await supabaseClient
      .from('configuracoes')
      .upsert({ user_id: user.id, agenda_duracao_padrao_minutos: duracaoPadrao, agenda_intervalo_minutos: intervaloPadrao }, { onConflict: 'user_id' });
    if (erroConfig) { alert("Erro ao salvar duração/intervalo: " + erroConfig.message); return; }

    // regras novas (antecedência, dias à frente, passo): coluna pode ainda não existir no banco
    const { error: erroRegras } = await supabaseClient
      .from('configuracoes')
      .upsert({ user_id: user.id, ...regrasNovas }, { onConflict: 'user_id' });
    if (erroRegras) { alert("Disponibilidade salva, mas antecedência, dias à frente e passo dos horários ainda não puderam ser salvos (falta atualizar o banco): " + erroRegras.message); await carregarConfiguracoesAgenda(); return; }

    alert("Disponibilidade salva com sucesso!");
    await carregarConfiguracoesAgenda();
  } catch (e) {
    alert("Erro de conexão ao salvar disponibilidade.");
  }
}

/* SALVA QUAIS PASTAS ENTRAM NO SELETOR DE CLIENTE DO NOVO AGENDAMENTO.
   Antes de salvar pela primeira vez (coluna ainda null), mostra clientes
   de TODAS as pastas — ver o "null = todas" em iniciarModuloAgenda. Depois
   de salvar, vale exatamente o que ficou marcado (inclusive nenhuma, se
   for esse o caso). */
async function salvarPastasVisiveisAgenda() {
  const marcadas = Array.from(document.querySelectorAll('.agPastaCheckbox:checked')).map(c => c.value);

  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) { alert("Sessão não identificada."); return; }

    const { error } = await supabaseClient
      .from('configuracoes')
      .upsert({ user_id: user.id, agenda_pastas_visiveis: marcadas }, { onConflict: 'user_id' });

    if (error) { alert("Erro ao salvar pastas visíveis: " + error.message); return; }

    alert("Pastas visíveis salvas com sucesso!");
    await carregarConfiguracoesAgenda();
  } catch (e) {
    alert("Erro de conexão ao salvar pastas visíveis.");
  }
}

/* ------------------------------------------
   SEGURANÇA E CONTA — manter logado, senha e sair
   ------------------------------------------ */

function alternarManterLogado(status) {
  localStorage.setItem('astro_keep_logged', status);
}

async function trocarSenhaUsuario() {
  const newPass = document.getElementById('cfgNewPassword').value.trim();
  if (!newPass || newPass.length < 6) {
    alert("A nova senha deve ter pelo menos 6 caracteres.");
    return;
  }

  try {
    const { error } = await supabaseClient.auth.updateUser({ password: newPass });
    if (!error) {
      alert("Senha alterada com sucesso!");
      document.getElementById('cfgNewPassword').value = '';
    } else {
      alert("Erro ao alterar senha: " + error.message);
    }
  } catch (e) {
    alert("Erro de conexão ao alterar senha.");
  }
}

async function fazerLogout() {
  try { localStorage.removeItem('astro_ultimo_perfil'); } catch (e) {}
  try { localStorage.removeItem('astro_ultimo_modulo'); } catch (e) {}
  try {
    await supabaseClient.auth.signOut();
    location.reload();
  } catch (e) {
    location.reload();
  }
}


/* PLANO E ASSINATURA — cobrança mensal pelo Asaas. A função do Supabase (supabase/functions/asaas) cria a assinatura e devolve o
   link de pagamento; quando o Asaas avisa que pagou, ela mesma muda perfis.nivel. Aqui só se mostra o plano e se pede o link. */
const PLANOS_ASSINATURA = [
  { id: 'essencial', nome: 'Essencial', valor: 'R$ 23', itens: ['Temas Papiro, Céu, Sulfite, Claro e Escuro', 'Ícones esféricos dos planetas', 'Cor dos níveis (violeta e ocre)', 'Até 10 mapas', 'Todos os lotes na mandala'] },
  { id: 'pro', nome: 'Pro', valor: 'R$ 57', destaque: true, itens: ['Tudo do Essencial', 'Mapas sem limite'] }
];
const NOMES_NIVEL = { basico: 'Básico', essencial: 'Essencial', pro: 'Pro', admin: 'Administrador' };
function planoEhAssinante() { return ['essencial', 'pro', 'admin'].includes(window.nivelPlano); }
/* Coroa (a que estava guardada em planetIcons.js): só aparece em quem assina. */
function coroaPlanoSvg(tam) {
  return `<svg class="icone" viewBox="0 0 64 64" width="${tam}" height="${tam}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE_COROA_MONOLINE}</svg>`;
}
function htmlCfgPlano() {
  const atual = window.nivelPlano || 'basico';
  const assinante = planoEhAssinante();
  const ordem = { basico: 0, essencial: 1, pro: 2, admin: 3 };
  const cabecalho = assinante ? `
      <div class="cfg-card cfg-card-largo cfg-plano-topo">
        <span class="cfg-plano-coroa">${coroaPlanoSvg(44)}</span>
        <div>
          <h4 class="cfg-card-titulo">Plano ${NOMES_NIVEL[atual]} <span class="cfg-plano-selo">Assinante</span></h4>
          <p class="cfg-card-desc" style="margin:0">${atual === 'admin' ? 'Conta administradora, com tudo liberado.' : 'Obrigado por apoiar o Astro Hellenic. Aqui você troca de plano ou cancela quando quiser.'}</p>
        </div>
      </div>` : `
      <div class="cfg-card cfg-card-largo cfg-plano-topo">
        <div>
          <h4 class="cfg-card-titulo">Você está no plano Básico</h4>
          <p class="cfg-card-desc" style="margin:0">Gratuito, com 2 mapas. Assine para ter todos os temas, ícones esféricos e mais mapas.</p>
        </div>
      </div>`;
  const cartoes = PLANOS_ASSINATURA.map(p => {
    let botao;
    if (atual === p.id) botao = '<span class="cfg-card-desc" style="margin:0">Seu plano atual</span>';
    else if (atual === 'admin') botao = '';
    else botao = `<button type="button" class="cfg-btn cfg-btn-primario" onclick="assinarPlano('${p.id}')">${ordem[atual] > ordem[p.id] ? 'Mudar para' : (assinante ? 'Fazer upgrade para' : 'Assinar')} ${p.nome}</button>`;
    return `
      <div class="cfg-card${p.destaque ? ' cfg-plano-destaque' : ''}">
        <h4 class="cfg-card-titulo">${p.nome}${p.destaque ? ' <span class="cfg-plano-selo">Completo</span>' : ''}</h4>
        <div class="cfg-plano-preco">${p.valor}<span> por mês</span></div>
        <ul class="cfg-plano-lista">${p.itens.map(i => `<li>${i}</li>`).join('')}</ul>
        <div class="cfg-acoes">${botao}</div>
      </div>`;
  }).join('');
  const cpf = atual === 'admin' ? '' : `
      <div class="cfg-card cfg-card-largo">
        <label class="cfg-card-desc" for="cfgCpfAssinatura">CPF ou CNPJ para a cobrança</label>
        <input type="text" id="cfgCpfAssinatura" class="modal-input" inputmode="numeric" autocomplete="off">
        <div id="cfgPlanoErro" class="cfg-card-desc" style="color: var(--terracota);"></div>
      </div>`;
  const gerenciar = (atual === 'essencial' || atual === 'pro') ? `
      <div class="cfg-card cfg-card-largo">
        <h4 class="cfg-card-titulo">Gerenciar assinatura</h4>
        <p class="cfg-card-desc">Cancelando, o plano volta para o Básico (seus mapas continuam salvos). A troca de plano é feita pelos botões acima.</p>
        <div class="cfg-acoes"><button type="button" class="cfg-btn" onclick="cancelarAssinatura()">Cancelar assinatura</button></div>
      </div>` : '';
  return `<div class="cfg-grid">${cabecalho}${cartoes}${cpf}${gerenciar}</div>`;
}
async function chamarFuncaoPlano(acao, corpo) {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session) throw new Error('Entre na sua conta.');
  const r = await fetch(SUPABASE_URL + '/functions/v1/dynamic-task?acao=' + acao, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token, apikey: SUPABASE_KEY },
    body: JSON.stringify(corpo || {})
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (j.erro === 'ação desconhecida') throw new Error('Esta opção ainda não está disponível. Tente de novo mais tarde.');
    throw new Error(j.erro || ('Não deu certo (' + r.status + ').'));
  }
  return j;
}
async function assinarPlano(plano) {
  const erro = document.getElementById('cfgPlanoErro');
  const cpf = (document.getElementById('cfgCpfAssinatura') || {}).value || '';
  if (erro) erro.textContent = '';
  try {
    const j = await chamarFuncaoPlano('assinar', { plano, cpf });
    if (!j.url) throw new Error('Não foi possível criar a assinatura.');
    window.location.href = j.url;
  } catch (e) {
    if (erro) erro.textContent = e.message;
  }
}
async function cancelarAssinatura() {
  if (!confirm('Cancelar a assinatura? O plano volta para o Básico (2 mapas para criar novos).')) return;
  const erro = document.getElementById('cfgPlanoErro');
  try {
    await chamarFuncaoPlano('cancelar');
    window.nivelPlano = 'basico';
    try { localStorage.setItem('astro_nivel_plano', 'basico'); } catch (e) {}
    atualizarBannerPlano();
    atualizarTelaConfiguracoes();
  } catch (e) {
    if (erro) erro.textContent = e.message;
  }
}
window.cancelarAssinatura = cancelarAssinatura;
window.assinarPlano = assinarPlano;


/* FAIXA DO PLANO: aparece na tela principal só para o plano Básico (já carregado); fechar vale até fechar a aba. */
function atualizarBannerPlano() {
  const el = document.getElementById('banner-plano');
  if (!el) return;
  let fechado = false;
  try { fechado = sessionStorage.getItem('astro_banner_plano_fechado') === '1'; } catch (e) {}
  el.style.display = (window.nivelPlano === 'basico' && !fechado) ? 'flex' : 'none';
}
function fecharBannerPlano() {
  try { sessionStorage.setItem('astro_banner_plano_fechado', '1'); } catch (e) {}
  atualizarBannerPlano();
}
window.atualizarBannerPlano = atualizarBannerPlano;
window.fecharBannerPlano = fecharBannerPlano;
