import { cors, modelList, DEFAULT_MODEL } from "../lib/helper.js";

// GET /api/health
export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(200).end();
  return res.status(200).json({
    status: "ok",
    service: "duck-ai-api",
    time: new Date().toISOString(),
    defaultModel: DEFAULT_MODEL,
    models: modelList().length,
  });
}
