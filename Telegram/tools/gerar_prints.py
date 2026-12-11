# Gera 30 prints do app EWUS (EUS) para o grupo do Telegram.
# Cada print: conta diferente (9 digitos, 7 ou 5 na frente), par diferente,
# saldo = 20 + o que a pessoa fez, e a aba Closed com as entradas do dia.
import json, os, random, math
from datetime import datetime, timedelta
from playwright.sync_api import sync_playwright

SAIDA = r"D:\mt5web\Telegram\assets\prints"
os.makedirs(SAIDA, exist_ok=True)

VALORES = [100, 100, 300, 300, 300, 500, 500, 500, 500, 1000,
           1000, 1000, 1200, 1340, 1500, 1630, 2140, 2870, 3540, 4730]

PARES = [("BTCUSD", 96000), ("XAUUSD", 2650), ("EURUSD", 1.085), ("US30", 43500),
         ("NAS100", 21000), ("ETHUSD", 3400), ("GBPUSD", 1.272), ("USDJPY", 154.2),
         ("SPX500", 5800), ("XAGUSD", 31.5), ("AUDUSD", 0.652), ("USDCAD", 1.392),
         ("USOIL", 71.4), ("GER40", 19800), ("NZDCAD", 0.842), ("BTCUSD", 96300),
         ("XAUUSD", 2648), ("EURUSD", 1.084), ("NAS100", 21060), ("GBPJPY", 196.1),
         ("US30", 43560), ("XAGUSD", 31.6), ("ETHUSD", 3412), ("AUDUSD", 0.651),
         ("XAUUSD", 2652), ("BTCUSD", 95800), ("NAS100", 20980), ("EURUSD", 1.086),
         ("US30", 43440), ("XAUUSD", 2646)]

random.seed(20261211)


def conta_unica(usadas):
    while True:
        ini = random.choice(["7", "5"])
        n = ini + "".join(str(random.randint(0, 9)) for _ in range(8))
        if n not in usadas:
            usadas.add(n)
            return n


def partes(total):
    """Quebra o total do dia em 2 a 4 entradas com centavos."""
    k = random.choice([2, 3, 3, 4])
    peso = [random.uniform(0.6, 1.6) for _ in range(k)]
    s = sum(peso)
    vals = [round(total * p / s, 2) for p in peso]
    vals[-1] = round(total - sum(vals[:-1]), 2)
    if vals[-1] <= 0:
        vals[0] += vals[-1]
        vals[-1] = 0.01
    return vals


def estado(v, par, preco, conta, agora):
    hist = []
    for i, lucro in enumerate(partes(v)):
        t = agora - timedelta(minutes=random.randint(12, 300))
        if random.random() < 0.5:
            e = preco
            c = preco * (1.0007 if i % 2 == 0 else 0.9993)
        else:
            e = preco
            c = preco * (1.0006 if i % 2 else 0.9994)
        hist.append({"s": par, "d": 1 if i % 2 == 0 else -1, "p": round(lucro, 2),
                     "v": random.choice([0.10, 0.20, 0.50, 1.00, 0.30]),
                     "e": round(e, 5), "c": round(c, 5),
                     "t": int(t.timestamp() * 1000)})
    hist.sort(key=lambda x: x["t"])
    return {
        # o saldo e exatamente o resultado do dia: 100, 300, 500, 1.000 ou o valor quebrado
        "bal": float(v),
        "pos": [],
        "hist": hist,
        "conta": conta,
        "cmd": "start",
        "stp": "",
        "prg": None,
        "limpT": 0,
    }


usadas = set()
tarefas = []
for i, v in enumerate(VALORES):
    par, preco = PARES[i]
    tarefas.append({
        "idx": i + 1,
        "v": v,
        "par": par,
        "st": estado(v, par, preco, conta_unica(usadas), datetime.now()),
    })

with sync_playwright() as p:
    nav = p.chromium.launch()
    # uma pagina nova por print: depois de congelar a leitura o app nao volta a
    # desenhar, entao reaproveitar a pagina fazia todos os prints sairem com o
    # saldo do primeiro (era o 100 aparecendo em tudo)
    for t in tarefas:
        pg = nav.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        pg.add_init_script("""
          window.__st = %s;
          window.fetch = () => Promise.resolve({text: () => Promise.resolve(JSON.stringify(window.__st))});
          window.EWUS = {estado: () => JSON.stringify(window.__st), conta: ()=>{},
                         comando: ()=>{}, comandoTok: ()=>{}, abrirMT5: ()=>{}, pararTudo: ()=>{}};
        """ % json.dumps(t["st"]))
        pg.goto("file:///D:/mt5web/EWUS/index.html")
        pg.wait_for_timeout(500)
        pg.evaluate("""(st) => {
          var m = document.querySelectorAll('.bal .mini b');
          if (m[1]) m[1].textContent = st.hist.length ? st.hist[0].s : 'BTCUSD';
          var q = document.getElementById('st');
          q.className = 'pill run'; q.lastChild.textContent = 'Running';
          document.getElementById('bStart').disabled = true;
          document.getElementById('bStop').disabled = false;
          document.getElementById('bPause').disabled = false;
          document.querySelector('button[data-t="live"]').click();
        }""", t["st"])
        pg.wait_for_timeout(400)
        # congela antes de escrever o rotulo: a atualizacao de 250ms devolvia
        # o numero real e o print saia com 0 ou 1 no Closed
        pg.evaluate("() => { window.fetch = () => new Promise(function(){}); }")
        pg.wait_for_timeout(120)
        pg.evaluate("() => { document.getElementById('nc').textContent='150+'; document.getElementById('nl').textContent='0'; }")
        pg.wait_for_timeout(60)
        saldo = pg.locator('.bal .bv').inner_text()
        abas = " | ".join(pg.locator('.tabs').inner_text().split())
        pg.locator(".app").screenshot(path=os.path.join(SAIDA, "p%02d.jpg" % t["idx"]),
                                      type="jpeg", quality=84)
        print("p%02d.jpg  valor=%-5d saldo=%-12s abas=%s" % (t["idx"], t["v"], saldo, abas))
        pg.close()
    nav.close()

meta = [{"v": t["v"], "img": "prints/p%02d.jpg" % t["idx"]} for t in tarefas]
print(json.dumps(meta))
