import { cors, readParams, runChat, DEFAULT_MODEL } from "../lib/helper.js";

// Main chat endpoint — the one to use.
//
//   GET  /api/chat?model=gpt-5.6-luna&q=hi
//   GET  /api/chat?model=gpt-5.6-luna&prompt=hi&search=true
//   GET  /api/chat?q=hi                                   (default model)
//   POST /api/chat  { "prompt": "hi", "model": "gpt-5.6-luna" }
//   POST /api/chat  { "messages": [{ "role": "user", "content": "hi" }], "model": "claude-haiku-4-5" }
//
// Optional query/body params:
//   model            any id from /api/models (default: gpt-5.6-luna)
//   q | prompt | message | text   the question (required, unless messages[] given)
//   search           true/false — allow web search (if the model supports it)
//   generateImage    true/false — allow image generation (if the model supports it)
//   reasoningEffort  none | low | medium
//   state            base64 state returned by a previous call, for multi-turn chat
//   retries          number of retries (default 5)
//
// Success: { status: true, model, prompt, result, state, data: { text, images, reasoning, tools, title } }
//   - result is the reply text (or the first generated image data-URL, if any)
//   - state: send it back on the next call to continue the same conversation
// Failure: { status: false, error, ... } with HTTP 400 (missing prompt) or 502 (upstream failed)
export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    const params = await readParams(req);

    if (!params.prompt && !params.messages?.length) {
      return res.status(400).json({
        status: false,
        error: "Parameter 'q' (or 'prompt') required",
        example: `/api/chat?model=${DEFAULT_MODEL}&q=hi`,
        usage: "GET /api/chat?model=<model>&q=<question>  |  POST /api/chat { prompt, model }",
      });
    }

    const data = await runChat(params);

    if (!data?.status) {
      const errText = data?.error || "Upstream Duck.ai request failed";
      // 418 ERR_BN_LIMIT is Duck.ai rate-limiting / banning this server's
      // shared IP — retrying it is useless, so say so plainly instead of
      // a generic 502. The caller should wait a few minutes and retry;
      // if it happens on every request, that egress IP is banned and
      // only a clean IP (proxy / different host) fixes it.
      const isBnLimit = errText.includes("ERR_BN_LIMIT");
      return res.status(isBnLimit ? 429 : 502).json({
        status: false,
        model: params.model || DEFAULT_MODEL,
        prompt: params.prompt,
        error: errText,
        ...(isBnLimit
          ? { hint: "Duck.ai returned 418 ERR_BN_LIMIT: this server IP is rate-limited by Duck.ai. Wait a few minutes and retry once — do not spam retries, they make it worse." }
          : {}),
      });
    }

    return res.status(200).json({
      status: true,
      model: params.model || DEFAULT_MODEL,
      prompt: params.prompt,
      result: data.result,
      state: data.state,
      data: data.data || null,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      error: error?.message || "Internal server error",
    });
  }
}
