/* Zoom global da interface.
   A pagina inteira e escalada POR INTEIRO - fonte, icone, espacamento - para
   caber na largura E na altura da janela, nunca aumentando. Assim, com o
   tablet girado ou com dois apps lado a lado (janela curta e larga), o desenho
   encolhe junto em vez de aparecer ampliado. Em pe (janela alta) o resultado e
   o mesmo de antes: zoom 1 e largura cheia.

   Configuracao (opcional, antes do script):
     window.ZOOM_FIT={alvo:"body", largura:360, altura:760, minimo:0.5,
                      escala:1, maxLargura:620};
   - alvo:      elemento que recebe o zoom (body pega tambem as camadas fixas)
   - largura/altura: desenho de referencia (celular)
   - minimo:    piso de legibilidade
   - escala:    ajuste fino (0.9 = 10% menor que o calculado)
   - maxLargura: largura maxima do desenho (evita linha esticada)
   - semEncolher: true = nunca reduzir (zoom 1 sempre; a pagina ocupa a
     janela e rola por dentro - fontes em tamanho natural no split) */
(function () {
  var cfg = window.ZOOM_FIT || {};
  var DW = cfg.largura || 360;
  var DH = cfg.altura || 760;
  var ZMIN = cfg.minimo || 0.5;
  var WMAX = cfg.maxLargura || 620;
  var ESC = cfg.escala || 1;
  var SEL = cfg.alvo || 'body';
  var SEM_ENCOLHER = !!cfg.semEncolher;

  function fit() {
    var el = document.querySelector(SEL);
    if (!el) return;
    if (SEM_ENCOLHER) {
      /* Tamanho natural sempre: em tela dividida a janela e baixa e o zoom
         antigo encolhia a interface inteira (fonte ilegivel). A pagina ja e
         fluida (altura 100% com rolagem interna, folhas fixas inset:0),
         entao basta nao mexer em nada. */
      el.style.zoom = '';
      el.style.width = '';
      el.style.height = '';
      return;
    }
    var vv = window.visualViewport;
    var w = (vv && vv.width) || window.innerWidth || document.documentElement.clientWidth || DW;
    var h = (vv && vv.height) || window.innerHeight || document.documentElement.clientHeight || DH;
    /* Caberia no desenho de referencia (celular em pe)? Entao nao mexe:
       zoom 1 e largura cheia, exatamente como era antes. A escala so entra
       quando a janela fica curta (tablet deitado ou dois apps lado a lado). */
    var zfit = Math.min(w / DW, h / DH);
    var z;
    if (zfit >= 0.995) {
      z = 1;
    } else {
      /* piso de legibilidade e ajuste fino (escala), mas nunca passando da
         largura da janela: com zoom maior que w/DW a interface sairia
         cortada de lado */
      z = Math.min(w / DW, Math.max(zfit * ESC, ZMIN));
      if (z > 1) z = 1;
    }
    var dw = Math.min(Math.max(DW, w / z), WMAX);
    el.style.zoom = z;
    el.style.width = Math.round(dw) + 'px';
    el.style.height = Math.max(1, Math.round(h / z)) + 'px';
    /* coluna centrada quando sobra largura */
    el.style.marginLeft = 'auto';
    el.style.marginRight = 'auto';
  }

  function refit() {
    fit();
    if (window.requestAnimationFrame) requestAnimationFrame(fit);
    [40, 120, 350, 900, 1600, 2500].forEach(function (ms) { setTimeout(fit, ms); });
  }

  window.addEventListener('resize', refit);
  window.addEventListener('orientationchange', refit);
  window.addEventListener('load', refit);
  window.addEventListener('pageshow', refit);
  try {
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
  } catch (e) {}
  /* Split-screen / mover o divisor pode nao disparar resize na pagina
     (WebView pausada) - o ResizeObserver pega a mudanca quando acontece. */
  try { new ResizeObserver(function () { fit(); }).observe(document.documentElement); } catch (e) {}
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', refit);
  }
  refit();
})();
