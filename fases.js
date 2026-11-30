/* FASE DO PLANETA em relação ao Sol (cálculo puro, sem desenho; roda no navegador e em Node).
   Fontes (apostila do curso, módulo 6, capítulo "Fase"): Ptolomeu, Tetrabiblos 1.8 (os quatro tempos da Lua e de Saturno, Júpiter e Marte);
   Antíoco e Hefestião (matutino e vespertino, sob os raios 15°); Paulo de Alexandria (fraco até 9°).
   - Matutino = o planeta está ATRÁS do Sol no zodíaco (nasce antes dele); vespertino = está ADIANTE (nasce depois).
   - Sob os raios = a menos de 15° do Sol; combusto = a menos de 9° (mesma divisa da mancha do Sol em roda.js).
   - Os quatro tempos de Ptolomeu valem só para a Lua e para Saturno, Júpiter e Marte (Mercúrio e Vênus não entram no texto de Ptolomeu).
     Planeta: umidade = matutino e direto (do nascer até a 1ª estação); calor = matutino e retrógrado (da 1ª estação até o nascer vespertino, a oposição);
     secura = vespertino e retrógrado (até a 2ª estação); frio = vespertino e direto (até sumir na luz do Sol).
     Lua: pela distância adiante do Sol, de 90° em 90°: umidade, calor, secura, frio. */
(function () {
  const LIMITE_RAIOS = 15, LIMITE_COMBUSTO = 9;
  const EXTERNOS = ['Mars', 'Jupiter', 'Saturn'];
  /* Estação = o instante em que a velocidade do planeta ZEROU (decisão do astrólogo: só o grau exato é estacionário; nos textos antigos a
     estação é o ponto em que a retrogradação começa ou termina, não uma faixa de dias). Usa a velocidade que o motor devolve, em graus por
     dia com quatro casas: zero nesse número = zerou. Nada de limite inventado. */
  const COM_ESTACAO = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

  function velocidadeDoMotor(o) {
    const v = o ? parseFloat(o.velocidade) : NaN;
    return isNaN(v) ? undefined : v;
  }

  function faseDoPlaneta(id, lonPlaneta, lonSol, retro, vel) {
    if (id === 'Sun') return null;
    const adiante = (((lonPlaneta - lonSol) % 360) + 360) % 360; // graus adiante do Sol, de 0 a 360
    const dist = adiante > 180 ? 360 - adiante : adiante;         // distância ao Sol, de 0 a 180
    const lado = (adiante > 0 && adiante < 180) ? 'vespertino' : 'matutino';
    let qualidade = null;
    if (id === 'Moon') {
      qualidade = ['umidade', 'calor', 'secura', 'frio'][Math.min(3, Math.floor(adiante / 90))];
    } else if (EXTERNOS.indexOf(id) >= 0) {
      qualidade = lado === 'matutino' ? (retro ? 'calor' : 'umidade') : (retro ? 'secura' : 'frio');
    }
    /* 1ª estação = o planeta para de andar para frente e vai retrogradar; 2ª = para de retrogradar e volta ao movimento direto.
       Nos de fora a 1ª fica do lado matutino e a 2ª do vespertino; em Vênus e Mercúrio é ao contrário (vespertino primeiro, matutino depois). */
    let estacao = null;
    if (typeof vel === 'number' && COM_ESTACAO.indexOf(id) >= 0 && vel === 0) {
      const externo = EXTERNOS.indexOf(id) >= 0;
      estacao = ((lado === 'matutino') === externo) ? 1 : 2;
    }
    /* Fase própria (Antíoco e Hefestião): os diurnos (Júpiter, Saturno) na fase matutina, os noturnos (Lua, Vênus, Marte) na vespertina;
       Mercúrio, que é comum, nas duas. Só vale com 15° ou mais do Sol (Antíoco: abaixo disso o planeta não conta como matutino nem vespertino). */
    const lonjeDoSol = dist >= LIMITE_RAIOS;
    const propria = lonjeDoSol && (id === 'Mercury' || (['Jupiter', 'Saturn'].indexOf(id) >= 0 && lado === 'matutino') || (['Moon', 'Venus', 'Mars'].indexOf(id) >= 0 && lado === 'vespertino'));
    return {
      lado, dist, qualidade, estacao, propria,
      combusto: dist < LIMITE_COMBUSTO,
      sobRaios: dist < LIMITE_RAIOS
    };
  }
  /* Marcas da mandala, ao lado do grau e do ℞: M (matutino) ou V (vespertino) e, quando o planeta está parado, "est". */
  function faseLetras(f) {
    if (!f) return '';
    return (f.lado === 'matutino' ? 'M' : 'V') + (f.estacao ? ' est' : '');
  }
  /* Linhas para a tabela técnica: lado, quarto de Ptolomeu (se houver) e sob os raios/combusto (se for o caso). */
  function fasesLinhas(f) {
    if (!f) return [];
    const l = [f.lado];
    if (f.estacao) l.push(f.estacao + 'ª estação');
    if (f.qualidade) l.push(f.qualidade);
    if (f.combusto) l.push('combusto'); else if (f.sobRaios) l.push('sob os raios');
    if (f.propria) l.push('própria');
    return l;
  }
  const api = { faseDoPlaneta, faseLetras, fasesLinhas, velocidadeDoMotor };
  if (typeof window !== 'undefined') Object.assign(window, api);
  if (typeof module !== 'undefined') module.exports = api;
})();
