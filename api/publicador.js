/* Ponte MT5 -> XNS.
   Publica o saldo da conta num canal ntfy (publico, sem cadastro) enquanto o app
   esta aberto. A tela Contas da XNS le esse mesmo canal em tempo real.
   Formato da mensagem: {"k":"<segredo>","conta":"...","bal":0.00,"dep":0.00,"t":<ms>} */
(function(){
  var TOPIC = "mt5xns-27fc0b075eca4ae8a62e";
  var TOKEN = "4dad54f78a3042c9";
  var URL   = "https://ntfy.sh/" + TOPIC;
  var CHAVE = "mt5bridge1";
  var CONTA = "75101773";
  var SRV   = "Exness-MT5Real12";

  var ultimoBal = null, ultimoEnvio = 0, enviando = false;

  function numero(v, def){ v = Number(v); return isFinite(v) ? v : def; }

  function publicar(forcar){
    if (enviando) return;
    var bal, dep;
    try {
      bal = Math.round(numero(ACC.bal, 0) * 100) / 100;
      dep = Math.round(numero(ACC.dep, 0) * 100) / 100;
    } catch(e) { return; }

    var agora = Date.now();
    /* com o saldo parado, manda uma batida de vida a cada 4 s */
    if (!forcar && bal === ultimoBal && (agora - ultimoEnvio) < 4000) return;

    var txt = JSON.stringify({k:TOKEN, conta:CONTA, bal:bal, dep:dep, servidor:SRV, t:agora});
    ultimoBal = bal; ultimoEnvio = agora; enviando = true;

    /* a trava nao pode ficar presa se a resposta nunca chegar */
    var soltar = setTimeout(function(){ enviando = false; }, 5000);
    try { localStorage.setItem(CHAVE, txt); } catch(e) {}
    try {
      fetch(URL, {method:"POST", headers:{"Content-Type":"text/plain;charset=UTF-8"},
                  body:txt, cache:"no-store", keepalive:true})
        .then(function(){ clearTimeout(soltar); enviando = false; },
              function(){ clearTimeout(soltar); enviando = false; });
    } catch(e) { clearTimeout(soltar); enviando = false; }
  }

  if (!window.__ponte) {
    window.__ponte = 1;
    setInterval(publicar, 2000);
    document.addEventListener("visibilitychange", function(){ if(!document.hidden) publicar(true); });
    window.addEventListener("pagehide", function(){ publicar(true); });
    setTimeout(function(){ publicar(true); }, 500);
  }
})();
