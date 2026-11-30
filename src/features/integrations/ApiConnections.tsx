import { useState, type FormEvent } from "react";

interface ApiConnection {
  id: number;
  name: string;
  endpoint: string;
  key: string;
}

export default function ApiConnections() {
  const [name, setName] = useState("");
  const [endpoint, setEndpoint] = useState("");
  const [key, setKey] = useState("");
  const [connections, setConnections] = useState<ApiConnection[]>([]);
  const [showKey, setShowKey] = useState(false);
  const [notice, setNotice] = useState("");

  function addConnection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !endpoint.trim() || !key.trim()) {
      setNotice("Preencha o nome, o endereço e a chave da API.");
      return;
    }
    try {
      const parsed = new URL(endpoint.trim());
      if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
        setNotice("Por segurança, use um endereço HTTPS para a API.");
        return;
      }
    } catch {
      setNotice("Digite um endereço de API válido, começando com https://.");
      return;
    }
    setConnections((current) => [...current, { id: Date.now(), name: name.trim(), endpoint: endpoint.trim(), key }]);
    setName("");
    setEndpoint("");
    setKey("");
    setShowKey(false);
    setNotice("Configuração adicionada somente nesta sessão. Nenhuma chamada foi feita à API.");
  }

  return (
    <section className="api-panel" aria-labelledby="api-panel-title">
      <div className="api-heading">
        <div>
          <p className="eyebrow">INTEGRAÇÕES</p>
          <h2 id="api-panel-title">Minhas APIs</h2>
          <p className="muted">Prepare as conexões que serão usadas nas próximas funções do estúdio.</p>
        </div>
        <span className="api-count">{connections.length} adicionada(s)</span>
      </div>

      <form className="api-form" onSubmit={addConnection}>
        <label className="field-label" htmlFor="api-name">Nome ou provedor</label>
        <input id="api-name" className="text-input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Minha API de IA" maxLength={70} />
        <label className="field-label" htmlFor="api-endpoint">Endereço base da API</label>
        <input id="api-endpoint" className="text-input" value={endpoint} onChange={(event) => setEndpoint(event.target.value)} placeholder="https://api.exemplo.com/v1" inputMode="url" />
        <label className="field-label" htmlFor="api-key">Chave da API</label>
        <div className="api-key-row">
          <input id="api-key" className="text-input" type={showKey ? "text" : "password"} autoComplete="off" value={key} onChange={(event) => setKey(event.target.value)} placeholder="Cole sua chave aqui" />
          <button className="api-secondary-button" type="button" onClick={() => setShowKey((value) => !value)}>{showKey ? "Ocultar" : "Mostrar"}</button>
        </div>
        <button className="primary-button api-submit" type="submit">＋ Adicionar API</button>
      </form>

      {notice && <p className="api-notice" role="status">{notice}</p>}
      {connections.length > 0 ? (
        <div className="api-list">
          {connections.map((connection) => (
            <article className="api-item" key={connection.id}>
              <div className="api-item-copy">
                <strong>{connection.name}</strong>
                <span>{connection.endpoint}</span>
                <small>Chave mantida apenas na memória desta sessão</small>
              </div>
              <button className="delete-button" type="button" onClick={() => setConnections((current) => current.filter((item) => item.id !== connection.id))}>Remover</button>
            </article>
          ))}
        </div>
      ) : (
        <div className="api-empty">Nenhuma API adicionada nesta sessão.</div>
      )}
      <p className="api-security-note">Importante: por enquanto, esta área apenas organiza os dados. A chave não é salva no navegador, não é enviada a nenhum servidor e será perdida ao atualizar ou fechar a página. Para usar APIs reais com segurança, a próxima etapa será criar um backend protegido, sem expor suas chaves no navegador.</p>
    </section>
  );
}
