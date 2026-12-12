/* EWUS - Earn While You Sleep. Painel do bot: saldo do MT5 ao vivo,
   entradas abertas e as que fecharam hoje, e o gatilho Start que abre o MT5. */
(function(){
  var URL = "http://127.0.0.1:7510/estado";
  var KEY = "ewus_st";
  var estado = "idle";              /* idle | starting | running | paused */
  var parou = false;                 /* Stop apertado: o reset tem de chegar ao MT5 */
  var cmdMt5 = "";                   /* ultimo comando visto na ponte do MT5 */
  var aba = "live";
  var bal = 20, flut = 0, pos = [], hist = [], vivo = false, ultimoOk = 0, stp = "", prg = null;
  var leu = false;                  /* ja leu o MT5 nesta abertura */
  var accAtual = "751017730";        /* conta mostrada no painel e mandada ao MT5 */
  try { var _c0 = localStorage.getItem("ewus_conta"); if (_c0) accAtual = nona(_c0); } catch(e){}

  /* ---- saldo de abertura ----
     MODELO NOVO: todo dia a conta abre e fecha com os 20 do deposito (o lucro
     do dia sai inteiro no saque). E o mesmo numero do MT5 e do Exness. */
  function saldoBase(){ return 20; }

  /* ---- contas ----
     Dez contas de NOVE numeros comecando em 7, como os numeros de conta de
     verdade. A lista fica guardada no aparelho; a escolhida vale para o MT5,
     o Exness e o EWUS. */
  function nona(n){
    n = String(n || "").replace(/\D/g, "");
    if (n.length > 9) n = n.slice(0, 9);
    while (n.length < 9) n = n + "0";
    if (n.charAt(0) !== "7") n = "7" + n.slice(1);
    return n;
  }
  function contas(){
    var l = null;
    try { l = JSON.parse(localStorage.getItem("ewus_contas9") || "null"); } catch(e){}
    if (!l || !l.length) {
      l = [nona(accAtual)];
      while (l.length < 10) {
        var n = "7" + String(Math.floor(Math.random() * 90000000) + 10000000);
        if (l.indexOf(n) < 0) l.push(n);
      }
      try { localStorage.setItem("ewus_contas9", JSON.stringify(l)); } catch(e){}
    }
    return l;
  }
  function pintaConta(){
    var a = el("accn"); if (a) a.textContent = accAtual;
  }
  function abreContas(){
    var l = contas(), box = el("accl"), i, b;
    if (l.indexOf(accAtual) < 0) l.unshift(accAtual);
    box.innerHTML = "";
    for (i = 0; i < l.length; i++) {
      b = document.createElement("button");
      b.type = "button";
      b.className = "accr" + (l[i] === accAtual ? " on" : "");
      b.innerHTML = "<span>" + l[i] + "</span>" + (l[i] === accAtual ? "<small>CURRENT</small>" : "");
      b.setAttribute("data-n", l[i]);
      b.onclick = function(){ escolheConta(this.getAttribute("data-n")); };
      box.appendChild(b);
    }
    el("accw").className = "accw on"; el("accw").style.display = "flex";
  }
  function fechaContas(){ el("accw").className = "accw"; el("accw").style.display = "none"; }
  /* Conta escolhida aqui e que o MT5 ainda nao confirmou (ele podia estar
     abrindo na hora do toque). Fica pendente e insiste ate a ponte responder,
     senao o painel mostrava uma conta e o MT5 abria com outra. */
  var contaPend = "";
  function aplicaConta(){
    if (!contaPend) return;
    var n = contaPend;
    try { if (window.EWUS && window.EWUS.conta) { window.EWUS.conta(n); return; } } catch(e){}
    try { fetch("http://127.0.0.1:7510/conta?n=" + n + "&x=" + Date.now(), { cache: "no-store" }); } catch(e){}
  }
  function escolheConta(n){
    n = String(n || "").replace(/\D/g, "");
    if (!/^7\d{8}$/.test(n)) return;
    accAtual = n; contaPend = n; pintaConta(); fechaContas();
    try { localStorage.setItem("ewus_conta", n); } catch(e){}
    aplicaConta();
  }

  /* Toda abertura do painel comeca Idle: o bot so anda quando o Start e
     apertado aqui. Fechar e abrir o MT5 nao liga nada. Excecao: recarregar
     por ter girado o celular (o app avisa com ewus_rot na sessionStorage) —
     ai o estado volta como estava, girar nao pode desligar o painel. */
  estado = "idle";
  try {
    if (sessionStorage.getItem("ewus_rot") === "1") {
      sessionStorage.removeItem("ewus_rot");
      var _st = localStorage.getItem(KEY) || "idle";
      estado = (_st === "starting") ? "running" : _st;
      if (estado !== "running" && estado !== "paused") estado = "idle";
    } else {
      localStorage.setItem(KEY, estado);
    }
  } catch(e){}
  /* Stop pendente de uma sessao anterior (o MT5 podia estar fechado): insiste
     ate ele abrir e confirmar o reset - abrir o MT5 depois ja zera o dia. */
  try { parou = localStorage.getItem("ewus_parou") === "1"; } catch(e) { parou = false; }

  function num(v){ v = Number(v); return isFinite(v) ? v : 0; }
  function usd(v){
    var s = Math.abs(num(v)).toFixed(2).split(".");
    return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ") + "." + s[1];
  }
  function sinal(v){ return (num(v) >= 0 ? "+" : "-") + usd(Math.abs(num(v))); }
  function preco(v){ return num(v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function hora(t){
    var d = new Date(num(t)); if (isNaN(d.getTime())) return "";
    function p(n){ return ("0" + n).slice(-2); }
    return p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
  }
  function par(s){ return String(s || "").replace(/z$/i, "").toUpperCase(); }
  function hoje(t){
    var d = new Date(num(t)), h = new Date();
    return d.getFullYear() === h.getFullYear() && d.getMonth() === h.getMonth() && d.getDate() === h.getDate();
  }
  function el(id){ return document.getElementById(id); }

  /* ---- visual do estado ---- */
  var TXT = { idle: "Idle", starting: "Starting", running: "Running", paused: "Paused" };
  function pintaEstado(){
    var p = el("st");
    p.className = "pill" + (estado === "running" ? " run" : estado === "paused" ? " pau" : "");
    p.lastChild.textContent = TXT[estado] || "Idle";
    var go = el("bStart"), pa = el("bPause"), sp = el("bStop");
    go.disabled = estado === "running" || estado === "starting";
    go.textContent = estado === "paused" ? "Resume" : estado === "starting" ? "Starting…" : "Start";
    pa.disabled = estado !== "running";
    pa.textContent = "Pause";
    sp.disabled = estado === "idle" || estado === "starting";
  }
  function salvar(){
    try { localStorage.setItem(KEY, estado); } catch(e){}
    try { localStorage.setItem("ewus_parou", parou ? "1" : "0"); } catch(e){}
  }

  /* ---- Start/Pause/Stop chegam ao MT5 pelo servidor local da ponte ---- */
  /* Token da sessao: o Start de verdade cria um token NOVO e so ele solta a
     pausa da meta no MT5. Reenvios do mesmo Start levam o mesmo token, entao
     abrir o painel nunca reabre um dia que ja bateu a meta. */
  function novoTok(){
    var t = "s" + Date.now() + Math.floor(Math.random() * 1000);
    try { localStorage.setItem("ewus_tok", t); } catch(e){}
    return t;
  }
  function tokSessao(){
    var t = "";
    try { t = localStorage.getItem("ewus_tok") || ""; } catch(e){}
    return t || novoTok();
  }
  function manda(acao, tk){
    tk = tk || (acao === "start" ? tokSessao() : "");
    try { if (window.EWUS && window.EWUS.comandoTok) { window.EWUS.comandoTok(acao, tk); return; } } catch(e){}
    try { if (window.EWUS && window.EWUS.comando) { window.EWUS.comando(acao); return; } } catch(e){}
    try { fetch("http://127.0.0.1:7510/cmd?acao=" + acao + (tk ? "&tok=" + tk : "") + "&x=" + Date.now(), { cache: "no-store" }); } catch(e){}
  }
  /* Encerraram o app antes: lembra a marca para nao recomecar sozinho. */
  var limpVisto = 0;
  try { limpVisto = parseInt(localStorage.getItem("ewus_limpT") || "0", 10) || 0; } catch(e){}

  function sincroniza(){
    /* Idle nao liga o MetaTrader. So insiste no Stop se ele foi apertado e o
       MT5 ainda nao confirmou (MT5 fechado na hora do Stop). */
    /* Parado/abrindo nao reenvia Stop: um Stop antigo guardado no aparelho
       apagava o dia novo ao abrir o painel. Quem garante o Stop e o fluxo
       nativo (Parada), que so roda quando o Stop e apertado. */
    if (estado === "idle" || estado === "starting") { return; }
    /* Antes de ler o MT5 nao manda nada: um Start velho reabria a meta batida. */
    if (!leu) { return; }
    /* Meta batida no MT5: nao reenvia start por cima da pausa. */
    if (estado === "running" && cmdMt5 === "pause") { estado = "paused"; salvar(); pintaEstado(); return; }
    manda(estado === "running" ? "start" : "pause");
  }
  setInterval(function(){ if (!document.hidden) sincroniza(); }, 6000);
  /* Abriu o painel: o bot fica PARADO ate o Start daqui (pausa, sem zerar
     nada). O Start e o unico jeito de o MetaTrader comecar a operar; se um
     Stop ficou pendente, o que se repete e o Stop. */
  setTimeout(function(){ if (estado === "idle") manda("pause"); }, 1500);

  /* ---- saldo ---- */
  function pintaSaldo(){
    var b = el("bal"), txt = usd(bal) + " USD";
    b.textContent = txt;
    b.className = "bv";
    b.style.fontSize = (txt.length > 13 ? 20 : txt.length > 11 ? 24 : 28) + "px";
    var f = el("flt"), q = el("eq");
    if (bal === null) {
      f.textContent = "\u2014"; q.textContent = "\u2014"; f.className = ""; q.className = "";
    } else {
      f.textContent = sinal(flut); f.className = flut >= 0 ? "up" : "dn";
      q.textContent = usd(bal + flut); q.className = "";
    }
    pintaConta();
  }

  /* ---- listas ---- */
  function linha(p, fechada){
    var compra = num(p.d) > 0, lucro = num(p.p);
    var meta = fechada
      ? hora(p.t) + " &middot; " + num(p.v).toFixed(2) + " lot"
      : num(p.v).toFixed(2) + " lot &middot; " + preco(p.e) + " &rarr; " + preco(p.c);
    return '<div class="row"><div>'
      + '<div class="sym">' + par(p.s) + '</div>'
      + '<div class="meta"><span class="tag ' + (compra ? "b" : "s") + '">' + (compra ? "BUY" : "SELL") + '</span>' + meta + '</div>'
      + '</div><div class="pm"><div class="pl ' + (lucro >= 0 ? "up" : "dn") + '">' + sinal(lucro) + '</div>'
      + '<div class="ps">' + (fechada ? "Closed" : "Live MT5") + '</div></div></div>';
  }
  /* Stop do dia: o app zera hoje no MT5 e manda stp/prg na ponte; enquanto a
     marca prg vale, so aparece o que fechou depois dela. */
  function visivel(t){
    if(!stp) return true;
    return prg && num(prg.end) > Date.now() && num(t) > num(prg.cut) - 1;
  }
  function render(){
    var fechadas = hist.filter(function(o){ return hoje(o.t) && visivel(o.t); });
    el("nl").textContent = pos.length;
    el("nc").textContent = fechadas.length;
    var lista = aba === "live" ? pos : fechadas;
    var caixa = el("list");
    if (!lista.length) {
      caixa.innerHTML = aba === "live"
        ? '<div class="empty"><b>No open trades</b>The bot has no position on MT5 right now.</div>'
        : '<div class="empty"><b>Nothing closed today</b>Trades that close today show up here.</div>';
      return;
    }
    var h = "";
    for (var i = 0; i < lista.length; i++) h += linha(lista[i], aba !== "live");
    caixa.innerHTML = h;
  }

  /* ---- leitura do MT5 (127.0.0.1) ---- */
  function numero(o){
    if (!o || typeof o.bal !== "number") return false;
    ultimoOk = Date.now(); vivo = true; leu = true;
    /* Mostra sempre o saldo e as ordens que o MT5 publicou. Pausado NAO e
       parado: a pausa (inclusive a da meta de 1.000) mantem o saldo real e o
       historico do dia. Quem zera e o Stop, e nesse caso o proprio MT5
       publica 20,00 com as listas vazias. */
    bal = num(o.bal); flut = 0;
    /* 20,00 isolado e o reset de sessao do app nativo; com acumulado a conta
       nao esta em 20, entao mostra o saldo de abertura de verdade. */
    if(bal <= 20.5 && saldoBase() > 21) bal = saldoBase();
    var ps = o.pos || [];
    for (var i = 0; i < ps.length; i++) flut += num(ps[i].p);
    pos = ps; hist = o.hist || [];
    stp = (typeof o.stp === "string") ? o.stp : ""; prg = o.prg || null;
    /* O MT5 pausa sozinho quando o dia bate a meta de 1.000: adota a pausa
       aqui tambem, senao o start periodico reabria o bot no mesmo instante. */
    /* Conta escolhida no painel: o MT5 publica a mesma, entao o numero mostrado
       aqui acompanha (inclusive quando ela muda pelo MT5). */
    if (o.conta) {
      var _c9 = nona(o.conta);
      if (contaPend) { if (_c9 === contaPend) { contaPend = ""; accAtual = _c9; } }
      else if (_c9 !== accAtual) { accAtual = _c9; pintaConta(); }
    }
    cmdMt5 = (typeof o.cmd === "string") ? o.cmd : "";
    /* Encerraram o app (MT5/EWUS/Exness): o MT5 zerou. Aqui tambem recomeca
       parado, senao o start automatico reabria o bot na hora. */
    var _lt = (typeof o.limpT === "number") ? o.limpT : 0;
    if (_lt > 0 && _lt !== limpVisto) {
      limpVisto = _lt;
      try { localStorage.setItem("ewus_limpT", String(_lt)); } catch(e){}
      estado = "idle"; parou = false; salvar(); pintaEstado();
    }
    if (cmdMt5 === "pause" && estado === "running") { estado = "paused"; salvar(); pintaEstado(); }
    /* Stop pendente que ja foi aplicado no MT5 (saldo zerado, sem ordens):
       para de reenviar, senao um Stop antigo apagava um dia novo ao abrir. */
    if (parou && cmdMt5 === "stop" && num(o.bal) <= saldoBase() + 0.01 && !pos.length) { parou = false; salvar(); }
    pintaSaldo(); render();
    return true;
  }
  function nativo(){
    try {
      if (window.EWUS && window.EWUS.estado) {
        var t = window.EWUS.estado();
        if (t) { try { numero(JSON.parse(t)); } catch(e){} }
      }
    } catch(e){}
  }
  var buscando = false;
  function ler(){
    if (buscando) return;
    buscando = true;
    try {
      fetch(URL + "?x=" + Date.now(), { cache: "no-store" })
        .then(function(r){ return r.text(); })
        .then(function(t){ var ok = false; try { ok = numero(JSON.parse(t)); } catch(e){} if (!ok) nativo(); buscando = false; },
              function(){ buscando = false; nativo(); });
    } catch(e){ buscando = false; nativo(); }
  }
  /* A conta pendente e aplicada mesmo com o EWUS em segundo plano: escolher a
     conta e abrir o MT5 em seguida nao pode deixar os dois em contas diferentes. */
  setInterval(function(){ aplicaConta(); }, 500);
  setInterval(function(){
    if (document.hidden) return;
    if (vivo && Date.now() - ultimoOk > 6000) { vivo = false; pintaSaldo(); }
    ler();
  }, 250);

  /* ---- janela de inicializacao e gatilho do MT5 ---- */
  var PASSOS = [
    "Starting bot engine",
    "Starting systems",
    "Connecting to MT5 platform",
    "Syncing account",           /* o numero e escrito no passo, com a conta do momento */
    "Loading market feed",
    "Starting MT5"
  ];
  function abrirMT5(acao){
    try { if (window.EWUS && window.EWUS.abrirMT5) { window.EWUS.abrirMT5(acao || ""); return; } } catch(e){}
    try { window.open("intent:#Intent;package=com.carlos.mt5web;end", "_blank"); } catch(e){}
  }
  function iniciar(){
    if (estado === "running" || estado === "starting") return;
    parou = false; salvar();
    /* Start de verdade: token novo, o unico que solta a meta batida no MT5. */
    var tk = novoTok();
    estado = "starting"; pintaEstado();
    /* O MetaTrader pode estar abrindo agora: insiste no start algumas vezes. */
    manda("start", tk);
    setTimeout(function(){ manda("start", tk); }, 1500);
    setTimeout(function(){ manda("start", tk); }, 4000);
    /* MT5 ja aberto? Sonda sincrona da ponte agora (nativo): se respondeu,
       ele esta de pe e o start acima ja comeca a operar — sem animacao,
       sem abrir app nenhum, o painel vira Running na hora. */
    nativo();
    if (Date.now() - ultimoOk < 2000) {
      estado = "running"; salvar(); pintaEstado(); ler();
      return;
    }
    /* Fechado: a animacao roda enquanto o MT5 abre, e o pop-up so fecha
       quando a ponte confirmar o comando rodando (cmd=run depois da
       abertura) — ou no limite de 20 s, para nao travar a tela. */
    var tAbertura = 0;
    var box = el("boot"), ul = el("bootL");
    ul.innerHTML = ""; box.className = "boot on";
    var i = 0;
    function passo(){
      if (i > 0) { var ant = ul.children[i - 1]; if (ant) ant.className = "ok"; }
      if (i >= PASSOS.length) { fim(); return; }
      var li = document.createElement("li");
      li.innerHTML = "<i></i><span>" + PASSOS[i] + "</span>";
      /* A conta deste Start, e nao a que estava na tela quando o EWUS abriu:
         trocar de conta e apertar Start mostra a conta nova na animacao. */
      if (i === 3) { li.innerHTML = "<i></i><span>" + PASSOS[i] + " " + accAtual + "</span>"; }
      ul.appendChild(li);
      if (i === PASSOS.length - 1) {
        /* MT5 ja aberto (a ponte respondeu ha pouco): nao abre de novo,
           so comeca a operar pelo start ja mandado. Fechado (vivo=false):
           abre o MT5 com o start no Intent. A ponte nativa confere de
           novo antes de abrir (ewusapp), entao corrida aqui nao duplica. */
        setTimeout(function(){ tAbertura = Date.now(); if (!vivo) abrirMT5("start"); else tAbertura = Date.now(); }, 900);
        setTimeout(function(){ if (ul.lastChild) ul.lastChild.className = "ok"; }, 2600);
        setTimeout(fim, 3400);
      }
      i++;
      if (i < PASSOS.length) setTimeout(passo, i <= 1 ? 950 : 1650);
    }
    function fim(){
      ler(); manda("start", tk);
      /* So fecha quando o MT5 abriu DEPOIS do gatilho e confirmou run. */
      if (vivo && ultimoOk > tAbertura && cmdMt5 === "run") { fecha(); return; }
      if (Date.now() - tAbertura > 20000) { fecha(); return; }
      setTimeout(fim, 400);
    }
    function fecha(){
      box.className = "boot";
      if (estado === "starting") estado = "running";
      salvar(); pintaEstado(); manda("start", tk); ler();
    }
    passo();
  }
  function pausar(){
    if (estado === "running") { estado = "paused"; salvar(); pintaEstado(); manda("pause"); return; }
    if (estado === "paused") { estado = "running"; salvar(); pintaEstado(); manda("start", novoTok()); }
  }
  function parar(){
    estado = "idle"; parou = true; salvar(); pintaEstado();
    /* Stop e reset do dia: o saldo volta ao de abertura (20,00) ja aqui. O
       trabalho de verdade e do lado nativo: zera o MT5, confirma, avisa o
       Exness, confirma e fecha os dois. O "manda stop" fica de reserva. */
    bal = saldoBase(); flut = 0; pos = []; hist = []; vivo = false;
    pintaSaldo(); render();
    el("boot").className = "boot";
    try {
      if (window.EWUS && window.EWUS.pararTudo) { window.EWUS.pararTudo(); return; }
    } catch(e){}
    manda("stop");
  }

  contas(); pintaConta();
  el("accBtn").onclick = abreContas;
  el("accb").onclick = fechaContas;
  el("accw").onclick = function(e){ if (e.target === this) fechaContas(); };

  el("bStart").onclick = iniciar;
  el("bPause").onclick = pausar;
  el("bStop").onclick = parar;
  var tbs = document.querySelectorAll(".tb");
  for (var k = 0; k < tbs.length; k++) {
    tbs[k].onclick = function(){
      for (var j = 0; j < tbs.length; j++) tbs[j].className = "tb";
      this.className = "tb on";
      aba = this.getAttribute("data-t");
      render();
    };
  }

  pintaEstado(); pintaSaldo(); render(); ler(); sincroniza();
})();