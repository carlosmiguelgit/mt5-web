/* Ponte MT5 -> XNS, no mesmo aparelho.
   O app MT5 serve o estado em http://127.0.0.1:7510/estado enquanto esta aberto
   (inclusive minimizado): saldo, operacoes abertas e historico de fechadas.
   A ponte nativa da XNS (XNSNative.estado) le esse endereco sem passar pela rede
   externa; se o MT5 fechar, a tela congela no ultimo estado e volta sozinha. */
(function(){
  /* CHECK DE SESSAO (obrigatorio): se o app foi fechado e aberto de novo, a
     Performance comeca limpa - nada de saque da sessao passada aparecendo no
     Today. A marca vive na sessao do webview: recarregar a pagina dentro da
     mesma sessao nao apaga nada; fechar o app apaga. */
  var SESS_INI = Date.now();
  try{
    if(!sessionStorage.getItem("xns_sess")){
      sessionStorage.setItem("xns_sess","1");
      localStorage.removeItem("xns_tx");
      localStorage.removeItem("xns_stp_em");
      localStorage.removeItem("xns_saqfila");
    }
  }catch(e){}
  var URL = "http://127.0.0.1:7510/estado";
  var SEM_MT5 = 6000;

  /* Saldo de abertura da conta: os 20 do deposito + as sobras dos dias (cada
     dia fechou entre 1.023 e 1.074 e saiu 1.000 no saque). E a mesma conta do
     app do MetaTrader e do Performance: os tres mostram o mesmo numero. */
  /* MODELO NOVO: a conta abre e fecha todo dia com 20 (o lucro do dia sai
     inteiro no saque). Nao ha mais acumulado de um dia para o outro. */
  /* MODELO NOVO (v4): o acumulado antigo nao existe mais. Zera as transacoes
     velhas (dois saques de 17.379, restos de teste) para o Today abrir limpo:
     equity 20, Total cash out 0,00 e nenhuma linha - que e a verdade de um dia
     que ainda nao operou. */
  try{
    if(localStorage.getItem("xns_modelo")!=="4"){
      localStorage.setItem("xns_modelo","4");
      localStorage.removeItem("xns_tx");
      localStorage.removeItem("xns_stp_em");
      localStorage.removeItem("xns_saqfila");
    }
  }catch(e){}

  function calcBase(){ return 20; }
  var BASE = calcBase();
  window.XNS_BASE = BASE;

  var vivo = false, ultimoOk = 0, chPos = "", chHist = "";

  function num(v){ v = Number(v); return isFinite(v) ? v : 0; }
  function preco(v){ return num(v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function dois(v){ return num(v).toFixed(2); }
  function sinal(v){ return (num(v) >= 0 ? "+" : "-") + preco(Math.abs(num(v))) + " USD"; }
  function dataHora(t){
    if(!t) return "";
    var d = new Date(num(t));
    if(isNaN(d.getTime())) return "";
    function p(n){ return ("0" + n).slice(-2); }
    return d.getFullYear() + "." + p(d.getMonth()+1) + "." + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
  }
  function ativo(s){ s = String(s || "").toUpperCase(); return s.indexOf("ETH") === 0 ? "exassets/ic/coin-eth.png?v=3" : "exassets/ic/coin-btc.png?v=3"; }
  function par(s){ return String(s || "").replace(/z$/i, "").toUpperCase(); }

  /* uma linha da lista, igual ao app: icone + nome + preco, valor a direita */
  function linha(o, hist){
    var up = num(o.p) >= 0, compra = num(o.d) > 0;
    var nome = "<b>" + par(o.s) + "</b>";
    var titulo = hist
      ? nome + " (" + (compra ? "BUY" : "SELL") + ")"
      : nome + ' <span class="' + (compra ? "db" : "ds") + '">&middot; ' + (compra ? "BUY" : "SELL") + '</span> ' + dois(o.v) + " lot";
    var sub = hist ? dataHora(o.t) : preco(o.e) + ' <span class="ar">&rarr;</span> ' + preco(o.c);
    var estado = hist ? '<div class="ordst">Closed</div>' : '<div class="ordst">Live MT5</div>';
    return '<div class="ord">'
      + '<span class="ordic"><img class="flag" src="exassets/ic/flag-us-round.png?v=1" alt=""><img class="coin" src="' + ativo(o.s) + '" alt=""></span>'
      + '<div class="ordm"><div class="ordl1">' + titulo + '</div><div class="ordl2">' + sub + '</div></div>'
      + '<div><div class="ordpl ' + (up ? "up" : "dn") + '">' + sinal(o.p) + '</div>' + estado + '</div>'
      + '</div>';
  }

  /* ---- lancamentos locais: deposito de 20 na 1a abertura + saques feitos aqui ---- */
  var TX_KEY = "xns_tx";
  var histAtual = [];

  function txLer(){
    try { var a = JSON.parse(localStorage.getItem(TX_KEY) || "[]"); return a && a.length ? a : []; } catch(e){ return []; }
  }
  function txGravar(a){ try { localStorage.setItem(TX_KEY, JSON.stringify(a)); } catch(e){} }
  function moeda(v){
    var s = Math.abs(num(v)).toFixed(2).split(".");
    return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ") + "." + s[1] + " USD";
  }
  function linhaTx(o){
    var dep = o.tipo === "dep";
    return '<div class="ord">'
      + '<span class="ordic fx ' + (dep ? "dep" : "saq") + '">'
      + (dep
          ? '<svg viewBox="0 0 24 24" fill="none"><path d="M12 5v13M6.5 12.5L12 18l5.5-5.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>'
          : '<svg viewBox="0 0 24 24" fill="none"><path d="M12 19V6M6.5 11.5L12 6l5.5 5.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>')
      + '</span>'
      + '<div class="ordm"><div class="ordl1"><b>' + (dep ? "Deposit" : "Withdrawal") + '</b></div>'
      + '<div class="ordl2">' + dataHora(o.t) + '</div></div>'
      + '<div><div class="ordpl ' + (dep ? "up" : "dn") + '">' + (dep ? "+" : "-") + moeda(o.v) + '</div>'
      + '<div class="ordst done">' + (dep ? "Binance App" : "Completed") + '</div></div>'
      + '</div>';
  }
  function renderFechadas(){
    var el = document.getElementById("closedList");
    if(!el) return;
    var lista = histAtual.slice();
    lista.sort(function(a,b){ return num(b.t) - num(a.t); });
    var h = "";
    for(var i = 0; i < lista.length; i++) h += (lista[i].tipo ? linhaTx(lista[i]) : linha(lista[i], true));
    el.innerHTML = h;
  }
  window.xnsLinhaTx = linhaTx;
  window.xnsTx = {
    add: function(tipo, valor, extra){
      var a = txLer();
      var o = { tipo: tipo, v: num(valor), t: Date.now() };
      if(extra) for(var k in extra) if(extra.hasOwnProperty(k)) o[k] = extra[k];
      a.push(o); txGravar(a);
      renderFechadas();
      if(window.xnsPerfAtualiza) window.xnsPerfAtualiza();
      return o;
    },
    todos: txLer,
    redesenhar: renderFechadas
  };

  /* ---- saque concluido aqui -> app MT5 (desconta do saldo e entra no History) ----
     Avisa pela ponte do aparelho (nativo XNSSaque -> 127.0.0.1:7510/saque).
     Se o MT5 estiver fechado, o aviso fica na fila do proprio app e e repetido
     ate o MT5 abrir; a chave impede que o mesmo saque entre duas vezes. */
  var SAQ_FILA = "xns_saqfila";
  function saqFila(){
    try { var a = JSON.parse(localStorage.getItem(SAQ_FILA) || "[]"); return a && a.length ? a : []; } catch(e){ return []; }
  }
  function saqGravar(a){ try { localStorage.setItem(SAQ_FILA, JSON.stringify(a)); } catch(e){} }
  function saqEnviar(o){
    try {
      if(!(window.XNSSaque && window.XNSSaque.enviar)) return false;
      var r = String(window.XNSSaque.enviar(String(o.v), String(o.m || ""), String(o.k)) || "");
      return r.indexOf('"ok":1') >= 0;
    } catch(e){ return false; }
  }
  function saqTentar(){
    var a = saqFila();
    if(!a.length) return;
    var rest = [], i;
    for(i = 0; i < a.length; i++) if(!saqEnviar(a[i])) rest.push(a[i]);
    if(rest.length !== a.length) saqGravar(rest);
  }
  window.xnsSaqueMT5 = function(valor, metodo){
    var v = Math.round((Number(valor) || 0) * 100) / 100;
    if(!(v > 0)) return;
    var k = "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    var a = saqFila();
    a.push({ v: v, m: String(metodo || "BinancePay"), t: Date.now(), k: k });
    saqGravar(a);
    saqTentar();
  };
  /* Saque aprovado neste app: o saldo/equity cai no mesmo segundo, sem
     esperar o MT5. A pendencia e zerada quando o saldo publicado chegar
     ja descontado (pintar) ou na proxima abertura. */
  window.xnsSaqueFeito = function(valor){
    var v = Math.round((Number(valor) || 0) * 100) / 100;
    if(!(v > 0)) return;
    saqPend = Math.round((saqPend + v) * 100) / 100;
    try{ pintar(ultimoPuro, ultimoConta, true, ultimoFlut); }catch(e){}
    try{ if(window.xnsPerfAtualiza) window.xnsPerfAtualiza(); }catch(e){}
    try{ if(window.xnsPerfPinta) window.xnsPerfPinta(); }catch(e){}
  };
  setInterval(saqTentar, 4000);
  saqTentar();
  (function(){
    try {
      if(!localStorage.getItem("xns_1a")){
        localStorage.setItem("xns_1a", "1");
        var a = txLer(); a.push({ tipo: "dep", v: 20, t: Date.now() }); txGravar(a);
      }
    } catch(e){}
  })();

  function render(lista, el, hist){
    if(!el) return;
    var h = "";
    for(var i = 0; i < lista.length; i++) h += linha(lista[i], hist);
    el.innerHTML = h;
  }

  function ordens(pos, hist){
    var pj = JSON.stringify(pos || []), hj = JSON.stringify(hist || []);
    if(pj !== chPos){ chPos = pj; render(pos || [], document.getElementById("openList"), false); }
    if(hj !== chHist){ chHist = hj; histAtual = hist || []; renderFechadas(); }
  }
  window.xnsOrdens = ordens;   /* usado no teste fora do aparelho */

  /* 23 713.66 USD: milhar com espaco, como no app */
  function usd(v){
    var s = Math.abs(Number(v) || 0).toFixed(2).split(".");
    var i = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    return (v < 0 ? "-" : "") + i + "." + s[1] + " USD";
  }
  var ultimoBal = null, ultimoFlut = 0, ultimoStp = "", ultimoPrg = null, ultimoLucro = 0, ultimoCmd = "";
  /* Saques feitos AQUI que o MT5 ainda nao descontou: o saldo/equity tem de
     cair no mesmo segundo do saque, sem esperar o MT5 abrir. Quando o saldo
     publicado chega ja descontado, a pendencia zera (nao desconta duas vezes). */
  var saqPend = 0, ultimoPuro = null, ultimoConta = "";

  /* Stop do dia avisado pelo EWUS: fica guardado no lado nativo do app, entao
     a tela abre zerada mesmo com o MetaTrader fechado. */
  var stopNativo = "";
  function diaK(d){ return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate(); }
  function hojeK(){ return diaK(new Date()); }
  function paradaNativa(){
    try {
      if (window.XNSNative && window.XNSNative.stopDia) {
        stopNativo = String(window.XNSNative.stopDia() || "");
      }
    } catch(e) { stopNativo = ""; }
    if (stopNativo === hojeK()) {
      var at = window.xnsStop;
      if (!at || at.dia !== stopNativo) window.xnsStop = { dia: stopNativo, cut: 0 };
    }
  }

  function pintar(bal, conta, ativo2, flut){
    if (typeof conta === "string" && conta) ultimoConta = conta;
    if (typeof flut === "number") ultimoFlut = flut;
    if (typeof bal === "number") {
      /* o que o MT5 publicou e a fonte; o saque feito aqui ainda nao chegou la */
      if (saqPend > 0) {
        if (ultimoPuro !== null && bal <= ultimoPuro - saqPend + 0.5) saqPend = 0;
        else { ultimoPuro = bal; bal = Math.max(0, bal - saqPend); }
      }
      if (saqPend === 0) ultimoPuro = bal;
    }
    /* Sem o MT5 vivo a conta esta fechada nos 20 (o lucro do dia ja saiu no
       saque): nao mostra o ultimo numero publicado antes de fechar o app. */
    if (ativo2 === false && typeof bal === "number" && bal > calcBase()) bal = calcBase();
    /* O app nativo publica 20,00 quando o MT5 fecha (reset de sessao). Com o
       acumulado das sobras esse 20 e falso: so vale quando o saldo de
       abertura tambem e ~20 (senao um saque de verdade seria mascarado). */
    if (typeof bal === "number" && bal <= 20.5 && calcBase() > 21 && saqPend === 0) bal = calcBase();
    if (typeof bal === "number") ultimoBal = bal;
    if (typeof flut === "number") ultimoFlut = flut;
    if (ultimoBal === null) {
      /* o MT5 ainda nao empurrou nada: abre com o saldo de abertura (20 + sobras) */
      var el = document.getElementById("acctBal");
      if (el) el.textContent = usd(BASE);
      var elReal = document.getElementById("balReal");
      if (elReal) elReal.textContent = usd(BASE);
      var elFloat = document.getElementById("balFloat");
      if (elFloat) { elFloat.textContent = sinal(0); elFloat.className = "up"; }
      var sd = window.xnsSaldo;
      if (!sd) window.xnsSaldo = { bal: BASE, flut: 0 };
    }
    if (ultimoBal !== null) {
      /* numero grande = saldo + flutuante (equity), igual a foto */
      var el = document.getElementById("acctBal");
      if (el) el.textContent = usd(ultimoBal);
      var real = document.getElementById("balReal");
      if (real) real.textContent = usd(ultimoBal);
      var f = document.getElementById("balFloat");
      if (f) {
        f.textContent = sinal(ultimoFlut);
        f.className = ultimoFlut >= 0 ? "up" : "dn";
      }
      /* a tela de saque usa o disponivel (saldo + flutuante) */
      window.xnsSaldo = { bal: ultimoBal, flut: ultimoFlut, stp: ultimoStp, prg: ultimoPrg,
                          lucro: ultimoLucro, cmd: ultimoCmd };
      /* avisa a Performance que o lucro do bot chegou */
      try{ if(window.xnsPerfAtualiza) window.xnsPerfAtualiza(); }catch(e){}
    }
    if (conta) {
      var no = document.getElementById("accNo");
      if (no) no.textContent = "# " + conta;
    }
    var b = document.getElementById("acctBal");
    vivo = ativo2;
    window.xnsPonte = { vivo: !!ativo2 };
    var card = document.getElementById("acctCard");
    if (card) card.classList.toggle("off", !ativo2);
  }

  function aplicar(o){
    if (!o || typeof o.bal !== "number") return false;
    ultimoOk = Date.now();
    var conta = String(o.conta || "").split('"')[0];
    /* Lucro desde o Start do bot (o Performance mostra no Net Profit / Loss)
       e o comando atual (run/stop/pause) para saber se o bot esta rodando. */
    if (typeof o.lucro === "number") ultimoLucro = num(o.lucro);
    if (typeof o.flut === "number") ultimoFlut = num(o.flut);
    if (typeof o.cmd === "string") ultimoCmd = o.cmd;
    /* Stop do dia: o app zera hoje no MT5 e a Performance tem que seguir */
    if (typeof o.stp === "string") {
      ultimoStp = o.stp;
      ultimoPrg = (o.prg && typeof o.prg === "object") ? { cut: num(o.prg.cut), end: num(o.prg.end) } : null;
      if (ultimoStp === hojeK()) {
        window.xnsStop = { dia: ultimoStp, cut: (ultimoPrg && num(ultimoPrg.end) > Date.now()) ? num(ultimoPrg.cut) : 0 };
        stopNativo = ultimoStp;
      } else {
        /* o MT5 voltou a operar: o dia nao esta mais parado */
        window.xnsStop = null;
        stopNativo = "";
        try { if (window.XNSNative && window.XNSNative.limparStop) window.XNSNative.limparStop(); } catch(e) {}
      }
    } else {
      ultimoStp = "";
      ultimoPrg = null;
    }
    var pos = o.pos || [], flut = 0;
    for (var i = 0; i < pos.length; i++) flut += num(pos[i].p);
    /* a ponte do aparelho manda o flutuante pronto quando nao ha posicoes */
    if (!pos.length && typeof o.flut === "number") flut = num(o.flut);
    pintar(o.bal, conta, (ultimoOk - Number(o.t || 0)) < SEM_MT5, flut);
    /* Sessao nova: ordem aberta ANTES de abrir o app nao aparece em Open (era
       o cache da sessao passada que ficava pendurado la e nao saia por nada).
       Ordem aberta depois de abrir entra normalmente. */
    if (o.pos || o.hist) {
      var pz = (o.pos || []).filter(function(q){ return (Number(q.t) || 0) >= SESS_INI - 2000; });
      ordens(pz, o.hist || []);
    }
    return true;
  }

  var buscando = false;
  function nativo(){
    try {
      if (window.XNSNative && window.XNSNative.estado) {
        var bruto = window.XNSNative.estado();
        if (bruto) { try { aplicar(JSON.parse(bruto)); } catch(e) {} }
      }
    } catch(e) {}
  }
  /* le direto do servidor local: vem tudo (o atalho nativo so devolve 512 bytes).
     se a leitura direta falhar, usa o atalho nativo, que ainda salva o saldo. */
  function consultar(){
    if (buscando) return;
    paradaNativa();
    buscando = true;
    try {
      fetch(URL + "?x=" + Date.now(), {cache:"no-store"})
        .then(function(r){ return r.text(); })
        .then(function(txt){
          var ok = false;
          try { ok = aplicar(JSON.parse(txt)); } catch(e) { ok = false; }
          if (!ok) nativo();
          buscando = false;
        }, function(){ buscando = false; nativo(); });
    } catch(e) { buscando = false; nativo(); }
  }

  function vigiar(){
    if (vivo && (Date.now() - ultimoOk) > SEM_MT5) pintar(null, null, false);
  }

  function acordar(){ if (!document.hidden) consultar(); }

  /* poucas leituras: elas aparecem como erro no log do MT5 e travavam o app.
     com a tela escurecida (tela de saque e PIN) nem tenta */
  function longe(){
    var s = document.getElementById("saq");
    if (s && s.classList.contains("on")) return true;
    /* Mantem a leitura frequente: nao bloqueia consultas so porque o ultimo estado chegou agora. */
    return false;
  }
  setInterval(function(){ if (document.hidden || longe()) return; consultar(); }, 250);
  setInterval(vigiar, 1000);
  document.addEventListener("visibilitychange", acordar);
  window.addEventListener("pageshow", acordar);

  /* antes de qualquer dado do MT5, o app abre com o saldo de abertura */
  if (ultimoBal === null) {
    var b0 = document.getElementById("acctBal");
    if (b0) b0.textContent = usd(BASE);
    var r0 = document.getElementById("balReal");
    if (r0) r0.textContent = usd(BASE);
    window.xnsSaldo = { bal: BASE, flut: 0 };
  }

  paradaNativa();
  consultar();
})();