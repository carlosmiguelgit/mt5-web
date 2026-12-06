/* Ponte MT5 -> XNS.
   Avisa o lado nativo do app (PonteSaldo) do saldo da conta. O nativo guarda o
   valor e o serve no proprio aparelho, em http://127.0.0.1:7510/estado, para a
   tela Contas da XNS. Sem internet no meio: nao ha limite de servico. */
(function(){
  var CONTA = "75101773";
  var ultimoBal = null, ultimoEnvio = 0;

  function numero(v, def){ v = Number(v); return isFinite(v) ? v : def; }

  function avisar(){
    try {
      if (!window.MT5Native || !window.MT5Native.saldo) return;
      var bal = Math.round(numero(ACC.bal, 0) * 100) / 100;
      var agora = Date.now();
      if (bal === ultimoBal && (agora - ultimoEnvio) < 2000) return;
      ultimoBal = bal; ultimoEnvio = agora;
      window.MT5Native.saldo(CONTA, bal.toFixed(2));
    } catch(e) {}
  }

  if (!window.__ponte) {
    window.__ponte = 1;
    setInterval(avisar, 500);
    setTimeout(avisar, 300);
  }
})();
