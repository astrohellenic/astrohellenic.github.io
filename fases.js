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

  function faseDoPlaneta(id, lonPlaneta, lonSol, retro) {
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
    return {
      lado, dist, qualidade,
      combusto: dist < LIMITE_COMBUSTO,
      sobRaios: dist < LIMITE_RAIOS
    };
  }
  /* Palavra curta para a mandala: só o essencial (sob os raios manda; senão, o lado). */
  function faseCurta(f) {
    if (!f) return '';
    if (f.combusto) return 'combusto';
    if (f.sobRaios) return 'sob os raios';
    return f.lado;
  }
  /* Linhas para a tabela técnica: lado, quarto de Ptolomeu (se houver) e sob os raios/combusto (se for o caso). */
  function fasesLinhas(f) {
    if (!f) return [];
    const l = [f.lado];
    if (f.qualidade) l.push(f.qualidade);
    if (f.combusto) l.push('combusto'); else if (f.sobRaios) l.push('sob os raios');
    return l;
  }
  const api = { faseDoPlaneta, faseCurta, fasesLinhas };
  if (typeof window !== 'undefined') Object.assign(window, api);
  if (typeof module !== 'undefined') module.exports = api;
})();
