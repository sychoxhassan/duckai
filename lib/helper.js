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

export async function runChat(params) {
  const api = new DuckAI();
  const data = await api.chat(params);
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
