/* Publica e le o estado da conta na ponte (Vercel). So conta, saldo e batida de tempo. */
(function(){
  var BASE="https://mt5-web-zeta.vercel.app";
  var API=BASE+"/api/estado";
  var ACC="75101773";
  var SRV="Exness-MT5Real12";

  function saldo(){ try{ return Math.round(Number(ACC.bal)*100)/100; }catch(e){ return 0; } }
  function deposito(){ try{ return Math.round(Number(ACC.dep)*100)/100; }catch(e){ return 0; } }

  function publicar(){
    var corpo=JSON.stringify({conta:ACC,bal:saldo(),dep:deposito(),servidor:SRV});
    try{
      if(navigator.sendBeacon){
        navigator.sendBeacon(API,new Blob([corpo],{type:"application/json"}));
        return;
      }
    }catch(e){}
    try{ fetch(API,{method:"POST",headers:{"Content-Type":"application/json"},body:corpo,keepalive:true,mode:"cors"}); }catch(e){}
  }

  /* A cada 3 s enquanto o app estiver aberto: e assim que a XNS sabe que o MT5 esta vivo. */
  setInterval(publicar,3000);
  setTimeout(publicar,800);
  document.addEventListener("visibilitychange",function(){ if(!document.hidden) publicar(); });
  window.addEventListener("pagehide",publicar);
})();
