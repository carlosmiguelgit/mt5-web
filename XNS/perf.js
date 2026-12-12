/* Aba Performance: numeros do MT5 + depositos/saques feitos aqui.
   Equity = saldo + flutuante do MT5 (ao vivo). Depositos = entrada(s) de 20.
   Saques = o que foi simulado no saque. Net P/L = equity - depositos + saques. */
(function(){
  var PERF = document.getElementById("perf");
  if(!PERF) return;
  var app = document.getElementById("app");
  var nvs = [].slice.call(document.querySelectorAll(".bottomnav .nv"));
  var tick = null;

  var PERIODOS = [
    { id: "hoje", rot: "Today", dias: 0 },
    { id: "7",    rot: "Last 7 days",  dias: 7 },
    { id: "30",   rot: "Last 30 days", dias: 30 },
    { id: "90",   rot: "Last 90 days", dias: 90 },
    { id: "365",  rot: "Last year",    dias: 365 }
  ];
  var periodo = "hoje";

  /* Cada abertura do app e uma sessao nova: a Performance comeca sem saque
     nenhum. So entra o saque pedido aqui depois que o app abriu; fechar e
     reabrir limpa a lista (o registro do saque continua no MT5/Closed). */
  var ABRIU = Date.now();

  function num(v){ v = Number(v); return isFinite(v) ? v : 0; }
  function porId(id){
    for(var i = 0; i < PERIODOS.length; i++) if(PERIODOS[i].id === id) return PERIODOS[i];
    return PERIODOS[0];
  }
  /* 1 352.35 (espaco no milhar, ponto nos centavos) */
  function milhar(v){
    var s = Math.abs(num(v)).toFixed(2).split(".");
    return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ") + "." + s[1];
  }
  function usd(v){ return milhar(v) + " USD"; }

  /* Um saque por dia, nunca redondo: 1.000 e pouco, chegando perto de 2.000.
     O lucro do dia tambem varia. O deposito de 20 aparece so no Last year. */
  var DIA = 86400000;
  var DIAS = { "hoje": 0, "7": 7, "30": 30, "90": 90, "365": 365 };
  var DIAS_PER = 365;
  var DEP_ANO = 20;

  /* ===== numero do dia: a mesma conta do app MetaTrader =====
     O dia fecha entre 1.023 e 1.074, nunca 1.000 redondo. O saque continua
     1.000/dia, entao a sobra fica na conta. Sai so da data: o mesmo dia da
     sempre o mesmo numero nos dois apps. */
  function diaValor(ano, mes1, dia){
    var s = (ano * 10000 + mes1 * 100 + dia) >>> 0;
    s = (s + 0x9e3779b9) >>> 0; s = (s ^ (s >>> 16)) >>> 0; s = (Math.imul(s, 0x21f0aaad)) >>> 0;
    s = (s ^ (s >>> 15)) >>> 0; s = (Math.imul(s, 0x735a2d97)) >>> 0; s = (s ^ (s >>> 15)) >>> 0;
    return 1023 + (s % 52);
  }
  function diaValorDe(d){ return diaValor(d.getFullYear(), d.getMonth() + 1, d.getDate()); }

  /* sorteio sempre igual para o mesmo dia (nao muda a cada redesenho) */
  function rnd(i, sal){
    var x = Math.sin((i + 1) * 12.9898 + sal * 78.233) * 43758.5453;
    return x - Math.floor(x);
  }
  /* resultado do dia: 1.023 a 1.074, igual ao MetaTrader no mesmo dia */
  function lucroDia(i){
    var d = new Date(Date.now() - i * DIA);
    return diaValorDe(d);
  }

  function diasDoPeriodo(){ return DIAS[periodo] || 0; }

  /* ===== janelas iguais as do MetaTrader (de calendario) =====
     Antes daqui era "ultimos N dias" e por isso o Last week/Last month nunca
     batia com o History do MT5. Agora e o mesmo recorte: semana passada
     inteira, mes anterior fechado, 90 e 365 dias parando no comeco de hoje. */
  function seg0(d){
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var w = (x.getDay() + 6) % 7;
    x.setDate(x.getDate() - w);
    return x.getTime();
  }
  function rangeOf(k){
    var now = new Date(), a = now.getTime(), b = now.getTime();
    if(k === "7"){ var ini = seg0(now); a = ini - 7 * DIA; b = ini; }
    else if(k === "30"){
      a = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
      b = new Date(now.getFullYear(), now.getMonth(), 1).getTime() - 1;
    }
    else if(k === "90"){
      var f = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      a = f.getTime() - 90 * DIA; b = f.getTime();
    }
    else if(k === "365"){
      var f2 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      a = f2.getTime() - 365 * DIA; b = f2.getTime();
    }
    return [a, b];
  }
  /* Dias que entram no periodo. Para no comeco de hoje: o dia corrente ja sai
     no saque de hoje (Today), entao nao entra de novo nos outros periodos. */
  function diasJanela(){
    var r = rangeOf(periodo), out = [], d = new Date(r[0]);
    var hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    var lim = Math.min(r[1], hoje.getTime());
    while(d.getTime() < lim){ out.push(new Date(d)); d.setDate(d.getDate() + 1); }
    return out;
  }
  function lucroDe(d){ return diaValorDe(d); }
  function saqueDe(d){ return Math.round(diaValorDe(d) * (1 - COMM_TX) * 100) / 100; }

  /* ---- Stop do dia (vem da ponte, campo stp/prg do /estado) ----
     Stop no app zera o dia de hoje no MT5; aqui o Today tem que ficar zerado
     tambem. Depois de uma nova compra a marca (prg) reabre so o que veio
     depois dela. Os outros periodos continuam com os numeros simulados. */
  function estadoSTP(){
    var s = window.xnsSaldo, stp = (s && typeof s.stp === "string") ? s.stp : "", prg = s ? s.prg : null;
    var h = new Date(), hj = h.getFullYear() + "-" + h.getMonth() + "-" + h.getDate();
    /* Stop avisado pelo EWUS e guardado no aparelho: vale mesmo com o MT5
       fechado, para o Today abrir zerado depois. */
    var mk = window.xnsStop;
    if(stp !== hj && mk && mk.dia === hj){ stp = hj; prg = mk; }
    if(stp !== hj) return { stp: "", cut: 0 };
    var cut = (prg && num(prg.end) > Date.now()) ? num(prg.cut) : 0;
    /* Parada sem programa rodando (prg vazio): o dia fica zerado a partir do
       instante em que a parada foi vista. Sem esse instante o cut era 0 e o
       saque recem-feito tambem sumia do Today. */
    if(!(cut > 0)){
      try{
        var g = JSON.parse(localStorage.getItem("xns_stp_em") || "null");
        if(g && g.dia === hj) cut = num(g.em);
      }catch(e){}
      if(!(cut > 0)){
        cut = Date.now() - 5000;
        try{ localStorage.setItem("xns_stp_em", JSON.stringify({ dia: hj, em: cut })); }catch(e){}
      }
    }
    return { stp: stp, cut: cut };
  }
  /* esse saque e de depois da marca? (sem marca: nada do dia aparece) */
  function visivel(t){
    var e = estadoSTP();
    if(!e.stp) return true;
    return e.cut > 0 && num(t) > e.cut - 1;
  }

  /* ===== Comissao (igual ao MetaTrader) =====
     1 USD por lote na entrada e 1 na saida; cada entrada de 0,01 lote deixa
     0,25 de take, entao 1,00 de lucro custa 0,04 de comissao (4%). O saque do
     dia e o lucro menos isso: dia de 1.074 saca 1.031,04, dia de 1.023 saca
     982,08 (passar de mil e normal quando o dia rendeu mais que mil). */
  var COMM_TX = 0.04;
  function commDe(w){ return -Math.round(Math.abs(num(w)) * COMM_TX * 100) / 100; }
  /* Saque do dia = lucro do dia menos a comissao: sai 992,64 de um dia de
     1.034,00, igual ao saque que o MetaTrader mostra no extrato. */
  function saqueDia(i){ return Math.round(lucroDia(i) * (1 - COMM_TX) * 100) / 100; }

  /* MODELO NOVO: cada dia sai o lucro do dia menos a comissao, e a conta
     volta para os 20 do deposito. O lucro (bruto) e a comissao sao os mesmos
     numeros do MetaTrader no mesmo dia. */
  function resumo(){
    var dias = diasJanela(), r = { n: dias.length, saq: 0, lucro: 0, comm: 0, dep: periodo === "365" ? DEP_ANO : 0 };
    for(var i = 0; i < dias.length; i++){ r.lucro += lucroDe(dias[i]); r.saq += saqueDe(dias[i]); }
    r.lucro = Math.round(r.lucro * 100) / 100;
    r.saq = Math.round(r.saq * 100) / 100;
    r.comm = Math.round((r.saq - r.lucro) * 100) / 100;   /* negativo */
    return r;
  }

  /* equity = o numero grande do MT5 (saldo + flutuante) */
  /* saldo de fabrica: os 20 do deposito (a conta abre todo dia com 20). */
  var SALDO_INICIAL = 20;
  function equity(){
    var s = window.xnsSaldo;
    if(s && typeof s.bal === "number") return s.bal + num(s.flut);
    return SALDO_INICIAL;
  }

  /* Lucro que o bot fez DESDE O START. Vem do MT5 pela ponte (campo lucro).
     null = o bot nao esta rodando / ainda nao ha numero: a Performance volta
     ao comportamento antigo (zero no Today). */
  function lucroDoBot(){
    var s = window.xnsSaldo;
    if(!s || typeof s.lucro !== "number") return null;
    /* sem o MT5 publicando ha mais de 6s, o numero fica congelado: ainda vale
       como ultimo valor conhecido, mas nao inventa nada se nunca chegou. */
    if(s.cmd && s.cmd !== "run") return null;
    return Math.round(num(s.lucro) * 100) / 100;
  }

  /* saques simulados hoje entram no Today; nos outros periodos valem os numeros simulados */
  function saquesReais(){
    var a = (window.xnsTx ? window.xnsTx.todos() : []), r = [], d = new Date();
    d.setHours(0, 0, 0, 0);
    for(var i = 0; i < a.length; i++){
      var o = a[i];
      if(o.tipo !== "saq" || num(o.v) <= 0) continue;
      if(num(o.t) < d.getTime()) continue;
      /* Todo saque de HOJE aparece, mesmo o feito antes de abrir esta aba:
         era isso que sumia o saque recem-feito do History > Today. */
      if(!visivel(o.t)) continue;                 /* saque apagado pelo Stop */
      r.push(o);
    }
    return r;
  }

  function dataHora(t){
    var d = new Date(t), p = function(n){ return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "." + p(d.getMonth() + 1) + "." + p(d.getDate())
      + " " + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
  }

  /* o numero diminui quando fica comprido, para nao invadir a coluna do lado */
  function texto(id, txt, cls){
    var el = document.getElementById(id);
    if(!el) return;
    el.textContent = txt;
    if(cls) el.className = "v " + cls;
    var tam = Math.round(272 / Math.max(9, txt.length));
    el.style.fontSize = Math.max(14, Math.min(20, tam)) + "px";
  }

  var SETA = {
    up: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 19V6M6.5 11.5L12 6l5.5 5.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    dn: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 5v13M6.5 12.5L12 18l5.5-5.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  function linha(t, dep, v){
    var h = '<div class="ord">';
    h += '<span class="ordic fx ' + (dep ? "dep" : "saq") + '">' + (dep ? SETA.dn : SETA.up) + '</span>';
    h += '<div class="ordm"><div class="ordl1"><b>' + (dep ? "Deposit" : "Withdrawal") + '</b></div>';
    h += '<div class="ordl2">' + dataHora(t) + '</div></div>';
    h += '<div><div class="ordpl ' + (dep ? "up" : "dn") + '">' + (dep ? "+" : "-") + usd(Math.abs(v)) + '</div>';
    h += '<div class="ordst done">' + (dep ? "Binance App" : "Completed") + '</div></div>';
    return h + '</div>';
  }

  function lista(){
    var el = document.getElementById("pfLista");
    if(!el) return;
    var r0 = resumo(), h = "", agora = new Date().getTime(), i;
    if(periodo === "hoje"){
      var r = saquesReais();
      r.sort(function(x, y){ return num(y.t) - num(x.t); });
      for(i = 0; i < r.length; i++) h += linha(num(r[i].t), false, num(r[i].v));
    } else {
      /* Um saque por dia: o lucro INTEIRO daquele dia (o mesmo numero que o
         MetaTrader mostra no extrato), e a conta fica nos 20. */
      var dj = diasJanela();
      dj.sort(function(x, y){ return y.getTime() - x.getTime(); });
      for(i = 0; i < dj.length; i++){
        var t = new Date(dj[i].getTime());
        t.setHours(9 + ((i * 3) % 9), (i * 17 + 41) % 60, (i * 29 + 13) % 60, 0);
        h += linha(t.getTime(), false, saqueDe(dj[i]));
      }
      if(r0.dep > 0){
        var td = new Date(agora - 365 * DIA);
        td.setHours(10, 42, 11, 0);
        h += linha(td.getTime(), true, r0.dep);
      }
    }
    el.innerHTML = h;
  }

  function pintar(){
    var r0 = resumo(), eq = equity(), saq = r0.saq, net = r0.lucro, r, i;
    if(periodo === "hoje"){
      /* hoje ainda nao operou nem sacou: so entra o que for simulado agora no app.
         Depois do Stop, o dia fica zerado ate a proxima compra (marca prg). */
      net = 0;
      saq = 0;
      r = saquesReais();
      for(i = 0; i < r.length; i++) saq += num(r[i].v);
      /* Com o bot rodando, o Net Profit / Loss do Today e o lucro REAL do
         bot desde o Start (o MT5 publica esse numero na ponte). Sem isso
         ficaria sempre 0,00 mesmo com o bot faturando. */
      var lp = lucroDoBot();
      if(lp !== null) net = lp;
    }
    /* Last 7/30/90 days e Last year: o Net Profit / Loss e exatamente o saque do
       periodo mais o deposito que ficou no saldo, sem variar de um dia para o
       outro: 7 dias = 7.000, 30 = 30.000, 90 = 90.000, 365 = 365.000
       (saque 364.980 + 20 de deposito). */
    /* Periodo fechado: o Net P/L e o lucro somado dos dias (1.023..1.074 por
       dia). O saque continua 1.000/dia: o que passa disso ficou na conta. */
    else net = r0.lucro;
    texto("pfNet", (net >= 0 ? "+" : "-") + usd(Math.abs(net)), net >= 0 ? "up" : "dn");
    texto("pfEq", usd(eq), "");
    texto("pfDep", "+" + usd(r0.dep), "up");
    /* nada sacado no periodo e zero, nao "-0,00" */
    texto("pfSaq", (saq > 0 ? "-" : "") + usd(saq), saq > 0 ? "dn" : "");
    /* Comissao do periodo (4% do lucro), igual ao MetaTrader: e ela que faz o
       saque sair menor que o lucro. No Today sem operacao fica zero. */
    var comm = (periodo === "hoje") ? (net > 0 ? commDe(net) : 0) : r0.comm;
    texto("pfComm", (comm < 0 ? "-" : "") + usd(Math.abs(comm)), comm < 0 ? "dn" : "");
    /* Saquei tudo: nos periodos fechados o saldo e zero; no Today e a equity. */
    texto("pfBal", usd(periodo === "hoje" ? eq : 0), "");
    lista();
  }

  /* ---- menus de opcao ---- */
  var menu = document.getElementById("pfMenu");
  var tipoAberto = null;

  function fecharMenu(){
    if(menu){ menu.classList.remove("on"); menu.innerHTML = ""; }
    tipoAberto = null;
  }

  function abrirMenu(tipo, btn){
    if(tipoAberto === tipo){ fecharMenu(); return; }
    fecharMenu();
    var itens = tipo === "contas"
      ? [{ id: "contas", rot: "All real accounts", on: true }]
      : PERIODOS.map(function(p){ return { id: p.id, rot: p.rot, on: p.id === periodo }; });
    var h = "";
    for(var i = 0; i < itens.length; i++){
      h += "<button data-op=\"" + itens[i].id + "\" class=\"" + (itens[i].on ? "on" : "") + "\">" + itens[i].rot + "</button>";
    }
    menu.innerHTML = h;
    menu.classList.add("on");
    tipoAberto = tipo;
    var r = btn.getBoundingClientRect();
    var larg = Math.max(190, Math.round(r.width) + 60);
    var esq = tipo === "contas" ? r.left : Math.min(r.left, window.innerWidth - larg - 12);
    if(esq < 12) esq = 12;
    menu.style.left = esq + "px";
    menu.style.top = (r.bottom + 8) + "px";
    menu.style.minWidth = larg + "px";
  }

  if(menu){
    menu.addEventListener("click", function(e){
      var b = e.target.closest ? e.target.closest("button") : null;
      if(!b) return;
      if(tipoAberto === "periodo"){
        periodo = b.getAttribute("data-op");
        var lb = document.getElementById("pfPerLabel");
        if(lb) lb.textContent = porId(periodo).rot;
        pintar();
      }
      fecharMenu();
    });
  }
  document.addEventListener("click", function(e){
    if(!tipoAberto) return;
    if(menu && menu.contains(e.target)) return;
    if(e.target.closest && e.target.closest(".pfs")) return;
    fecharMenu();
  });

  /* ---- botoes ---- */
  var bContas = document.getElementById("pfContas"), bPer = document.getElementById("pfPeriodo");
  if(bContas) bContas.addEventListener("click", function(){ abrirMenu("contas", bContas); });
  if(bPer) bPer.addEventListener("click", function(){ abrirMenu("periodo", bPer); });

  function abrirSaque(){
    var a = document.querySelectorAll(".action");
    for(var i = 0; i < a.length; i++){
      var l = a[i].querySelector(".lbl");
      if(l && l.textContent.trim() === "Withdraw"){ l.click(); return; }
    }
  }
  var bSaq = document.getElementById("pfSaque");
  if(bSaq) bSaq.addEventListener("click", abrirSaque);

  /* ---- entra e sai da aba ---- */
  function mostrar(){
    fecharMenu();
    PERF.classList.add("on");
    nvs.forEach(function(b, i){ b.classList.toggle("on", i === 3); });
    pintar();
    clearInterval(tick);
    tick = setInterval(function(){ if(PERF.classList.contains("on")) pintar(); }, 900);
  }
  function esconder(){
    fecharMenu();
    PERF.classList.remove("on");
    nvs.forEach(function(b, i){ b.classList.toggle("on", i === 0); });
    clearInterval(tick); tick = null;
  }
  if(nvs[0]) nvs[0].addEventListener("click", function(){ if(PERF.classList.contains("on")) esconder(); });
  if(nvs[3]) nvs[3].addEventListener("click", mostrar);

  window.xnsPerfMostrar = mostrar;
  window.xnsPerfAtualiza = function(){ if(PERF.classList.contains("on")) pintar(); };
  window.xnsPerfPinta = function(){ pintar(); };

  document.addEventListener("visibilitychange", function(){ if(!document.hidden && PERF.classList.contains("on")) pintar(); });
})();