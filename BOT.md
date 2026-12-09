# EWUS EA - Modos de operacao do bot

Este arquivo explica as duas formas de o bot operar e como ligar e desligar
cada uma sem mexer no resto do MetaTrader.

Arquivo que manda: `index.html` (a pagina do MetaTrader).

---

## 1. Alavancagem (lote progressivo) - LIGA/DESLIGA

Ponto unico de controle, perto do `BOTCFG`:

```js
/* ===== Estrategia de alavancagem (lote progressivo) =====
   ALAVANCAGEM = true  -> lote progressivo: 0,01 a cada US$ 20 de balance
   ALAVANCAGEM = false -> lote FIXO 0,01, fechando 25 centavos por ordem
   Para trocar: mude a linha abaixo e publique. */
var ALAVANCAGEM = false;
```

### Como funciona cada modo

| | `ALAVANCAGEM = false` (padrao) | `ALAVANCAGEM = true` |
|---|---|---|
| Lote | sempre **0,01** | 0,01 por cada US$ 20 de saldo (20=0,01 / 40=0,02 / 60=0,03 ...) |
| Resultado por ordem | **+0,25** (25 pontos x 0,01) | 0,25 x numero de lotes (ex.: 0,09 -> 2,25) |
| Depende do saldo? | nao | sim, o lote cresce junto com o saldo |
| Funcao que calcula | `botVol()` devolve `0,01` fixo | `botVol()` chama `botVolAlavancagem()` |

A meta de fechamento e calculada por `botMetaPL(q)`: com a alavancagem
desligada ela devolve **0,25 sempre**; ligada, devolve `0,25` por cada `0,01`
de lote da ordem (0,01 -> 0,25 / 0,02 -> 0,50 / 0,03 -> 0,75 ...).

A conta da alavancagem fica guardada em `botVolAlavancagem()`:

```js
function botVolAlavancagem(){
  var bal = Math.round(ACC.bal * 100) / 100;
  var n = Math.floor(bal / 20);
  if (!(n >= 1)) n = 1;
  return n / 100;
}
function botVol(){
  if (ALAVANCAGEM) return botVolAlavancagem();
  return BOTCFG.vol;   /* 0,01 fixo */
}
```

### Como ligar / desligar

1. **Pelo codigo (unico jeito):** troque `false` por `true` (ou o contrario) na
   linha `var ALAVANCAGEM=...`, faca o commit e publique. O app baixa a pagina
   nova ao reabrir.
2. Nao existe mais chave em `localStorage` para alternar: a variavel do codigo
   manda sozinha, para nao acontecer de um aparelho ficar com um modo e o
   outro com outro.

> Estado atual: **desligado** (lote fixo 0,01, fecha 0,25 por ordem).

---

## 2. Start / Pause / Stop do EWUS - o bot so opera com Start

O MetaTrader **nao opera sozinho**. Abrir ou fechar o MT5 sem o EWUS ligado
nao gera nenhuma ordem: os precos ficam parados e o saldo congelado no
ultimo valor, como uma tela esperando.

O botao **Start** do painel EWUS liga o bot; **Pause** e **Stop** desligam a
entrada de ordens novas (as abertas seguem ate a meta e fecham sozinhas).

### Como o comando chega

```
EWUS (Start)  --http-->  127.0.0.1:7510/cmd?acao=start  (ponte dentro do MT5)
MT5 (pagina)  --le------> MT5Native.comando()  -->  "run" / "stop" / "pause"
MT5 (pagina)  --avisa---> 127.0.0.1:7510/vivo  (uma vez por segundo)
```

Regras que garantem o comportamento:

- **MT5 abriu?** A ponte recebe o aviso `/vivo` e comeca em `stop`.
  Sem Start do EWUS nada acontece.
- **EWUS fechado ou parado?** O comando vale 30 s (`CMD_TTL`). Depois expira
  em `run`; como o MT5 exige `run` **e** varredura viva, quem segura o bot e
  o EWUS reenviando o Start a cada poucos segundos enquanto estiver ligado.
- **MT5 fechado?** Sem o aviso `/vivo`, a ponte tambem volta a `stop`.
- **Pause/Stop**: so corta a entrada de ordens novas; o MT5 nao mostra nada
  do EWUS (sem selo, sem texto, sem botao).

---

## Resumo rapido

- Alavancagem: `ALAVANCAGEM = false` (ou `localStorage['mt5alav']`).
  `false` = 0,01 fixo / +0,25 por ordem. `true` = lote cresce a cada US$ 20.
- Operar: precisa do **Start** no painel EWUS. Sem ele o MT5 fica parado.
