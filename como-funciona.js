// Como funciona — o gatilho da linha do tempo animada da secao.
//
// A coreografia inteira e CSS (os keyframes cf-* vivem no <style> do
// index.html); aqui so entra a classe .is-live no bloco quando a secao
// aparece na tela, e sai quando ela some por completo.
//
// Adaptado de "Como Funciona/Como Funciona - ImobiAtende.dc.html". O que
// mudou em relacao ao artboard: la a cena roda em loop e, a cada volta,
// tudo some por ~4s antes de recomecar — o que na pagina apagaria o texto
// das etapas embaixo de quem esta lendo. Aqui a cena roda uma vez, para
// congelada no estado final e so recomeca quando o leitor volta a secao.
(function () {
  function ligar() {
    var alvo = document.querySelector('.cf');
    if (!alvo) return false;

    // Sem IntersectionObserver a secao ja nasce no estado final (o CSS base
    // e o fim da animacao), entao basta nao fazer nada.
    if (!('IntersectionObserver' in window)) return true;

    new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        e.target.classList.toggle('is-live', e.isIntersecting);
      });
    }, { threshold: 0.2 }).observe(alvo);

    return true;
  }

  // O runtime do design system monta o corpo da pagina depois deste script,
  // entao a primeira tentativa quase sempre falha: espera o no aparecer.
  if (!ligar()) {
    var mo = new MutationObserver(function () { if (ligar()) mo.disconnect(); });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
