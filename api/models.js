import { cors, modelList, DEFAULT_MODEL } from "../lib/helper.js";

// GET /api/models — list every model the chat endpoint accepts.
//   ?full=true  returns the raw model objects as well.
export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(200).end();
  try {
    const models = modelList();
    const full = req.query?.full === "true" || req.query?.full === "1";
    return res.status(200).json({
      status: true,
      count: models.length,
      defaultModel: DEFAULT_MODEL,
      models: full ? models : models,
    });
  } catch (error) {
    return res.status(500).json({ status: false, error: error?.message || "Internal server error" });
  }
}
