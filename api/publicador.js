/* Ponte MT5 -> XNS.
   Avisa o lado nativo do app (PonteSaldo) do saldo da conta E das operacoes
   abertas/fechadas. O nativo serve http://127.0.0.1:7510/estado, para a tela
   Contas da XNS. Sem internet no meio: nao ha limite de servico.

   As ordens viajam dentro do campo "conta" (o nativo monta o JSON como
   {"conta":"<o que chega>","bal":..,"t":..}); o texto abaixo fecha a aspa e
   abre os campos pos/hist, entao o JSON sai valido para a XNS ler. */
(function(){
  var CONTA = "751017730";
  var VERSAO = 38;
  var ultimoBal = null, ultimoPac = "", ultimoEnvio = 0;

  function num(v, def){ v = Number(v); return isFinite(v) ? v : (def === undefined ? 0 : def); }
  function r2(v){ return Math.round(num(v) * 100) / 100; }

  function pacote(){
    var pos = [], hist = [], i, p, h;
    try {
      var P = (window.ACC && ACC.pos) || [];
      for (i = 0; i < P.length && i < 20; i++) {
        p = P[i];
        var pl = 0;
        try { pl = (typeof dispPL === "function") ? dispPL(p) : posPL(p); } catch(e) { pl = 0; }
        var cur = 0;
        try { cur = (typeof curShow === "function") ? curShow(p) : curOf(p); } catch(e) { cur = p.entry; }
        pos.push({ s: String(p.sym||""), d: num(p.dir) > 0 ? 1 : -1, v: r2(p.vol), e: r2(p.entry), c: r2(cur), p: r2(pl), t: p.time ? new Date(p.time).getTime() : 0 });
      }
      /* O painel do EWUS lista as fechadas do DIA: manda todas as de hoje. */
      var H = (window.ACC && ACC.hist) || [];
      var hj = new Date(), dd0 = hj.getFullYear() + "-" + hj.getMonth() + "-" + hj.getDate();
      for (i = 0; i < H.length && hist.length < 6000; i++) {
        h = H[i];
        var th = h.time ? new Date(h.time) : new Date();
        if ((th.getFullYear() + "-" + th.getMonth() + "-" + th.getDate()) !== dd0) break;
        hist.push({ s: String(h.sym||""), d: num(h.dir) > 0 ? 1 : -1, v: r2(h.vol), e: r2(h.entry), c: r2(h.close), p: r2(h.pl), t: th.getTime() });
      }
    } catch(e) {}
    /* Stop do dia: o painel da XNS/EWUS zera o Today igual ao app. stp = dia
       zerado ("A-M-D"); prg = a antiga divisa do dia, guardada uns minutos --
       enquanto vale, o que ela filtra no MT5 e o que o app mostra. */
    var stp = "", prg = null;
    try {
      stp = (typeof STP === "string") ? STP : "";
      if (stp && typeof diaK === "function") {
        var AG = new Date();
        if (diaK(AG) !== stp) stp = "";              /* Stop de outro dia: nao vale */
      }
      if (stp && window.PRG && num(window.PRG.end) > Date.now()) prg = { cut: num(window.PRG.cut), end: num(window.PRG.end) };
    } catch(e) { stp = ""; prg = null; }
    /* Token do Stop pedido pelo EWUS: so aparece depois de o reset ser
       aplicado aqui, entao serve de confirmacao para o app central. */
    var rst = "";
    try { rst = (typeof window.RST === "string") ? window.RST : ""; } catch(e) { rst = ""; }
    /* sem as chaves: o texto entra direto no JSON do nativo */
    return '"pos":' + JSON.stringify(pos) + ',"hist":' + JSON.stringify(hist)
         + ',"stp":' + JSON.stringify(stp) + ',"prg":' + (prg ? JSON.stringify(prg) : "null")
         + ',"rst":' + JSON.stringify(rst);
  }

  function avisar(){
    try {
      if (!window.MT5Native || !window.MT5Native.saldo) return;
      var bal = r2(ACC.bal);
      var pac = pacote(), agora = Date.now();
      if (pac === ultimoPac && bal === ultimoBal && (agora - ultimoEnvio) < 3000) return;
      ultimoPac = pac; ultimoBal = bal; ultimoEnvio = agora;
      var conta = CONTA + '","' + pac.slice(1) + ',"z":"';
      window.MT5Native.saldo(conta, bal.toFixed(2));
    } catch(e) {}
  }

  /* O Stop do EWUS chama isto na hora: a confirmacao do reset nao espera o
     proximo tique do publicador. */
  window.__ponteAvisar = avisar;

  if (!window.__ponte) {
    window.__ponte = 1;
    setInterval(avisar, 200);
    setTimeout(avisar, 300);
  }
})();
