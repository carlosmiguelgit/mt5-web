/* PIN de desbloqueio, igual ao app real: a tecla escurece enquanto o dedo esta
   nela (volta em ~180 ms), a bolinha acende com um pulo curto e o PIN e o 351717. */
(function(){
  var PIN="351717";
  var pin=document.getElementById("pin"), app=document.getElementById("app");
  if(!pin) return;
  var dots=[].slice.call(pin.querySelectorAll(".pindots i"));
  var caixa=pin.querySelector(".pindots");
  var teclas=[].slice.call(pin.querySelectorAll(".pk"));
  var digitos=[], ocupado=false, liberado=false, escondidoEm=0, timer=null;

  function pinta(){
    for(var i=0;i<dots.length;i++){ dots[i].classList.toggle("on", i<digitos.length); }
  }
  function mostra(instant){
    if(pin.classList.contains("show")) return;
    clearTimeout(timer);
    digitos=[]; ocupado=false; pinta();
    for(var i=0;i<dots.length;i++) dots[i].classList.remove("pulse");
    if(instant) pin.classList.add("instant");
    pin.style.display="flex"; void pin.offsetWidth;
    pin.classList.add("show");
    if(instant){ void pin.offsetWidth; setTimeout(function(){ pin.classList.remove("instant"); }, 80); }
    pin.setAttribute("aria-hidden","false");
    if(app) app.setAttribute("aria-hidden","true");
  }
  function esconde(){
    pin.classList.remove("show");
    /* a camada sai de vez depois do fade: so opacity deixava um fantasma na tela */
    setTimeout(function(){ if(!pin.classList.contains("show")) pin.style.display="none"; },280);
    pin.setAttribute("aria-hidden","true");
    if(app) app.removeAttribute("aria-hidden");
    digitos=[]; ocupado=false; pinta();
  }
  function errado(){
    caixa.classList.remove("err"); void caixa.offsetWidth;
    caixa.classList.add("err");
    timer=setTimeout(function(){
      caixa.classList.remove("err");
      digitos=[]; pinta(); ocupado=false;
    },360);
  }
  function tecla(d){
    if(ocupado||digitos.length>=6) return;
    digitos.push(d); pinta();
    if(digitos.length===6){
      ocupado=true;
      timer=setTimeout(function(){
        if(digitos.join("")===PIN){
          /* a bolinha acende em sequencia, da primeira a sexta, e so entao abre */
          for(var i=0;i<dots.length;i++){
            (function(k){ setTimeout(function(){ dots[k].classList.add("pulse"); }, 90*k); })(i);
          }
          setTimeout(function(){
            esconde();
            try { localStorage.setItem("xns_pin_ok", String(Date.now())); } catch(e) {}
          }, 90*5+260);
        }
        else { errado(); }
      },200);
    }
  }
  function apaga(){
    if(ocupado||!digitos.length) return;
    digitos.pop(); pinta();
  }

  teclas.forEach(function(k){
    k.addEventListener("click", function(){
      if(ocupado) return;
      var d=k.getAttribute("data-d");
      if(d!=null){ tecla(d); } else { apaga(); }
    });
  });

  /* toque: escurece a tecla e solta ao levantar o dedo */
  function solta(){ for(var i=0;i<teclas.length;i++){ teclas[i].classList.remove("press"); } }
  pin.addEventListener("pointerdown", function(e){
    var k=e.target.closest?e.target.closest(".pk"):null;
    if(k) k.classList.add("press");
  }, true);
  document.addEventListener("pointerup", solta, true);
  document.addEventListener("pointercancel", solta, true);
  pin.addEventListener("contextmenu", function(e){ e.preventDefault(); });

  /* o PIN entra quando a abertura termina */
  var sp=document.getElementById("splash");
  function liberar(){
    if(liberado) return;
    liberado=true;
    mostra(true);   /* ja opaco, sem fade: cobre o app antes da intro sair */
  }
  window.xnsMostrarPin=liberar;
  if(sp){
    var mo=new MutationObserver(function(){
      if(sp.classList.contains("gone")||sp.style.display==="none") liberar();
    });
    mo.observe(sp,{attributes:true,attributeFilter:["class","style"]});
    if(sp.classList.contains("gone")||sp.style.display==="none") liberar();
    setTimeout(liberar,8600);
  } else { liberar(); }

  /* outra camada da mesma pagina (a janela invisivel que mantem o app vivo) tambem
     esconde o PIN quando a principal libera: sem fantasma na tela */
  window.addEventListener("storage", function(e){
    if(e.key !== "xns_pin_ok") return;
    liberado = true;
    esconde();
  });

  /* voltou ao app depois de um tempo: pede o PIN de novo, como o app real */
  document.addEventListener("visibilitychange", function(){
    if(document.hidden){ escondidoEm=Date.now(); return; }
    if(!liberado) return;
    if(escondidoEm && Date.now()-escondidoEm>3000) mostra();
  });
})();