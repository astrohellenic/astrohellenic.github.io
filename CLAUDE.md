# Notas para trabalhar neste repositório

Anotações de coisas não óbvias descobertas na prática, pra não repetir o
mesmo problema (ou o mesmo diagnóstico) da próxima vez.

## Regra de ouro: não trocar 10 coisas boas por 1 coisa resolvida

Pedido pra resolver UM problema específico não é autorização pra mexer
em ferramentas/arquivos que não foram citados, nem pra aceitar que a
correção quebre algo que já funcionava. Se a única solução encontrada
pra um bug troca esse bug por outro (ou estraga algo que estava bom em
outro lugar), **isso não é uma solução** — é hora de parar e avisar o
astrólogo, não de publicar a troca. "Resolver o problema" significa sair
com aquele problema a menos e **nada** a mais quebrado, mesmo que isso
signifique deixar o problema original em aberto por enquanto.

## Como conversar com o astrólogo: curto, e UMA pergunta por vez

O astrólogo reclamou várias vezes (04/10/2026, de novo depois de uma
resposta longa sobre a Sinastria): respostas com muitos detalhes e várias
perguntas juntas fazem ele se perder e esquecer o que tinha que responder.
Ele é humano, não consegue guardar 10 coisas de uma vez.

- **Respostas curtas e diretas.** Sem explicar o "porquê" de cada coisa.
- **Perguntar UMA coisa por vez.** Só faz a próxima pergunta depois que ele
  responder a anterior. Nunca uma lista de perguntas numa mensagem só.
- **Cada pergunta é só a pergunta**, sem justificativa comprida. Se
  precisar de contexto, no máximo uma frase.
- Texto que vai pra um site dele: mostrar o texto completo antes de
  publicar (ele precisa ler o que vai ao ar), mas o resto da conversa
  fica enxuto.

## Regra de ouro 2: nada de `localStorage` pra estado que devia estar no Supabase

Esse software tem Supabase pra guardar estado — **qualquer preferência ou
configuração do astrólogo tem que ser salva lá, não em `localStorage`**,
mesmo que pareça "só um detalhezinho de interface". `localStorage` é por
navegador/aparelho: o que é salvo ali num Chrome do computador não
aparece no Safari do celular, nem em outro navegador — é exatamente esse
tipo de sumiço inexplicável ("configurei e não ficou salvo") que confunde
o astrólogo quando ele testa em mais de um lugar.

Caso concreto (20/09/2026): a ordenação da lista de clientes (campo +
direção) foi corrigida uma primeira vez salvando em
`localStorage.setItem('astro_sort_field'/'astro_sort_direction', ...)`
— resolvia o sintoma testado na hora (a ordem sumia ao recarregar a
página), mas continuava sumindo ao trocar de navegador, porque nunca
tinha ido pro Supabase. Teve que ser corrigido de novo, dessa vez
salvando em `configuracoes.ordenacao_clientes_campo`/
`ordenacao_clientes_direcao` (mesmo padrão de `tema_mandala` e
`estilo_planetas`, carregado após o login em `carregarOrdenacaoClientes`
e salvo em `salvarOrdenacaoClientes`).

**Antes de usar `localStorage` pra qualquer coisa nova, perguntar: "isso
é uma preferência do astrólogo, ou é só estado de navegação da aba
atual?"** Preferência (ordenação, tema, filtros salvos, qualquer
configuração) → Supabase, sempre. `localStorage` só serve pra coisa que
é mesmo específica daquele navegador/aparelho por natureza — e mesmo
assim, na dúvida, perguntar antes em vez de assumir.

Usos de `localStorage` que já existem no código, revisados com o
astrólogo em 20/09/2026 — ele confirmou que esses são "estado de
navegação da aba", diferente de preferência, e devem **continuar em
`localStorage`** (não migrar pro Supabase):
- `astro_keep_logged` — se o "manter conectado" fica marcado (checkbox
  de login).
- `astro_ultimo_modulo` — qual ferramenta (Mandala, Relatório etc.)
  estava aberta, pra voltar nela ao recarregar.
- `astro_ultimo_perfil` — qual mapa/cliente estava aberto.
- `relatorioUltimoPreset` — qual modelo de relatório foi usado por
  último.
- `astro_modo_cor` — modo claro/escuro/automático (aparência do
  aparelho; "seguir o tema do dispositivo" só faz sentido por aparelho).
- `astro_tema_mandala` — Tema Céu ou claro (**desde 03/10/2026**; antes
  era `configuracoes.tema_mandala` no Supabase). Decisão do astrólogo:
  como o Céu hoje cobre o software inteiro, é aparência do aparelho,
  igual ao claro/escuro — e precisa estar no `localStorage` pra abrir já
  no tema certo, lido por um script no `<head>`/início do `<body>` em
  `index.html` antes de qualquer coisa desenhar (se viesse do Supabase,
  o claro/escuro apareceria por trás até a resposta chegar e só então o
  Céu entrava). `carregarTemaMandala` só lê a coluna antiga UMA vez, num
  aparelho que ainda não escolheu (migração). **Não migrar de volta pro
  Supabase por semelhança com a Regra de ouro 2.**
  A tela Aparência tem **uma lista só**: Céu, Claro, Escuro, Automático
  (`salvarAparencia`). O Automático só escolhe entre claro e escuro, nunca
  Céu; escolher Claro/Escuro/Automático desliga o Céu. **O Céu é um tema
  INDEPENDENTE: com ele ligado não existe base clara nem escura por trás**
  (`aplicarModoCor` nunca liga `tema-escuro` enquanto `temaMandala` for
  'ceu'; o modo de cor guardado só volta a valer quando o Céu é desligado).
  Por isso o script do Céu vem ANTES do script do modo de cor no `<head>`.

Ou seja, a régua não é "localStorage é sempre errado" — é "preferência/
configuração consciente do astrólogo (algo que ele foi lá e escolheu,
esperando que valha em qualquer lugar que ele use o site) vai pro
Supabase; estado de 'onde eu estava' pra retomar a navegação na mesma
aba/aparelho pode continuar local".

Regras específicas que vieram de sessões onde isso foi ignorado (dia
18-19/09/2026, ver a seção de `touch-action` abaixo pro caso concreto):

- **Não mexer em arquivo/ferramenta que não foi mencionado no pedido**,
  mesmo que pareça ter "o mesmo problema" por semelhança de código. Se
  achar que outro lugar tem o mesmo bug, avisar e perguntar antes, não
  corrigir de bandeja junto.
- **Não publicar (`git push`) na `main` sem o astrólogo pedir
  explicitamente** cada vez — não vale um "pode colocar" de uma vez
  virar autorização permanente pras próximas mudanças da sessão.
- Testar e errar em CSS de gesto de toque (`touch-action`, zoom por
  transform etc.) **custa caro**: cada tentativa consome uma rodada
  inteira de "publica → ele testa no aparelho dele → volta com o
  resultado", que é lento e gasta a cota dele. Antes de propor uma
  correção nessa área, ler primeiro se já existe alguma nota aqui sobre
  o mesmo elemento/padrão.
- **Todo commit que edita um arquivo `.js`/`.svg`/`.png` referenciado
  com `?v=` em `index.html` tem que bumpar esse `?v=` NO MESMO commit,
  sem exceção** — esquecer isso faz o astrólogo testar uma versão
  antiga sem ninguém perceber (ele vê "não mudou nada" e acha que a
  correção não pegou, quando na verdade nem chegou no navegador dele).
  Aconteceu duas vezes na sessão de 29/09/2026 só com `relatorio.js`
  (parou de bumpar depois das correções de página em branco/297mm do
  PDF) — antes de dizer "pronto, publiquei" pro astrólogo testar,
  conferir se o arquivo mexido tem uma linha `?v=` em `index.html` e,
  se tiver, se ela foi atualizada joint com essa mudança.

## `#mandala-container` e `position: sticky` fora do modo Mandala

`#mandala-container` (o painel principal onde cada módulo desenha sua
tela, em `index.html`) tem `overflow-y` não-visível (`scroll`/`auto`,
dependendo da regra) fixo no CSS. Isso existe só por causa do módulo
Mandala/Mapa Natal: a imagem da mandala usa essa altura como referência
pra encolher e caber na tela (`max-height: 100%`); sem isso ela corta
nas laterais em telas largas.

Em **qualquer outro módulo** (Relatório, Profecção, Tabela Técnica etc.),
a intenção do CSS é a oposta: quem rola é a **página inteira**
(`body`/`html`), não o `#mandala-container` — tem até um comentário
explícito no `index.html` sobre isso (bloco `:not(.modo-mandala)`,
"LIBERA A ROLAGEM GLOBAL DA PÁGINA").

O problema: mesmo fora do modo Mandala, `#mandala-container` continuava
com `overflow-y` não-visível declarado no CSS — e isso **sozinho** já
basta pro navegador tratá-lo como o "ancestral com rolagem" de qualquer
`position: sticky` dentro dele, mesmo que esse container nunca role de
verdade nesse modo (quem rola é a página, um nível acima). Resultado:
qualquer barra sticky ficava grudada dentro de um container "fantasma"
que não acompanha a rolagem real da tela — parecia simplesmente não
funcionar, sem erro nenhum no console.

**Correção** (`supabase.js`, função `abrirModuloTecnica` — o único lugar
que troca de módulo): fora do modo Mandala/Radix, `#mandala-container`
recebe `style.overflowY = 'visible'` via JS (o inline style vence a
regra do CSS, que não usa `!important`); ao reabrir Mandala/Radix, o
estilo inline é limpo (`= ''`) e o container volta a herdar o
`overflow-y` normal do CSS.

Essa correção **ficou valendo** (não precisa repetir módulo por módulo,
é feita uma vez em `abrirModuloTecnica`) e é útil por si só — mas na
prática, **não bastou** pra destravar o `position: sticky` no celular
(testado em dois navegadores, inclusive aba anônima, pelo astrólogo que
usa o site). Ou tem mais alguma coisa entrando na jogada (algum
comportamento específico de Safari/iOS com sticky dentro de flex, por
exemplo) que não foi totalmente identificada, ou simplesmente
`position: sticky` é frágil demais nesse layout pra confiar.

## Conclusão prática: NÃO use `position: sticky` pra barra sempre-visível — use `position: fixed` + espaçador medido em JS

Depois de duas tentativas com `sticky` (mexendo na rolagem aninhada da
tela e depois no overflow do `#mandala-container`) sem sucesso real no
aparelho do usuário, a solução que funcionou de verdade (barra
Editar/Prévia/Salvar do editor de Relatório, `relatorio.js`,
`renderizarTelaEditorRelatorio`) foi abandonar `sticky` e usar:

1. A barra em si: `position: fixed; top: 0; left: 0; right: 0;` — presa
   direto na tela (viewport), sem depender de qual ancestral "conta"
   como scroll container. Full-width, com um `<div>` interno
   (`max-width` + `margin: 0 auto`) pra centralizar o conteúdo.
2. Como um elemento `fixed` sai do fluxo normal da página, um
   **espaçador** (`<div>` vazio) logo depois dela no HTML reserva o
   mesmo espaço que ela ocupa — senão o conteúdo seguinte nasce
   escondido atrás dela.
3. A altura do espaçador é **medida em JS** (`barra.offsetHeight`), não
   chutada em CSS, porque muda com o tamanho da tela (ex.: a barra pode
   quebrar em duas linhas em aparelhos bem estreitos) — recalculada de
   novo em `resize` (ver `ajustarEspacadorBarraFixaEditor`).

Pra qualquer ferramenta futura que precise de uma barra ou controle
sempre visível durante a rolagem: comece direto por `position: fixed` +
espaçador medido em JS, nesse padrão. Não vale a pena gastar tempo
tentando fazer `position: sticky` funcionar nesse layout de novo.

Histórico: PRs #103, #104 e #106 no repo (#103 e #104 foram as tentativas
com `sticky`, incompletas na prática; #106 trocou pra `position: fixed`,
que resolveu de fato).

## `touch-action` nos wrappers `overflow-x: auto` das tabelas largas (Matriz de Visibilidade, Painel Técnico, Profecção Mensal)

**Atualização (19/09/2026, à noite) — `pan-y` sozinho NÃO é suficiente:**
a nota abaixo (do mesmo dia, mais cedo) tratava `touch-action: pan-y`
como solução definitiva porque resolvia a dança — só que criou um
problema novo, que o astrólogo só notou ao testar de verdade: com
`pan-y`, o navegador para de reconhecer pinça-pra-zoom **em cima do
próprio wrapper** (só funciona encostando fora dele, tipo no cabeçalho,
e depois é preciso procurar o trecho específico da tabela rolando —
inviável quando o que se quer ver é um ponto específico e pequeno no
meio da tabela). Sem-dançar E com-pinça-na-própria-tabela ao mesmo
tempo **não é possível só com CSS/touch-action nativo** — as duas
coisas usam o mesmo mecanismo do navegador, que ou captura o gesto de
duas pontas (dança, porque briga com o `transform:scale` do
auto-encolhimento) ou não captura nada (sem dança, mas sem pinça na
tabela também).

**Solução de verdade, implementada em `tabelaTecnica.js` dentro de
`renderPainelTecnico`:** manter `touch-action: pan-y` nos wrappers (pra
rolagem vertical da página continuar normal) e implementar o
pinça-pra-zoom **à mão em JS** (função `ativarPinchZoomTabela`,
`touchstart`/`touchmove`/`touchend` com `e.preventDefault()`), em vez
de depender do gesto nativo do navegador pra isso. Como o `touch-action`
nunca deixa o navegador participar, não tem mais briga nenhuma com o
`transform:scale` — o próprio `transform:scale` do auto-encolhimento
(a variável de escala) é ajustado diretamente pelo nosso código a cada
`touchmove` de dois dedos, com o ponto entre os dedos mantido fixo na
tela (rolando `outerScroll.scrollLeft` e a página via `window.scrollBy`
pra compensar). Também implementa arrastar com um dedo só na horizontal
(pra navegar depois de já ter dado zoom), só ativado quando o gesto é
claramente mais horizontal que vertical, pra não brigar com a rolagem
vertical normal da página.

Isso resolve as três exigências ao mesmo tempo: abre encolhida (auto-
encolhimento intacto), não dança (touch-action nativo nunca entra em
ação), e dá pra ampliar tocando em qualquer lugar da própria tabela
(pinça implementado à mão). Só foi feito na Tabela Técnica até agora —
a Profecção Mensal continua só com `pan-y` puro (sem pinça na própria
tabela), porque não foi pedido mexer nela.

### Histórico (texto original de mais cedo no mesmo dia, mantido por contexto)

Essas tabelas (`matrizOuterScroll`/`painelPrincipalOuterScroll` em
`tabelaTecnica.js`, `profMensalOuterScroll` em `profeccao.js`) são mais
largas que a tela, então: (1) o wrapper tem `overflow-x: auto;
overflow-y: hidden` pra rolar só na horizontal, e (2) a tabela em si
tem um auto-encolhimento em JS (`encolherTabelaParaCaber`/equivalente)
que aplica `transform: scale(...)` calculado a partir da largura
disponível, pra abrir já "caber na tela" em vez de gigante e cortada —
e, como a escala reduz tudo proporcionalmente (é texto/vetor), o
usuário consegue ler os detalhes de novo dando zoom com o dedo.

**A configuração correta, já confirmada pelo astrólogo, é
`touch-action: pan-y` nesses três wrappers — nada mais, nada menos.**
Foi resolvida de fato pela primeira vez no commit `ec8bdd9` (manhã de
17/09/2026): "Os contêineres de rolagem horizontal das tabelas...
capturavam parte do gesto de pinça como rolagem interna, fazendo as
tabelas escorregarem de lado enquanto o usuário tentava ampliar/reduzir
a página com os dedos. touch-action: pan-y restringe esses contêineres
à rolagem vertical, deixando o pinch-zoom da página passar livremente."
Restringir o wrapper a **só** `pan-y` faz o gesto de pinça (e até um
arrasto lateral de um dedo só) **não ser capturado por ele de jeito
nenhum**, escapando pra ser tratado no nível da página — é isso que
impede a tabela de "escorregar"/"dançar" de lado. A rolagem vertical da
página continua funcionando tocando na tabela (o `pan-y` permite, e
como o wrapper tem `overflow-y:hidden` — nada pra rolar internamente —
o gesto sobe pro ancestral, a página).

