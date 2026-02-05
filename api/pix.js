// /api/pix.js
// Vercel Serverless Function (Node.js)
// POST: cria transação PIX
// GET: consulta status (tentativas de endpoint comuns)
// Auth: ENV (preferencial) OU headers X-Auth-Key / X-Secret-Key (fallback)

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Auth-Key, X-Secret-Key");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
}

function sanitizeInput(v) {
  return String(v ?? "").trim().replace(/<[^>]*>/g, "");
}

function onlyDigits(v) {
  return String(v ?? "").replace(/\D+/g, "");
}

async function readJson(req) {
  if (req.body && typeof req.body === "object") return req.body;

  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};

  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

// Pega credenciais do ENV (preferido) ou headers (fallback)
function getCreds(req) {
  const envAuth = process.env.BSXNEX_AUTH_KEY || "";
  const envSecret = process.env.BSXNEX_SECRET_KEY || "";

  const hdrAuth = String(req.headers["x-auth-key"] || req.headers["X-Auth-Key"] || "").trim();
  const hdrSecret = String(req.headers["x-secret-key"] || req.headers["X-Secret-Key"] || "").trim();

  return {
    auth: envAuth || hdrAuth,
    secret: envSecret || hdrSecret,
    from: envAuth && envSecret ? "env" : (hdrAuth && hdrSecret ? "headers" : "none"),
  };
}

async function makeBsxnexRequest(req, endpoint, method = "GET", data = null) {
  const API_URL = (process.env.BSXNEX_API_URL || "https://bsxnex.live/api").replace(/\/$/, "");
  const { auth, secret } = getCreds(req);

  const url = `${API_URL}${endpoint}`;

  const headers = {
    "Content-Type": "application/json",
    "X-Auth-Key": auth,
    "X-Secret-Key": secret,
  };

  const opts = { method, headers };
  if (data !== null) opts.body = JSON.stringify(data);

  let resp;
  let text;
  try {
    resp = await fetch(url, opts);
    text = await resp.text();
  } catch (e) {
    return { ok: false, http: 0, error: String(e), data: null, raw: null };
  }

  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  return {
    ok: resp.ok,
    http: resp.status,
    error: null,
    data: json,
    raw: text,
  };
}

export default async function handler(req, res) {
  setCors(res);

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  const creds = getCreds(req);
  if (!creds.auth || !creds.secret) {
    res.status(500).json({
      error: "Credenciais BSXNEX não configuradas (env vars) e não enviadas via headers.",
      hint: "Envie headers X-Auth-Key e X-Secret-Key ou configure BSXNEX_AUTH_KEY/BSXNEX_SECRET_KEY na Vercel.",
    });
    return;
  }

  // ===== GET: consultar status =====
  if (req.method === "GET") {
    const transactionId = req.query?.transaction_id ? Number(req.query.transaction_id) : 0;
    const externalId = req.query?.external_id ? sanitizeInput(req.query.external_id) : "";

    if (transactionId > 0) {
      const try1 = await makeBsxnexRequest(req, `/transaction/${transactionId}`, "GET");
      if (try1.ok && try1.data) {
        res.status(200).json(try1.data);
        return;
      }

      const try2 = await makeBsxnexRequest(req, `/transaction/pix/${transactionId}`, "GET");
      if (try2.ok && try2.data) {
        res.status(200).json(try2.data);
        return;
      }

      res.status(200).json({
        transaction_id: transactionId,
        status: "pendente",
        warning: "Endpoint de consulta não confirmado. Informe o endpoint correto para status.",
      });
      return;
    }

    if (externalId) {
      res.status(200).json({
        external_id: externalId,
        status: "pendente",
        warning: "Sem endpoint de consulta por external_id. Use webhook ou informe endpoint.",
      });
      return;
    }

    res.status(400).json({ error: "Informe transaction_id ou external_id." });
    return;
  }

  // ===== POST: criar transação PIX =====
  if (req.method === "POST") {
    const body = await readJson(req);

    const nome = sanitizeInput(body.nome ?? body.name ?? "");
    const cpf = onlyDigits(body.cpf ?? body.document ?? "");
    const telefone = onlyDigits(body.telefone ?? body.phone ?? "");
    const externalId = sanitizeInput(body.external_id ?? body.pedido_id ?? "");
    let amountRaw = body.amount;

    if (!nome || !cpf || !telefone || amountRaw === undefined || amountRaw === null) {
      res.status(400).json({
        error: "Campos obrigatórios inválidos: name/nome, document/cpf, phone/telefone, amount.",
      });
      return;
    }

    if (cpf.length !== 11) {
      res.status(400).json({ error: "CPF inválido (precisa ter 11 dígitos)." });
      return;
    }

    if (telefone.length < 10 || telefone.length > 11) {
      res.status(400).json({ error: "Telefone inválido (10 ou 11 dígitos)." });
      return;
    }

    if (typeof amountRaw === "string") amountRaw = amountRaw.replace(",", ".");
    const amount = Number(amountRaw);

    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: "Amount inválido." });
      return;
    }

    const payload = {
      amount: Number(amount.toFixed(2)),
      name: nome,
      document: cpf,
      phone: telefone,
      ...(externalId ? { external_id: externalId } : {}),
    };

    const r = await makeBsxnexRequest(req, "/transaction/pix", "POST", payload);

    // Logs na Vercel
    console.log("Auth source:", creds.from);
    console.log("BSXNEX payload:", payload);
    console.log("BSXNEX http:", r.http);
    console.log("BSXNEX raw:", r.raw);

    if (!r.ok || !r.data) {
      res.status(502).json({
        error: "Erro ao criar transação PIX.",
        http_code: r.http,
        detalhes: r.data ?? r.raw ?? r.error,
      });
      return;
    }

    if (r.data.success !== true) {
      res.status(400).json({
        error: "API retornou success=false.",
        detalhes: r.data,
      });
      return;
    }

    const formatted = {
      id: r.data.transaction_id ?? null,
      transaction_id: r.data.transaction_id ?? null,
      external_id: r.data.external_id ?? externalId,
      status: r.data.status ?? "pendente",
      amount: r.data.amount ?? String(amount.toFixed(2)),
      fee: r.data.fee ?? "0.00",
      txid: r.data.txid ?? null,

      pixCode: r.data.qr_code_text ?? null,
      pixQrCode: r.data.qr_code_text ?? null,
      qr_code_text: r.data.qr_code_text ?? null,

      created_at: new Date().toISOString(),
    };

    res.status(200).json(formatted);
    return;
  }

  res.status(405).json({ error: "Método inválido. Use POST ou GET." });
}
