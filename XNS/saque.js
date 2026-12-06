/* Saque: Withdraw -> All methods -> Binance Pay -> revisao -> enviado.
   Valores vem do MT5 ao vivo (window.xnsSaldo, publicado por ponte.js). */
(function(){
  var MIN = 10;                      /* minimo de saque, como no app */
  var raiz = null, atual = null, pilha = [], st = { valor: "", conta: "" };

  var ICO = {
    pix: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#32BCAD"/>'
       + '<g fill="#fff"><path d="M20 8.6l5.2 5.2-2 2L20 12.6l-3.2 3.2-2-2z"/>'
       + '<path d="M20 31.4l-5.2-5.2 2-2L20 27.4l3.2-3.2 2 2z"/>'
       + '<path d="M8.6 20l5.2-5.2 2 2L12.6 20l3.2 3.2-2 2z"/>'
       + '<path d="M31.4 20l-5.2 5.2-2-2L27.4 20l-3.2-3.2 2-2z"/></g></svg>',
    binance: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#F0B90B"/>'
       + '<g fill="#181A20"><path d="M20 11.2l3.6 3.6-3.6 3.6-3.6-3.6z"/>'
       + '<path d="M20 21.6l3.6 3.6-3.6 3.6-3.6-3.6z"/>'
       + '<path d="M11.2 20l3.6-3.6 3.6 3.6-3.6 3.6z"/>'
       + '<path d="M21.6 20l3.6-3.6 3.6 3.6-3.6 3.6z"/>'
       + '<path d="M20 18.4l1.6 1.6-1.6 1.6-1.6-1.6z"/></g></svg>',
    usdt: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#26A17B"/>'
       + '<g fill="#fff"><rect x="13" y="11.5" width="14" height="3" rx="1.5"/><rect x="18.6" y="13" width="2.8" height="15" rx="1.4"/>'
       + '<rect x="14.4" y="16.4" width="11.2" height="2.6" rx="1.3"/><rect x="12.6" y="24.6" width="14.8" height="2.6" rx="1.3"/></g></svg>',
    banco: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#EEF1F3"/>'
       + '<g fill="#5c6368"><path d="M20 10l9 5.2v2.2H11v-2.2z"/><rect x="12.4" y="19.2" width="2.6" height="8"/><rect x="18.7" y="19.2" width="2.6" height="8"/>'
       + '<rect x="25" y="19.2" width="2.6" height="8"/><rect x="10.6" y="28.4" width="18.8" height="2.4" rx="1.2"/></g></svg>'
  };

  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function num(v){ return (typeof v === "number" && isFinite(v)) ? v : 0; }
  function usd(v){ return (Math.round(v * 100) / 100).toFixed(2); }

  function saldo(){
    var s = window.xnsSaldo || {};
    if (typeof s.bal === "number") return { bal: s.bal, flut: num(s.flut), disp: s.bal + num(s.flut) };
    var t = (document.getElementById("acctBal") || {}).textContent || "0";
    var v = Number(t.replace(/[^0-9.]/g, "")) || 0;
    return { bal: v, flut: 0, disp: v };
  }

  function metodHtml(nome, tipo, sub, tag){
    return '<button class="smet" data-metodo="' + nome + '">'
      + '<span class="lg">' + ICO[tipo] + '</span>'
      + '<span class="tx"><span class="n">' + nome + (tag ? '<span class="stag">' + tag + '</span>' : '') + '</span>'
      + '<span class="s">' + sub + '</span></span>'
      + '<svg class="ch" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      + '</button>';
  }

  function montar(){
    if (raiz) return raiz;
    raiz = document.createElement("div");
    raiz.id = "saq";
    raiz.innerHTML =
      /* ---- 1: carteira / metodos ---- */
      '<section class="saqp" data-p="metodos">'
      + '<div class="shead"><button class="sback" data-voltar><svg viewBox="0 0 20 20" fill="none"><path d="M12.5 4L6.5 10l6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
      + '<h1>Withdraw</h1><span class="vazio"></span></div>'
      + '<div class="scorpo">'
      + '<div class="sdisp">Available to withdraw</div>'
      + '<div class="svalor" id="saqDisp">0.00<small>USD</small></div>'
      + '<div class="scard"><span class="sbadge">MT5</span><span class="lt"><span class="a">Standard # 75101773</span>'
      + '<span class="b">USD · Trading account</span></span></div>'
      + '<div class="stit">Select a payment method</div>'
      + '<div class="slista">'
      + metodHtml("PIX Payment", "pix", "Instant · Fee 0%")
      + metodHtml("Binance Pay", "binance", "Instant · Fee 0%")
      + '</div>'
      + '<button class="sall" data-ir="todos">All methods</button>'
      + '<p class="snota">Withdrawals are free of charge. Withdrawals can only be sent to a payment account registered in your name.</p>'
      + '</div></section>'

      /* ---- 2: todos os metodos ---- */
      + '<section class="saqp" data-p="todos">'
      + '<div class="shead"><button class="sback" data-voltar><svg viewBox="0 0 20 20" fill="none"><path d="M12.5 4L6.5 10l6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
      + '<h1>Withdraw</h1><span class="vazio"></span></div>'
      + '<div class="scorpo">'
      + '<div class="stit" style="margin-top:6px">All payment methods</div>'
      + '<div class="slista">'
      + metodHtml("PIX Payment", "pix", "Instant · Fee 0%")
      + metodHtml("Binance Pay", "binance", "Instant · Fee 0%")
      + metodHtml("USDT (TRC20)", "usdt", "Instant · Fee 0%")
      + metodHtml("Bank transfer", "banco", "1–3 business days · Fee 0%")
      + '</div>'
      + '<p class="snota">Only methods available for your region and account are shown.</p>'
      + '</div></section>'

      /* ---- 3: formulario Binance Pay ---- */
      + '<section class="saqp" data-p="form">'
      + '<div class="shead"><button class="sback" data-voltar><svg viewBox="0 0 20 20" fill="none"><path d="M12.5 4L6.5 10l6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
      + '<h1>Withdraw to Binance Pay</h1><span class="vazio"></span></div>'
      + '<div class="scorpo">'
      + '<div class="scard" style="margin-bottom:18px"><span class="lg" style="width:36px;height:36px">' + ICO.binance + '</span>'
      + '<span class="lt"><span class="a">Binance Pay</span><span class="b" id="saqDisp2">Available 0.00 USD</span></span></div>'
      + '<div class="scampo"><label>Amount</label>'
      + '<div class="sinput" id="saqBoxV"><input id="saqValor" type="text" inputmode="decimal" placeholder="0.00" autocomplete="off"><span class="uf">USD</span></div>'
      + '<div class="serro" id="saqErroV">Enter an amount between 10.00 and 0.00 USD</div></div>'
      + '<div class="satals"><button data-pct="25">25%</button><button data-pct="50">50%</button><button data-pct="100">100%</button></div>'
      + '<div class="scampo"><label>Binance Pay account</label>'
      + '<div class="sinput" id="saqBoxC"><input id="saqConta" type="text" inputmode="email" placeholder="Email or phone" autocomplete="off"></div>'
      + '<div class="sdica">Enter the email or phone number linked to your Binance account. It must be in your name.</div>'
      + '<div class="serro" id="saqErroC">Enter your Binance Pay account</div></div>'
      + '<div class="sinfo"><b>Instant</b> · Fee <b>0.00 USD</b><br>Withdrawals to Binance Pay are processed immediately after approval.</div>'
      + '</div>'
      + '<div class="srodape"><button class="sbtn azul" id="saqContinuar" disabled>Continue</button></div></section>'

      /* ---- 4: revisao ---- */
      + '<section class="saqp" data-p="rev">'
      + '<div class="shead"><button class="sback" data-voltar><svg viewBox="0 0 20 20" fill="none"><path d="M12.5 4L6.5 10l6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
      + '<h1>Confirm withdrawal</h1><span class="vazio"></span></div>'
      + '<div class="scorpo">'
      + '<div class="srev">'
      + '<div class="li"><span class="k">Amount</span><span class="v" id="saqRValor">0.00 USD</span></div>'
      + '<div class="li"><span class="k">Method</span><span class="v">Binance Pay</span></div>'
      + '<div class="li"><span class="k">To account</span><span class="v" id="saqRConta">—</span></div>'
      + '<div class="li"><span class="k">Fee</span><span class="v">0.00 USD</span></div>'
      + '<div class="li"><span class="k">You receive</span><span class="v g" id="saqRRecebe">0.00 USD</span></div>'
      + '</div>'
      + '<p class="snota">By continuing you confirm the account details are correct. Withdrawals to a third-party account may be rejected.</p>'
      + '</div>'
      + '<div class="srodape"><button class="sbtn azul" id="saqConfirmar">Confirm</button></div></section>'

      /* ---- 5: enviado ---- */
      + '<section class="saqp" data-p="ok">'
      + '<div class="shead"><span class="vazio"></span><h1></h1><span class="vazio"></span></div>'
      + '<div class="sok">'
      + '<div class="cir"><svg viewBox="0 0 24 24" fill="none"><path d="M5 12.5l4.2 4.2L19 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>'
      + '<h2>Withdrawal submitted</h2>'
      + '<p id="saqOkTxt">Your request is being processed.</p>'
      + '<button class="sbtn azul" id="saqFechar" style="max-width:280px">Back to Accounts</button>'
      + '</div></section>';

    document.body.appendChild(raiz);

    raiz.addEventListener("click", function(e){
      var b = e.target.closest ? e.target.closest("button") : null;
      if(!b) return;
      if(b.hasAttribute("data-voltar")){ voltar(); return; }
      if(b.hasAttribute("data-ir")){ ir(b.getAttribute("data-ir")); return; }
      if(b.hasAttribute("data-metodo")){ escolher(b.getAttribute("data-metodo")); return; }
      if(b.hasAttribute("data-pct")){ pct(Number(b.getAttribute("data-pct"))); return; }
      if(b.id === "saqContinuar"){ revisar(); return; }
      if(b.id === "saqConfirmar"){ enviar(); return; }
      if(b.id === "saqFechar"){ fechar(); return; }
    });

    var iv = document.getElementById("saqValor");
    if(iv){
      iv.addEventListener("input", function(){
        var t = iv.value.replace(/[^0-9.,]/g, "").replace(",", ".");
        var p = t.split(".");
        if(p.length > 1) t = p[0] + "." + p[1].slice(0,2);
        iv.value = t;
        checar();
      });
      iv.addEventListener("focus", function(){ document.getElementById("saqBoxV").classList.add("foco"); });
      iv.addEventListener("blur", function(){ document.getElementById("saqBoxV").classList.remove("foco"); });
    }
    var ic = document.getElementById("saqConta");
    if(ic){
      ic.addEventListener("input", checar);
      ic.addEventListener("focus", function(){ document.getElementById("saqBoxC").classList.add("foco"); });
      ic.addEventListener("blur", function(){ document.getElementById("saqBoxC").classList.remove("foco"); });
    }
    return raiz;
  }

  function pag(nome){ return raiz.querySelector('.saqp[data-p="' + nome + '"]'); }

  function ir(nome, voltando){
    var alvo = pag(nome);
    if(!alvo || alvo === atual) return;
    var antes = atual;
    raiz.querySelectorAll(".saqp").forEach(function(s){ s.classList.remove("on"); });
    if(!voltando && antes) pilha.push(antes.getAttribute("data-p"));
    alvo.classList.add("on");
    alvo.classList.remove("volta");
    if(voltando){ void alvo.offsetWidth; alvo.classList.add("volta"); }
    atual = alvo;
    var sc = alvo.querySelector(".scorpo"); if(sc) sc.scrollTop = 0;
  }

  function voltar(){
    if(atual && atual.getAttribute("data-p") === "ok"){ fechar(); return; }
    var nome = pilha.pop();
    if(!nome){ fechar(); return; }
    ir(nome, true);
  }

  var timerSaldo = null;

  function abrir(nome){
    montar();
    raiz.classList.add("on");
    try { history.pushState({ saq: 1 }, ""); } catch(e) {}
    clearInterval(timerSaldo);
    timerSaldo = setInterval(atualizarSaldo, 2000);
    raiz.querySelectorAll(".saqp").forEach(function(s){ s.classList.remove("on"); });
    atual = null; pilha = [];
    atual = pag(nome || "metodos");
    atual.classList.add("on");
    st.valor = ""; st.conta = "";
    var iv = document.getElementById("saqValor"), ic = document.getElementById("saqConta");
    if(iv) iv.value = ""; if(ic) ic.value = "";
    document.getElementById("saqErroV").classList.remove("on");
    document.getElementById("saqErroC").classList.remove("on");
    atualizarSaldo();
    checar();
  }

  function fechar(){
    if(!raiz) return;
    clearInterval(timerSaldo);
    raiz.classList.remove("on");
    raiz.querySelectorAll(".saqp").forEach(function(s){ s.classList.remove("on"); });
    atual = null; pilha = [];
  }

  function atualizarSaldo(){
    var s = saldo();
    var a = document.getElementById("saqDisp");
    if(a) a.innerHTML = usd(s.disp) + "<small>USD</small>";
    var b = document.getElementById("saqDisp2");
    if(b) b.textContent = "Available " + usd(s.disp) + " USD";
    var e = document.getElementById("saqErroV");
    if(e) e.textContent = "Enter an amount between " + usd(MIN) + " and " + usd(s.disp) + " USD";
  }

  function escolher(nome){
    if(nome !== "Binance Pay"){
      /* os outros metodos so mostram o aviso de indisponivel, sem quebrar o fluxo */
      return;
    }
    ir("form");
    atualizarSaldo();
  }

  function pct(p){
    var s = saldo(), v = Math.floor(s.disp * p) / 100;
    var iv = document.getElementById("saqValor");
    iv.value = usd(Math.max(0, v));
    checar();
  }

  function lerValor(){
    var iv = document.getElementById("saqValor");
    var v = Number(String(iv.value).replace(",", "."));
    return isFinite(v) ? Math.round(v * 100) / 100 : 0;
  }

  function checar(){
    var s = saldo(), v = lerValor(), c = document.getElementById("saqConta").value.trim();
    var okV = v >= MIN && v <= s.disp + 0.0001;
    var okC = c.length >= 3;
    document.getElementById("saqErroV").classList.toggle("on", lerValor() > 0 && !okV);
    document.getElementById("saqErroC").classList.toggle("on", false);
    var b = document.getElementById("saqContinuar");
    b.disabled = !(okV && okC);
    st.valor = okV ? usd(v) : "";
    st.conta = c;
  }

  function revisar(){
    var v = lerValor();
    document.getElementById("saqRValor").textContent = usd(v) + " USD";
    document.getElementById("saqRConta").textContent = st.conta;
    document.getElementById("saqRRecebe").textContent = usd(v) + " USD";
    ir("rev");
  }

  function enviar(){
    var v = lerValor(), c = st.conta || document.getElementById("saqConta").value.trim();
    var t = document.getElementById("saqOkTxt");
    if(t) t.innerHTML = usd(v) + " USD will be sent to <b>" + esc(c) + "</b> via Binance Pay.<br>You will receive a confirmation by email.";
    ir("ok");
  }

  /* botao Withdraw do card */
  document.addEventListener("click", function(e){
    var b = e.target.closest ? e.target.closest(".action") : null;
    if(!b) return;
    var lbl = b.querySelector(".lbl");
    if(lbl && lbl.textContent.trim() === "Withdraw"){ e.preventDefault(); abrir("metodos"); }
  }, true);

  /* botao voltar do aparelho fecha a tela de saque */
  window.addEventListener("popstate", function(){
    if(raiz && raiz.classList.contains("on")) fechar();
  });

  window.xnsSaque = { abrir: abrir, fechar: fechar, ir: ir, saldo: saldo };
})();