**Erro que já aconteceu uma vez, não repetir:** no mesmo dia
(17/09/2026, à tarde), tentando resolver uma queixa *diferente*
("pinça bloqueado"), um commit posterior (`72cdb58`) **removeu esse
`touch-action` por completo** da Tabela Técnica, sem perceber que
reabria a dança que `ec8bdd9` já tinha corrigido de manhã. Isso ficou
sem ninguém notar por um bom tempo (a Profecção Mensal nunca perdeu o
`pan-y` dela, só a Tabela Técnica ficou sem) até o astrólogo reportar
de novo "a tabela dançando" numa sessão seguinte (18-19/09/2026) — e aí
teve uma sessão inteira de tentativas erradas (`manipulation`, `pan-x
pan-y`, trocar `transform` por `zoom`) até alguém finalmente comparar
com o histórico de commits e achar que `ec8bdd9` já tinha resolvido
isso da forma mais simples possível. **Antes de investigar esse bug do
zero, sempre conferir primeiro se já não tem a resposta no `git log`
do arquivo** (`git log -p -- tabelaTecnica.js`) — economiza uma sessão
inteira de tentativa e erro.

Variações tentadas e descartadas nessa sessão de retrabalho (não
repetir nenhuma):

- **`touch-action: manipulation`** (pan-x + pan-y + pinch-zoom): volta
  a deixar o wrapper capturar parte do gesto de pinça/arrasto lateral
  como se fosse rolagem própria — exatamente o que `ec8bdd9` identificou
  como causa da dança. Reproduz o bug.
- **`touch-action: pan-x pan-y`** (sem `pinch-zoom`): mesma coisa, ainda
  pior — com um wrapper que aceita pan-x, ele ativamente tenta rolar a
  si mesmo horizontalmente a cada arrasto, mesmo de um dedo só.
- **Trocar `transform: scale` por `zoom`** no auto-encolhimento (só na
  Tabela Técnica): distorceu a tabela (ficou retangular/esticada em vez
  de proporcional) e descasou o tamanho entre Matriz e Painel. Não
  precisa disso — `pan-y` sozinho já resolve sem tocar no
  auto-encolhimento.

**Conclusão prática:** `touch-action: pan-y` (nada mais) nos três
wrappers, ponto final. Não precisa de pinça implementado à mão em JS,
não precisa trocar `transform` por `zoom` — o problema nunca foi o
auto-encolhimento, era só essa uma linha de `touch-action`.

## Fuso horário do mapa nunca vinha do fuso político real — só de uma fórmula de longitude (19/09/2026)

Até essa sessão, `calcularFusoPorLongitude(lon)` (`mandala.js`) era a
**única** forma de determinar o fuso de um mapa: `Math.round(lon / 15)`,
uma fatia matemática de 15° em 15°. Isso funciona "por acaso" pra quem
nasce perto do meridiano de referência do próprio fuso (São
Paulo/Brasília, perto de -45°), mas erra silenciosamente pra qualquer
lugar mais afastado dele que ainda está no mesmo fuso político — por
exemplo, o Rio Grande do Sul inteiro (perto de -54°) cai fora da faixa
de -45°±7,5° e a fórmula devolve -4 em vez do -3 correto. Foi assim que
uma cliente nascida em São Luiz Gonzaga, RS apareceu com Ascendente em
Câncer em vez de Gêmeos — o erro de 1h no fuso desloca o Ascendente o
suficiente pra trocar de signo.

Também importa: o campo `fuso` **nunca foi salvo no banco** (tabela
`mapas`, nem na criação em `salvarNovoMapaAutomaticamente` nem na edição
em `salvarEdicaoMapaModal`, ambos só gravam `latitude`/`longitude`), e o
formulário público (`formulario.html`) também nunca grava fuso. Ou seja,
`calcularFusoPorLongitude` não era um fallback raro — era o caminho
**sempre** percorrido, pra todo mapa salvo, toda vez que ele é reaberto.

**Correção:** nova função `calcularFusoPreciso(lat, lon, ano, mes, dia,
hora, minuto)` em `mandala.js`, usada nos pontos onde o fuso é
realmente determinado (`aplicarDadosDoPerfilNoMapa`,
`confirmarNovoMapaModal`, `carregarCeuDoMomento`):

