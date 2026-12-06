/* Contrato do clone com a Membrana (fonte unica do ID de conta e do saldo).
   A Membrana chama window.xns.sync(estado) a cada mudanca; o clone so pinta na tela. */
(function(){
  var acc=document.getElementById("accNo");
  var bal=document.getElementById("acctBal");
  function money(v){
    var n=Number(v);
    if(!isFinite(n)) n=0;
    return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,".")+" USD";
  }
  window.xns=window.xns||{};
  window.xns.sync=function(estado){
    estado=estado||{};
    if(acc && estado.conta) acc.textContent="# "+estado.conta;
    if(bal && estado.saldo!==undefined) bal.textContent=money(estado.saldo);
  };
})();
