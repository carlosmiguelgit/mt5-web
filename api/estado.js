/* Ponte MT5 -> XNS. Guarda so o ultimo estado publicado pelo app MT5 (conta + saldo + batida).
   Nada de dado pessoal: numero da conta, saldo, e a hora em que o MT5 avisou que estava aberto. */
var ultimo = null;
var validadeMs = 15000;   /* sem batida por 15 s = MT5 fechado */

module.exports = async function (req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") { res.status(204).end(); return; }

  if (req.method === "POST") {
    var b = req.body || {};
    if (typeof b.bal !== "number" || typeof b.conta !== "string") {
      res.status(400).json({ ok: false, erro: "payload" });
      return;
    }
    ultimo = { conta: b.conta, bal: b.bal, dep: b.dep, servidor: b.servidor || "", t: Date.now() };
    res.status(200).json({ ok: true });
    return;
  }

  if (!ultimo) { res.status(200).json({ aberto: false }); return; }
  var vivo = (Date.now() - ultimo.t) < validadeMs;
  res.status(200).json({ aberto: vivo, conta: ultimo.conta, bal: ultimo.bal, dep: ultimo.dep, servidor: ultimo.servidor, t: ultimo.t });
};