1. Acha o fuso IANA real do ponto (ex.: `America/Sao_Paulo`,
   `America/Manaus`) com a biblioteca `tz-lookup.js`, vendorizada na
   raiz do repo (pacote npm `tz-lookup`, licença CC0, ~73KB, dados do
   [timezone-boundary-builder](https://github.com/evansiroky/timezone-boundary-builder)).
   Isso já resolve o fuso certo em qualquer país do mundo, não só no
   Brasil — sem precisar de nenhuma API externa em tempo de execução
   (a biblioteca é só dados+função, roda 100% no navegador do
   astrólogo/cliente).
2. Com o fuso IANA em mãos, usa o `Intl.DateTimeFormat` **nativo do
   navegador** (que já carrega o histórico completo de cada fuso) pra
   achar o deslocamento de UTC certo **na data de nascimento**, não no
   de hoje — importante porque o Brasil teve horário de verão até 2019
   (e a maioria dos países que usa tem seu próprio histórico). É por
   isso que a correção não podia ser só "tabela de fuso fixo por
   estado": duas pessoas nascidas no mesmo lugar em datas diferentes
   podem ter deslocamentos de UTC diferentes.
3. Nunca lança erro — qualquer falha (biblioteca não carregada, `Intl`
   indisponível, coordenada inválida) cai de volta pro
   `calcularFusoPorLongitude` de sempre, que continua existindo como
   último recurso. Os outros lugares do código que só usam
   `calcularFusoPorLongitude` como fallback de emergência (em
   `direcoes.js`, `liberacao.js`, `lotes-calculadora.js`,
   `tabelaTecnica.js` e em dois pontos do próprio `mandala.js`) foram
   **deixados como estavam** — na prática nunca mais deviam ser
   acionados, já que `currentGeo.fuso` agora sempre nasce correto; não
   havia necessidade de tocar nesses arquivos.

Testado manualmente (fora do navegador, via Node, simulando `Intl` e a
biblioteca) contra vários casos: São Luiz Gonzaga/RS em 28/03/1992 dá
-3 (confirmado pelo astrólogo); Manaus dá -4; Nova York alterna -5/-4
entre inverno e verão (horário de verão americano); Lisboa alterna
0/+1; coordenada inválida cai no fallback sem travar.

## Gerador de PDF do Relatório (`baixarRelatorioPDF`, `relatorio.js`) — o mecanismo em si é frágil demais, não adianta remendar de novo (22/09/2026)

**Não tentar mais remendos pontuais nisso — a correção de verdade é
trocar o gerador de PDF inteiro por um backend rodando Chrome
headless (`page.pdf()`), não existe ainda. Enquanto isso não for
feito, o astrólogo confirmou que vai continuar convivendo com esse
bug, de propósito, em vez de gastar mais tentativas nele.**

**O sintoma**: ao baixar o PDF, a página do Painel Técnico de
Natividades (um bloco "capturado" — a imagem que a própria ferramenta
tirou, ver `RELATORIO_FERRAMENTAS_DISPONIVEIS`) saía bagunçada — às
vezes virando uma página extra quase em branco logo depois dela
(descasando a numeração do Índice pra sempre dali em diante), às
vezes — pelo relato mais recente do astrólogo — a própria imagem do
Painel Técnico aparecendo **"atrás" de outras páginas** na Prévia
depois de tentar baixar o PDF e voltar pra editar, com tudo
desorganizado até ele editar/ajustar as coisas de novo pra "voltar pro
lugar".

**O que foi tentado nessa sessão (não resolveu)**: fizemos
`.rel-page-captura` nunca entrar no caminho de fatiamento em várias
folhas (`baixarRelatorioPDF`), só desenhando a imagem inteira e
deixando o limite físico da página do PDF cortar qualquer sobra —
testado isoladamente (CSS sozinho, `html2canvas` de verdade contra
várias proporções de imagem, e `jsPDF` de verdade desenhando uma
imagem maior que a folha) e tudo bateu certo nesses testes isolados.
Mesmo assim, o astrólogo testou no site publicado e confirmou que o
problema **continua idêntico** — o mecanismo de fundo é mais frágil
(ou tem mais peças interagindo) do que qualquer teste isolado
conseguiu reproduzir até agora.

**Por que não vale a pena continuar tentando remendar isso**: o
gerador de PDF de hoje (`baixarRelatorioPDF`) funciona tirando uma
"foto" (`html2canvas`) de cada `.rel-page` já renderizada na tela e
colando essas fotos, uma por uma, em folhas A4 dentro de um PDF
(`jsPDF`) — ver o comentário grande logo antes da função pra entender
por que foi feito assim (fugir do motor de impressão nativo do
navegador, que paginava diferente em cada aparelho). Isso significa
que cada página do PDF final é só uma imagem rasterizada, nunca texto
de verdade — e, por ser um mecanismo de "print de tela" reagindo a
medidas de altura em milímetros/pixels calculadas em cima de
`aspect-ratio`/flexbox, está sujeito a um monte de jeitos diferentes
de dar errado (arredondamento, timing de carregamento de imagem,
diferença entre o que a tela mostra e o que o `html2canvas` mede) —
já tentamos consertar essa classe de bug pelo menos duas vezes agora
(a página extra em branco, e agora essa bagunça na Prévia) sem
resolver de vez, o que é sinal de que o problema é estrutural, não um
bug pontual pra caçar e remendar.

**A correção de verdade, já combinada com o astrólogo em conversa
anterior** (ver também a pesquisa sobre o Delphic Oracle, que usa um
motor de relatório de verdade, não captura de tela): trocar
`baixarRelatorioPDF` inteiro por um backend que roda Chrome headless,
renderiza a MESMA página HTML que a Prévia já mostra, e usa a função
nativa do Chrome de exportar aquilo pra PDF (`page.pdf()`) — isso dá
texto de verdade (selecionável, nítido em qualquer zoom) e paginação
sempre consistente, sem depender de fatiar imagem nenhuma. Isso exige
infraestrutura nova (um servidor rodando navegador) que este site
(hoje só front-end estático + Supabase) ainda não tem — projeto à
parte, não uma correção de código local.

**Enquanto isso não existir**: não vale a pena gastar mais rodadas
testando variações de `html2canvas`/`jsPDF` pra esse bug específico —
já foi tentado, testado isoladamente com sucesso, e mesmo assim não
resolveu no site publicado. Próxima sessão que for mexer nisso: ou já
vem pra implementar o Chrome headless de verdade, ou pergunta antes de
tentar mais um remendo pontual no mecanismo de captura de tela atual.

## Atualização (29/09/2026): Chrome headless de verdade IMPLEMENTADO — falta só o astrólogo importar o projeto na Vercel

A correção de verdade descrita acima (trocar `html2canvas`+`jsPDF` por
um backend rodando Chrome headless com `page.pdf()`) foi implementada
nessa sessão. Peças novas:

- **`api/gerar-pdf.js`** — função serverless (Vercel, Node, CommonJS)
  que recebe `{ html }` no corpo (POST), abre esse HTML num Chromium
  headless (`puppeteer-core` + `@sparticuz/chromium`) e devolve o PDF
  (`page.pdf()`, com `printBackground: true` — sem isso as cores de
  fundo da capa somem). CORS restrito a `astrohellenic.com`/
  `www.astrohellenic.com`/`astrohellenic.github.io` (lista
  `ORIGENS_PERMITIDAS`), pra ninguém de fora usar esse endpoint às
  custas da conta Vercel do astrólogo.

  **Erro real (29/09/2026), já corrigido — não repetir:** a primeira
  versão publicada travava a versão do `@sparticuz/chromium` em
  `126.0.0` "pra ser conservador" — só que isso quebrou de verdade na
  Vercel (testado só localmente antes de publicar, e o problema NUNCA
  aparece localmente, só lá). Erro visto nos Logs da Vercel: `/tmp/
  chromium: error while loading shared libraries: libnss3.so: cannot
  open shared object file`. Causa raiz: a Vercel roda as funções num
  ambiente chamado "Fluid Compute", parecido com AWS Lambda mas SEM as
  variáveis de ambiente que o Lambda tem — versões do
  `@sparticuz/chromium` **anteriores à 137.0.0** não sabiam detectar
  esse ambiente por outro caminho (variável `VERCEL`) e escolhiam um
  binário do Chromium com bibliotecas incompatíveis. Corrigido
  atualizando pra `@sparticuz/chromium@153.0.0` +
  `puppeteer-core@25.12.0` (par mais recente, testado localmente de
  novo depois da troca). **Pegadinha extra dessa atualização:** a
  partir da v137 o pacote virou ESM por dentro — em CommonJS
  `require('@sparticuz/chromium')` sozinho não expõe mais
  `.executablePath`/`.args` diretamente, precisa pegar `.default`
  (`require('@sparticuz/chromium').default`) — sem isso dá
  `TypeError: chromium.executablePath is not a function`, também só
  detectável testando de verdade (o `require` não avisa nada, só
  quebra na hora de usar).

  **Segundo erro real, logo em seguida (mesma sessão) — também já
  corrigido:** depois de trocar a versão, o teste local (`node` direto)
  passou limpo, mas a Vercel quebrou de novo com um erro DIFERENTE:
  `Error [ERR_REQUIRE_ESM]: require() of ES Module .../@sparticuz/
  chromium/build/index.js ... not supported. Instead change the
  require of index.js ... to a dynamic import()`. Causa: a partir da
  v137 o pacote é um ES Module puro — `require('@sparticuz/chromium')`
  cru só não quebra em Node bem recente (que tolera `require` de ESM
  por baixo dos panos); o Node que a Vercel roda não tolera, e dá esse
  erro na hora. **Por que o teste local não pegou isso:** a versão do
  Node deste ambiente de desenvolvimento é mais nova que a da Vercel —
  o MESMO código passa aqui e quebra lá, então "rodei local e funcionou"
  não prova nada sobre compatibilidade de ESM/CommonJS, só sobre se o
  pacote existe e roda nessa máquina específica. Corrigido carregando o
  pacote com `import()` dinâmico dentro da função (não `require()` no
  topo do arquivo) — isso funciona em qualquer versão de Node de dentro
  de um arquivo CommonJS, então resolve o problema de vez (não é mais
  uma escolha de versão que pode quebrar nas próximas atualizações do
  pacote).

  **Lição pra próxima vez que mexer nisso (as duas rodadas acima
  juntas):** testar local (`node` direto) só prova que o pacote
  instala e a função roda em Linux genérico — NÃO prova compatibilidade
  com o ambiente/versão de Node da Vercel especificamente (os dois bugs
  desta sessão só existiam lá, nunca localmente, por dois motivos
  diferentes: detecção de ambiente Lambda vs. Fluid Compute, e depois
  versão de Node tolerando ou não require de ESM). Sempre que mexer
  nessas duas dependências de novo: usar a versão mais recente de
  ambas, carregar pacotes ESM com `import()` dinâmico (nunca
  `require()` direto) por padrão, e pedir pro astrólogo testar de
  verdade no site publicado antes de considerar resolvido — os Logs da
  função na Vercel (painel do projeto → "Logs", clicar na linha
  vermelha do erro) são o único jeito de ver o erro de verdade quando
  isso acontece de novo, e cada erro visto até agora já veio com a
  causa bem explícita na própria mensagem.

  **Terceiro erro real, mesmo dia, mesma causa — confirma que não era
  só o chromium:** corrigido o `@sparticuz/chromium` com `import()`
  dinâmico, publicado, e a Vercel deu o MESMO `ERR_REQUIRE_ESM` de
  novo — dessa vez apontando pro `puppeteer-core` (`require() of ES
  Module .../puppeteer-core.js ... not supported`), que continuava
  sendo carregado com `require()` normal no topo do arquivo. Corrigido
  juntando os dois num só `carregarDependencias()` que faz `import()`
  dinâmico dos dois (`puppeteer-core` expõe `launch` como export
  nomeado — `const { launch } = await import('puppeteer-core')` — não
  `.default`, diferente do `@sparticuz/chromium`). **Confirma a régua
  geral:** qualquer pacote usado aqui dentro de `api/gerar-pdf.js`
  entra por padrão com `import()` dinâmico dentro da função, nunca
  `require()` no topo do arquivo — não vale a pena nem checar se o
  pacote "ainda é CommonJS" antes, porque isso muda de versão pra
  versão sem aviso.
- **`package.json`/`package-lock.json`/`vercel.json`** — novos, só
  pra essa função (`vercel.json` define memória/tempo máximo da
  função). O site continua 100% estático publicado pelo GitHub Pages
  (`CNAME`) — a Vercel só hospeda esse endpoint, não substitui o GitHub
  Pages.
- **`relatorio.js`, `baixarRelatorioPDF()`** — reescrita: em vez de
  fatiar `.rel-page` em canvas, agora pega o `.rel-viewer` inteiro já
  renderizado na tela (já paginado por `dividirPaginasLongasEmFolhas`,
  já com os números de página certos em `.rel-num-pagina-canto`) +
  o CSS de `#relatorio-estilos` (que já tinha um bloco `@media print`
  pronto, inclusive com os ajustes de `height`/`min-height` da capa já
  feitos numa sessão anterior — ver seção "position: sticky" acima pro
  motivo de esses valores serem tão específicos) e manda isso pro
  `/api/gerar-pdf`. Removida a função `numerarPaginaPdf` (não precisa
  mais desenhar número à parte — o `.rel-num-pagina-canto` já é o
  número de verdade agora). Removido o `<script>` do `jsPDF` do
  `index.html` (não é mais usado em lugar nenhum). **`html2canvas`
  continua no `index.html`** — é usado por VÁRIOS outros módulos
  (Painel Técnico, Matriz, Liberação, Profecção, Sinastria, Lotes) pra
  capturar imagem, nada disso mudou.
- **Constante `RELATORIO_PDF_API_URL`** (topo da função, em
  `relatorio.js`) — hoje aponta pra uma URL de exemplo
  (`SUBSTITUA-PELO-SEU-PROJETO.vercel.app`). **Isso precisa ser trocado
  pela URL real** assim que o astrólogo importar o repositório na
  Vercel (a Vercel mostra essa URL depois do primeiro deploy).

**Por que não precisou de login/token/mudança no Supabase**: o
astrólogo já está logado e com o relatório JÁ renderizado na tela
quando clica em "Baixar PDF" — a função serverless nunca precisa
acessar o Supabase, só recebe o HTML pronto (que o navegador do
astrólogo já tinha) e devolve o PDF. Chegou-se a cogitar (numa
conversa anterior a essa correção) um esquema de link temporário de
impressão ou de credencial de serviço do Supabase — **não foi usado,
e não é necessário**, porque simplifica bastante não ter esse tipo de
autenticação/token novo no meio.

**O que falta pra isso funcionar de verdade** (nenhuma dessas coisas
foi feita ainda, porque exigem acesso que só o astrólogo tem):
1. Importar este repositório na Vercel (conta que o astrólogo já tem).
2. Pegar a URL que a Vercel gerar pro projeto e colocar em
   `RELATORIO_PDF_API_URL` (`relatorio.js`), substituindo o placeholder.
3. Testar de verdade gerando o PDF de um relatório real (com mandala,
   texto longo pra ver a paginação, Painel Técnico capturado) — só
   depois disso dá pra confirmar que resolveu os sintomas descritos
   mais acima (página extra em branco, imagem "atrás" na prévia).

**Atualização (29/09/2026, depois de testar de verdade): os três erros
de deploy acima foram corrigidos e o PDF passou a gerar de verdade —
mas o sintoma histórico da "página extra em branco" (documentado desde
22/09) ainda acontecia, só que agora com causa raiz bem mais simples de
achar (sem captura de tela/canvas no meio, o bug ficou fácil de
localizar direto no CSS): `.rel-page-captura` (a página de uma
ferramenta capturada, ex. Painel Técnico) tinha ficado de fora da
correção que só a `.rel-capa` recebeu (ver comentário
"`.rel-capa { height: 250mm }`" no `@media print` de
`injetarEstilosRelatorio`) — mesmo bug de flexbox descrito naquele
comentário (`min-height` sem `height` fixo não repassa direito pro
`flex: 1` calcular), só que nunca replicado pra essa outra página que
usa o mesmo padrão. Corrigido igualando `.rel-page-captura` à `.rel-capa`
(`height: 250mm` também). Testado localmente gerando PDF de verdade dos
dois jeitos (sem/com a correção) pra confirmar a causa antes de
publicar: sem a correção, uma imagem que ocupa a página inteira sempre
virava 2 páginas no PDF; com a correção, vira 1. Esse era o mesmo
sintoma que sessões anteriores (22/09) tentaram resolver sem sucesso no
mecanismo antigo de captura de tela — a troca pro Chrome headless não
só resolveu a fragilidade geral como tornou ESSE bug específico trivial
de achar (era só CSS, sempre foi).

**Atualização seguinte, mesmo dia — o `250mm` ficou OBSOLETO, não é pra
voltar pra ele:** logo depois da correção acima, o astrólogo reportou
uma faixa branca real sobrando embaixo de CADA página do PDF (bem
visível na capa, de fundo azul — via print). Causa: `.rel-page`/
`.rel-capa`/`.rel-page-captura` usavam `250mm` de altura na impressão
(não os `297mm` cheios da folha) de propósito — 47mm de "folga",
comentada na época como defesa contra a pessoa deixar a caixa de
diálogo de impressão em "Margens: Padrão" em vez de "Nenhuma" (cenário
real quando o PDF saía do "Imprimir" nativo do navegador, ver o
histórico de `baixarRelatorioPDF` mais acima). **Essa defesa não faz
mais sentido**: quem gera o PDF hoje é o Puppeteer (`api/gerar-pdf.js`),
mandando `margin: {top:'0mm', ...}` direto pro Chrome — não existe
caixa de diálogo nenhuma, então não existe "a pessoa esqueceu de mudar
o padrão" pra se defender. Manter os 47mm só virou espaço em branco
puro, sobrando à toa. Corrigido pra `297mm` (a mesma altura que a
prévia em tela já usa) nos três seletores. Testado localmente gerando
PDF de verdade antes de publicar: `297mm` não estoura nem cria página
extra (o `@page {margin:0}` + o `margin:0` do Puppeteer são
determinísticos, não tem "sobra" de navegador real pra temer). **Se
uma sessão futura ver esse `250mm` documentado em algum lugar e pensar
em restaurar "pra segurança"**: não — o motivo de existir já não existe
mais, e restaurar reabre exatamente essa faixa branca.

## O "motor de astrologia" (posições planetárias) mora FORA deste repositório — é normal, não precisa trazer pra cá

`mandala.js` (função que busca o céu do momento, por volta da linha 654)
chama `https://motor-astrologia.vercel.app/api/index?data=...&hora=...
&fuso=...&lat=...&lon=...` — uma API separada que calcula as posições
planetárias de verdade (via Swiss Ephemeris) e devolve só os números
prontos pra Mandala desenhar. O código-fonte dessa API está no
repositório à parte
[`pereiracassio/motor-astrologia`](https://github.com/pereiracassio/motor-astrologia)
— **fora** do repositório do Astro Hellenic, porque foi criado antes
dele existir (o astrólogo não incluiu esse motor quando criou o
repositório do Astro Hellenic depois).

**Isso não é um problema a corrigir** — é o mesmo padrão que
`api/gerar-pdf.js` (ver seção acima) usa: um serviço à parte, hospedado
também na Vercel, que o site chama por HTTP pra fazer um trabalho
específico que o front-end estático sozinho não faz. Juntar os dois
repositórios num só não traria benefício nenhum e só arriscaria quebrar
link/configuração que já funciona — contraria a "regra de ouro" deste
arquivo. Se uma sessão futura precisar mexer na lógica de cálculo
astronômico em si (não só em como a Mandala consome o resultado), é
nesse outro repositório que precisa ir.

**Acesso a esse outro repositório (checado na prática em 29/09/2026):**
`pereiracassio/motor-astrologia` é **público**, então qualquer sessão
deste Claude Code já consegue LER/clonar ele a qualquer momento, só de
pedir — não existe um botão "adicionar repositório" na conversa nem
precisa de autorização prévia do astrólogo pra isso (não é o mesmo caso
do repositório do Astro Hellenic, que é privado e precisa ser
selecionado/conectado na tela do GitHub da conta Claude). Só **editar/
commitar** nesse outro repositório exigiria essa autorização de
verdade — ler não.

## Estado do Tema Céu (02/10/2026)

Resumo de onde parou o trabalho de redesenho visual ("Tema Céu"), pra
retomar numa conversa nova sem depender do histórico da anterior.

**Já na `main`:**
- O cabeçalho global com dois modos (papiro recortado no céu, "tinta
  sobre a folha" nas ferramentas), os botões, as janelas, o menu lateral
  e a logo nova com o favicon.
- O ASC/DSC/MC/IC (triângulo só de contorno azul, letras terracota), a
  Matriz de Visibilidade e a tela e a prévia do Relatório.
- A capa com o céu da própria mandala (JPEG), as barras brancas
  tracejadas na Mandala principal, e a Profecção e a Liberação em folha
  de papiro com roda de tinta.

**Regra de design:** a Mandala principal fica no céu. As rodas
secundárias das ferramentas são tinta sobre papiro, só com azul-tinta
`#1d3a66`, terracota `#a03e25` e preto `#1a1410`, sem outras cores e sem
tracejado em volta dos ícones.

**Pendente, nesta ordem:**
1. **Sinastria.** Ela copia a roda da Profecção, então é só levar o
   mesmo `papiro` de `gerarMandalaSVG` e o CSS da tela.
2. **Relatório.** As páginas de mandala do corpo do PDF devem usar a
   roda de tinta e não o céu. O céu fica só na capa. Isso também some
   com os PNGs pesados de 2 a 7 MB.
3. **Revisão ferramenta por ferramenta.** Direções, Decênios, Horas,
   Isopsefia, Calculadora de Lotes, Agenda, e as telas de configuração
   e edição do Relatório.

**Conferir no deploy:** a capa tem estrelas na prévia do iPad. O PDF
abre mais rápido. Não surge mais folha extra. Se aparecer, o aviso
mostra a página (o site avisa quando o servidor precisa ajustar alguma
página).

**Regras do projeto (reforço):** só publicar na `main` quando o
astrólogo pedir; bumpar o `?v=` de todo arquivo mexido; só pintura, sem
mudar layout; preferência vai pro Supabase e não pro `localStorage`.

## Papiro global (03/10/2026)

O papiro (cores e camadas) agora tem **uma única definição**: `papiro.css`
(variáveis `--papiro-topo/meio/base`, `--papiro-gradiente`, `--papiro-fundo`,
`--papiro-fundo-simples`, `--papiro-botao`), carregado por `index.html`,
`agendar.html` e `formulario.html`. É o mesmo papiro (mais claro, mais
contraste) do site Falando de Astrologia. **Nunca copiar um degradê de papiro
em CSS novo — usar `background: var(--papiro-fundo)`** (folhas grandes) ou
`var(--papiro-fundo-simples)` (botões/janelinhas).

No JS, `papiro.js` expõe `papiroCores()`, `papiroGradienteSvg(id)` e
`papiroGradienteCanvas(ctx, altura)`, que **leem** as variáveis do CSS — as
imagens salvas/capturas saem com o mesmo papiro da tela.

Exceção: o CSS do Relatório (`relatorio.js`) também vai pro PDF, que não tem o
`papiro.css`, então ali as cores entram como valores literais (via
`papiroCores()`), não `var()`. E **o JPEG `papiro-folha.js` é gerado a partir de
`--papiro-fundo`: se as cores mudarem, regerar** (794x1123 px a 1,5x, JPEG
q80, via Chromium headless).

**Nunca uma área mais clara ou mais escura sobre o papiro (11/10/2026, regra do astrólogo):** caixas, cartões, campos e opções em papiro (e no site
Falando de Astrologia) NÃO levam fundo próprio — só `background: transparent` e um contorno de 1px em azul egípcio (`--azul-egipcio-claro`, `#1F5FA3`).
Seleção = contorno mais grosso. O papiro já tem claro e escuro por natureza; uma caixa mais clara em cima "não parece mais papiro".
**Isso vale pra TODO controle nativo do navegador no papiro** (caixinha, bolinha/radio, campo, lista): nunca deixar o visual padrão (fundo branco). Controle novo = `appearance: none`, `background: transparent`, contorno azul egípcio (ver `componentes.css`: caixinha e `input[type="radio"]`) — **antes de entregar qualquer tela nova, olhar todo `<input>`/`<select>` dela**.

## Cliente que volta é reconhecido pelo e-mail (11/10/2026)

O formulário público (`formulario.html`), quando o link traz `&email=...` (o checkout do site do astrólogo manda), pergunta ao Supabase (`cliente_conhecido(p_user, p_email)`,
SQL rodado pelo astrólogo) se esse e-mail já é de um cliente dele **sem horário futuro** (a agenda só deixa 1 horário futuro por cadastro: `agenda_publica`/`reservar_horario_agenda`).
Se for, pula os dados de nascimento ("Já temos os seus dados de nascimento." + Continuar / "Meus dados mudaram") e segue com o cadastro que já existe (`concluirEnvio`).
Os dados do cliente nunca vão pra tela, só o código do cadastro. Qualquer erro (função ausente, sem rede) = formulário normal. Sinastria não usa isso (precisa dos dados da pessoa B).
Quem tem horário futuro cai no formulário normal e ganha um cadastro novo, como sempre.

## Página de Configurações (04/10/2026)

As configurações **não ficam mais no menu lateral** (estreito, uma tela por
vez, ~4 cliques até uma opção). Viraram uma **página inteira**, módulo
`configuracoes` (`configuracoes.js` + `configuracoes.css`): botão de engrenagem
na barra superior, como os das ferramentas (`data-modulo-key="configuracoes"`,
posição escolhida em Configurações → Aparência → Barra superior; quem já tinha
ordem salva recebe o botão no fim da barra), navegação de seções à esquerda
(no celular vira uma fileira de abas que rola) e cartões em `grid auto-fit`
que se reorganizam sozinhos. **Ocupa a largura toda** — nada de coluna estreita
no meio da tela com o resto vazio.

- **Seção nova** = uma entrada em `CONFIG_SECOES` (`id`, `titulo`, `icone`,
  `descricao`, `html()` e, se buscar dados, `depois()`); **configuração nova**
  = um cartão dentro de uma seção. Classes `.cfg-*` em `configuracoes.css`,
  que usa as variáveis de cor do software (claro/escuro valem sozinhos) e traz
  o **Tema Céu** no fim do arquivo (papiro, só tinta).
- O que o resto do software usa fora da página (carregar tema/estilo dos
  planetas/ordem dos botões depois do login, `salvarAparencia`,
  `moverBotaoTopo`, `reRenderizarModuloAtivo`...) continua em `supabase.js`;
  as telas e os salvamentos que só existem pra elas moram em
  `configuracoes.js`. Depois de salvar, quem precisa redesenhar a página chama
  `atualizarTelaConfiguracoes()` (mantém a rolagem; só refaz a seção aberta).
- Pra outras telas mandarem o astrólogo pra lá: `abrirConfiguracoes('agenda')`
  (ou `'relatorios'`, `'captacao'`, `'aparencia'`, `'seguranca'`).
- **Não depende de mapa**: ao recarregar nela, abre na hora e **fica nela**
  quando o primeiro mapa chega (`window.configuracoesAbertaNoCarregamento`
  em `mandala.js`); escolher um cliente na lista lateral volta pra Mandala como
  nas outras ferramentas. Erro do cálculo não apaga a página.
- Sem `position: sticky` de propósito (ver a seção sobre `sticky` acima).
- **A ferramenta Agenda ainda usa colunas de 480px** (`max-width: 480px` em
  `agendamento.js`) — o mesmo "estreitinho" que a página de Configurações
  evita; não foi mexida por não ter sido pedida.

## Mandala no céu ou no papiro, e capa Céu ou Papiro (03/10/2026)

- **Botão `#btn-mandala-papiro`** (`index.html`, no `#mandala-actions-overlay`, entre a Matriz de Visibilidade e a
  Revolução Solar): só aparece no Tema Céu (`body.tema-ceu`). `alternarMandalaPapiro` (`mandala.js`) liga/desliga
  `window.mandalaPapiroTela` e redesenha. Fica no modo escolhido até apertar de novo; **não é salvo** (ao recarregar
  abre no céu). Em `renderMandala`, o modo papiro desenha a roda "tinta sobre papiro" (`tintaPapiro`) e a folha de papiro
  cobre o palco por uma classe no body (`mandala-papiro-tela`, em `index.html`); o céu continua pintado por baixo
  (inline), então as outras ferramentas e a volta pro céu não perdem nada. `abrirModuloTecnica` tira a classe ao sair da Mandala.
- **"Adicionar ao Relatório" da Mandala** (`capturarMandalaAtualParaRelatorio`) manda o que está na tela: no papiro, a roda
  em tinta sem fundo; no céu, a mandala com o céu (PNG reduzido a 1600px por `relatorioRedimensionarPngDataUrl`).
- **Capa Céu ou Papiro** por modelo: `blocoCapa.capaPapiro` (checkbox/radio `#relCapaPapiro` no editor, só visível no Tema
  Céu, mas existe sempre pra não perder a escolha salva). Papiro = `rel-capa-papiro` (folha inteira, título terracota); com a
  Mandala Natal/Fortuna usa a roda em tinta (`png1`/`png2`), não a do céu.
- **Como testar sem login/Supabase** (foi assim em 03/10): servir a pasta com `http-server`, abrir `index.html` no
  Chromium (Playwright), stubar `window.supabase`, interceptar o motor de astrologia com JSON falso, setar
  `window.temaMandala='ceu'` + `body.tema-ceu`, `executarCalculo({soCalcular:true})` e chamar `renderMandala()` /
  `renderizarMandalasDoPreset` + `montarConteudoRelatorioHtml`. Dá pra tirar print e gerar PDF (`page.pdf()`).
- **Se o deploy não aparecer:** conferir em Actions se há um "pages build and deployment" pro commit (um push de duas
  refs de uma vez — `main` e a branch — não disparou o Pages em 03/10; empurrar `main` sozinho).

## Imagens salvas no Tema Céu saem sobre o papiro COM textura (03/10/2026)

Antes, toda imagem salva (galeria) em papiro saía só com o degradê ou uma cor bege chapada — sem a textura — e a
mandala no papiro saía transparente. Agora `papiro.js` tem `papiroTexturaCanvas(ctx, w, h, esc)` e
`papiroTexturaSvg(id, w, h)` (degradê + luz + sombra + fibras, as mesmas camadas de `--papiro-fundo`). Usar SEMPRE essas
duas pra pintar papel em imagem salva; **nunca** `papiroGradienteCanvas` + `fillRect` nem `papiroCores().chapado` direto
(sem textura). `capturarESalvarNaGaleria` (`mandala.js`) já resolve as ferramentas que só passavam cor chapada
(Liberação, Profecção, Sinastria...): no Tema Céu pede a imagem SEM fundo (`window.__capturaSemFundo`) e põe o papel por
baixo. A Mandala no papiro (botão da barra) desenha a textura em `lastRenderedPngUrl` (`renderMandala`).

## Eixos ocre nas rodas de papiro e mês ativo da Profecção na imagem salva (03/10/2026)

- **ASC-DSC / MC-IC em ocre (`COR_TINTA_OCRE` = `#B5852F`, `planetIcons.js`)**: nas rodas em tinta sobre papiro, o traço dos dois eixos e o
  triângulo dos 4 ângulos saem ocre (a letra dentro do triângulo continua terracota). Vale nas 4 cópias da roda:
  `renderMandala` (`mandala.js`), `profeccao.js`, `sinastria.js` e `liberacao.js` — **mexeu num, mexe nos quatro**. O triângulo
  usa `getIconeFragmento('outro','angulo', undefined, COR_TINTA_OCRE)` (4º parâmetro = cor forçada, só vale nos ícones de papiro).
  **Triângulo ocre em TODOS os lugares do Tema Céu** (decisão do astrólogo, 03/10): também nas tabelas/direções/botão de rotação (`getAnguloCirculoSVG`, `tabelaTecnica.js`), e na Calculadora de Lotes (`getASCIconSVGLotes`) — sempre triângulo ocre + letras terracota. **A roda do Céu principal (`iconeAnguloCeuSVG`, `mandala.js`) NÃO muda: o ícone do Céu é branco/azul claro e é outra categoria — só os ícones que vão no papiro são ocre. Foi alterada por engano em 03/10 e revertida.**
- **`html2canvas` perde o atributo `style` da cópia que ele pinta**: um seletor CSS `[style*="..."]` NÃO funciona na imagem
  salva (só na tela). Foi por isso que o mês ativo da Profecção Mensal (`tr[style*="e0e7ff"]`) saía sem o destaque. Corrigido com
  `data-mes-ativo` na linha. **Pra qualquer estilo que precisa aparecer em imagem capturada, usar classe/`data-*`, nunca `[style*]`.**
  Outros `[style*=...]` do `index.html` (Decênios, Lotes, Liberação, Isopsefia) podem ter o mesmo problema nas imagens salvas — não
  foram mexidos por não terem sido pedidos.

## Estilo da mandala: Astro Hellenic ou francês — e a RODA CENTRAL `roda.js` (03/10/2026)

Configurações → Aparência → "Estilo da mandala". **Só o FORMATO do desenho** (onde cada coisa fica); cores e ícones seguem o tema.

**O desenho da roda mora em UM lugar: `roda.js`, função `desenharRodaSVG(opcoes)`** (devolve `{ svg, width, height, papiroNaTela, ceuParams }`).
`renderMandala` (`mandala.js`) só cuida da tela/PNG/cache. Cada ESTILO é uma entrada de `RODA_ESTILOS` (topo do `roda.js`):
raios dos anéis, `faixaZodiaco`, `aneisTracejados`, `eixosTracejados`, `raioLotes`, `fioPlanetaDe`, `planetaComDesvio`. **Estilo novo = entrada
nova** (e, se precisar de geometria que não cabe nesses botões, um ramo novo em `desenharRodaSVG`). Mudou o francês ou o Astro Hellenic? É ali.
Duas coisas SEPARADAS dentro da função — **nunca misturar**: `temaCeu` = PINTURA/decoração de céu (céu, Terra no miolo, planetas como pontos
de luz, ícones do Céu, **cor** branca dos eixos); `estiloRoda` = POSIÇÃO/forma (inclusive se os eixos ASC-DSC/MC-IC são tracejados: faz parte do
estilo — liso no francês, tracejado no Astro Hellenic, em qualquer tema). **O mesmo vale pro retículo tracejado em volta dos ícones que não são do céu de verdade (nodos, sizígia, lotes, ângulos): `reticulosTracejados` — só no Astro Hellenic, em qualquer tema; no francês não existe, nem no Céu.**
`estiloMandalaAtual(temaCeu)`: se o astrólogo escolheu (`window.estiloMandala`) vale a escolha em qualquer tema; **sem escolha, o padrão de
sempre**: pintura de Céu = Astro Hellenic, o resto = francês. **Conferência obrigatória ao mexer em `desenharRodaSVG`:** comparar o SVG
antes/depois (byte a byte) nos 5 casos — claro, escuro, tinta de papiro, Céu ao vivo e capa — com o estilo padrão e com cada estilo forçado
(script de teste: ver "Como testar sem login" acima; interceptar `URL.createObjectURL` ou ler `window.mandalaSvgTelaUrlAtual`).
Preferência vai pro Supabase: `configuracoes.estilo_mandala` (já criada), carregada por `carregarEstiloMandala`, salva por `salvarEstiloMandala` (`supabase.js`).
**Plano "função global" (etapas):** 1) roda principal em `roda.js` (feita); 2) **Profecção**, 3) **Liberação** e 4) **Sinastria** (todas feitas em 03/10). **Todas as rodas do software agora saem de `roda.js`** — não existe mais cópia do desenho. **Como uma ferramenta usa a roda central:** passa
`ferramenta: { dados, loteCasa1, folgaCanvas, abertura({canvasSize,fundoDisco}) (a tag `<svg>`+defs+fundo que ela sempre montou), fundoEscuro,
fragmentoPlaneta(id), glowSol(pos, raio, tinta), destaques: { fatias, faixas, coroas, depoisDasFaixas(ctx) } }` + `tintaPapiro: (tema Céu)`; sem cabeçalho nem céu, canvas quadrado. A ferramenta
só decide signos e CORES dos destaques; a posição vem do estilo (`raioDestaque` em `RODA_ESTILOS`). Ver `gerarMandalaSVG` em `profeccao.js` como modelo.
**Conferência da migração da Profecção (03/10):** SVG antes/depois nos 9 casos (claro/escuro/papiro × sem destaque/com os 3 destaques/só mês) =
idêntico salvo espaços em branco e 2 diferenças INVISÍVEIS nos glifos do zodíaco (a cópia antiga tinha uma versão velha de `MONOLINE_ZODIAC_SVGS`:
sem `stroke-miterlimit="10"` e com um ponto de controle em `0` onde o da roda principal tem `0.083`). Isso mostra o risco das cópias: **cada cópia
guarda a sua versão das constantes** (`SIGNS`, `MONOLINE_ZODIAC_SVGS`, `PLANETS_DEF`, `EGYPTIAN_TERMS`, `polarToCart`, `calculateSevenLots`...) — ao migrar
uma ferramenta, comparar essas constantes com as de `mandala.js` antes (o script de comparação está no histórico desta sessão: normalizar
espaços e olhar o primeiro ponto de diferença). Hook de teste: `window.__gerarMandalaSVGProfeccao` (não remover sem atualizar os testes).

