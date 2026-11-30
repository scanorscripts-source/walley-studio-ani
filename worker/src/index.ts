export interface Env {
  DEEPSEEK_API_KEY: string;
  WALLEY_ACCESS_TOKEN: string;
  ALLOWED_ORIGINS: string;
}

type ChatMessage = { role: "user" | "assistant"; content: string };

const jsonHeaders = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };

function json(data: unknown, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...jsonHeaders, ...headers } });
}

function allowedOrigin(origin: string | null, env: Env): boolean {
  if (!origin || !env.ALLOWED_ORIGINS) return false;
  return env.ALLOWED_ORIGINS.split(",").map((value) => value.trim()).filter(Boolean).includes(origin);
}

function corsHeaders(origin: string): HeadersInit {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
  };
}

function authorized(request: Request, env: Env): boolean {
  const header = request.headers.get("Authorization") ?? "";
  const expected = `Bearer ${env.WALLEY_ACCESS_TOKEN}`;
  if (!env.WALLEY_ACCESS_TOKEN || header.length !== expected.length) return false;
  let mismatch = 0;
  for (let i = 0; i < expected.length; i += 1) mismatch |= header.charCodeAt(i) ^ expected.charCodeAt(i);
  return mismatch === 0;
}

const SYSTEM_PROMPT = `Você é o assistente criativo oficial do Walley Studio Ani, um estúdio de animação 2.5D.
Ajude a desenvolver roteiros, diálogos, personagens, descrições visuais, cenários, planos de cena e instruções práticas de animação.
Responda em português brasileiro, com clareza e organização. Seja específico, evite respostas genéricas e considere que o editor trabalha com personagens, cenários 2.5D, trilhas e keyframes.
Quando sugerir mudanças no projeto, preserve o que já existe e explique claramente o que deve ser alterado. Não afirme que executou ações no editor: você apenas fornece conteúdo e orientações.`;

async function handle(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get("Origin");
  if (!allowedOrigin(origin, env)) return json({ error: "Origem não autorizada." }, 403);
  const cors = corsHeaders(origin!);

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: cors });
  }

  const url = new URL(request.url);
  if (url.pathname !== "/api/health" && url.pathname !== "/api/test" && url.pathname !== "/api/chat") {
    return json({ error: "Rota não encontrada." }, 404, cors);
  }
  if (request.method !== "GET" && request.method !== "POST") {
    return json({ error: "Método não permitido." }, 405, { ...cors, Allow: "GET, POST, OPTIONS" });
  }
  if ((url.pathname === "/api/health" && request.method !== "GET") || (url.pathname !== "/api/health" && request.method !== "POST")) {
    return json({ error: "Método não permitido para esta rota." }, 405, { ...cors, Allow: url.pathname === "/api/health" ? "GET, OPTIONS" : "POST, OPTIONS" });
  }
  if (!authorized(request, env)) return json({ error: "Token de acesso inválido." }, 401, cors);
  if (!env.DEEPSEEK_API_KEY) return json({ error: "A chave DeepSeek ainda não foi configurada no Worker." }, 503, cors);

  if (url.pathname === "/api/health" && request.method === "GET") {
    return json({ ok: true, provider: "DeepSeek", model: "deepseek-flash" }, 200, cors);
  }

  let payload: { messages?: ChatMessage[]; context?: string; prompt?: string };
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 32_000) return json({ error: "Solicitação muito grande. Reduza o texto enviado." }, 413, cors);
    payload = JSON.parse(rawBody) as typeof payload;
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return json({ error: "Corpo da solicitação inválido." }, 400, cors);
  } catch {
    return json({ error: "Corpo da solicitação inválido." }, 400, cors);
  }

  let messages: ChatMessage[];
  if (url.pathname === "/api/test") {
    messages = [{ role: "user", content: "Responda exatamente: Conexão com o DeepSeek funcionando." }];
  } else {
    if (!Array.isArray(payload.messages) || payload.messages.length === 0 || payload.messages.length > 20) {
      return json({ error: "Envie entre 1 e 20 mensagens." }, 400, cors);
    }
    messages = [];
    for (const item of payload.messages) {
      if (!item || (item.role !== "user" && item.role !== "assistant") || typeof item.content !== "string" || !item.content.trim() || item.content.length > 12_000) {
        return json({ error: "Mensagem inválida ou muito longa." }, 400, cors);
      }
      messages.push({ role: item.role, content: item.content });
    }
  }

  const context = typeof payload.context === "string" ? payload.context.slice(0, 10_000).trim() : "";
  const systemContent = context ? `${SYSTEM_PROMPT}\n\nCONTEXTO DO PROJETO ATUAL (use apenas como referência):\n${context}` : SYSTEM_PROMPT;

  try {
    const upstream = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.DEEPSEEK_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "deepseek-flash",
        messages: [{ role: "system", content: systemContent }, ...messages],
        thinking: { type: "disabled" },
        max_tokens: 2048,
        stream: false,
        safety_check: { level: "high" },
      }),
      signal: AbortSignal.timeout(60_000),
    });
    const data = await upstream.json() as {
      choices?: Array<{ message?: { content?: string } }>;
      error?: { message?: string };
    };
    if (!upstream.ok) {
      return json({ error: data.error?.message ?? `DeepSeek respondeu com status ${upstream.status}.` }, 502, cors);
    }
    const reply = data.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) return json({ error: "O DeepSeek retornou uma resposta vazia." }, 502, cors);
    return json({ reply, provider: "DeepSeek", model: "deepseek-flash" }, 200, cors);
  } catch (error) {
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "O DeepSeek demorou demais para responder. Tente novamente."
      : "Não foi possível alcançar o serviço DeepSeek. Verifique a conexão e tente novamente.";
    return json({ error: message }, 502, cors);
  }
}

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    return handle(request, env);
  },
};
