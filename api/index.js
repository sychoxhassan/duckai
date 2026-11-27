import { cors, DEFAULT_MODEL } from "../lib/helper.js";

// GET /api — API docs (JSON)
export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(200).end();
  const host = req.headers?.host || "duck-ai-api.vercel.app";
  const base = `https://${host}`;
  return res.status(200).json({
    status: true,
    service: "duck-ai-api",
    playground: `${base}/`,
    endpoints: {
      chat: {
        method: "GET | POST",
        url: "/api/chat?model=<model>&q=<question>",
        example: `${base}/api/chat?model=${DEFAULT_MODEL}&q=hi`,
        params: {
          model: "model id from /api/models (default gpt-5.6-luna)",
          q: "question — aliases: prompt, message, text (required unless messages[] is sent)",
          search: "true/false",
          generateImage: "true/false",
          reasoningEffort: "none | low | medium",
          state: "base64 state from a previous reply, for multi-turn chat",
        },
        postExample: { prompt: "hi", model: DEFAULT_MODEL },
      },
      models: { method: "GET", url: "/api/models", example: `${base}/api/models` },
      health: { method: "GET", url: "/api/health", example: `${base}/api/health` },
      duck_legacy: {
        method: "GET | POST",
        url: "/api/duck?prompt=<question>&model=<model>",
        example: `${base}/api/duck?prompt=hi&model=${DEFAULT_MODEL}`,
      },
    },
  });
}