**Migração da Liberação (03/10):** a Liberação já reaproveitava as constantes globais de `mandala.js` (só os glifos dos signos da UI, `MONOLINE_ZODIAC_SVGS_ZR`, são
cópia — e nem entram na roda), então o SVG antes/depois nos 12 casos (3 temas × 4 combinações de níveis/saltos/lote) saiu igual salvo espaços em branco. O que é
só da Liberação continua em `liberacao.js`: cores de pico/salto, rótulos PICO/SALTO (`depoisDasFaixas`, posição = `raioDestaque + 23` do estilo) e as coroas com o número do nível.

**Migração da Sinastria (03/10):** `gerarMandalaSVG` (`sinastria.js`) devolve `{ svg, rCanvas }`; `rCanvas` = `rCanvasNatural` da roda central e `opcoes.rCanvasMinimo` → `ferramenta.rCanvasMinimo`
(as duas rodas lado a lado ficam do mesmo tamanho). SVG antes/depois nos 21 casos (3 temas × mapa normal, mapa com planetas colados, canvas mínimo e par com escala igual) =
igual salvo espaços e as 2 diferenças invisíveis de glifo (mesma cópia velha de `MONOLINE_ZODIAC_SVGS` da Profecção). A Sinastria nunca passa destaques de signo (os que a cópia antiga
tinha nunca eram usados), então a migração não os levou.

## Ícones monoline também nos botões da Mandala (03/10/2026)

Os 5 botões do container esquerdo da Mandala (`#mandala-actions-overlay`: salvar, atualizar momento, Matriz, céu/papiro, Revolução Solar) eram ícones
Font Awesome PREENCHIDOS; agora são SVG monoline (grade 64, `stroke="currentColor"` `stroke-width="3"`, pontas/juntas redondas, 22px), como todos os
outros ícones do software (o do céu/papiro é o MESMO desenho do Font Awesome `scroll`, só que contornado em vez de preenchido) — a cor vem do `color` do botão em cada tema (dourado, azul-tinta no Céu, claro quando apertado). **Botão novo nesse container = SVG monoline, nunca `<i class="fa-solid ...">`.**
(Ainda são Font Awesome: os passos de tempo `fa-backward-step`/`fa-forward-step` do canto direito e outros ícones de telas/janelas — não mexidos por não terem sido pedidos.)

## Termos em ocre no papiro; tracejados brancos no Céu (03/10/2026)

Em `roda.js`: (1) na roda em tinta sobre papiro os 60 ícones dos termos saem em `COR_TINTA_OCRE` (como os eixos e os triângulos) — quebra o excesso de azul; no Céu e nos outros
temas continuam na cor de sempre; (2) no Céu com o estilo Astro Hellenic os TRACEJADOS (os 3 anéis, as divisas da dodecatemória e as divisas dos termos) são brancos (`corTracejado`),
pra não se confundirem com o amarelo dos ícones dos termos; os dentinhos (traço cheio) e os ícones dos termos ficam amarelos. Conferido: só essas cores mudam (60 ícones no papiro;
um bloco de tracejados no Céu); Claro, Escuro, capa e francês no Céu saem idênticos.

**Branco adaptativo (03/10/2026, depois):** o "branco" do Céu NÃO é branco chapado — é o mesmo dos ícones calculados: azul-esbranquiçado (`#e6eeff`/`#dbe6ff`) de noite/abaixo do horizonte e azul-tinta
(`#1d3a66`) por cima do céu claro do dia (`ceuParams.dia`). Os tracejados (anéis, dodecatemória, divisas dos termos; `emitirTracejado` em `roda.js`) usam os clips `ceuMeiaTela`/`ceuMeiaTelaBaixo`,
e o número das casas (faixa do zodíaco do Astro Hellenic via `corNumero` em `montarBandaZodiacoCeuSVG`, e o francês no Céu) usa `corCalculadoCeu(x,y)`. Ícones dos termos no Céu continuam amarelos.

## Dois Astro Hellenic: tracejado e reto (03/10/2026)

`RODA_ESTILOS` (`roda.js`) tem 3 estilos: `frances`, `astrohellenic` (**Estilo Astro Hellenic Tracejado** — a chave ficou a antiga porque é a que já está salva no Supabase e o padrão do Céu, então nada
mudou pra quem já usava) e `astrohellenic_reto` (**Estilo Astro Hellenic**, a mesma roda com todo traço liso: anéis, divisas da dodecatemória/termos, eixos, retículos dos ícones calculados e divisas da faixa
do zodíaco). O reto é o tracejado + o botão `retas: true` (e `aneisTracejados`/`eixosTracejados` falsos); `retas` chega às funções de `mandala.js` por `semReticulo === 'reto'` (retículo liso) e `reto` (faixa).
O branco adaptativo do Céu vale pros dois (condição `faixaZodiaco`). Conferido: francês, tracejado e padrão saem idênticos byte a byte nos 5 casos; o reto tem 0 `dasharray`. `estilo_mandala` aceita os 3 valores
(`carregarEstiloMandala`), sem coluna nova. **Atenção ao testar: refazer `/tmp/*.main.js` a partir do `origin/main` atual antes de comparar, senão a base é antiga.**

**Sombra no lugar do retículo (estilo reto, 03/10/2026):** no `astrohellenic_reto` o círculo em volta dos ícones que não são do céu (ângulos, lotes, nodos, sizígia) não é mais um traço: é uma SOMBRA translúcida
embaixo do ícone (dois discos, opacidade .07 e .13, sem filtro/blur pra sair igual em PNG e PDF). No papiro usa `COR_TINTA_SOMBRA` (`#1b2a4a`, azul quase preto da tinta de escrever, `planetIcons.js`); nos outros
temas, a cor do ícone naquele tema (no Céu, a mesma que muda de branco pra azul-tinta). `roda.js` (`sombraIcone`/`reticuloTinta`) e `iconeAnguloCeuSVG`/`iconeCalculadoCeuSVG` (`semReticulo === 'reto'`). O tracejado e o francês não mudaram (byte a byte).

**Rascunho "Estilo comum" (03/10/2026, `comum`):** herda do reto com `faixaZodiaco:false` e `invertido:true`. Desenho (pedido do astrólogo, depois de ver o 1º rascunho): signos num anel por dentro (número + glifo,
`signos.numero/glifo`) **sem nenhuma linha** dividindo signos nem planetas; termos (`anelTermos`) por fora da faixa dos planetas e dodecatemória (`anelDodec`) na borda; **os dentinhos de grau ficam na borda de DENTRO dos termos, apontando
pra dentro**, e **os fios dos planetas/lotes vão pra FORA, até esses dentinhos** (é assim que se vê em que grau cada um encosta). Linhas que existem: miolo (aspectos), divisória termos/dodecatemória e a borda; as linhas radiais da
dodecatemória e dos termos e os eixos ASC-DSC/MC-IC continuam. Pontos calculados (lotes, ângulos) ficam onde estão. `desenharRodaSVG` usa `aDod`/`aTer`/`inv`; nos outros estilos valem os raios de sempre (conferido byte a byte).
`R_Ceu` e `raioDestaque` crescem pros anéis de fora. Ainda é rascunho, só na branch.

**Tamanho do Comum (03/10/2026):** a roda inteira tem EXATAMENTE o mesmo tamanho do Astro Hellenic (SVG com a mesma largura/altura, conferido nos 5 casos). Pra isso os termos (446–472) e a dodecatemória (472–498) entram
dentro do mesmo raio e a eclíptica dos planetas sobe pra `raioPlanetas: 373` (entre os signos, até 300, e os termos). `pRCeu = 390` é o raio de REFERÊNCIA pro tamanho total (`R_Ceu`, canvas das ferramentas) — **todo estilo novo tem que caber
nele**; `pR` é onde os planetas ficam de verdade (`estiloRoda.raioPlanetas`, padrão 390). `temaCeu`/`estiloRoda` agora são definidos antes de `pR`.

