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

  function num(v){ v = Number(v); return isFinite(v) ? v : 0; }
  function porId(id){
    for(var i = 0; i < PERIODOS.length; i++) if(PERIODOS[i].id === id) return PERIODOS[i];
    return PERIODOS[0];
  }
  function milhar(v){
    var s = Math.abs(num(v)).toFixed(2).split(".");
    return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ") + "." + s[1];
  }
  function usd(v){ return milhar(v) + " USD"; }

  /* inicio do periodo escolhido */
  function corte(){
    var p = porId(periodo);
    if(!p.dias){
      var d = new Date();
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    }
    return Date.now() - p.dias * 86400000;
  }

  /* equity = o numero grande do MT5 (saldo + flutuante) */
  function equity(){
    var s = window.xnsSaldo;
    if(s && typeof s.bal === "number") return s.bal + num(s.flut);
    var el = document.getElementById("acctBal");
    var t = el ? String(el.textContent) : "0";
    t = t.replace(/[^0-9.]/g, "");
    return num(t);
  }

  function totais(){
    var a = window.xnsTx ? window.xnsTx.todos() : [];
    var c = corte(), dep = 0, saq = 0;
    for(var i = 0; i < a.length; i++){
      var o = a[i];
      if(num(o.t) < c) continue;
      if(o.tipo === "dep") dep += num(o.v);
      else if(o.tipo === "saq") saq += num(o.v);
    }
    return { dep: dep, saq: saq };
  }

  function texto(id, txt, cls){
    var el = document.getElementById(id);
    if(!el) return;
    el.textContent = txt;
    if(cls) el.className = "v " + cls;
  }

  function lista(){
    var el = document.getElementById("pfLista");
    if(!el) return;
    var a = (window.xnsTx ? window.xnsTx.todos() : []).slice();
    a.sort(function(x, y){ return num(y.t) - num(x.t); });
    var h = "";
    for(var i = 0; i < a.length; i++){
      if(window.xnsLinhaTx) h += window.xnsLinhaTx(a[i]);
    }
    el.innerHTML = h;
  }

  function pintar(){
    var d = totais(), eq = equity();
    var net = eq - d.dep + d.saq;
    texto("pfNet", (net >= 0 ? "+" : "-") + usd(Math.abs(net)), net >= 0 ? "up" : "dn");
    texto("pfEq", usd(eq), "");
    texto("pfDep", (d.dep < 0 ? "-" : "+") + usd(Math.abs(d.dep)), "up");
    texto("pfSaq", "-" + usd(Math.abs(d.saq)), "dn");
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
    if(app) app.style.display = "none";
    nvs.forEach(function(b, i){ b.classList.toggle("on", i === 3); });
    pintar();
    clearInterval(tick);
    tick = setInterval(function(){ if(PERF.classList.contains("on")) pintar(); }, 900);
  }
  function esconder(){
    fecharMenu();
    PERF.classList.remove("on");
    if(app) app.style.display = "";
    nvs.forEach(function(b, i){ b.classList.toggle("on", i === 0); });
    clearInterval(tick); tick = null;
  }
  if(nvs[0]) nvs[0].addEventListener("click", function(){ if(PERF.classList.contains("on")) esconder(); });
  if(nvs[3]) nvs[3].addEventListener("click", mostrar);

  window.xnsPerfMostrar = mostrar;
  window.xnsPerfAtualiza = function(){ if(PERF.classList.contains("on")) pintar(); };

  document.addEventListener("visibilitychange", function(){ if(!document.hidden && PERF.classList.contains("on")) pintar(); });
})();