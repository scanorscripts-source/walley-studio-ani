import { useState, type FormEvent } from "react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ApiConnectionsProps {
  context?: string;
  onInsert?: (text: string) => void;
}

export default function ApiConnections({ context = "", onInsert }: ApiConnectionsProps) {
  const [workerUrl, setWorkerUrl] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle");

  function getConfig() {
    const base = workerUrl.trim().replace(/\/$/, "");
    if (!base || !accessToken.trim()) throw new Error("Informe a URL do Worker e o token de acesso.");
    let parsed: URL;
    try { parsed = new URL(base); } catch { throw new Error("A URL do Worker não é válida."); }
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
      throw new Error("Use uma URL HTTPS para o Worker.");
    }
    return { base, token: accessToken.trim() };
  }

  async function request(path: string, body?: unknown) {
    const config = getConfig();
    const response = await fetch(`${config.base}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { "Authorization": `Bearer ${config.token}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const data = await response.json() as { ok?: boolean; reply?: string; error?: string; provider?: string; model?: string };
    if (!response.ok) throw new Error(data.error || `Falha na conexão (HTTP ${response.status}).`);
    return data;
  }

  async function testConnection() {
    setBusy(true);
    setNotice("");
    try {
      const health = await request("/api/health");
      const test = await request("/api/test", {});
      setStatus("ok");
      setNotice(`${health.provider ?? "DeepSeek"} conectado: ${test.reply ?? "resposta recebida"}`);
    } catch (error) {
      setStatus("error");
      setNotice(error instanceof Error ? error.message : "Não foi possível testar a conexão.");
    } finally {
      setBusy(false);
    }
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = prompt.trim();
    if (!content || busy) return;
    const nextMessages: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setPrompt("");
    setBusy(true);
    setNotice("");
    try {
      const data = await request("/api/chat", { messages: nextMessages.slice(-20), context });
      if (!data.reply) throw new Error("O assistente não retornou texto.");
      setMessages([...nextMessages, { role: "assistant", content: data.reply }]);
      setStatus("ok");
    } catch (error) {
      setMessages(messages);
      setPrompt(content);
      setStatus("error");
      setNotice(error instanceof Error ? error.message : "Falha ao enviar a mensagem.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="api-panel ai-assistant-panel" aria-labelledby="api-panel-title">
      <div className="api-heading">
        <div>
          <p className="eyebrow">INTELIGÊNCIA ARTIFICIAL</p>
          <h2 id="api-panel-title">Assistente DeepSeek</h2>
          <p className="muted">Crie roteiros, diálogos, personagens, cenários e planos de animação.</p>
        </div>
        <span className={`api-count ${status === "ok" ? "is-connected" : status === "error" ? "has-error" : ""}`}>
          {status === "ok" ? "Conectado" : status === "error" ? "Verificar conexão" : "Aguardando configuração"}
        </span>
      </div>

      <div className="ai-connection-settings">
        <label className="field-label" htmlFor="worker-url">URL do Cloudflare Worker</label>
        <input id="worker-url" className="text-input" value={workerUrl} onChange={(event) => { setWorkerUrl(event.target.value); setStatus("idle"); }} placeholder="https://walley-studio-ani-api.seu-subdominio.workers.dev" inputMode="url" />
        <label className="field-label" htmlFor="worker-token">Token de acesso do Worker</label>
        <div className="api-key-row">
          <input id="worker-token" className="text-input" type={showToken ? "text" : "password"} autoComplete="off" value={accessToken} onChange={(event) => { setAccessToken(event.target.value); setStatus("idle"); }} placeholder="Token configurado como Secret no Cloudflare" />
          <button className="api-secondary-button" type="button" onClick={() => setShowToken((value) => !value)}>{showToken ? "Ocultar" : "Mostrar"}</button>
        </div>
        <button className="api-secondary-button ai-test-button" type="button" onClick={testConnection} disabled={busy}>
          {busy ? "Aguarde..." : "Testar conexão"}
        </button>
      </div>

      {notice && <p className={`api-notice ${status === "error" ? "is-error" : ""}`} role="status">{notice}</p>}

      <div className="ai-chat-log" aria-live="polite">
        {messages.length === 0 ? (
          <div className="ai-chat-empty">
            <span className="ai-sparkle">✦</span>
            <strong>O que vamos criar hoje?</strong>
            <span>Peça uma ideia de história, uma cena detalhada ou um plano de animação.</span>
          </div>
        ) : messages.map((message, index) => (
          <article className={`ai-message ${message.role}`} key={index}>
            <span>{message.role === "user" ? "Você" : "DeepSeek"}</span>
            <p>{message.content}</p>
            {message.role === "assistant" && onInsert && (
              <button className="text-button ai-insert-button" type="button" onClick={() => onInsert(message.content)}>＋ Inserir no roteiro</button>
            )}
          </article>
        ))}
        {busy && <p className="ai-thinking" role="status">DeepSeek está preparando uma resposta...</p>}
      </div>

      <form className="ai-prompt-form" onSubmit={sendMessage}>
        <label className="field-label" htmlFor="ai-prompt">Sua solicitação</label>
        <textarea id="ai-prompt" className="story-input ai-prompt-input" value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Ex.: Crie uma cena em um bairro pequeno, com três casas diferentes, iluminação de fim de tarde e movimentos de câmera..." maxLength={12000} />
        <button className="primary-button api-submit" type="submit" disabled={busy || !prompt.trim()}>{busy ? "Gerando..." : "Enviar para o DeepSeek"}</button>
      </form>
      <p className="api-security-note">A chave DeepSeek fica no Cloudflare, nunca aqui. A URL e o token de acesso ficam somente na memória desta sessão. O contexto do roteiro atual é enviado ao Worker quando você usa o assistente. O uso da API pode gerar custos na conta DeepSeek.</p>
    </section>
  );
}