**Correção (03/10/2026):** no Comum o que sai são os CÍRCULOS em volta do anel dos signos — as DIVISAS RADIAIS dos signos (as 12 linhas do miolo até a borda de dentro dos termos) FICAM, como no francês. Uma sessão tinha tirado as divisas por ler "linha
dividindo os signos" como se fossem elas; o astrólogo falava dos círculos. **Regra: ele pediu pra MUDAR coisas de posição; só remover o que ele nomear.**

**Dentinho = mesma cor da linha (Comum, 03/10/2026):** a régua de graus faz parte do círculo da borda de dentro dos termos, então usa a MESMA cor dele (no Céu o branco/azul-tinta adaptativo via `emitirTracejado`; `reguaTermos` em `roda.js`).
Só no Comum — os outros estilos mantêm a régua amarela de sempre (conferido byte a byte).

**Estilo comum (chave `comum`, 03/10/2026) — aplicado:** o desenho aprovado é a mandala "comum" dos sites por aí (nome definido pelo astrólogo). Layout final: miolo de aspectos 150; número da casa (176) e glifo grande (216, 42px) logo depois, dentro da cunha entre
as divisas; planetas, nodos e sizígia na eclíptica (`raioPlanetas` 343); ASC/DSC/MC/IC (`raioAngulos` 413) e lotes (`raioLotes` 420) ENCOSTADOS nos dentinhos (régua 7/12/18); termos 446–472 e dodecatemória 472–498; mesmo tamanho total do Astro Hellenic.
Opções em Configurações → Aparência: Astro Hellenic, Astro Hellenic Tracejado, Estilo comum, Estilo francês. `estilo_mandala` aceita `comum`.

**Comum sem sombra (03/10/2026):** o Estilo comum NÃO tem a sombra translúcida embaixo dos ícones calculados (`reticulosTracejados: false` no estilo): só os ícones normais, como no francês. A sombra é do Astro Hellenic (reto).

**Mancha de combustão do Sol no papiro (03/10/2026):** antes `roda.js` só desenhava a mancha fora do papiro (`sunItem && !papiro`), então toda roda de papiro saía sem ela. Agora o papiro tem a SUA mancha, "pintada na folha": lavagem de tinta ocre/terracota translúcida
(`#C98A2B` → `#B5852F` → `#A03E25` → transparente), sem o branco-amarelado do céu, no mesmo raio (`rSobRaiosGlow`) em todos os estilos. Cada mancha leva gradiente de id único (`combustaoPapiro_N`, contador `__combustaoPapiroN`) — a Sinastria desenha duas rodas na mesma
tela. Vale pra qualquer roda em papiro (Mandala, Profecção, Liberação, Sinastria, Relatório, capa). Claro, escuro e Céu não mudaram (byte a byte).

**Fios e dentinhos no Astro Hellenic (tracejado e reto, 03/10/2026):** o fio dos planetas/nodos/sizígia (tudo que fica na eclíptica) agora vai até os dentinhos do anel dos TERMOS (`fioPlanetaDe: 'Termos'`), que apontam pra FORA, na direção dos planetas
(`reguaTermosPraFora: true`); antes iam até o miolo. Os lotes ficam ENCOSTADOS nos dentinhos do anel `SignSector` (que apontam pro miolo; `raioLotes: 209`) e o fio deles vai até lá (`fioLoteDe: 'SignSector'`), como ASC/DSC/MC/IC. O Comum desliga isso
(`reguaTermosPraFora: false`, `fioLoteDe: null`) e tem a régua dele. Francês e Comum conferidos byte a byte; no padrão só muda o Céu (que usa o Astro Hellenic tracejado).

**Dentinho = cor da linha também nos Astro Hellenic (03/10/2026):** as duas réguas de grau (dentinhos pra dentro no anel `SignSector`, pra fora no anel dos termos) saem na MESMA cor dos círculos a que pertencem: no Céu, o branco/azul-tinta adaptativo
(`reguaSignos`/`reguaTermos` + `emitirTracejado`); antes ficavam amarelas. Fora do Céu já eram iguais. Francês e Comum não mudaram; nos Astro Hellenic só muda o Céu (conferido byte a byte). **Regra geral: dentinho de régua nunca tem cor diferente da linha onde nasce.**

**Termos e dodecatemória por signo (Astro Hellenic tracejado e reto, 03/10/2026):** eles fazem parte do signo, então ficam no CAMPO dele (do `SignSector` ao `Termos`), na cor do elemento do signo: contorno, divisas da dodecatemória/termos e os dentinhos de grau,
com o mesmo vãozinho (`INS = 0,55°`) do contorno da faixa dos signos — por isso o dentinho do grau 0 não aparece, só 1 a 29 (`aneisPorSigno`, bloco `if (porSigno)` em `roda.js`). O Comum e o francês não mudaram (byte a byte).

**Lotes, nodos e sizígia em preto no papiro (03/10/2026):** em tinta sobre papiro esses pontos calculados (ícone, grau, fio e retículo/sombra) saem em `PRETO_TINTA` (`#1a1410`, `roda.js`) em vez do azul-tinta, pra tirar o excesso de azul. Claro, escuro e Céu não mudaram (byte a byte). Ângulos continuam ocre/terracota.

**Circunambulação pelos termos (04/10/2026):** no Tema Céu os ícones dos planetas dentro dos termos (`direcoes.js`) saem em `COR_TINTA_OCRE` (amarelo ocre), pra destacar; nos outros temas continuam em `var(--gold-primary)`. A Tabela Técnica (que também usa `getIconeTermoSVG`) não foi mexida.

**Regra geral do papiro (04/10/2026):** em tinta sobre papiro, **lotes, nodos e lunação pré-natal (sizígia)** são SEMPRE `#1a1410` (preto de tinta, nunca azul) em qualquer tela — central em `corIconePapiro` (`planetIcons.js`, `COR_TINTA_PRETO`) pra todo ícone via
`getIconeSVG`/`getIconeFragmento`, mais o selo com sigla dos lotes (`getLoteAbbrevIconSVG`, `lotes-calculadora.js`) e as rodas (`PRETO_TINTA`, `roda.js`). **Ícones dos planetas dos termos são SEMPRE amarelo ocre** (`COR_TINTA_OCRE`) no Tema Céu: roda, Circunambulação (`direcoes.js`) e Tabela Técnica (`getTermoIconeTabelaSVG`).
Tela nova com esses ícones: usar essas funções, nunca cor fixa azul.

## Agenda ligada à Google Agenda — conexão por astrólogo (06/10/2026)

**Como é (feito pra QUALQUER astrólogo, como ele pediu):** Configurações → Agenda → cartão "Google Agenda" → **Conectar Google Agenda** (login normal do Google, OAuth). O software lista TODAS as agendas da conta (as compartilhadas com alunos também); o astrólogo marca quais **bloqueiam** horário e qual **recebe os agendamentos** (a principal). Agenda nova que ele criar no Google já entra bloqueando (guardamos as **desmarcadas**, `ignoradas`, não as marcadas); se não quiser, desmarca. Quem não conectou continua só com a agenda do software (nada bloqueia nem cria evento).
**Peças:** `api/_google.js` (cifra AES-256-GCM do token, "estado" assinado do login, Supabase com chave de serviço, token de acesso, lista de agendas, datas em Brasília), `api/google.js` (iniciar/status/salvar/desconectar + volta do Google em GET; o astrólogo é identificado pelo token de login do Supabase), `api/agenda-google.js` (`ocupados`/`criar`/`apagar`, usado por `agendar.html`; `u` = astrólogo do link), `configuracoes.js` (cartão e funções `carregarGoogleAgendaConfig`/`conectarGoogleAgenda`/`salvarGoogleAgenda`/`desconectarGoogleAgenda`; ao voltar do Google com `?google=...` reabre Configurações → Agenda), `agendar.html`. Tabela `google_conexoes` (`docs/google_conexoes.sql`, RLS ligada e sem policy: só a chave de serviço, na Vercel, lê).
**Escopos pedidos (mínimos):** `calendar.calendarlist.readonly`, `calendar.freebusy`, `calendar.events`. O navegador nunca vê o token do Google.
**Variáveis na Vercel (Production):** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (cliente OAuth tipo "web" do projeto `adroit-set-509318-q2`, com a URI de redirecionamento `https://astrohellenicgithubio.vercel.app/api/google` autorizada), `SUPABASE_SERVICE_ROLE_KEY`. A tela de consentimento precisa estar **"Em produção"** (em "Testando" o token expira em 7 dias). Até 100 usuários sem verificação do Google (aparece o aviso "app não verificado"); acima disso o Google exige verificação (política de privacidade + domínio).
**Falha segura:** se o Google falha pra um astrólogo que conectou, `agendar.html` **não mostra horário nenhum** (melhor que oferecer horário que pode estar ocupado). Se a permissão foi revogada, a resposta traz `codigo: 'revogado'` e o cartão volta pra "Conectar".
**Regras de agendamento (o astrólogo configura em Configurações → Agenda → "Sua disponibilidade", como no Google):** dias da semana, **vários horários no mesmo dia** (+ outro horário), duração, intervalo entre atendimentos (vale também em volta de compromissos ocupados), **antecedência mínima**, **até quantos dias à frente** e **"mostrar horários a cada X min"** (vazio = duração + intervalo). Colunas novas em `configuracoes`: `agenda_antecedencia_min`, `agenda_dias_a_frente`, `agenda_passo_min` (SQL: `alter table configuracoes add column if not exists ...`; sem elas valem os padrões 2h/45 dias/encadeado). A página pública recebe essas regras do `api/agenda-google.js` (ação `ocupados` devolve `regras`, também pra quem não conectou o Google). Não achei nada que confirme que a API do Google deixa ler as regras da "página de agendamento" do Google. **Ainda não feito:** a ferramenta Agenda do astrólogo (`agendamento.js`) usa só duração/intervalo, não consulta nem cria evento no Google (só `agendar.html` usa o Google e as regras novas).
**Tela Agenda do software (`agendamento.js`):** bloco "Meus compromissos" no topo, igual ao Google (dia a dia, horário, título, de qual agenda), só das agendas marcadas como "bloqueiam" (7/14/30 dias). Quem busca é `api/google.js` (ação `eventos`, só do astrólogo logado, nada é guardado; eventos "livres"/cancelados ficam de fora). Isso é **leitura de título e horário**, então a `privacidade.html` diz isso (mantê-la fiel ao que o código faz: o Google confere na verificação do app). Cada compromisso de cliente ganha botões como os da lista de clientes (Meet em ocre, WhatsApp, copiar e-mail; o cliente é achado pelo código no título, `agendaClienteDoCompromisso`); compromissos que já terminaram saem da lista; **o fuso é o da agenda principal do Google do astrólogo** (`fusoDoAstrologo` em `_google.js`, nunca fixo em Brasília; a página pública mostra os horários no fuso do astrólogo, de propósito). Em Configurações → Agenda, o cartão do Google tem o link da `privacidade.html` e **só deixa conectar depois de marcar "Li e concordo"** (exigência pensada pra verificação do Google). Se a leitura das tabelas da Agenda falha, a tela mostra o erro de verdade (não mais "as tabelas não existem").
**Histórico (não repetir):** a 1ª versão (05/10) foi um atalho de UMA conta (conta de serviço + variáveis `GOOGLE_SERVICE_ACCOUNT_JSON`/`GOOGLE_CALENDAR_ID`, uma agenda só) e foi descartada: não servia pra vários astrólogos nem bloqueava as agendas de alunos. **Regra: quando o pedido é "pra qualquer astrólogo", não entregar versão de uma conta só como se fosse a solução.** Aprendizados da colagem de JSON pelo iPad: o texto vem sem o `}` final ou com quebras de linha dentro da chave; essas variáveis antigas podem ser apagadas da Vercel.

## SQL e links do Supabase: SEMPRE colados na conversa (10/10/2026)

O astrólogo **não tem acesso a branches** — só enxerga o que já está na `main`. Todo SQL pra rodar no Supabase (e todo link/painel dele) tem que ser
**escrito direto na conversa**, pra ele copiar e rodar; só depois que ele disser que rodou, publicar na `main`. **Nunca** deixar SQL em arquivo da branch
(`docs/*.sql` só como registro depois de rodado) e **nunca** criar campo/tela dentro do software só pra ele copiar um código e depois apagar.

## Idades e prazos: SEMPRE em anos e meses, nunca fracionado (14/10/2026)

Em qualquer tela do software que mostre idade ou tempo em anos, o astrólogo quer **anos e meses**, nunca número fracionado ("33,86 anos", "36.1"): ele não
quer ter que multiplicar o que vem depois da vírgula por 12 pra descobrir o mês. A ferramenta calcula e entrega a resposta pronta.

- Texto normal: "33 anos e 10 meses" (com dias, quando a data exata importa: "33 anos, 10 meses e 12 dias").
- **Sempre POR EXTENSO: "33 anos e 10 meses". NUNCA sigla colada ("33a 10m", "33A10M") nem "33,10"**: ninguém adivinha o que é "a" e "m", e o astrólogo detesta.
  Não encurtar o que já estava escrito por extenso: ele pediu pra trocar o número fracionado por meses, não pra mudar o texto. Se o espaço for pequeno, adaptar o
  layout (largura dos rótulos, tamanho da fonte), não abreviar o texto. (Na Circunambulação os rótulos foram alargados: `LARG_ROTULO = 80`, `LARG_TEXTO_HOJE = 80`.)
- O nome da ferramenta é **Circumambulação** (com M duplo), não "Circunambulação".
- Os meses são de **calendário**, entre o nascimento e a data mostrada (assim a idade bate com o dd/mm/aaaa que aparece junto), não "fração × 12".
  Só quando não há data (ex.: tempo de ascensão de um signo) converte-se o decimal em anos e meses arredondando os meses.
- Distâncias: "10 meses antes", "1 ano e 2 meses depois" (nunca "262 meses").
- Campo de digitar idade = dois campos, "anos" e "meses" (0 a 11). Guardar o decimal por dentro é ok; **mostrar** é que nunca.
- Decimal por dentro do cálculo continua (ex.: 1 grau de ascensão = 1 ano, data = nascimento + anos × 365,25); só a exibição muda.
- Já feito em `fases-vida.js` (funções `fvFmtAnos`, `fvAnosMeses`, `fvAnosMesesDias`) e na Circunambulação (`idadeCompactaDir`, `direcoes.js`).
  Varredura de 14/10/2026 nas demais ferramentas: **nenhuma outra mostra idade fracionada**. Profecção e Revoluções mostram a idade em anos inteiros (ano alvo
  menos ano de nascimento); Decênios e Liberação mostram durações em meses/dias/horas inteiros ("129 meses", "30 Meses (900 Dias)") e Anos Helenísticos inteiros.
  Se uma ferramenta nova mostrar idade ou tempo, aplicar esta regra desde o início.

## Achador de horário pela sizígia pré-natal (14/10/2026)

Ferramenta nova, só admin por enquanto (`FERRAMENTAS_SO_ADMIN`, como a Fases da Vida): `retificacao-sizigia.js`, módulo `retificacaoSizigia`. Retificação de Ptolomeu (Tetrabiblos III.2), Hefestião (II.2) e Valens (I.5, I.9). Não depende do mapa em tela (só preenche data/local/janela com ele, tudo editável).

