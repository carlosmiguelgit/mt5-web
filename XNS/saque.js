/* Saque no padrao do video do app real (Exness):
   lista -> BinancePay -> resumo/verificacao -> notificacao -> confirmar -> Action confirmed. */
(function(){
  var MIN = 10;
  var raiz = null, atual = null, pilha = [], timerSaldo = null, empurrou = false, tVerif = null, tNotif = null, tCont = null;
  var st = { metodo: "Binance Pay", icone: "binance", valor: 0 };
  var cod = "", processando = false, tProc = null;

  var ICO = {
    binance: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#F0B90B" d="M16.624 13.9202l2.7175 2.7154-7.353 7.353-7.353-7.352 2.7175-2.7164 4.6355 4.6595 4.6356-4.6595zm4.6366-4.6366L24 12l-2.7154 2.7164L18.5682 12l2.6924-2.7164zm-9.272.001l2.7163 2.6914-2.7164 2.7174v-.001L9.2721 12l2.7164-2.7154zm-9.2722-.001L5.4088 12l-2.6914 2.6924L0 12l2.7164-2.7164zM11.9885.0115l7.353 7.329-2.7174 2.7154-4.6356-4.6356-4.6355 4.6595-2.7174-2.7154 7.353-7.353z"/></svg>',
    pix: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="6.2" fill="#32BCAD"/><g transform="translate(4.56 4.56) scale(0.62)"><path fill="#fff" d="M5.283 18.36a3.505 3.505 0 0 0 2.493-1.032l3.6-3.6a.684.684 0 0 1 .946 0l3.613 3.613a3.504 3.504 0 0 0 2.493 1.032h.71l-4.56 4.56a3.647 3.647 0 0 1-5.156 0L4.85 18.36ZM18.428 5.627a3.505 3.505 0 0 0-2.493 1.032l-3.613 3.614a.67.67 0 0 1-.946 0l-3.6-3.6A3.505 3.505 0 0 0 5.283 5.64h-.434l4.573-4.572a3.646 3.646 0 0 1 5.156 0l4.559 4.559ZM1.068 9.422 3.79 6.699h1.492a2.483 2.483 0 0 1 1.744.722l3.6 3.6a1.73 1.73 0 0 0 2.443 0l3.614-3.613a2.482 2.482 0 0 1 1.744-.723h1.767l2.737 2.737a3.646 3.646 0 0 1 0 5.156l-2.736 2.736h-1.768a2.482 2.482 0 0 1-1.744-.722l-3.613-3.613a1.77 1.77 0 0 0-2.444 0l-3.6 3.6a2.483 2.483 0 0 1-1.744.722H3.791l-2.723-2.723a3.646 3.646 0 0 1 0-5.156"/></g></svg>',
    banco: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#0C0D0D"/><rect x="5.2" y="7.2" width="13.6" height="8.5" rx="1.7" fill="none" stroke="#F0B90B" stroke-width="2.2"/><rect x="4.6" y="17.3" width="14.8" height="2.4" rx="1.2" fill="#F0B90B"/></svg>',
    usdt: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#26A17B"/>'
      + '<g fill="#fff"><rect x="6.6" y="6.2" width="10.8" height="2.3" rx="1.15"/>'
      + '<rect x="11.05" y="6.2" width="1.9" height="11.6" rx=".95"/>'
      + '<rect x="8" y="9.8" width="8" height="1.8" rx=".9"/>'
      + '<rect x="8" y="12.2" width="9.3" height="1.8" rx=".9"/></g>'
      + '<circle cx="18.5" cy="18.5" r="4.7" fill="#fff"/>'
      + '<g transform="translate(15.25 15.25) scale(0.2708)"><path fill="#6C6CE5" d="M11.944 17.97L4.58 13.62 11.943 24l7.37-10.38-7.372 4.35h.003zM12.056 0L4.69 12.223l7.365 4.354 7.365-4.35L12.056 0z"/></g></svg>',
    usdttrc: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#26A17B"/>'
      + '<g fill="#fff"><rect x="6.6" y="6.2" width="10.8" height="2.3" rx="1.15"/>'
      + '<rect x="11.05" y="6.2" width="1.9" height="11.6" rx=".95"/>'
      + '<rect x="8" y="9.8" width="8" height="1.8" rx=".9"/>'
      + '<rect x="8" y="12.2" width="9.3" height="1.8" rx=".9"/></g>'
      + '<circle cx="18.5" cy="18.5" r="4.7" fill="#fff"/>'
      + '<circle cx="18.5" cy="18.5" r="3.85" fill="#FF060A"/>'
      + '<g transform="translate(15.45 15.45) scale(0.0955)"><path fill="#fff" d="M61.55,19.28c-3-2.77-7.15-7-10.53-10l-.2-.14a3.82,3.82,0,0,0-1.11-.62l0,0C41.56,7,3.63-.09,2.89,0a1.4,1.4,0,0,0-.58.22L2.12.37a2.23,2.23,0,0,0-.52.84l-.05.13v.71l0,.11C5.82,14.05,22.68,53,26,62.14c.2.62.58,1.8,1.29,1.86h.16c.38,0,2-2.14,2-2.14S58.41,26.74,61.34,23a9.46,9.46,0,0,0,1-1.48A2.41,2.41,0,0,0,61.55,19.28ZM36.88,23.37,49.24,13.12l7.25,6.68Zm-4.8-.67L10.8,5.26l34.43,6.35ZM34,27.27l21.78-3.51-24.9,30ZM7.91,7,30.3,26,27.06,53.78Z"/></g></svg>'
  };

  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function num(v){ return (typeof v === "number" && isFinite(v)) ? v : 0; }
  function usd(v){ return (Math.round(v * 100) / 100).toFixed(2); }
  function milhar(v){
    var s = usd(v).split(".");
    return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ") + "." + s[1];
  }
  /* o saldo e lido do card (ja formatado em USD); 234.25 e 0.00 viram 234.25 e 0 */
  function paraNumero(t){
    var s = String(t || "").split("USD")[0].replace(/[^0-9.,-]/g, "").replace(/ /g, "");
    if (!s) return 0;
    s = s.replace(/,/g, ".");
    if (s.indexOf(".") >= 0) {
      var p = s.split(".");
      s = p.shift() + "." + p.join("");
    }
    var v = Number(s);
    return isFinite(v) ? v : 0;
  }
  function saldo(){
    /* o card e a fonte da verdade (o numero grande = saldo + flutuante, em USD) */
    var t = (document.getElementById("acctBal") || {}).textContent || "";
    var v = paraNumero(t);
    if (v || /0/.test(t)) return v;
    var s = window.xnsSaldo || {};
    return (typeof s.bal === "number") ? s.bal + num(s.flut) : 0;
  }
  function conta(){
    var el = document.getElementById("accNo");
    var m = el ? String(el.textContent).match(/\d{5,}/) : null;
    return m ? m[0] : "75101773";
  }
  function dispositivo(){
    var ua = navigator.userAgent || "";
    var m = ua.match(/Android[^;]*;\s*(.+?)\s+Build\//);
    var nome = m ? m[1] : "Android";
    return nome.replace(/^SM-/, "Samsung ");
  }

  function cartao(nome, icone, tags, linhas){
    return '<button class="scardm" data-metodo="' + nome + '" data-icone="' + icone + '">'
      + '<span class="top"><span class="lg">' + ICO[icone] + '</span><span><span class="nm">' + nome + '</span>'
      + (tags ? '<span class="rec" style="display:block">' + tags + '</span>' : '')
      + '</span></span>'
      + linhas.map(function(l){ return '<span class="mt">' + l + '</span>'; }).join("")
      + '</button>';
  }

  function chevron(){ return '<svg class="ch" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  function estrela(){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 17l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.6z"/></svg>'; }
  function xis(){ return '<button class="sx" data-fechar aria-label="Close"><svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg></button>'; }
  function setaEsq(){ return '<svg viewBox="0 0 24 24" fill="none"><path d="M20 12H5M11 6l-6 6 6 6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  function cadeado(){
    return '<svg viewBox="0 0 120 120" fill="none" aria-hidden="true">'
      + '<path d="M38 56V40a22 22 0 0144 0v16" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-dasharray="0.1 12"/>'
      + '<rect x="24" y="56" width="72" height="50" rx="10" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-dasharray="0.1 12"/>'
      + '<circle cx="60" cy="77" r="5" fill="currentColor"/>'
      + '<rect x="57.6" y="81" width="4.8" height="12" rx="2.4" fill="currentColor"/>'
      + '</svg>';
  }
  function tique(){
    return '<svg viewBox="0 0 170 130" fill="none" aria-hidden="true">'
      + '<path d="M14 70l48 46 96-104" stroke="currentColor" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0.1 11"/>'
      + '</svg>';
  }

  function montar(){
    if (raiz) return raiz;
    raiz = document.createElement("div");
    raiz.id = "saq";
    raiz.innerHTML =
      /* 1. lista de metodos */
      '<section class="saqp" data-p="lista"><div class="shead">' + xis() + '</div><div class="scorpo">'
      + '<h1 class="stitle">Withdrawal</h1>'
      + '<div class="ssub">All payment methods</div>'
      + cartao("Binance Pay", "binance", "Recommended",
          ['Processing time <b>Instant</b>', 'Fee <b>0%</b>', 'Limits <b>10 - 10,000 USD</b>'])
      + cartao("PIX Payment", "pix", "",
          ['Processing time <b>Instant</b>', 'Fee <b>0%</b>', 'Limits <b>10 - 10,000 USD</b>'])
      + cartao("Online Bank", "banco", "Recommended",
          ['Processing time <b>Instant - 3 days</b>', 'Fee <b>0%</b>', 'Limits <b>15 - 1,000 USD</b>'])
      + cartao("Tether (USDT TRC20)", "usdttrc", "Recommended",
          ['Processing time <b>Instant - 15 minutes</b>', 'Fee <b>0%</b>', 'Limits <b>10 - 10,000,000 USD</b>'])
      + '</div></section>'

      /* 2. formulario */
      + '<section class="saqp" data-p="form"><div class="shead">' + xis() + '</div><div class="scorpo">'
      + '<div class="slbl">Payment method</div>'
      + '<button class="ssel" data-link="lista"><span class="lg" id="saqIco"></span><span class="tx" id="saqMet"></span>' + chevron() + '</button>'
      + '<div class="slbl">From account</div>'
      + '<button class="ssel" data-link="lista"><span class="mt5">MT5</span><span class="tx" id="saqContaId"></span><span class="rt" id="saqAccBal"></span>' + chevron() + '</button>'
      + '<div class="slbl">Amount</div>'
      + '<div class="samount"><input id="saqValor" type="text" inputmode="decimal" placeholder="0.00" autocomplete="off"><span class="uf">USD</span></div>'
      + '<div class="shint" id="saqHint"></div>'
      + '<div class="serro" id="saqErroV"></div>'
      + '<div class="sbox"><div class="k">To be withdrawn</div><div class="v" id="saqRet">0.00 USD</div></div>'
      + '<div class="sbt"><button id="saqContinuar" disabled>Continue</button></div>'
      + '<div class="sterms"><div class="h">Terms</div>'
      + '<div class="li"><span>Average payment time</span><b>Instant</b></div>'
      + '<div class="li"><span>Fee</span><b>0%</b></div></div>'
      + '<div class="sfaq"><div class="h">FAQ</div>'
      + '<a href="javascript:void(0)">Getting started with Binance Pay</a>'
      + '<a href="javascript:void(0)">How to withdraw with Binance Pay?</a></div>'
      + '</div></section>'

      /* 3. resumo + verificacao */
      + '<section class="saqp" data-p="resumo"><div class="shead">' + xis() + '</div><div class="scorpo">'
      + '<button class="svoltar" data-link="form">' + setaEsq() + ' Back</button>'
      + '<div class="srows">'
      + '<div class="srow"><div class="k">Payment method</div><div class="v"><span class="lg">' + ICO.binance + '</span><span id="rsMet">Binance Pay</span></div></div>'
      + '<div class="srow"><div class="k">From account</div><div class="v"><span class="mt5">MT5</span><span id="rsConta"></span></div></div>'
      + '<div class="srow"><div class="k">Amount</div><div class="v" id="rsValor">0.00 USD</div></div>'
      + '<div class="srow"><div class="k">Commission</div><div class="v">No commission</div></div>'
      + '</div>'
      + '<div class="sbox"><div class="k">To be withdrawn</div><div class="v" id="rsRet">0.00 USD</div></div>'
      + '<div class="sverif" id="saqVerif"><div class="spin"></div><div class="tt">Starting the verification process...</div></div>'
      + '<div class="sconfirm" id="saqConfirma">'
      + '<div class="h">Confirm the operation</div>'
      + '<div class="b">Open your Exness Trade app to confirm</div>'
      + '<div class="n">You must verify this action in the app to proceed.</div>'
      + '<div class="smock" id="saqMock"><div class="notch"></div><div class="lk">' + cadeado() + '</div>'
      + '<div class="tt">Confirm your withdrawal</div><div class="bt">Confirm</div></div>'
      + '<div class="scod" id="saqCod">'
      + '<div class="smsg"><span class="sic"><svg viewBox="0 0 24 24" fill="none"><path d="M4 5.6h16v10.2H9.4L4 20V5.6z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'
      + '<path d="M8 9.3h8M8 12.1h5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></span>'
      + '<div class="tx"><div class="l1">Enter the code you received to:</div><div class="l2" id="saqFone"></div></div></div>'
      + '<div class="sbx" id="saqBx"><span class="b"></span><span class="b"></span><span class="b"></span><span class="b"></span><span class="b"></span><span class="b"></span>'
      + '<input class="in" id="saqCodIn" type="tel" inputmode="numeric" maxlength="6" autocomplete="one-time-code" aria-label="Verification code"></div>'
      + '<div class="ok" id="saqOk">Verification successful!</div>'
      + '<div class="er" id="saqCodEr">Incorrect code. Try again.</div>'
      + '<button class="cd2" id="saqContagem" type="button">Get a new code in 00:59</button>'
      + '<button class="rs" id="saqResend" type="button">Didn\'t receive an SMS</button></div>'
      + '</div></div></section>'

      /* 4. confirmar (vem da notificacao) */
      + '<section class="saqp" data-p="confirma"><div class="shead plano">' + xis() + '</div><div class="scorpo">'
      + '<div class="slock">' + cadeado() + '</div>'
      + '<div class="sbig">Confirm your<br>withdrawal</div>'
      + '<div class="scards">'
      + '<div class="r"><span class="k">Amount</span><span class="v" id="cfValor">0.00 USD</span></div>'
      + '<div class="r"><span class="k">Payment method</span><span class="v" id="cfMetodo">BinancePay</span></div>'
      + '<div class="r"><span class="k">From account</span><span class="v" id="cfConta"></span></div>'
      + '</div>'
      + '<div class="scards">'
      + '<div class="r"><span class="k">Location</span><span class="v">Brazil</span></div>'
      + '<div class="r"><span class="k">Device</span><span class="v" id="cfDev"></span></div>'
      + '<div class="r"><span class="k">App version</span><span class="v">Exness Trade app 4.76</span></div>'
      + '</div>'
      + '<button class="sbtnam" id="cfConfirmar"><svg viewBox="0 0 24 24" fill="none"><path d="M4.5 12.6l4.6 4.6L19.5 6.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>Confirm</button>'
      + '<button class="srej" id="cfRejeitar"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.4" stroke="currentColor" stroke-width="1.7"/><path d="M6 18L18 6" stroke="currentColor" stroke-width="1.7"/></svg>Reject</button>'
      + '</div></section>'

      /* 4b. Processing (igual ao video 30-33s) */
      + '<section class="saqp" data-p="proc"><div class="shead proc">' + xis() + '</div><div class="scorpo">'
      + '<div class="sproc"><div class="ttl">Withdrawal</div><div class="bolha"></div><div class="st">Processing</div>'
      + '<div class="plo"><svg viewBox="0 0 50 50" fill="none">'
      + '<circle cx="25" cy="25" r="19.4" stroke="#141414" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="92 30"/>'
      + '<circle cx="25" cy="25" r="19.4" stroke="#FFCC00" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="21 101" stroke-dashoffset="-9"/>'
      + '</svg></div></div></div></section>'

      /* 5. Action confirmed */
      + '<section class="saqp" data-p="feito"><div class="shead two">' + xis() + '<span class="bolha2"></span>'
      + '<span class="sup"><svg viewBox="0 0 24 24" fill="none"><path d="M4 5.4h16v11H9.6L4 20V5.4z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'
      + '<path d="M8 9.2h8M8 12h5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></span></div>'
      + '<div class="scorpo"><div class="f2">'
      + '<div class="rocket"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'
      + '<path d="M20 5.5c4.6 2.6 7 7.1 7 12.6v8.4l-3.4 2.4h-7.2L13 26.5v-8.4c0-5.5 2.4-10 7-12.6z"/>'
      + '<circle cx="20" cy="16.4" r="3.1"/>'
      + '<path d="M13 22.6l-4.2 5.4v4.3l4.2-2.6M27 22.6l4.2 5.4v4.3L27 29.7"/>'
      + '<path d="M17.5 31.4c.4 1.8 1.3 3.1 2.5 4.1 1.2-1 2.1-2.3 2.5-4.1"/></svg></div>'
      + '<div class="t1">Your transaction is in progress</div>'
      + '<div class="t2">Once the provider accepts it, you&#39;ll be able to track its status on the Transaction History page</div>'
      + '<button class="sbtnam" id="feitoOk">View History</button>'
      + '<div class="hr"></div>'
      + '<div class="t3">How was your payment experience?</div>'
      + '<div class="estrelas"><button class="st" data-est="1">' + estrela() + '</button><button class="st" data-est="2">' + estrela() + '</button>'
      + '<button class="st" data-est="3">' + estrela() + '</button><button class="st" data-est="4">' + estrela() + '</button>'
      + '<button class="st" data-est="5">' + estrela() + '</button></div>'
      + '<div class="lb"><span>Very bad</span><span>Very good</span></div>'
      + '</div></div></section>';

    document.body.appendChild(raiz);

    var notif = document.createElement("div");
    notif.id = "saqNotif";
    notif.innerHTML = '<span class="av"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8.6" r="3.6" fill="currentColor"/>'
      + '<path d="M4.6 20c.5-3.6 3.6-5.9 7.4-5.9s6.9 2.3 7.4 5.9" fill="currentColor"/></svg>'
      + '<i><svg viewBox="0 0 24 24" fill="none"><path d="M3.5 6.4h17v10.6H9.6L3.5 21V6.4z" fill="currentColor"/></svg></i></span>'
      + '<span class="tx"><b>Exness</b><span>Your verification code is <b class="cd" id="saqNotifCod">------</b></span></span><span class="wh">now</span>';
    document.body.appendChild(notif);
    notif.addEventListener("click", function(){ focarCodigo(); });

    raiz.addEventListener("click", function(e){
      var b = e.target.closest ? e.target.closest("button") : null;
      if(!b) return;
      if(b.hasAttribute("data-fechar")){
        if(atual && atual.getAttribute("data-p") === "confirma"){ ir("resumo", true); return; }
        fechar(); return;
      }
      if(b.hasAttribute("data-link")){ ir(b.getAttribute("data-link"), true); return; }
      if(b.hasAttribute("data-metodo")){ escolher(b.getAttribute("data-metodo"), b.getAttribute("data-icone")); return; }
      if(b.id === "saqContinuar"){ continuar(); return; }
      if(b.id === "saqMock"){ notificar(true); return; }
      if(b.id === "saqResend"){ reenviar(); return; }
      if(b.id === "saqContagem"){ if(b.classList.contains("on")) reenviar(); return; }
      if(b.id === "cfConfirmar"){ confirmar(); return; }
      if(b.id === "cfRejeitar"){ rejeitar(); return; }
      if(b.id === "feitoOk"){ concluir(); return; }
      if(b.getAttribute("data-est")){
        var n = Number(b.getAttribute("data-est"));
        raiz.querySelectorAll(".estrelas .st").forEach(function(x, i){ x.classList.toggle("on", i < n); });
        return;
      }
    });

    var iv = document.getElementById("saqValor");
    iv.addEventListener("input", function(){
      var t = iv.value.replace(/[^0-9.,]/g, "").replace(",", ".");
      var p = t.split(".");
      if(p.length > 1) t = p[0] + "." + p[1].slice(0,2);
      iv.value = t;
      atualizarForm();
    });

    var ic = document.getElementById("saqCodIn");
    ic.addEventListener("input", function(){ conferirCodigo(); });
    return raiz;
  }

  function pag(nome){ return raiz.querySelector('.saqp[data-p="' + nome + '"]'); }

  function ir(nome, voltando){
    var alvo = pag(nome);
    if(!alvo) return;
    if(alvo === atual && !voltando) return;
    var antes = atual;
    raiz.querySelectorAll(".saqp").forEach(function(s){ s.classList.remove("on", "volta"); });
    if(!voltando && antes) pilha.push(antes.getAttribute("data-p"));
    alvo.classList.add("on");
    void alvo.offsetWidth;
    if(voltando) alvo.classList.add("volta");
    atual = alvo;
    var sc = alvo.querySelector(".scorpo"); if(sc) sc.scrollTop = 0;
  }

  function abrir(nome){
    montar();
    try { history.pushState({ saq: 1 }, ""); empurrou = true; } catch(e) {}
    clearInterval(timerSaldo);
    timerSaldo = setInterval(atualizarSaldo, 2000);
    raiz.classList.add("on");
    raiz.querySelectorAll(".saqp").forEach(function(s){ s.classList.remove("on"); });
    atual = null; pilha = []; st.valor = 0;
    document.getElementById("saqValor").value = "";
    ir(nome || "lista");
    atualizarSaldo();
    atualizarForm();
  }

  function fechar(){
    if(!raiz) return;
    clearInterval(timerSaldo); clearTimeout(tVerif); clearTimeout(tNotif); clearInterval(tCont); clearTimeout(tProc); tVerif = tNotif = null; processando = false;
    esconderNotif();
    raiz.classList.remove("on");
    raiz.querySelectorAll(".saqp").forEach(function(s){ s.classList.remove("on"); });
    atual = null; pilha = [];
  }

  function atualizarSaldo(){
    var s = saldo();
    var b = document.getElementById("saqAccBal");
    if(b) b.textContent = usd(s) + " USD";
    var id = document.getElementById("saqContaId");
    if(id) id.textContent = conta();
    var h = document.getElementById("saqHint");
    if(h) h.textContent = usd(MIN) + " - " + usd(s) + " USD";
    atualizarForm();
  }

  function escolher(nome, icone){
    st.metodo = nome; st.icone = icone || "binance";
    document.getElementById("saqMet").textContent = nome === "Binance Pay" ? "BinancePay" : nome;
    document.getElementById("saqIco").innerHTML = ICO[st.icone] || ICO.binance;
    ir("form");
    atualizarForm();
  }

  function lerValor(){
    var iv = document.getElementById("saqValor");
    var v = Number(String(iv.value).replace(/[^0-9.,-]/g, "").replace(",", "."));
    return isFinite(v) ? Math.round(v * 100) / 100 : 0;
  }

  function atualizarForm(){
    var disp = saldo(), v = lerValor();
    var ret = document.getElementById("saqRet");
    if(ret) ret.textContent = usd(v) + " USD";
    var er = document.getElementById("saqErroV");
    var ok = v >= MIN && v <= disp + 0.0001;
    if(er){
      if(v > 0 && v < MIN){ er.textContent = "Minimum withdrawal is " + usd(MIN) + " USD"; er.classList.add("on"); }
      else if(v > disp){ er.textContent = "Amount exceeds your available balance (" + usd(disp) + " USD)"; er.classList.add("on"); }
      else er.classList.remove("on");
    }
    var b = document.getElementById("saqContinuar");
    if(b) b.disabled = !ok;
    st.valor = ok ? v : 0;
  }

  function continuar(){
    var v = lerValor();            /* o valor e lido na hora, nao fica guardado do input */
    if(!(v >= MIN) || v > saldo() + 0.0001) { atualizarForm(); return; }
    st.valor = v;
    processando = false; clearTimeout(tProc);
    document.getElementById("rsMet").textContent = st.metodo === "Binance Pay" ? "BinancePay" : st.metodo;
    document.getElementById("rsConta").textContent = conta();
    document.getElementById("rsValor").textContent = usd(st.valor) + " USD";
    document.getElementById("rsRet").textContent = usd(st.valor) + " USD";
    document.getElementById("cfValor").textContent = usd(st.valor) + " USD";
    document.getElementById("cfMetodo").textContent = st.metodo === "Binance Pay" ? "BinancePay" : st.metodo;
    document.getElementById("cfConta").textContent = conta();
    document.getElementById("cfDev").textContent = dispositivo();
    document.getElementById("saqVerif").style.display = "flex";
    document.getElementById("saqConfirma").classList.remove("on");
    document.getElementById("saqCod").classList.remove("on");
    document.getElementById("saqMock").classList.remove("off");
    document.getElementById("saqCodIn").value = "";
    document.getElementById("saqCodEr").classList.remove("on");
    document.getElementById("saqOk").classList.remove("on");
    pintarCodigo();
    cod = String(Math.floor(100000 + Math.random() * 900000));
    var fo = document.getElementById("saqFone");
    if(fo) fo.textContent = "+55 \u00b7\u00b7\u00b7 " + conta().slice(-4);
    esconderNotif();
    ir("resumo");
    clearTimeout(tVerif); clearTimeout(tNotif);
    tVerif = setTimeout(function(){
      document.getElementById("saqVerif").style.display = "none";
      document.getElementById("saqConfirma").classList.add("on");
      tNotif = setTimeout(function(){ notificar(true); iniciarContagem(); }, 2400);
    }, 2000);
  }

  function pintarCodigo(){
    var iv = document.getElementById("saqCodIn");
    var v = String(iv.value || "").replace(/\D/g, "").slice(0, 6);
    iv.value = v;
    var bx = document.getElementById("saqBx");
    if(!bx) return v;
    var sp = bx.querySelectorAll(".b");
    for(var i = 0; i < sp.length; i++){
      sp[i].textContent = v[i] || "";
      sp[i].classList.toggle("on", v.length === i && v.length < 6);
    }
    return v;
  }

  function reenviar(){
    cod = String(Math.floor(100000 + Math.random() * 900000));
    var iv = document.getElementById("saqCodIn");
    iv.value = "";
    document.getElementById("saqCodEr").classList.remove("on");
    pintarCodigo();
    notificar(true);
    iniciarContagem();
  }

  function iniciarContagem(){
    var el = document.getElementById("saqContagem");
    if(!el) return;
    clearInterval(tCont);
    var s = 59;
    function pinta(){
      if(s > 0){
        el.textContent = "Get a new code in 00:" + (s < 10 ? "0" + s : s);
        el.classList.remove("on");
      } else {
        el.textContent = "Get a new code";
        el.classList.add("on");
      }
    }
    pinta();
    tCont = setInterval(function(){
      s--;
      if(s <= 0) clearInterval(tCont);
      pinta();
    }, 1000);
  }

  function focarCodigo(){
    var c = document.getElementById("saqCod");
    if(!c || !c.classList.contains("on")) return;
    var iv = document.getElementById("saqCodIn");
    try { c.scrollIntoView({ block: "center" }); } catch(e) {}
    try { iv.focus(); } catch(e) {}
  }

  function conferirCodigo(){
    var v = pintarCodigo();
    var er = document.getElementById("saqCodEr");
    if(er) er.classList.remove("on");
    if(v.length < 6) return;
    if(v === cod){
      esconderNotif();
      var ok = document.getElementById("saqOk");
      if(ok) ok.classList.add("on");
      setTimeout(function(){ ir("confirma"); }, 780);
    } else {
      var bx = document.getElementById("saqBx");
      if(er) er.classList.add("on");
      if(bx){ bx.classList.add("tremer"); setTimeout(function(){ bx.classList.remove("tremer"); }, 480); }
      setTimeout(function(){
        document.getElementById("saqCodIn").value = "";
        pintarCodigo();
        focarCodigo();
      }, 620);
    }
  }

  function notificar(forcar){
    var n = document.getElementById("saqNotif");
    if(!n) return;
    var cc = document.getElementById("saqNotifCod");
    if(cc) cc.textContent = cod;
    var cb = document.getElementById("saqCod");
    if(cb) cb.classList.add("on");
    var mk = document.getElementById("saqMock");
    if(mk) mk.classList.add("off");
    pintarCodigo();
    n.classList.add("on");
    clearTimeout(tNotif);
    tNotif = setTimeout(function(){ n.classList.remove("on"); }, 12000);
  }
  function esconderNotif(){
    var n = document.getElementById("saqNotif");
    if(n) n.classList.remove("on");
  }

  function abrirConfirma(){
    esconderNotif();
    ir("confirma");
  }

  function confirmar(){
    if(processando) return;
    processando = true;
    ir("proc");
    clearTimeout(tProc);
    tProc = setTimeout(function(){
      processando = false;
      ir("feito");
    }, 2800);
  }

  function rejeitar(){
    ir("resumo", true);
  }

  function concluir(){
    if(window.xnsTx) window.xnsTx.add("saq", st.valor, { metodo: st.metodo });
    fechar();
    if(empurrou){ empurrou = false; try { history.back(); } catch(e) {} }
    if(window.xnsPerfMostrar) window.xnsPerfMostrar();
    else { var tb = document.querySelector('.tab[data-pane="paneClosed"]'); if(tb) tb.click(); }
  }

  /* abre clicando em Withdraw na tela de contas */
  document.addEventListener("click", function(e){
    var l = e.target.closest ? e.target.closest(".action") : null;
    if(!l) return;
    var lbl = l.querySelector(".lbl");
    if(!lbl || lbl.textContent.trim() !== "Withdraw") return;
    e.preventDefault(); e.stopPropagation();
    abrir("lista");
  }, true);

  window.addEventListener("popstate", function(){
    var n = document.getElementById("saqNotif");
    if(n && n.classList.contains("on")){ esconderNotif(); return; }
    empurrou = false;
    if(raiz && raiz.classList.contains("on")) fechar();
  });

  window.xnsSaque = { abrir: abrir, fechar: fechar, escolher: escolher, saldo: saldo, conta: conta };
})();
