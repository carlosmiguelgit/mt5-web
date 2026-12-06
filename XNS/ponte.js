/* Ponte MT5 -> XNS.
   Le o saldo publicado pelo app MT5 no canal ntfy: WebSocket para receber na hora
   e uma consulta curta de tempos em tempos como rede de seguranca.
   Se o MT5 ficar 15 s sem publicar (app fechado), o saldo congela no ultimo valor
   e volta sozinho quando o MT5 abrir de novo. */
(function(){
  var TOPIC = "mt5xns-27fc0b075eca4ae8a62e";
  var TOKEN = "4dad54f78a3042c9";
  var HTTP  = "https://ntfy.sh/" + TOPIC;
  var WSURL = "wss://ntfy.sh/" + TOPIC + "/ws";
  var SEM_MT5 = 15000;

  var ultimoSinal = 0, ws = null, vivo = false;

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

  function aplicar(txt){
    var o;
    try { o = JSON.parse(txt); } catch(e) { return; }
    if (!o || o.k !== TOKEN || typeof o.bal !== "number") return;
    ultimoSinal = Date.now();
    pintar(o.bal, o.conta, true);
  }

  /* Ao abrir, a primeira consulta ja traz o saldo atual; a partir dai quem
     manda e o WebSocket. */

  function vigiar(){
    if (vivo && (Date.now() - ultimoSinal) > SEM_MT5) pintar(null, null, false);
  }

  function consultar(desde){
    try {
      fetch(HTTP + "/json?poll=1&since=" + (desde || "25s") + "&x=" + Date.now(), {cache:"no-store"})
        .then(function(r){ return r.text(); })
        .then(function(t){
          if (!t) return;
          var linhas = t.split("\n");
          for (var i = 0; i < linhas.length; i++) {
            if (!linhas[i]) continue;
            try { var m = JSON.parse(linhas[i]); if (m.event === "message") aplicar(m.message); } catch(e) {}
          }
        }, function(){});
    } catch(e) {}
  }

  function conectar(){
    var w;
    try { w = new WebSocket(WSURL); } catch(e) { setTimeout(conectar, 2000); return; }
    ws = w;
    w.onmessage = function(ev){
      try {
        var m = JSON.parse(ev.data);
        if (m.event === "message") aplicar(m.message);
      } catch(e) {}
    };
    w.onerror = function(){ try { w.close(); } catch(e) {} };
    w.onclose = function(){
      if (ws === w) ws = null;
      setTimeout(function(){ consultar(); conectar(); }, 1500);
    };
  }

  /* A XNS tambem pode ficar minimizada: ao voltar, busca o que passou. */
  function acordar(){
    if (document.hidden) return;
    consultar("2m");
    if (!ws || ws.readyState !== 1) conectar();
  }

  setInterval(vigiar, 1000);
  setInterval(function(){ if (!ws || ws.readyState !== 1) consultar(); }, 3000);
  document.addEventListener("visibilitychange", acordar);
  window.addEventListener("pageshow", acordar);

  semente();
  consultar();
  conectar();
})();