- **Cálculo sem tela no topo do arquivo** (prefixo `rz`, roda em Node: `module.exports`). Posições planetárias e a sizígia vêm do motor (`/api/index`, sempre em UT: `fuso=0`); **Ascendente, Meio do Céu, busca do instante e Fortuna são calculados no próprio JS** (tempo sideral aparente + nutação IAU 1980; conferido contra `swe.houses` em 400 casos: erro máx. 0,85″ no Asc, 0,3″ no MC). A tabela de termos é a `EGYPTIAN_TERMS` de `mandala.js` (não copiar).
- **Sem formulário (decisão do astrólogo, 14/10):** a ferramenta parte SEMPRE do mapa salvo em tela (Mandala): data, hora, local e fuso do mapa; calcula sozinha ao abrir, sem janela de horário, sem seletor, sem botão Calcular. Sem mapa salvo: "Abra um mapa salvo". Sem horário no mapa (`window.mapaTemHorario === false`, gravado em `aplicarDadosDoPerfilNoMapa`): "O método precisa de um horário aproximado." e não calcula. Sizígia, planetas, Asc/MC aproximados e o signo que sobe saem do horário do mapa.
- **Regra do Meio do Céu só em Ptolomeu/Hefestião:** "perto do Meio do Céu" = pela POSIÇÃO NO ZODÍACO (distância em longitude entre o planeta e o Asc/MC aproximados, os do horário do mapa), NÃO pelo número do grau solto (decisão do astrólogo, 16/10: Marte em 18°23′ Câncer com MC em 12°35′ Câncer é MC, mesmo com o Asc em 18°13′ Libra); mais perto do MC → o grau dele vale pro MC e a ferramenta mostra só o horário do MC, senão só o do Asc. **Um horário só por candidato.** Valens (I.5): só o Ascendente, sem regra do MC. **O signo do grau não é o do Ascendente do mapa:** o planeta define só o grau e os minutos; calcula-se o horário em que esse grau chega em CADA um dos 12 signos (Asc, ou MC quando a regra manda) e escolhe-se o que cai MAIS PERTO do horário do mapa (Ptolomeu: o signo mais próximo do Ascendente presumido). A tela mostra os 12 horários e o escolhido em "ver detalhes". Caso de teste: Rio, 20/07/1970 04:55, Júpiter 27°08′ → Gêmeos 04:31:40 (não Câncer 06:35:14); Lua 18°19′ Aquário (Valens) → Gêmeos 03:52:31. Quando dois signos ficam quase à mesma distância do horário informado (ex.: Mercúrio 28°21′ no mapa de Guarulhos 1989, ±67 min) a escolha é praticamente um empate: conferir nos 12 horários.
- **Saída enxuta:** uma linha por candidato (planeta, grau, horário); "ver detalhes" por candidato (Asc, MC, Fortuna, grau inteiro, entrada/saída de signo da Fortuna); contagem de votos recolhida. Termos: **"votos"** (não "vias"), **"triplicidade"** (nunca "trígono", que é o aspecto), sem "+1 dia", sem "fora da janela", sem parênteses dentro de parênteses, **℞ vermelho junto do PLANETA, logo DEPOIS do ícone dele ("na frente" = ao lado, não antes)**, nunca nome interno de cor ("terracota"): se precisar dizer a cor, é "vermelho". Ícones sempre (planeta, signo, ângulo, Fortuna, aspecto, sizígia); nome só com os rótulos ligados.
- **Lua cheia (versão final do astrólogo, 14/10):** o luminar é o que está ACIMA do horizonte no INSTANTE DA SIZÍGIA, no local de nascimento (Ptolomeu III.2). Lua acima = lugar da Lua; Lua abaixo = lugar do Sol (grau oposto). **Não** usar o horizonte do mapa natal pra essa escolha (uma versão intermediária fez isso e foi revertida). Lua nova: a conjunção. Mostrar o luminar e o motivo.
- Mais decisões: fora do horário do mapa, Fortuna dia/noite pelo Sol acima do horizonte **por grau**; um único fuso (o do mapa); sizígia = a anterior ao horário do mapa.
- **Precisão:** o motor devolve 0,01° (≈1 s no horário do Asc); por isso não há ajuste fino de planeta.
- **Como testar sem login:** rodar `app.py` do `motor-astrologia` local (Flask + `pyswisseph`; no Python 3.13 instalar com `setuptools<70 --no-build-isolation`) e interceptar a URL do motor no Playwright (ou passar a base em `rzMotorHttp`). Caso 09/10/1989, Guarulhos, mapa 11:10 (antes havia janela; os horários não dependem dela): Saturno 7°57′ Capricórnio → Asc 10:45:14; Mercúrio 28°23′ Virgem → MC 10:47:33 (grau inteiro 28°: 10:46:09–10:49:49; no Asc, 12:16:08 a 12:20:43, fora da janela); Vênus 1°05′ Sagitário → Asc 10:14:54.
- **A Lua Nova do caso de teste dá 6°43′ Libra** (conferido com `swe.calc_ut`: Sol e Lua em 6°43,3′ às 21:46:51 UT de 29/09/1989), não 6°47′ como estava no pedido; o termo (Mercúrio) e o resultado não mudam.

## Catarché (17/10/2026) — regras do astrólogo e o que já foi pesquisado (não pesquisar de novo)

Ferramenta `catarche.js` (só admin). Mostra o que os autores helenísticos dizem sobre o mapa de um início ou de uma pergunta, com autor e capítulo. **Não prevê.**

**Como trabalhar com ele nessa ferramenta (ele pediu várias vezes):**
- **A resposta vem dos autores antigos, não da cabeça dele nem da minha.** Faltou informação → pesquisar no texto (a outra conversa dele não tem acesso ao repositório). Se o texto diz, **coloca sem perguntar**; só perguntar quando os textos se contradizem ou calam. Nunca inventar regra (nada de pontuação, desempate, orbe, "12°"): onde o texto não pesa, mostrar os fatos e dizer que o texto não decide.
- **Só astrologia helenística.** Nada de Dykes, árabes, medieval, mansões lunares, mapa radical, horária. Doroteu chegou por tradução árabe: onde diverge de Hefestião (grego), vale Hefestião.
- **Um tema por vez, curto.** Ele não consegue processar muita coisa de uma vez.
- Visual igual ao das outras ferramentas (`.titulo-secao`, `.cartao` só com linha fina, `.divisa`, fonte em `.texto-apagado`, cabeçalho global `montarCabecalhoMandalaImagemHTML`). Nunca caixa com lados.

**Texto de Doroteu e Valens (tradução de Pingree/Riley), lido direto — repositórios públicos que o proxy deixa clonar só pra leitura:** `janegca/latex-dorotheus` (pasta `book05`: V.2 reto/oblíquo, V.3 tropical, V.4 gêmeos, V.5 Lua, V.33 adversários) e `janegca/latex-valens` (`book01/02-signs.tex`). Sites como astrologicon.org, sevenstarsastrology.com e wikipedia não abrem do sandbox.
- **Reto/oblíquo (V.2):** reto = sobe em mais de 2 h (Câncer a Sagitário no norte; inverte no sul); reto com maléfico no signo ou em aspecto = lento e infortúnio; oblíquo com benéfico = ajuda a dar certo; benéficos e maléficos juntos = misto. Na ferramenta: ascensão exata comparando cada signo com o oposto (nunca com 30°: em São Paulo daria 8 retos).
- **Tropical = os quatro cardeais** (decisão dele; Valens usa "tropical/solsticial/equinocial" para os mesmos quatro; só Ptolomeu reserva "tropical" a Câncer e Capricórnio).
- **V.33 (briga diante de um juiz)** é a fonte de Hefestião III.37/III.38: Horóscopo = quem busca, MC = juiz, ocaso = réu, subterrâneo = resultado. Marte/Saturno no Horóscopo ou em aspecto = ruim para quem começou a briga; maléficos no ocaso = miséria para o réu; Fortuna no Horóscopo/2º = êxito de quem busca, no 7º/8º = do réu; senhor do MC com o senhor do Horóscopo (ou do ocaso) = o juiz ajuda esse lado; dívida: Lua crescendo = credor, Sol = devedor, e "o aspecto mais próximo do Ascendente é o mais forte". V.5: Lua em oposição ao Sol = brigas e "o mais novo vence".
- **Ainda ambíguo no texto:** "lugar duplo" da Lua (V.5): a regra "casa 9 em signo bicorpóreo" é uma leitura (a editora do repositório lê como a parte cadente de um signo angular).

**Tipo do mapa e cabeçalho:** os tipos salvos são Natal, Revolução Solar/Lunar, Pergunta, Evento, **Início** (trocou "Eleição", que é nome posterior), Trânsito. O cabeçalho global (`mandala.js`) e o da roda (`roda.js`) dizem **"Natividade Diurna/Noturna" só no mapa Natal**; os outros tipos dizem "Mapa diurno/noturno". Nada específico da Catarché.

## Retificação virando relatório (20/10/2026) — plano combinado e CÓPIAS de cálculo

A ferramenta `retificacao-sizigia.js` está virando um **relatório por si só** (não "enviar pro Relatório"): segue o documento-modelo "Relatório de retificação pela sizígia" (artefato), na ordem: 1 dados de entrada, 2 sizígia, 3 cálculo (**todos** os candidatos ficam à vista: Ptolomeu/Hefestião **e** Valens, nada sai depois), 4 horário retificado (escolhido entre os candidatos + ajuste fino em MINUTOS; o software não trabalha com segundos), 5 confirmação pelos fatos da vida (por data, a linha da Circumambulação e da Liberação que cobre aquela data, recalculadas ao ajustar o horário), 6 mapa final (botão que gera a mandala no horário final), 7 método. Cabeçalho global mostra o horário **retificado**. Capa: a definir depois. **O que já existia na ferramenta é mantido e encaixado**, nada é removido.
- **Cliente preenche tudo** (formulário de retificação do Astro Hellenic, sem login, página 2 com fatos "+ adicionar", enviados em ordem cronológica; rascunho no aparelho até enviar; o astrólogo só começa depois do envio). **Sem janela de incerteza**: só o horário estimado. **Mínimo e máximo de fatos são configuráveis** (Configurações → Captação, cartão "Relatório de retificação": mínimo liga/desliga + número, padrão sugerido 5; máximo liga/desliga + número); vão pro Supabase (`configuracoes`).
- **CÓPIAS de cálculo (decisão do astrólogo):** o cálculo da Circumambulação (`direcoes.js`) e da Liberação (`liberacao.js`) é COPIADO para dentro da retificação (sem desenho), pra rodar com o horário de cada candidato sem mexer no mapa em tela e sem tocar nas ferramentas originais. **Mexeu no cálculo de uma delas? Atualize a cópia da retificação também**, e conferir que a cópia sai idêntica à ferramenta no mesmo mapa. Se elas passarem a mudar muito, unir num cálculo único (como `roda.js`).

**Estado em 20/10/2026 (histórico — TUDO isto já está na `main`; o estado atual está na seção "Retificação — estado em 23/10/2026" no fim):**
- Arquivos: `retificacao-sizigia.js` (tela, seções 1 a 7, estado `rz...`), `retificacao-calculos.js` (cópia do cálculo da Circumambulação/Liberação, prefixo `rq`; **`node retificacao-calculos.conferir.js` compara com `direcoes.js`/`liberacao.js` e tem que dar "TUDO IGUAL"**), `retificacao-relatorio.js` (conclusão, anexos e o relatório A4: `rzGerarRelatorio`).
- **Cada fato tem a sua lista de técnicas** (`f.tecnicas`: Circumambulação a partir de Asc/Sol/Lua/luminar da seita/Sizígia/7 lotes; Liberação a partir dos 7 lotes), escolhidas pelo astrólogo; o que fica configurado é o que vai pro relatório. Um fato novo nasce com Circumambulação pelo Ascendente e Liberação pela Fortuna. Liberação só parte de LOTES (não existe Sol/Lua/Asc na Liberação: decisão do astrólogo). Decênios e Profecção ficam de fora da retificação (não distinguem minutos).
- **O relatório reaproveita o do `relatorio.js`**: monta `.rel-viewer.rz-rel > .rel-page`, passa por `dividirPaginasLongasEmFolhas`/`numerarPaginasIndice` e o botão "Baixar PDF" é o `baixarRelatorioPDF` (Chrome headless). O CSS próprio (`RZ_REL_CSS`) é acrescentado ao `#relatorio-estilos` pra ir junto no PDF (variáveis `--terracota`/`--azul-egipcio-*` definidas no `.rz-rel`, porque o PDF não tem o CSS do site). Seções 1 a 5 correm juntas (cada tabela/cartão é um filho; subtítulo + 1ª tabela num filho só, pra título nunca ficar sozinho no pé da folha). A imagem da mandala é PNG de dados (o servidor do PDF não enxerga `blob:`). Capa: ainda não existe (a definir).
- **Escolhas ficam em memória** (candidato, ajuste, fatos, conclusão, anexos, origem do horário) e sobrevivem a sair e voltar na ferramenta enquanto o mapa for o mesmo (`rzAssinatura`); **não são salvas** (falta o SQL pro Supabase) e ainda não vêm do formulário do cliente.
- **Como testar sem login (foi assim em 20/10):** servidor estático da pasta + Playwright (`/opt/node22/lib/node_modules/playwright`, Chromium em `/opt/pw-browsers/chromium-1194`), `supabase-js` falso, motor falso (planetas andando linearmente com a data), `executarCalculo({soCalcular:true})` com `currentMoment/currentGeo` setados, depois `iniciarModuloRetificacaoSizigia()`, preencher `rzFatos` e `rzGerarRelatorio()`; o HTML do `.rel-viewer` + `#relatorio-estilos` vira PDF com `page.pdf()` e `pdftoppm -png` mostra as páginas.
- Falta: salvar no Supabase (SQL), formulário do cliente (página 2 de fatos, mínimo/máximo configuráveis em Configurações → Captação), capa, e o astrólogo testar no navegador de verdade.

**Banco e formulário da retificação (20/10/2026):** SQL já rodado pelo astrólogo: `configuracoes.retificacao_fatos_min` (padrão 5; `null` = sem mínimo) e `retificacao_fatos_max` (`null` = sem máximo), função pública `config_retificacao_formulario(p_user)`, tabela `retificacoes` (`user_id`, `mapa_id` texto, `fatos` jsonb + `enviado_em` = o que o CLIENTE enviou; `trabalho` jsonb = o que o ASTRÓLOGO escolhe; `token`; RLS só do dono), função `registrar_cliente_retificacao` (1 passo; **ficou sem uso** depois que o formulário virou 2 páginas). Bloco 4 (a rodar): `token`, `registrar_cliente_retificacao_passo1`, `status_fatos_retificacao`, `enviar_fatos_retificacao` (confere token, mínimo/máximo e se já foi enviado).
- **`retificacao-ficha.js`**: a ferramenta carrega a ficha do mapa em tela (`rzCarregarFicha`: restaura o `trabalho` salvo ou, sem ele, começa pelos fatos que o cliente enviou) e salva sozinha 1,2 s depois de cada mudança (`rzMudou` → `rzAgendarSalvar` → upsert `onConflict user_id,mapa_id`). Sem localStorage. Aviso na seção 5 diz se o cliente já enviou os fatos.
- **Formulário (`formulario.html`)**: link com `servico` contendo "retifica" (ou `&retificacao=1`) = 2 páginas ("Página 1 de 2", "Página 2 de 2"). Página 1 grava o mapa na hora (`registrar_cliente_retificacao_passo1` → `{id, token}`); página 2 = fatos (data + o que aconteceu, "+ Adicionar outro fato", ordem de data, mínimo/máximo da configuração), rascunho no aparelho (`localStorage` `retifFatos:<u>:<mapa>`, é do aparelho do CLIENTE, sem login), endereço pra continuar depois (`&m=<mapa>&t=<token>&p=2`). O fechamento de sempre (`concluirEnvio`: webhook, agenda, redirecionamento) só roda DEPOIS do envio dos fatos. Cliente reconhecido pelo e-mail não pula nada na retificação.
- Configurações → Captação tem o cartão do mínimo/máximo (`cfgRetifMin*`/`cfgRetifMax*`).
- **Palavras (decisão do astrólogo, 20/10):** nunca "horário original" em nenhum lugar da retificação: o que o cliente traz é o **horário estimado** (original dá a impressão de ser o verdadeiro; o verdadeiro é o que se procura). O resultado é o "horário retificado". Os controles seguem as ferramentas existentes: seletor de afeta = botão com o ícone + menu flutuante de ícones IDÊNTICO ao da Circumambulação (11 itens, abre inteiro, sem rolagem; sem "luminar da seita": é o Sol ou a Lua), botões = `.botao-texto` (nunca `.btn-secondary`, que no software é branco), data com ícone de calendário monoline (nunca a palavra "Data").

**Coerência visual da retificação (21/10/2026, bronca do astrólogo — não repetir):** a ferramenta é conferida contra `docs/guia-design.md` e `componentes.css` ANTES de entregar, sem esperar ele perceber. Blocos = divisa dupla (`<hr class="divisa">`), nunca linha simples; nunca duas linhas coladas (cartões seguidos: o de baixo `border-top:0`; última linha de tabela no fim do bloco sem borda); campos de uma linha = só a linha embaixo, textarea = contorno fino, **nunca cantos arredondados**; triângulos de sanfona = azul egípcio ESCURO (como o texto azul); `.botao-texto` sem sobrescrever tamanho; tabelas = `.tabela-epoca` (só linhas horizontais); relatório: papiro quando o tema é papiro. Cores só do `temas.css` (no PDF, valores literais iguais: escuro 1034A6, claro 1F5FA3, terracota A03E25, preto 1A1410). Estado das sanfonas (abertas/fechadas) vai na ficha (`trabalho.abertas`), não se perde ao recarregar.

