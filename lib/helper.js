import DuckAI from "./duckai.js";

export function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}

export function toBool(v, fallback = false) {
  if (v === undefined || v === null || v === "") return fallback;
  if (typeof v === "boolean") return v;
  return ["true", "1", "yes", "on"].includes(String(v).toLowerCase());
}

export function toInt(v, fallback) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
}

// Accept every spelling the user may send:
//   GET  /api/chat?model=gpt-5.6-luna&q=hi
//   GET  /api/chat?model=gpt-5.6-luna&prompt=hi
//   POST /api/chat  { "prompt": "hi", "model": "gpt-5.6-luna" }
export async function readParams(req) {
  let query = req.query || {};
  let body = req.body || {};
  if (typeof body === "string" && body.trim()) {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  // Vercel sometimes leaves query empty and puts it in req.url
  if ((!query || Object.keys(query).length === 0) && req.url) {
    try {
      const u = new URL(req.url, "http://localhost");
      query = Object.fromEntries(u.searchParams.entries());
    } catch {}
  }
  const merged = { ...query, ...body };
  const prompt = merged.q ?? merged.prompt ?? merged.message ?? merged.text ?? merged.question ?? "";
  return {
    prompt: typeof prompt === "string" ? prompt.trim() : String(prompt ?? "").trim(),
    model: merged.model ?? merged.modelName ?? null,
    messages: Array.isArray(merged.messages) ? merged.messages : undefined,
    media: merged.media ?? merged.image ?? null,
    state: merged.state ?? null,
    search: toBool(merged.search, false),
    generateImage: toBool(merged.generateImage ?? merged.image_gen ?? merged.generate_image, false),
    reasoningEffort: merged.reasoningEffort ?? merged.effort ?? null,
    retries: toInt(merged.retries, undefined),
  };
}

// One shared DuckAI instance per warm serverless instance.
//
// WHY (no change to lib/duckai.js itself): the class already caches its
// session — feVersion, entryScript and cookies — for 20 minutes
// (sessionExpire) and skips _init while it is fresh. But api/chat.js used
// to create a brand-new DuckAI() on EVERY request, so every single chat
// re-fetched the duck.ai homepage + /auth/token + /capabilities, then
// fetched a fresh challenge — ~5 upstream calls before the real chat.
// On Vercel's shared IPs those extra calls count toward Duck.ai's
// per-IP limit and end in 418 ERR_BN_LIMIT. Reusing the instance makes
// warm requests do only 2 upstream calls (status + chat) and skips _init
// entirely, which is also much faster (measured locally: ~6s cold,
// ~3s warm instead of ~66s when retries hammered the limit).
// Vercel reuses module state on warm invocations; on a cold start a new
// instance is built exactly as before.
let sharedApi = null;
function getDuckAI() {
  if (!sharedApi) sharedApi = new DuckAI();
  return sharedApi;
}

export async function runChat(params) {
  // Fewer retries than the class default (5): ERR_BN_LIMIT is a hard
  // per-IP limit from Duck.ai — retrying it 5x with fresh challenges
  // only burns the shared Vercel IP further and makes the call take
  // minutes. 2 attempts is enough for a transient ERR_CHALLENGE;
  // callers can still override with ?retries=N.
  const api = getDuckAI();
  const data = await api.chat({
    ...params,
    retries: params.retries ?? 2,
  });
  return data;
}

export function modelList() {
  const api = new DuckAI();
  return api.availableModels.map((m) => ({
    id: m.model,
    model: m.model,
    name: m.modelName,
    shortName: m.modelShortName || null,
    variant: m.modelVariant || null,
    createdBy: m.createdBy || null,
    type: m.modelType || null,
    free: Array.isArray(m.availableTo) ? m.availableTo.includes("FREE") : false,
    availableTo: m.availableTo || [],
    inputCharLimit: m.inputCharLimit ?? null,
    settingId: m.settingId || null,
    tools: m.supportedTools || [],
  }));
}

export const DEFAULT_MODEL = "gpt-5.6-luna";
