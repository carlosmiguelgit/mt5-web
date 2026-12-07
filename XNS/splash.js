/* Abertura: tenta o video do app; se o aparelho nao tocar, roda o mesmo quadro a quadro. */
(function(){
  var sp=document.getElementById("splash"); if(!sp) return;
  var vid=document.getElementById("splashVideo");
  var app=document.getElementById("app");
  var fimFeito=false;
  function fim(){
    if(fimFeito) return; fimFeito=true;
    /* primeiro o PIN cobre a tela; so depois a intro sai (senao o app aparece
       por um instante antes do pedido de senha) */
    if(window.xnsMostrarPin) window.xnsMostrarPin();
    sp.classList.add("gone"); if(app) app.classList.add("up");
    setTimeout(function(){ sp.style.display="none"; },400);
  }
  window.xnsSplashFim=fim;

  /* roteiro quadro a quadro (15 fps, 92 quadros = 6.1 s) */
  var NELE=92, i=0, timer=null, img=null;
  function quadro(){
    var n=("00"+(i+1)).slice(-3);
    img.src="exassets/frames/f"+n+".jpg";
    i++;
    if(i>=NELE){ clearInterval(timer); fim(); }
  }
  function animacao(){
    if(fimFeito||timer) return;
    if(vid){ try{ vid.pause(); }catch(e){} vid.style.display="none"; }
    img=document.createElement("img");
    img.style.cssText="width:100%;height:100%;object-fit:contain;background:#fdfdfd";
    sp.appendChild(img);
    if(location.search.indexOf("noframes")>=0){ fim(); return; }
    quadro();
    timer=setInterval(quadro,66);
  }

  if(vid){
    var play=vid.play&&vid.play();
    if(play&&play.catch) play.catch(animacao);
    vid.addEventListener("error",animacao);
    vid.addEventListener("ended",fim);
    /* se o video nao comecar a andar em 1,2 s, vai de quadro a quadro */
    setTimeout(function(){ if(vid.currentTime<0.05) animacao(); },1200);
  } else { animacao(); }
  setTimeout(fim,7000);
})();
