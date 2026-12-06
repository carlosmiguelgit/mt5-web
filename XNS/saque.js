/* Saque no padrao do app real: Withdrawal -> All payment methods -> Binance Pay.
   Saldo/ID vem do MT5 ao vivo (window.xnsSaldo e #accNo). */
(function(){
  var MIN = 10;                        /* minimo de saque */
  var raiz = null, atual = null, pilha = [], timerSaldo = null, empurrou = false;
  var st = { metodo: "Binance Pay", icone: "binance", conta: "", valor: 0 };

  var ICO = {
    /* logos oficiais (caminhos do Simple Icons / Tron / Ethereum) */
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
      + linhas.map(function(l){ return '<span class="mt">' + l + '</span>'; }).join("")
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
          ['Processing time <b>Instant</b>', 'Fee <b>0%</b>', 'Limits <b>10 - 10,000 USD</b>'])
      + cartao("PIX Payment", "pix", "",
          ['Processing time <b>Instant</b>', 'Fee <b>0%</b>', 'Limits <b>10 - 10,000 USD</b>'])
      + cartao("Online Bank", "banco", "Recommended",
          ['Processing time <b>Instant - 3 days</b>', 'Fee <b>0%</b>', 'Limits <b>15 - 1,000 USD</b>'])
      + cartao("Tether (USDT TRC20)", "usdttrc", "Recommended",
          ['Processing time <b>Instant - 15 minutes</b>', 'Fee <b>0%</b>', 'Limits <b>10 - 10,000,000 USD</b>'])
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

      + '<div class="scarregando" id="saqCarregando"><div class="spin"></div><div class="tx">Processing withdrawal…</div></div>';

    document.body.appendChild(raiz);

    /* folha que sobe no fim: "Withdrawal Completed" */
    var fim = document.createElement("div");
    fim.id = "saqfim";
    fim.innerHTML = '<div class="sdim"></div>'
      + '<div class="scardfim">'
      + '<div class="sfcheck"><svg viewBox="0 0 24 24" fill="none"><path d="M4.5 12.6l4.6 4.6L19.5 6.8" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>'
      + '<h2>Withdrawal Completed</h2>'
      + '<div class="sfval" id="saqFimVal"></div>'
      + '<div class="sfsta">Status: Completed · Synced to MT5</div>'
      + '<div class="sfrows" id="saqFimRows"></div>'
      + '<button class="sfbtn" id="saqFimOk">Done</button>'
      + '</div>';
    document.body.appendChild(fim);
    fim.addEventListener("click", function(e){
      if (e.target === fim || (e.target.id === "saqFimOk")) fecharFim();
    });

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
    try { history.pushState({ saq: 1 }, ""); empurrou = true; } catch(e) {}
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

  function doisDig(n){ return ("0" + n).slice(-2); }
  function dataTxt(d){
    return d.getFullYear() + "." + doisDig(d.getMonth()+1) + "." + doisDig(d.getDate())
      + " " + doisDig(d.getHours()) + ":" + doisDig(d.getMinutes()) + ":" + doisDig(d.getSeconds());
  }
  function moedaTxt(v){
    var s = Math.abs(Number(v) || 0).toFixed(2).split(".");
    return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ") + "." + s[1];
  }

  function enviar(){
    var c = (document.getElementById("saqContaInp") || {}).value || "";
    if(c.trim().length < 3){ document.getElementById("saqErroC").classList.add("on"); return; }
    st.conta = c.trim();
    var car = document.getElementById("saqCarregando");
    if(car) car.classList.add("on");
    setTimeout(function(){
      var ref = "BAL-" + Date.now() + "-" + (Math.floor(Math.random() * 900) + 100);
      var novo = Math.max(0, saldo() - st.valor);
      var quando = new Date();
      if(window.xnsTx) window.xnsTx.add("saq", st.valor, { ref: ref, metodo: st.metodo, destino: st.conta });
      if(car) car.classList.remove("on");
      abrirFim(ref, novo, quando);
    }, 1700);
  }

  function abrirFim(ref, novo, quando){
    var accNoTxt = (document.getElementById("accNo") || {}).textContent || ("# " + conta());
    var linhas = [
      ["Reference ID", ref],
      ["MT5 Account", "Standard " + accNoTxt.trim()],
      ["Payment Method", st.metodo === "Binance Pay" ? "BinancePay" : st.metodo],
      ["Destination", st.conta],
      ["Date & Time", dataTxt(quando)],
      ["New MT5 Balance", moedaTxt(novo) + " USD"]
    ];
    document.getElementById("saqFimVal").textContent = "-" + moedaTxt(st.valor) + " USD";
    document.getElementById("saqFimRows").innerHTML = linhas.map(function(l){
      return '<div class="sfr"><span class="k">' + l[0] + '</span><span class="v">' + esc(l[1]) + '</span></div>';
    }).join("");
    var fim = document.getElementById("saqfim");
    if(fim) fim.classList.add("on");
    fechar();
  }

  function fecharFim(){
    var fim = document.getElementById("saqfim");
    if(!fim || !fim.classList.contains("on")) return;
    fim.classList.remove("on");
    if(empurrou){ empurrou = false; try { history.back(); } catch(e) {} }
    var tb = document.querySelector('.tab[data-pane="paneClosed"]');
    if(tb) tb.click();
  }

  /* botao Withdraw do card da conta */
  document.addEventListener("click", function(e){
    var b = e.target.closest ? e.target.closest(".action") : null;
    if(!b) return;
    var lbl = b.querySelector(".lbl");
    if(lbl && lbl.textContent.trim() === "Withdraw"){ e.preventDefault(); abrir("lista"); }
  }, true);

  window.addEventListener("popstate", function(){
    var fim = document.getElementById("saqfim");
    if(fim && fim.classList.contains("on")){ empurrou = false; fim.classList.remove("on"); return; }
    empurrou = false;
    if(raiz && raiz.classList.contains("on")) fechar();
  });

  window.xnsSaque = { abrir: abrir, fechar: fechar, ir: ir, escolher: escolher, saldo: saldo, fim: abrirFim };
})();