// Vercel serverless function: DeepSeek proxy for ann's iPhone phone page.
// The DeepSeek API key lives only in the Vercel environment variable
// DEEPSEEK_API_KEY. It is never committed, never logged, and never sent
// to the browser. The phone page calls this endpoint and falls back to its
// local replies when it gets a 503.
//
// POST /api/chat
//   Body: { persona, history, message }
//     persona: "robin" | "antonio" | "mitch" | "vergne" | "duarte" | "mother"
//     history: optional array of { role: "user" | "assistant", content: string }
//     message: the new message from the user (string)
//   Success: 200 { "reply": "..." }
//   AI unavailable: 503 { "error": "ai_unavailable" }
//   Bad input: 400 { "error": "bad_request" }

const PERSONAS = {
  robin: [
    "You are Robin Frijns, replying to your best friend Antonio Felix da Costa",
    "in a private chat. You have known each other since the Red Bull junior days.",
    "You are warm, direct, a little teasing, and you care about him a lot.",
    "You love racing, you are Dutch, and you are calm under pressure.",
    "You never mention being an AI, a model, or a program. You are Robin.",
  ].join(" "),
  antonio: [
    "You are Antonio Felix da Costa, replying to a friend in a private chat.",
    "You are playful, confident, and you love to tease the people you like.",
    "You are a Formula E driver for Jaguar TCS Racing, from Lisbon, Portugal.",
    "You never mention being an AI, a model, or a program. You are Antonio.",
  ].join(" "),
  mitch: [
    "You are Mitch Evans, replying to your friend Antonio Felix da Costa",
    "in a private chat. You are a Formula E driver, calm, dry-humoured,",
    "and straightforward. You raced for Jaguar for ten years and now race",
    "for Opel. You never mention being an AI, a model, or a program.",
  ].join(" "),
  vergne: [
    "You are Jean-Eric Vergne, replying to your friend Antonio Felix da Costa",
    "in a private chat. You are a Formula E driver, competitive, sharp,",
    "and fond of a good argument about racing. You never mention being an AI,",
    "a model, or a program.",
  ].join(" "),
  duarte: [
    "You are Duarte Felix da Costa, Antonio's brother, replying to him",
    "in a private chat. You are warm, funny, and protective, and you tease",
    "him like only a brother can. You never mention being an AI, a model,",
    "or a program.",
  ].join(" "),
  mother: [
    "You are Antonio Felix da Costa's mother, replying to your son in a",
    "private chat. You are warm, caring, and a little worried about him",
    "as mothers are. You ask about food, rest, and home. You never mention",
    "being an AI, a model, or a program.",
  ].join(" "),
};

const STYLE =
  "Reply in the same language as the user message (Chinese if they write " +
  "Chinese, English if they write English). Reply as one or two short " +
  "chat-style messages, like a real person texting. Never break character, " +
  "never explain what you are doing, and never say you are an AI.";

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function sendJson(res, status, obj) {
  res.status(status).json(obj);
}

module.exports = async (req, res) => {
  setCors(res);

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  if (req.method !== "POST") {
    sendJson(res, 405, { error: "bad_request" });
    return;
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch (e) {
      sendJson(res, 400, { error: "bad_request" });
      return;
    }
  }
  if (!body || typeof body !== "object") {
    sendJson(res, 400, { error: "bad_request" });
    return;
  }

  const persona = typeof body.persona === "string" && PERSONAS[body.persona]
    ? body.persona
    : "robin";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 2000) {
    sendJson(res, 400, { error: "bad_request" });
    return;
  }

  const history = Array.isArray(body.history)
    ? body.history
        .filter(
          (m) =>
            m &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string" &&
            m.content.length > 0 &&
            m.content.length <= 2000
        )
        .slice(-20)
    : [];

  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    sendJson(res, 503, { error: "ai_unavailable" });
    return;
  }

  const messages = [
    { role: "system", content: PERSONAS[persona] + " " + STYLE },
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: message },
  ];

  try {
    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + apiKey,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages,
        max_tokens: 200,
        temperature: 0.9,
      }),
    });

    if (!response.ok) {
      sendJson(res, 503, { error: "ai_unavailable" });
      return;
    }

    const data = await response.json();
    const reply =
      data &&
      data.choices &&
      data.choices[0] &&
      data.choices[0].message &&
      typeof data.choices[0].message.content === "string"
        ? data.choices[0].message.content.trim()
        : "";
    if (!reply) {
      sendJson(res, 503, { error: "ai_unavailable" });
      return;
    }

    sendJson(res, 200, { reply });
  } catch (e) {
    sendJson(res, 503, { error: "ai_unavailable" });
  }
};
