/* Saque no padrao do app real: Withdrawal -> All payment methods -> Binance Pay.
   Saldo/ID vem do MT5 ao vivo (window.xnsSaldo e #accNo). */
(function(){
  var MIN = 10;                        /* minimo de saque */
  var raiz = null, atual = null, pilha = [], timerSaldo = null;
  var st = { metodo: "Binance Pay", icone: "binance", conta: "", valor: 0 };

  var ICO = {
    binance: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#F0B90B"/>'
      + '<g fill="#181A20"><path d="M20 11.2l3.6 3.6-3.6 3.6-3.6-3.6z"/>'
      + '<path d="M20 21.6l3.6 3.6-3.6 3.6-3.6-3.6z"/>'
      + '<path d="M11.2 20l3.6-3.6 3.6 3.6-3.6 3.6z"/>'
      + '<path d="M21.6 20l3.6-3.6 3.6 3.6-3.6 3.6z"/>'
      + '<path d="M20 18.4l1.6 1.6-1.6 1.6-1.6-1.6z"/></g></svg>',
    pix: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#32BCAD"/>'
      + '<g fill="#fff"><path d="M20 8.6l5.2 5.2-2 2L20 12.6l-3.2 3.2-2-2z"/>'
      + '<path d="M20 31.4l-5.2-5.2 2-2L20 27.4l3.2-3.2 2 2z"/>'
      + '<path d="M8.6 20l5.2-5.2 2 2L12.6 20l3.2 3.2-2 2z"/>'
      + '<path d="M31.4 20l-5.2 5.2-2-2L27.4 20l-3.2-3.2 2-2z"/></g></svg>',
    banco: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#141d22"/>'
      + '<rect x="9" y="15" width="22" height="12" rx="2.4" fill="#F0B90B"/>'
      + '<circle cx="15" cy="21" r="2.6" fill="#141d22"/><path d="M21 17.5h7v2.2h-7z" fill="#141d22" opacity=".85"/>'
      + '<path d="M21 22h5v2h-5z" fill="#141d22" opacity=".55"/></svg>',
    usdt: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#fff"/>'
      + '<circle cx="19" cy="19" r="12.6" fill="#26A17B"/>'
      + '<g fill="#fff"><rect x="13.4" y="12.6" width="11.2" height="2.4" rx="1.2"/>'
      + '<rect x="17.9" y="14" width="2.2" height="11.6" rx="1.1"/>'
      + '<rect x="14.4" y="17" width="9.2" height="2.1" rx="1.05"/>'
      + '<rect x="13" y="23.6" width="12" height="2.1" rx="1.05"/></g>'
      + '<circle cx="30" cy="30" r="7.4" fill="#EF0027"/><circle cx="30" cy="30" r="6" fill="#fff" opacity=".12"/>'
      + '<path d="M30 25.8l4.2 6.4h-8.4z" fill="#fff"/></svg>'
  };

  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function num(v){ return (typeof v === "number" && isFinite(v)) ? v : 0; }
  function usd(v){ return (Math.round(v * 100) / 100).toFixed(2); }
  function saldo(){
    var s = window.xnsSaldo || {};
    if (typeof s.bal === "number") return s.bal + num(s.flut);
    var t = (document.getElementById("acctBal") || {}).textContent || "0";
    return Number(t.replace(/[^0-9.]/g, "")) || 0;
  }
  function conta(){
    var el = document.getElementById("accNo");
    var m = el ? String(el.textContent).match(/\d{5,}/) : null;
    return m ? m[0] : "75101773";
  }

  function cartao(nome, icone, tags, linhas){
    return '<button class="scardm" data-metodo="' + nome + '" data-icone="' + icone + '">'
      + '<span class="top"><span class="lg">' + ICO[icone] + '</span><span><span class="nm">' + nome + '</span>'
      + (tags ? '<span class="rec" style="display:block">' + tags + '</span>' : '')
      + '</span></span>'
      + linhas.map(function(l){ return '<div class="mt">' + l + '</div>'; }).join("")
      + '</button>';
  }

  function chevron(){ return '<svg class="ch" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  function fecharX(){ return '<button class="sx" data-fechar aria-label="Close"><svg viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg></button>'; }

  function montar(){
    if (raiz) return raiz;
    raiz = document.createElement("div");
    raiz.id = "saq";
    raiz.innerHTML =
      '<section class="saqp" data-p="lista"><div class="scorpo">'
      + fecharX()
      + '<h1 class="stitle">Withdrawal</h1>'
      + '<div class="ssub">All payment methods</div>'
      + cartao("Binance Pay", "binance", "Recommended",
          ['Processing time <b>Instant</b>', 'Fee <b>0 %</b>', 'Limits <b>10 - 10,000 USD</b>'])
      + cartao("PIX Payment", "pix", "",
          ['Processing time <b>Instant</b>', 'Fee <b>0 %</b>', 'Limits <b>10 - 10,000 USD</b>'])
      + cartao("Online Bank", "banco", "Recommended",
          ['Processing time <b>Instant - 3 days</b>', 'Fee <b>0 %</b>', 'Limits <b>15 - 1,000 USD</b>'])
      + cartao("Tether (USDT TRC20)", "usdt", "Recommended",
          ['Processing time <b>Instant - 15 minutes</b>', 'Fee <b>0 %</b>', 'Limits <b>10 - 10,000,000 USD</b>'])
      + '</div></section>'

      + '<section class="saqp" data-p="form"><div class="scorpo">'
      + fecharX()
      + '<button class="slink" data-link="lista">See all payment methods</button>'
      + '<div class="slbl">Payment method</div>'
      + '<div class="ssel"><span class="lg" id="saqIco"></span><span class="tx" id="saqMet"></span>' + chevron() + '</div>'
      + '<div class="slbl">Currency</div>'
      + '<div class="ssel dim"><span class="tx">USD</span>' + chevron() + '</div>'
      + '<div class="slbl">From account</div>'
      + '<div class="ssel"><span class="mt5">MT5</span><span class="tx" id="saqContaId"></span><span class="rt" id="saqAccBal"></span>' + chevron() + '</div>'
      + '<div class="slbl">Amount</div>'
      + '<div class="samount"><input id="saqValor" type="text" inputmode="decimal" placeholder="0.00" autocomplete="off"><span class="uf">USD</span></div>'
      + '<div class="strack"><i id="saqFill"></i></div>'
      + '<div class="serro" id="saqErroV"></div>'
      + '<div class="sbox"><div class="k">To be withdrawn</div><div class="v" id="saqRet">0.00 USD</div></div>'
      + '<div class="sbt"><button id="saqContinuar" disabled>Continue</button></div>'
      + '<div class="sterms"><div class="h">Terms</div>'
      + '<div class="li"><span>Average payment time</span><b>Instant</b></div>'
      + '<div class="li"><span>Fee</span><b>0%</b></div></div>'
      + '</div></section>'

      + '<section class="saqp" data-p="conta"><div class="scorpo">'
      + fecharX()
      + '<h1 class="stitle" style="font-size:22px;line-height:28px;margin-top:6px" id="saqContaTit">Binance Pay account</h1>'
      + '<div class="ssub" style="font-size:13.5px;font-weight:400;color:#8d9299;margin:4px 0 18px" id="saqContaSub"></div>'
      + '<div class="slbl">Account</div>'
      + '<div class="sinp" id="saqBoxConta"><input id="saqContaInp" type="text" inputmode="email" placeholder="Email or phone" autocomplete="off"></div>'
      + '<div class="sdica">Enter the email or phone number linked to your account. It must be in your name.</div>'
      + '<div class="serro" id="saqErroC">Enter your account</div>'
      + '<div class="sbox"><div class="k">To be withdrawn</div><div class="v" id="saqRet2">0.00 USD</div></div>'
      + '<div class="sbt"><button id="saqConfirmar" disabled>Continue</button></div>'
      + '</div></section>'

      + '<section class="saqp" data-p="ok"><div class="scorpo" style="display:flex;flex-direction:column">'
      + fecharX()
      + '<div class="sok">'
      + '<div class="cir"><svg viewBox="0 0 24 24" fill="none"><path d="M5 12.5l4.2 4.2L19 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>'
      + '<h2>Withdrawal submitted</h2>'
      + '<p id="saqOkTxt"></p>'
      + '<button data-fechar-ok>Back to Accounts</button>'
      + '</div></div></section>';

    document.body.appendChild(raiz);

    raiz.addEventListener("click", function(e){
      var b = e.target.closest ? e.target.closest("button") : null;
      if(!b) return;
      if(b.hasAttribute("data-fechar") || b.hasAttribute("data-fechar-ok")){ fechar(); return; }
      if(b.hasAttribute("data-link")){ ir(b.getAttribute("data-link"), true); return; }
      if(b.hasAttribute("data-metodo")){ escolher(b.getAttribute("data-metodo"), b.getAttribute("data-icone")); return; }
      if(b.id === "saqContinuar"){ ir("conta"); return; }
      if(b.id === "saqConfirmar"){ enviar(); return; }
    });

    var iv = document.getElementById("saqValor");
    iv.addEventListener("input", function(){
      var t = iv.value.replace(/[^0-9.,]/g, "").replace(",", ".");
      var p = t.split(".");
      if(p.length > 1) t = p[0] + "." + p[1].slice(0,2);
      iv.value = t;
      atualizarForm();
    });
    var ic = document.getElementById("saqContaInp");
    ic.addEventListener("input", atualizarConta);
    ic.addEventListener("focus", function(){ document.getElementById("saqBoxConta").classList.add("foco"); });
    ic.addEventListener("blur", function(){ document.getElementById("saqBoxConta").classList.remove("foco"); });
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

  function abrir(nome){
    montar();
    try { history.pushState({ saq: 1 }, ""); } catch(e) {}
    clearInterval(timerSaldo);
    timerSaldo = setInterval(atualizarSaldo, 2000);
    raiz.classList.add("on");
    raiz.querySelectorAll(".saqp").forEach(function(s){ s.classList.remove("on"); });
    atual = null; pilha = [];
    st.conta = ""; st.valor = 0;
    document.getElementById("saqValor").value = "";
    document.getElementById("saqContaInp").value = "";
    ir(nome || "lista");
    atualizarSaldo();
    atualizarForm();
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
    var b = document.getElementById("saqAccBal");
    if(b) b.textContent = usd(s) + " USD";
    var id = document.getElementById("saqContaId");
    if(id) id.textContent = conta();
    atualizarForm();
  }

  function escolher(nome, icone){
    st.metodo = nome; st.icone = icone || "binance";
    document.getElementById("saqMet").textContent = nome;
    document.getElementById("saqIco").innerHTML = ICO[st.icone] || ICO.binance;
    document.getElementById("saqContaTit").textContent = nome === "Binance Pay" ? "Binance Pay account" : "Account details";
    document.getElementById("saqContaSub").textContent = nome === "Binance Pay"
      ? "Withdraw to your Binance Pay wallet"
      : "Withdraw to your " + nome + " account";
    ir("form");
    atualizarForm();
  }

  function lerValor(){
    var iv = document.getElementById("saqValor");
    var v = Number(String(iv.value).replace(",", "."));
    return isFinite(v) ? Math.round(v * 100) / 100 : 0;
  }

  function atualizarForm(){
    var disp = saldo(), v = lerValor();
    var ret = document.getElementById("saqRet");
    if(ret) ret.textContent = usd(v) + " USD";
    var fill = document.getElementById("saqFill");
    if(fill) fill.style.width = Math.min(100, disp > 0 ? (v / disp) * 100 : 0) + "%";
    var er = document.getElementById("saqErroV");
    var ok = v >= MIN && v <= disp + 0.0001;
    if(er){
      if(v > 0 && v < MIN) { er.textContent = "Minimum withdrawal is " + usd(MIN) + " USD"; er.classList.add("on"); }
      else if(v > disp) { er.textContent = "Amount exceeds your available balance (" + usd(disp) + " USD)"; er.classList.add("on"); }
      else er.classList.remove("on");
    }
    var b = document.getElementById("saqContinuar");
    if(b) b.disabled = !ok;
    st.valor = ok ? v : 0;
    var r2 = document.getElementById("saqRet2");
    if(r2) r2.textContent = usd(st.valor) + " USD";
    atualizarConta();
  }

  function atualizarConta(){
    var c = (document.getElementById("saqContaInp") || {}).value || "";
    var b = document.getElementById("saqConfirmar");
    if(b) b.disabled = !(c.trim().length >= 3 && st.valor >= MIN);
    var e = document.getElementById("saqErroC");
    if(e && c.trim().length >= 3) e.classList.remove("on");
  }

  function enviar(){
    var c = (document.getElementById("saqContaInp") || {}).value || "";
    if(c.trim().length < 3){ document.getElementById("saqErroC").classList.add("on"); return; }
    st.conta = c.trim();
    var t = document.getElementById("saqOkTxt");
    if(t) t.innerHTML = usd(st.valor) + " USD will be sent to <b>" + esc(st.conta) + "</b> via " + esc(st.metodo) + ".";
    ir("ok");
  }

  /* botao Withdraw do card da conta */
  document.addEventListener("click", function(e){
    var b = e.target.closest ? e.target.closest(".action") : null;
    if(!b) return;
    var lbl = b.querySelector(".lbl");
    if(lbl && lbl.textContent.trim() === "Withdraw"){ e.preventDefault(); abrir("lista"); }
  }, true);

  window.addEventListener("popstate", function(){
    if(raiz && raiz.classList.contains("on")) fechar();
  });

  window.xnsSaque = { abrir: abrir, fechar: fechar, ir: ir, escolher: escolher, saldo: saldo };
})();
