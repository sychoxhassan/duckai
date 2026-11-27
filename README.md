# Duck AI API — Vercel

Free chat API built on Duck.ai, deployable to Vercel in one click. No API key needed.
The playground page at `/` lets anyone try it live.

## Endpoints

### Chat (main)
```
GET /api/chat?model=gpt-5.6-luna&q=hi
GET /api/chat?model=gpt-5.6-luna&prompt=hi&search=true
GET /api/chat?q=hi
POST /api/chat  { "prompt": "hi", "model": "gpt-5.6-luna" }
POST /api/chat  { "messages": [{ "role": "user", "content": "hi" }], "model": "claude-haiku-4-5" }
```

Params — `q` (aliases: `prompt`, `message`, `text`) is required unless `messages[]` is sent.

| Param | Description |
|---|---|
| `model` | Model id from `/api/models`, default `gpt-5.6-luna` |
| `q` | The question |
| `search` | `true` / `false` — allow web search if the model supports it |
| `generateImage` | `true` / `false` — allow image generation if the model supports it |
| `reasoningEffort` | `none` / `low` / `medium` |
| `state` | Base64 state from a previous reply, to continue the same conversation |
| `retries` | Number of retries, default 5 |

Success response:
```json
{
  "status": true,
  "model": "gpt-5.6-luna",
  "prompt": "hi",
  "result": "Hello! How can I help you today?",
  "state": "eyJjb252ZXJzYXRpb25JZC...",
  "data": { "text": "...", "images": null, "reasoning": null, "tools": null, "title": null }
}
```
`result` is the reply text (or the first generated image as a data-URL when an image was generated). Send `state` back on the next call for multi-turn chat.

### Models
```
GET /api/models
```
Returns `{ status, count, defaultModel, models: [{ id, name, variant, createdBy, type, free, tools, ... }] }`.

### Health
```
GET /api/health
```

### Legacy (original local server)
```
GET  /api/duck?prompt=hi&model=gpt-5.6-luna
POST /api/duck  { "prompt": "hi", "model": "gpt-5.6-luna" }
```
Same behaviour as `/api/chat`; prefer `/api/chat` for new use.

### Docs
```
GET /api
```

## Playground
Open `/` in a browser: pick a model, ask a question, see the answer, copy the API URL.

## Deploy to Vercel
```bash
npm install
vercel deploy --prod
```
Or import this repo in the Vercel dashboard — no build step, no env vars.

## Local test
```bash
npm install
node --check api/chat.js
node --check lib/duckai.js
```

## Notes
- This is an unofficial wrapper around Duck.ai's web chat. It can break if Duck.ai changes its frontend, and Vercel's Hobby plan limits serverless functions to ~10s even though `vercel.json` requests 60s — long / retried chats may time out on Hobby.
- `lib/duckai.js` is the original DuckAI client, unchanged. Speed comes from the wrapper only: one shared DuckAI instance per warm serverless instance (the class already caches its session for 20 minutes, so warm requests skip the homepage + token fetches), and retries default to 2 instead of 5.
- `418 ERR_BN_LIMIT` means Duck.ai has rate-limited / banned the server's shared egress IP. It is a hard per-IP limit — retrying the same request 5 times only makes it worse, which is why this API retries at most twice and returns HTTP 429 with a hint for it. If it happens on every request from Vercel, that egress IP is banned and the only fix is a clean egress IP (a proxy) or a different host. Do not hammer the endpoint to "test" it.
