# phone-ai-proxy

A tiny Vercel serverless proxy that lets ann's simulated iPhone phone page
(António Félix da Costa's phone) get real AI replies from DeepSeek.

The phone page sends a chat message to this proxy. The proxy holds the
DeepSeek API key on the server, asks DeepSeek to reply in character
(Robin Frijns, António, Mitch Evans, Vergne, Duarte, or his mother), and
sends the reply back. The key is never in this repo, never in the phone
page, and never in the browser.

## How it works

- `POST /api/chat` with a JSON body:
  `{ "persona": "robin", "history": [], "message": "..." }`
- Success: `200 { "reply": "..." }`
- DeepSeek down, out of balance, or key missing: `503 { "error": "ai_unavailable" }`
  The phone page falls back to its local replies in that case.
- CORS is open to any origin, because the phone page is a static file.

## Deploy on Vercel (free Hobby tier)

You need a Vercel account and your DeepSeek API key
(from https://platform.deepseek.com, API keys page).

1. Go to https://vercel.com and log in. Choose **Continue with GitHub**
   and use the GitHub account `summylower-maker`.
2. On the dashboard, click **Add New... > Project**.
3. Pick **Import** next to the `phone-ai-proxy` repository
   (`summylower-maker/phone-ai-proxy`).
4. Leave the framework and build settings as Vercel suggests. Do not
   change anything else.
5. Open the **Environment Variables** section. Add one variable:
   - Name: `DEEPSEEK_API_KEY`
   - Value: your DeepSeek API key (starts with `sk-`, from
     platform.deepseek.com). Paste it here only. Never commit it to the repo.
6. Click **Deploy** and wait for it to finish.
7. Your endpoint is:
   `https://phone-ai-proxy.vercel.app/api/chat`
   (the exact subdomain is shown on the Vercel project page after deploy;
   if Vercel gives it a different name, use that one).

## Test it

After deploy, run this in a terminal (replace the URL if yours differs):

```bash
curl -X POST https://phone-ai-proxy.vercel.app/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"persona":"robin","message":"Robin，鹿特丹好冷，暖气又坏了"}'
```

You should get back `{"reply":"..."}` with a reply in Robin's voice.
If you get `{"error":"ai_unavailable"}`, check that the
`DEEPSEEK_API_KEY` environment variable is set and that the DeepSeek
account has balance, then redeploy.

## Cost

Vercel Hobby is free for this size of project. DeepSeek charges a small
amount per reply from your DeepSeek balance (a short reply is well under
a cent). Top up the balance at platform.deepseek.com when it runs low.

## Files

- `api/chat.js` — the serverless function (Node, no dependencies).
- `package.json` — project metadata, no dependencies.
- `vercel.json` — Vercel config.
