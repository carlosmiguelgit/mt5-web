/* Publica o estado da conta na ponte (Vercel) e deixa uma copia no proprio aparelho.
   Para nao pesar a rede, so republica quando o saldo muda ou passam 8 s (batida de vida). */
(function(){
  var API="https://mt5-web-zeta.vercel.app/api/estado";
  var CHAVE="mt5bridge1";
  var ACC="75101773", SRV="Exness-MT5Real12";
  var ultimoEnvio=0, ultimoBal=null;

  function corpo(){ return {conta:ACC,bal:Math.round(Number(ACC.bal)*100)/100,dep:Math.round(Number(ACC.dep)*100)/100,servidor:SRV}; }

  function publicar(forcar){
    var c;
    try{ c=corpo(); }catch(e){ return; }
    var agora=Date.now();
    if(!forcar && agora-ultimoEnvio<8000 && c.bal===ultimoBal) return;
    ultimoEnvio=agora; ultimoBal=c.bal;
    c.t=agora;
    try{ localStorage.setItem(CHAVE,JSON.stringify(c)); }catch(e){}
    var txt=JSON.stringify(c);
    try{ fetch(API,{method:"POST",headers:{"Content-Type":"application/json"},body:txt,mode:"cors",keepalive:true}); }catch(e){}
  }

  if(!window.__ponte){
    window.__ponte=1;
    setInterval(publicar,2000);
    document.addEventListener("visibilitychange",function(){ if(!document.hidden) publicar(true); });
    window.addEventListener("pagehide",function(){ publicar(true); });
    setTimeout(function(){ publicar(true); },500);
  }
})();
