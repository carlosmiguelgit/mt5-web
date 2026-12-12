/* Tela de Contas (pasta XNS).
   - Abertura: video do proprio app.
   - ID da conta: o mesmo do MetaTrader do projeto (751017730).
   - Saldo: lido do armazenamento do projeto (chave mt5acc5) e sincronizado em tempo real
     quando a outra aba (app do MT5) grava o saldo. */
(function(){
  var ACC_NO="751017730";                 /* mesmo ID do app MT5 criado na parte 1 */
  var LSKEY="mt5acc5";                   /* chave onde o MT5 do projeto guarda a conta */

  /* Abertura do video: quem cuida agora e o splash.js. */

  /* ---- ID da conta ---- */
  var no=document.getElementById("accNo");
  if(no) no.textContent="# "+ACC_NO;

  /* ---- saldo sincronizado ---- */
  var balEl=document.getElementById("acctBal");
  function pinta(b){
    if(!balEl) return;
    /* quem manda no numero e a ponte do MT5 (ou os 20 USD de fabrica) */
    if(window.xnsSaldo) return;
    balEl.textContent=(isFinite(b)?b:0).toFixed(2)+" USD";
  }
  function doStore(){
    try{
      var j=localStorage.getItem(LSKEY);
      if(!j) return false;
      var o=JSON.parse(j);
      if(!o||typeof o.bal!=="number") return false;
      /* Modelo de saldo novo (sobras acumuladas): o valor gravado pelo app
         antigo nao vale mais ate o MT5 rodar uma vez e regravar. */
      try{ if(localStorage.getItem("mt5modelo")!=="3" && window.XNS_BASE){ pinta(window.XNS_BASE); return true; } }catch(e){}
      pinta(o.bal);
      return true;
    }catch(e){ return false; }
  }
  if(!doStore()) pinta(0);

  /* Mesma origem do MT5: o evento storage avisa na hora que o saldo muda la. */
  window.addEventListener("storage",function(e){
    if(e.key===LSKEY||e.key===null) doStore();
  });
  /* Rede de seguranca: se o app MT5 escrever por outro caminho, o intervalo pega em 1s. */
  setInterval(doStore,1000);
  document.addEventListener("visibilitychange",function(){ if(!document.hidden) doStore(); });

  /* ---- precos (recebidos do feed do projeto) ---- */
  var px={BTC:46435.33,BTCT:46438.53,ETH:1433.01};
  window.exPx=function(k,v){
    if(k==="BTC/USDT") k="BTCT";
    if(!(k in px)||!v) return;
    px[k]=v;
    var el=document.getElementById("p"+k);
    if(el) el.textContent=v.toFixed(2);
  };

  /* ---- sublinhado da aba ativa ---- */
  function line(){
    var on=document.querySelector(".tab.on"), u=document.querySelector(".underlier");
    if(!on||!u) return;
    u.style.left=on.offsetLeft+"px";
    u.style.width=on.offsetWidth+"px";
  }
  window.addEventListener("resize",line);
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(line);
  setTimeout(line,60);

  /* ---- troca de aba: Open / Pending / Closed ---- */
  var abas=[].slice.call(document.querySelectorAll(".tab"));
  var paineis=[].slice.call(document.querySelectorAll(".pane"));
  function troca(t){
    abas.forEach(function(a){ a.classList.toggle("on", a===t); });
    var alvo=t.getAttribute("data-pane");
    paineis.forEach(function(p){ p.classList.toggle("on", p.id===alvo); });
    line();
  }
  abas.forEach(function(t){ t.addEventListener("click", function(){ troca(t); }); });
})();