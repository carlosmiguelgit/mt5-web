/* Ponte MT5 -> XNS, em duas vias:
   1) mesmo aparelho: estado gravado no armazenamento compartilhado dos dois apps;
   2) ponte Vercel (/api/estado): o MT5 avisa que esta aberto e manda o saldo. */
(function(){
  var CHAVE="mt5bridge1";
  var API="https://mt5-web-zeta.vercel.app/api/estado";
  var MAX_SEM_MT5=12000;
  var remoto=null;

  function lerLocal(){
    try{
      var j=localStorage.getItem(CHAVE); if(!j) return null;
      var o=JSON.parse(j); if(!o||typeof o.t!=="number") return null;
      return o;
    }catch(e){ return null; }
  }

  function lerRemoto(){
    try{
      var x=new XMLHttpRequest();
      x.open("GET",API+"?t="+Date.now(),false);    /* curto e sincrono: 1x por segundo, sem fila */
      x.timeout=2500;
      x.send();
      if(x.status!==200) return null;
      var o=JSON.parse(x.responseText||"{}");
      return o;
    }catch(e){ return null; }
  }

  function pinta(o,vivo){
    if(o&&typeof o.bal==="number"){
      var el=document.getElementById("acctBal");
      if(el) el.textContent=o.bal.toFixed(2)+" USD";
    }
    if(o&&o.conta){ var no=document.getElementById("accNo"); if(no) no.textContent="# "+o.conta; }
    var nav=document.querySelector(".bottomnav .nv");
    if(nav) nav.classList.toggle("on",!!vivo);
    var bal=document.getElementById("acctBal");
    if(bal) bal.classList.toggle("frio",!vivo);
  }

  function ciclo(){
    var local=lerLocal();
    var localVivo=!!(local && (Date.now()-local.t)<MAX_SEM_MT5);

    var r=lerRemoto();
    var remotoVivo=!!(r && r.aberto);

    /* prioridade: o que estiver vivo; se os dois parados, mantem o ultimo saldo na tela */
    if(localVivo){ pinta(local,true); remoto=r||local; return; }
    if(remotoVivo){ pinta(r,true); return; }
    /* ninguem vivo agora: congela o ultimo numero, sem atualizar */
    var ult=remotoVivo?r:(r&&typeof r.bal==="number"?r:local);
    if(ult) pinta(ult,false);
  }

  setInterval(ciclo,1000);
  window.addEventListener("storage",function(e){ if(e.key===CHAVE) ciclo(); });
  document.addEventListener("visibilitychange",function(){ if(!document.hidden) ciclo(); });
  setTimeout(ciclo,300);
})();