**A capa NÃO é página (21/10/2026, regra do astrólogo, vale pro Relatório inteiro e pra retificação):** `numerarPaginasIndice` (`relatorio.js`) não conta a capa; a página 1 é a primeira depois dela (o Índice). O relatório de retificação também tem Índice logo depois da capa.


## Retificação — estado em 23/10/2026 (tudo na `main`)

**Ferramenta** (`retificacao-sizigia.js` + `retificacao-pauta.js` + `retificacao-ficha.js` + `retificacao-relatorio.js` + `retificacao-calculos.js`): blocos em sanfona separados por divisa dupla — Dados de entrada, A sizígia pré-natal, O cálculo, Horário retificado, **Fatos da vida**, **Visão geral**, O mapa final, Conclusão e anexos. Cada fato: triângulo azul escuro (abre/fecha), data, **Período** (data "até"), texto, técnicas (Circumambulação a partir de Asc/Sol/Lua/Sizígia/lotes; Liberação a partir dos lotes) e "O horário confirma este fato?". Período = faixa ocre na pauta da Circumambulação e níveis no começo e no fim na Liberação. O estado de abrir/fechar fica na ficha (`trabalho.abertas`, `fatos[].aberto`).
- **Salvar o mapa retificado:** botão em "O mapa final" abre a janela "Novo mapa" já preenchida (tudo editável: pasta, tipo, código, nome). Grava `mapas.retificado = true`; o cabeçalho da mandala mostra **"• Retificado"** (`window.currentMapRetificado`, lido em `aplicarDadosDoPerfilNoMapa`).
- **Selinho "fatos enviados"** na lista de clientes (`supabase.js`: `carregarSelosFatosRetificacao`/`tirarSeloFatosRetificacao`, estilo `.selo-fatos` em `componentes.css`): aparece quando o cliente enviou os fatos e **só sai quando o astrólogo toca nele** (não ao abrir a ferramenta). Coluna `retificacoes.fatos_vistos_em` (SQL a rodar: `alter table public.retificacoes add column if not exists fatos_vistos_em timestamptz;`).
- **Aviso no celular: decisão do astrólogo (23/10):** NÃO fazer web push (é "pra quando for aplicativo"); Telegram fica para depois; WhatsApp automático é pago (API oficial ~R$ 0,035 por mensagem + provedor) e seria ligado ao site Falando de Astrologia, nunca ao Astro Hellenic.

**Relatório da retificação** (`rzGerarRelatorio`): capa + Índice + páginas + última página. A capa é a MESMA do Relatório (`montarConteudoRelatorioHtml`), com o estilo escolhido em **Configurações → Relatórios → card "Relatório de retificação"**: as mesmas escolhas do editor de modelos (com/sem papiro, capa Céu/Papiro, cores, borda, círculo, tamanho do título; `lerEstiloCapaDoFormulario` em `relatorio.js` é compartilhada), **mandala na capa** (mapa retificado / mapa com o horário estimado / nenhuma) e **texto da última página** (o contato do perfil entra sozinho no rodapé). Colunas em `configuracoes`: `retificacao_capa_bloco` (jsonb), `retificacao_capa_mandala`, `retificacao_encerramento`. A coluna `retificacao_preset_id` ficou sem uso (não existe mais "escolher serviço"). **A capa não conta como página** (página 1 = Índice), no Relatório inteiro.
- Decisão: os modelos de relatório NÃO vão pras Configurações (mexeria no editor inteiro do Relatório); ficam onde estão.

**Formulário do cliente e link:** o pagamento é no Infinity Pay, conectado ao site **Falando de Astrologia** (`carrinho.html`); depois de pagar, o carrinho manda para `formulario.html?u=...&servico=<nome>`. Serviços com "Retificação" no nome ("Retificação de Mapa Avulsa", "Combo: Retificação + Mapa Natal Clássico") abrem o formulário de 2 páginas (regra `/retifica/i`). O envio usa `enviar_fatos_retificacao_v2` (a v1 ficou sem uso, igual a `registrar_cliente_retificacao`); fatos aceitam `ate` (período). **Pagamento/checkout nunca entra no Astro Hellenic** (é software vendido a vários astrólogos).

**Pendente:** (1) teste real do formulário (enviar fatos de verdade e conferir na ferramenta); (2) critério de desempate dos votos de Ptolomeu — NÃO decidir: achar a regra nos textos antigos; (3) rodar o SQL do selinho e publicar; (4) Telegram/WhatsApp para avisar (depois, ligado ao Falando de Astrologia).

**Regras de trabalho reforçadas nesta sessão:** `?v=` bumpado no mesmo commit (conferido nos últimos 40 commits); nunca mandar "abra em aba anônima" como solução (o astrólogo detesta; a versão é o `?v=`); seguir `docs/guia-design.md` e `componentes.css` sem inventar visual; só publicar na `main` quando ele pedir; SQL sempre na conversa.

## Campo de data (`<input type="date">`) no iPad/iPhone: SEMPRE com cuidado (30/10/2026) — vale para TODA tela e peça nova, aqui e no Falando de Astrologia

Toda vez que um campo de data entra num lugar, o mesmo problema volta e o astrólogo tem que reclamar ("fica selecionando sem eu ter escolhido"). Antes de entregar qualquer campo de data:
- **Nunca agir direto no `onchange`.** O seletor de data do iOS dispara `change` com a data de HOJE no instante em que abre, antes de a pessoa escolher nada. Se o `change` já redesenha a tela, busca ou grava, o seletor fecha sozinho com "hoje". Guardar o valor sem redesenhar e só agir quando a pessoa confirmar: botão (**Ir**, Salvar...) ou `onblur` depois que o seletor fecha (como `rzFatoDataFechou` na retificação).
- **Campo vazio com `appearance: none` SOME no iPad.** Sempre `min-height: 36px; min-width: 160px` (como em `#rz-container input[type="date"]`). Sem isso não há onde tocar.
- **O toque tem que ser no próprio campo.** Ícone de calendário ao lado é só enfeite (`showPicker()` não é confiável no iOS); se for botão, ele só pode dar foco, nunca ser a única forma de abrir.
- **Redesenhar a tela enquanto o seletor está aberto fecha o seletor.** Não mexer no DOM do campo enquanto a pessoa escolhe.
- O Playwright daqui NÃO reproduz o seletor do iPad: não dá para dizer que "testei" um campo de data. Dizer que o teste real é no iPad dele.
- Caso concreto: busca por data da Liberação Zodiacal (`liberacao.js`, `irParaDataLiberacao`), que passou por três rodadas (campo sumia, ícone sem efeito, `change` escolhendo hoje) até ficar com campo de tamanho mínimo + botão **Ir**.

## PUBLICAR NA `main`: SÓ COM "PODE PUBLICAR" EXPLÍCITO, E TUDO DE UMA VEZ (04/11/2026) — regra dele, vale acima de qualquer outra

**Só publicar (`git push ... :main`) quando o astrólogo disser, com todas as letras, "pode publicar".** Nenhuma outra frase vale como ordem: "rodei o SQL", "ficou bom", "gostei", "pode ficar assim", "tá ótimo", resposta a um teste ou a uma pergunta minha. Eu já publiquei por interpretar um desses como "sim" e ele ficou (com razão) bravo.
- **Publicar tudo de uma vez.** Ele quer fazer tudo o que tem para ser feito e só então publicar; nunca publicar "de picado", uma coisa por vez, nem toda vez que uma coisa fica pronta. Terminou uma parte? Commit e push da BRANCH (nunca da `main`), e seguir para o que falta.
- Cada "pode publicar" vale só para o que estava pronto naquela hora; coisa nova depois precisa de outra ordem.
- Não repetir SQL que ele já disse que rodou (nem se der erro: dizer só o que está errado, ex.: projeto do Supabase errado — o do Astro Hellenic NÃO é o do Falando de Astrologia).

## Planos (`perfis.nivel`): o que cada um tem (04/11/2026)
- **TEMAS (06/11/2026, decisão dele): o tema PAPIRO é o PADRÃO DA MARCA e é de TODOS os planos, Básico incluso** (combina com o logo e o favicon; aparelho sem escolha abre nele). **Céu, Sulfite, Claro, Escuro e Automático são do Essencial pra cima.** Básico com outro tema guardado vê o Papiro (a escolha guardada não é apagada). Por dentro o Papiro é o Céu com a folha sempre ligada (`window.temaPapiro`, classe `tema-papiro`).
- **ESTILO DA MANDALA E ESTILO DOS ÍCONES = ESCOLHA DO APARELHO (07/11/2026, decisão dele; exceção à Regra de ouro 2):** `localStorage` `astro_estilo_mandala` (`{tema: estilo}`, um estilo POR TEMA: papiro, ceu, sulfite, claro, escuro; ver `estiloMandalaAtual`, `roda.js`) e `astro_estilo_planetas` (um por aparelho). Não vão mais pro Supabase; o que já estava na conta (`estilo_mandala`, `estilo_planetas`) só serve de ponto de partida num aparelho sem escolha. A cor dos níveis continua na conta.
- **ÍCONES DOS PLANETAS (06/11/2026):** a ESCOLHA entre simples e esféricos é do Essencial pra cima (os dois botões); o Básico só tem o Papiro, que usa os ícones de tinta dele.
- (texto antigo, superado pelo item acima) **Básico**, **Essencial**, **Pro**, **Admin**. Temas Céu/Sulfite, ícones esféricos dos planetas e a **cor dos níveis** (violeta e ocre; o verde é pra todos, é o padrão) são do **Essencial pra cima**. Ferramentas em teste (`FERRAMENTAS_SO_ADMIN`) só Admin. Plano ainda não carregado = nada bloqueado (menos as ferramentas de teste).
- **Limite de mapas: JÁ EXISTE NO BANCO** (conferido em 04/11/2026 por consulta no Supabase do Astro Hellenic): gatilho `trg_checar_limite_mapas_basico` (BEFORE INSERT em `mapas`, função `checar_limite_mapas_basico`) = **Básico 2 mapas, Essencial 10, Pro e Admin sem limite**; estourou, o banco recusa com a mensagem "Limite de N mapas do seu plano atingido. Faça upgrade para salvar mais mapas.". Só vale na CRIAÇÃO (quem desce de plano com mais mapas não perde nenhum). Não recriar nem duplicar esse limite. Detalhe: quem não tem linha em `perfis` (nível nulo) fica SEM limite no banco, enquanto o site trata esse caso como Básico.

## Estilos da mandala e cor dos níveis (04/11/2026)
- Estilos em `RODA_ESTILOS` (`roda.js`): `astrohellenic` (tracejado), `astrohellenic_reto`, `comum`, `astrohellenic_comum`, `astrohellenic_colorido` (signo pintado em transparência na cor do elemento, menos o signo que tem nível) e `frances`. Nos estilos Astro Hellenic o círculo do miolo é pintado por arcos na cor do elemento e a divisa entre signos são duas linhas coladas (sem vão), 3 px, crescendo pra dentro do signo; o arco de cima e o do miolo têm o DOBRO; termos não mudam. Miniaturas dos estilos em `mandala-estilo-<chave>.png` são imagens fixas: **mudou o desenho de um estilo, regerar a miniatura**.
- Cor dos níveis: `configuracoes.cores_niveis` (`verde` padrão, `violeta`, `ocre`), `corNivelMandala` em `roda.js`: uma cor só por rampa, nível 1 mais fluido (plano de fundo) e nível 4 mais denso. Não existe mais "uma cor diferente por nível".

## Preço dos planos e cobrança pelo Asaas (04/11/2026) — decidido por ele
- **Essencial: R$ 23 por mês** (23 ÷ 12 dá resto 11 = casa 11, o Bom Espírito/Agathos Daimon: benefícios, ganhos, boas esperanças). **Pro: R$ 57 por mês** (57 ÷ 12 dá resto 9 = casa 9, a casa do Deus, a da própria astrologia). Ele escolheu os valores por essa conta astrológica (resto da divisão por 12 = casa): **qualquer valor novo de plano segue a mesma lógica**, e nunca cair no resto 0 (casa 12, o Mau Espírito). O Básico é gratuito (2 mapas).
- **Cobrança: o Asaas, assinatura recorrente mensal** dos dois planos. Ainda NÃO feito. Desenho combinado: o Asaas cria a assinatura (link de pagamento recorrente ou API `POST /v3/subscriptions`), avisa o site por webhook quando cada mensalidade é paga, e o plano da pessoa (`perfis.nivel`) muda sozinho para Essencial ou Pro; mensalidade atrasada/cancelada volta para Básico. **A tela de assinatura do Essencial e do Pro É DENTRO do Astro Hellenic** (a construir; provavelmente no menu lateral ou em Configurações, ele ainda vai pensar). A regra antiga "pagamento/checkout nunca entra no Astro Hellenic" é só sobre os CLIENTES de cada astrólogo pagando os serviços DELE (retificação etc.): isso fica no site do astrólogo. A assinatura do próprio software é outra coisa (o astrólogo paga ao dono do Astro Hellenic) e mora no app. **Se o Astro Hellenic virar aplicativo na App Store:** dentro do app a pessoa pode pagar pela App Store; mas, como no Claude, também dá para assinar pelo SITE e pagar pelo Asaas, sem passar pela App Store. Pela regra "evitar a Vercel", o webhook deve ser Supabase Edge Function ou gatilho no banco, e só em último caso a Vercel.
- **Conta do Asaas:** documentos aprovados há duas semanas, mas o usuário aparecia como "Nível 1 - Cadastro incompleto" (Nível 1 = faltam dados digitáveis do cadastro do usuário; Nível 2 = só faltam documentos e selfie; Nível 3 = completo). Em 04/11/2026 ele disse que "saiu" do Nível 1: conferir antes de construir. Para cobrar por assinatura a conta precisa estar com todas as autenticações de cadastro feitas.
- **Ainda em aberto (ele decide quando houver a cobrança):** o que acontece com os mapas que passam do limite quando alguém desce de plano (ficam só para leitura ou a pessoa apaga alguns?).

## Tipografia: UMA regra só, em tipografia.css, igual ao Falando de Astrologia (06/11/2026) — decisão dele, vale para TODA tela e peça nova
- **Cinzel (caixa baixa):** título da ferramenta/página, TODOS os botões, abas e menus. **Architects Daughter MAIÚSCULA:** subtítulos, nome das coisas (cliente, pasta, nível, título de cartão) e rótulos (nomes de campo, cabeçalho de tabela). **Architects Daughter normal:** corpo de texto e o que se digita.
- A fonte é decidida SÓ em `tipografia.css`. **Nunca `font-family`/`font:` com Cinzel, Montserrat, Caveat ou Architects em página, script ou outro CSS**: usar a classe do papel. `node verificar-tipografia.js` falha se achar fonte solta; as exceções (texto desenhado dentro de SVG/PNG/PDF, que precisa da fonte no próprio desenho) estão listadas nele, cada uma com o motivo. Rodar antes de entregar.
- **O Sulfite não tem mais fonte própria** (a regra que trocava tudo por Caveat saiu): a tipografia é igual em todos os temas.
- Em `html, body` não há mais Montserrat. Os textos dentro de imagens salvas (cabeçalho da mandala, títulos em SVG) continuam com a fonte antiga de propósito.

## Caneta laser (09/11/2026) — `laser.js`
Botão `#btn-laser` na barra de cima, ao lado da engrenagem (ocre; ligado = terracota). Ligado, a **caneta (Apple Pencil) ou o mouse** riscam por cima de qualquer tela e o risco some sozinho (~6 s inteiro + 1 s sumindo); **o dedo continua rolando e tocando normal**; a barra de cima nunca é riscada; Esc desliga. Nada é salvo (nem o ligado/desligado). É uma lona `position:fixed` com `pointer-events:none`; os eventos são pegos no `document` em captura (pointer para riscar; `touchstart`/`touchmove` com `touchType === 'stylus'` só para a caneta não rolar a tela). Pedido dele para apresentar mapas a clientes; no Falando de Astrologia a peça irmã é o Quadro (`admin-quadro.html`).
- **O botão do laser NÃO fica na barra de ferramentas (10/11/2026, pedido dele: não é ferramenta que se abre, é usado por cima delas; e num celular sem caneta não serve para nada):** `laser.js` cria o `#btn-laser` sozinho, pequeno, só o desenho, na beira direita da tela (dentro da moldura, a meia altura), e **só em aparelho com caneta**: aparece na primeira vez que chega um evento de ponteiro `pen` (Apple Pencil encostando ou passando perto) e o aparelho lembra (`localStorage` `astro_tem_caneta`, coisa do aparelho por natureza). Ocre desligado, terracota ligado. No computador sem caneta o botão não aparece. A correção do zoom: a lona é medida pelo retângulo dela, não por `innerWidth`.

