/* Ponte MT5 -> XNS, no mesmo aparelho.
   O app MT5 serve o saldo em http://127.0.0.1:7510/estado enquanto esta aberto
   (inclusive minimizado). A ponte nativa da XNS (XNSNative.estado) le esse
   endereco sem passar pela rede externa; se o MT5 fechar, o saldo congela no
   ultimo valor e volta sozinho quando o MT5 abrir de novo. */
(function(){
  var URL = "http://127.0.0.1:7510/estado";
  var SEM_MT5 = 6000;

  var vivo = false, ultimoOk = 0;

  function pintar(bal, conta, ativo){
    if (typeof bal === "number") {
      var el = document.getElementById("acctBal");
      if (el) el.textContent = bal.toFixed(2) + " USD";
    }
    if (conta) {
      var no = document.getElementById("accNo");
      if (no) no.textContent = "# " + conta;
    }
    var b = document.getElementById("acctBal");
    if (b) b.classList.toggle("frio", !ativo);
    vivo = ativo;
    var card = document.getElementById("acctCard");
    if (card) card.classList.toggle("off", !ativo);
  }

  function aplicar(o){
    if (!o || typeof o.bal !== "number") return false;
    ultimoOk = Date.now();
    pintar(o.bal, o.conta, (ultimoOk - Number(o.t || 0)) < SEM_MT5);
    return true;
  }

  function consultar(){
    /* caminho principal: ponte nativa (rapida, sem CORS) */
    try {
      if (window.XNSNative && window.XNSNative.estado) {
        var bruto = window.XNSNative.estado();
        if (bruto) {
          try { aplicar(JSON.parse(bruto)); } catch(e) {}
        }
        return;
      }
    } catch(e) {}

    /* usado so quando a pagina roda fora do app (navegador) */
    try {
      fetch(URL + "?x=" + Date.now(), {cache:"no-store"})
        .then(function(r){ return r.json(); })
        .then(aplicar, function(){});
    } catch(e) {}
  }

  function vigiar(){
    if (vivo && (Date.now() - ultimoOk) > SEM_MT5) pintar(null, null, false);
  }

  function acordar(){
    if (!document.hidden) consultar();
  }

  setInterval(consultar, 700);
  setInterval(vigiar, 1000);
  document.addEventListener("visibilitychange", acordar);
  window.addEventListener("pageshow", acordar);

  consultar();
})();
