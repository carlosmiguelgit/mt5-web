/* Tela de Contas (pasta XNS).
   - Abertura: video do proprio app.
   - ID da conta: o mesmo do MetaTrader do projeto (75101773).
   - Saldo: lido do armazenamento do projeto (chave mt5acc5) e sincronizado em tempo real
     quando a outra aba (app do MT5) grava o saldo. */
(function(){
  var ACC_NO="75101773";                 /* mesmo ID do app MT5 criado na parte 1 */
  var LSKEY="mt5acc5";                   /* chave onde o MT5 do projeto guarda a conta */

  var sp=document.getElementById("splash");
  var vid=document.getElementById("splashVideo");
  var app=document.getElementById("app");
  var done=false;

  /* Abertura some quando o video termina; se falhar, um limite libera a tela. */
  function fim(){
    if(done) return;
    done=true;
    sp.classList.add("gone");
    app.classList.add("up");
    setTimeout(function(){ sp.style.display="none"; },400);
  }
  vid.addEventListener("ended",fim);
  vid.addEventListener("error",fim);
  setTimeout(fim,6500);

  /* Dentro do APK (barra de status do sistema presente) a margem do titulo diminui. */
  try{ var q=location.search; if(/[?&]inset=1/.test(q)) document.documentElement.classList.add("inset-nav"); }catch(e){}

  /* ---- ID da conta ---- */
  var no=document.getElementById("accNo");
  if(no) no.textContent="# "+ACC_NO;

  /* ---- saldo sincronizado ---- */
  var balEl=document.getElementById("acctBal");
  function pinta(b){
    if(!balEl) return;
    balEl.textContent=(isFinite(b)?b:0).toFixed(2)+" USD";
  }
  function doStore(){
    try{
      var j=localStorage.getItem(LSKEY);
      if(!j) return false;
      var o=JSON.parse(j);
      if(!o||typeof o.bal!=="number") return false;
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
})();