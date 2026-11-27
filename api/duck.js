import { cors, readParams, runChat, DEFAULT_MODEL } from "../lib/helper.js";

// Legacy endpoint from the original local server (POST /api/duck { prompt }).
// Kept working exactly as before, plus GET support:
//   GET  /api/duck?prompt=hi&model=gpt-5.6-luna
//   POST /api/duck { "prompt": "hi", "model": "gpt-5.6-luna" }
// Prefer /api/chat for new use — same behaviour, clearer params (q / prompt).
export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(200).end();
  try {
    const params = await readParams(req);
    if (!params.prompt && !params.messages?.length) {
      return res.status(400).json({
        status: false,
        error: "Parameter 'prompt' required",
        example: `/api/duck?prompt=hi&model=${DEFAULT_MODEL}`,
      });
    }
    const data = await runChat(params);
    return res.status(200).json(data);
  } catch (error) {
    return res.status(500).json({ status: false, error: error?.message || "Internal server error" });
  }
}