## Barra de baixo da Mandala: a linha é da barra de BOTÕES, nunca do cabeçalho do mapa (10/11/2026) — bronca dele
A linha azul de baixo é o espelho da linha da barra de cima (`.top-bar-linha-baixo`: 2px, a 16px dos botões, 6px do meandro). **Celular/tela estreita** (cabeçalho do mapa em cima, uma barra de botões embaixo): UMA linha, entre o cabeçalho e os botões (`#barra-linha-botoes`, `componentes.css`). **Tela larga** (botões | cabeçalho | botões): DUAS linhas, uma em cima de cada grupo de botões, e NENHUMA em cima do cabeçalho. Nunca pôr a linha na barra inteira (`#barra-inferior-mandala` / `::after`): fica acima do cabeçalho, colada no meandro, longe dos botões e mais fina que a de cima.

## Diário astrológico no Hellenic Daily: PLANEJAMENTO (11/11/2026), nada construído ainda

**Ideia dele:** a agenda do Hellenic Daily (caderno) vira o diário astrológico. Na visão **Dia**, a página da ESQUERDA (onde ficava o to do, já removido) mostra **onde ele está hoje em cada técnica**, só do mapa dele. Exemplo da lista: Circumambulação pelo Ascendente (termo de Vênus em Aquário, conjunção com a Lua); Liberação zodiacal da Fortuna (níveis 1 a 4, signo de cada); Decênios (níveis 1 a 3, planeta); Profecção (do ano, do mês e das 60 horas, signo de cada).
- **Fase 1: só a lista "onde estou".** **Fase 2 (depois): anotações** por técnica e período (o que aconteceu na vida). Não construir anotação na fase 1.
- **Sem cópia de cálculo (decisão dele, vale acima da regra das cópias da retificação):** o cálculo mora SÓ no Astro Hellenic. Extrair das ferramentas (Circumambulação, Liberação, Decênios, Profecção) um módulo puro "onde estou hoje" (sem desenho), que as próprias ferramentas passam a usar (como `roda.js`). O Daily só carrega esse módulo e mostra a lista.
- **O Daily público será vendido e vive no MESMO site/domínio do Astro Hellenic:** login da conta do Astro Hellenic, a pessoa escolhe UM dos mapas dela como "o meu mapa" (salvo na conta dela no Supabase, como preferência) e o Daily mostra só esse, nunca todos. Enquanto o Daily ainda mora no Falando de Astrologia (bancos Supabase separados), carregar o módulo do site do Astro Hellenic de forma provisória; essa ponte some quando o Daily mudar de lugar.
- Quem decide a ordem das etapas é ele; não puxar detalhes antes.

**Ponte do SEU Daily (Falando de Astrologia) com o Astro Hellenic, 11/11/2026 — é GAMBIARRA PROVISÓRIA, não o Hellenic Daily comercial (que ainda não existe):** no caderno dele, Configurações → Conta ganha **Conectar ao Astro Hellenic**: ele entra uma vez com o **e-mail e senha** da conta dele de lá (o Astro Hellenic NÃO tem login com o Google, então não precisa liberar endereço no Supabase), escolhe qual mapa é o dele, e a página do Dia carrega o módulo "onde estou hoje" do site do Astro Hellenic e lista só esse mapa. O Daily fica com DUAS conexões Supabase separadas (a do Falando de Astrologia e a do Astro Hellenic; segundo cliente com `storageKey` próprio). Sem cópia de cálculo. Quando o Daily comercial existir (mesmo site e domínio do Astro Hellenic), essa ponte é descartada e nada dela vai pro produto.

**Lista "onde estou hoje" do Dia, o que entra (dele, 11/11/2026):** só estas linhas, nesta ordem de ideia: **Circumambulação** pelo Ascendente, 2 linhas (aspecto e termo); **Liberação zodiacal** só de **Fortuna, Espírito e Eros** (não os 7 lotes), 4 linhas para cada (níveis 1 a 4, o signo de cada); **Decênios**, 3 linhas (níveis 1 a 3, o planeta); **Profecção**, 3 linhas (ano, mês, 60 horas, o signo). Nada de escolher técnica ou lote na tela.

**Pages travado em 11/11/2026:** a publicação ficou presa na fila do GitHub (`startup_failure`, depois `queued`); só andou com um commit novo na `main`. Se acontecer de novo, empurrar um commit pequeno em vez de refazer a execução.

## SQL: NUNCA mandar o mesmo SQL de novo (12/11/2026) — bronca dele
Só mandar SQL quando ele for **diferente** do que já foi mandado (um que substitui o anterior). Se já mandei, não repito, **nem dizendo "pode rodar de novo sem problema"**: ele acha que é outro e roda duas vezes algo que já tinha feito, e isso atrapalha. Na dúvida, **perguntar "você já rodou o SQL?"**, nunca reenviar. Quando as mensagens dele chegam em sequência, conferir o que ele já disse (ex.: "já rodei") antes de responder.

## ASTROLOGIA É INTERPRETAÇÃO, NÃO MATEMÁTICA (27/11/2026) — bronca dele, vale para TODA conversa sobre astrologia, aqui e no Astro Hellenic

**Astrologia é humanas, não exatas.** O texto antigo dá uma orientação; quem faz astrologia interpreta em cima dela, como na psicanálise a teoria do Freud não traz o paciente que ele vai atender. Ele já xingou o Claude várias vezes por isso: o Claude "poda" a interpretação, só aceita o que está escrito palavra por palavra, trata a astrologia como engenharia.
- **Quando ele perguntar uma leitura ou trouxer uma observação da vida dele, INTERPRETAR** a partir da lógica dos signos, casas, planetas, níveis e técnicas (ex.: Fortuna em Áries; L1 em Gêmeos e L2 em Peixes são casas cadentes, clima de bastidor e de protelar; o L4 entrando em Áries, o signo da própria Fortuna, é o gatilho em que a coisa sai). Raciocinar, ligar as peças, dizer o que faz sentido.
- **Nunca** responder "o texto não diz isso" como se isso encerrasse a conversa, nem recusar uma leitura porque falta a frase exata na fonte. A fonte orienta; não limita.
- Quando algo for hipótese ou leitura do Claude (e não regra das fontes), dizer isso numa frase curta, SEM barrar a leitura. Sugerir como testar na vida dele (outras datas) é bem-vindo.
- **Vale TAMBÉM para as apostilas e os estudos, sem exceção.** O texto da fonte é o ponto de partida: na apostila a gente interpreta em cima dele e EXPLICA para o aluno, em linguagem clara, do jeito que o astrólogo faz na aula. Nunca despejar a informação crua como está no livro (o aluno não entende nada) nem se recusar a explicar porque "não está no texto".

## NÚMEROS: na CONVERSA, algarismo arábico; romano só na apostila e na capa do curso (27/11/2026) — bronca dele
Na conversa ele não lê algarismo romano ("fica lendo letra no lugar do número") e tem que calcular na cabeça. **Na conversa, sempre 4, 7, 10 (nunca IV, VII, X).** Em referência de livro: "livro 4, capítulo 7" (ou "4.7"), nunca "IV.7".
- **Fora da conversa o romano continua:** na **apostila**, quando a fonte (o livro) usa romano ou quando ele pedir, escreve-se em romano; e a **capa das aulas do curso** ("módulo III") usa romano, desenho aprovado dele.

## PERGUNTA = SÓ RESPONDER, NUNCA EXECUTAR NADA (29/11/2026) — ordem dele, vale acima de qualquer outra, em TODA conversa
**Quando o astrólogo faz uma pergunta, a resposta é SÓ a resposta, em texto.** Nada de rodar comando, editar arquivo, fazer teste, commit, publicação ou "já fui adiantando". Ele responde à pergunta primeiro e, **depois**, ele decide o que vai ser feito. Sair executando em cima de uma pergunta é o que mais o enfurece (29/11/2026: ele perguntou de onde o bloco dos horários puxava a data e eu saí mudando o código em vez de responder).
- Pergunta é pergunta mesmo sem "?": "por que...", "o que está acontecendo", "de onde puxa", "é dali que puxa?". Na dúvida se é pergunta ou pedido, tratar como pergunta e responder.
- Se a resposta exigir olhar algo (um arquivo, o código), olhar é leitura e pode; **mudar, testar rodando, commitar ou publicar não pode**. Terminou de responder, parar e esperar ele decidir.
- Não oferecer o que eu "já comecei a fazer": se começou sem ele pedir, está errado; dizer a verdade, não fazer mais nada e esperar.

## Fase do planeta em relação ao Sol (29/11/2026) — `fases.js`
Cálculo puro (`faseDoPlaneta`, `faseCurta`, `fasesLinhas`): matutino = planeta ATRÁS do Sol no zodíaco, vespertino = ADIANTE; sob os raios < 15°, combusto < 9° (Paulo de Alexandria; mesma divisa da mancha do Sol em `roda.js`). Os quatro tempos de Ptolomeu (Tetrabiblos 1.8: umidade, calor, secura, frio) valem só para a Lua e para Saturno, Júpiter e Marte (a nota de Robert Hand diz que não há base para Mercúrio e Vênus). Planetas externos: umidade = matutino e direto, calor = matutino e retrógrado, secura = vespertino e retrógrado, frio = vespertino e direto (basta o sinal de retrógrado que o motor já manda, não precisa da velocidade). Lua: de 90° em 90° adiante do Sol.
- **TODAS as mandalas** (`roda.js` é uma só): ao lado do grau e do ℞, **M** (matutino) ou **V** (vespertino) em vermelho, igual ao ℞; mais "est" quando o planeta está na estação. Sob os raios e combusto aparecem só na mancha do Sol, sem letra. **Tabela técnica**: coluna FASE no fim (lado, 1ª/2ª estação, quarto de Ptolomeu, sob os raios/combusto). Quando ele diz "na mandala" é em todas as mandalas, nunca só na principal.
- **Estação** = o instante em que a velocidade ZEROU (decisão dele, 30/11/2026: "só o grau exato é estacionário"). Os textos antigos (Valens, Dorotheus/Orfeu, Ptolomeu) usam a estação como o ponto em que a retrogradação começa ou termina, e nenhum dá faixa de dias ou graus. Em `fases.js`: `vel === 0` na velocidade que o motor devolve (graus por dia, quatro casas); sem limite inventado. A velocidade vem do motor (`velocidade` em `app.py` do `motor-astrologia`, repositório à parte; precisa estar publicado lá) e chega ao desenho por `vel` em cada planeta (`velocidadeDoMotor`, nos lugares que montam os dados: `mandala.js`, `profeccao.js`, `revolucao.js`, `revolucaoLunar.js`, `sinastria.js`). Sem `velocidade` do motor, a estação simplesmente não aparece.
- **Fase própria** (só na coluna FASE da tabela técnica, escrita "própria" quando vale; ele não quer na mandala): diurnos (Júpiter, Saturno) matutina, noturnos (Lua, Vênus, Marte) vespertina, Mercúrio nas duas, sempre a 15° ou mais do Sol (Antíoco e Hefestião, apostila).
- Mudou a regra? Mexa só em `fases.js` (mandala e tabela leem dele).

## Casa 1 girada: SÓ Ascendente e Fortuna (06/12/2026) — decisão dele, com base nos textos
Nos textos de Valens só a Fortuna tem casas contadas a partir dela (a casa 11, "Realização", num mapa de exemplo; Chris Brennan diz o mesmo e que não há evidência de casas a partir do Espírito). A tabela do Daimon (livro 2, doenças) dá PARTES DO CORPO, não casas; e "contar a partir da Fortuna, do Daimon, do Eros e da Necessidade" (livro 4, o ano operante) é a contagem dos ANOS, não das casas. Por isso: a mandala principal gira só para Ascendente e Fortuna (`OPCOES_ROTACAO_CASA1`), e a Liberação Zodiacal fica SEMPRE com a Casa 1 na Fortuna, seja qual for o lote que está sendo liberado. **Nunca recolocar rotação pelo Espírito, Eros ou Necessidade.** Eros e Necessidade de Valens continuam desenhados na mandala principal (selos), só não giram a Casa 1.

## "NA MANDALA" = EM TODAS AS MANDALAS, SEMPRE (07/12/2026) — ordem dele, vale acima de qualquer outra, para TODA coisa que se põe na mandala
**Quando o astrólogo manda pôr, tirar ou mudar algo "na mandala", é em TODAS as mandalas do software** (principal, Profecção, Liberação, Sinastria, Revolução, Relatório, capa, imagens salvas): todas saem de `roda.js`, então a coisa vale para todas por padrão.
- **Nunca** decidir sozinho que "só na principal", nunca pôr trava (`if (!ferr)` ou parecido) e depois avisar "nas outras eu não coloquei". Ele já reclamou disso várias vezes (caso de 07/12/2026: botão de lotes da mandala, onde eu travei os lotes extras só na principal sem ele pedir).
- Se algo REALMENTE não puder valer numa mandala, ele mesmo diz ("esse é só na principal"). Fora isso, não tem exceção e eu não decido por ele. Dúvida técnica real = perguntar ANTES, não restringir por conta própria.

## ENTREGAR O SERVIÇO INTEIRO, NÃO PELA METADE (14/12/2026) — bronca dele
A cobrança (`assinarPlano`) foi entregue só com "assinar", sem cancelar nem trocar de plano. Ele só descobriu depois e teve que voltar, reclamar e mexer no Supabase de novo. **Antes de dizer "pronto", pensar no ciclo completo da coisa e entregar tudo junto:** assinatura = assinar, trocar de plano, cancelar, o que acontece depois; cadastro = criar, editar, apagar. Se algo depende de ele mexer no Supabase/Vercel, juntar TUDO o que ele precisa fazer numa vez só, no mesmo aviso. A função de cobrança é `supabase/functions/asaas/index.ts` (no Supabase se chama `dynamic-task`) e já traz `assinar`, `cancelar` e `aviso`.

## PROIBIDO AFIRMAR O QUE FOI DEDUZIDO (14/12/2026) — ordem dele, vale acima de qualquer outra, em TODA conversa
**Nunca afirmar como fato algo que eu deduzi.** Só afirmo o que vi no código, nos dados ou na tela. Não existe "deve ter sido", "provavelmente foi", "a causa foi" sem ter visto. Caso concreto (14/12/2026): uma cliente antiga (código 133) entrou como 164; eu disse que a busca "respondeu não" e culpei "horário futuro" sem ter visto o link, o cadastro nem a resposta do banco, e ele só podia perder tempo com isso (a cliente nem tinha horário).
- Se não vi, digo "não sei" e peço só o que falta para ver (o link, o cadastro, o dado). Não invento explicação para parecer que sei.
- Pergunta sobre "por que aconteceu" = olhar o que existe e dizer o que se vê; o que não dá para ver, dizer que não dá.

## Estrela fixa na mandala: regras dele (17/12/2026) — vale para TODA estrela, em TODA mandala (`roda.js`, bloco `estrelasMarcadas`)
- **O tamanho da mandala NUNCA muda por causa de estrela.** Nada de aumentar o canvas/largura/altura para a estrela caber.
- **Nome e grau SEMPRE na horizontal** (deitados), do lado de FORA da roda, **nunca por cima da mandala e NUNCA em pé** (nada de texto girado).
- **Uma cor só, sem contorno.** O traço vai até o grau verdadeiro da estrela (mesmo círculo em que terminam os traços dos planetas); não ao ângulo, não ao grau que a acompanha.
- **Tem que caber em TODOS os lados**: Meio do Céu, Fundo do Céu, Ascendente, Descendente e os intermediários. Se não cabe no tamanho normal, a LETRA diminui o necessário. **Conferir os quatro lados antes de entregar, sem esperar ele achar o erro num mapa.**
- Testar no Tema Céu de verdade (`temaPapiro=false`), nunca só no papiro. Nunca usar o mapa dele nem de cliente sem ele mandar, e nunca mandar imagem inventada.
