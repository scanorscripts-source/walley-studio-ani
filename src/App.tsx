import { useEffect, useState } from "react";
import SceneComposer from "./features/compositor/SceneComposer";
import ApiConnections from "./features/integrations/ApiConnections";
import {
  createProject,
  listProjects,
  removeProject,
  saveProject,
  type Project,
} from "./lib/project-storage";

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    let mounted = true;
    listProjects()
      .then((items) => {
        if (mounted) setProjects(items);
      })
      .catch(() => {
        if (mounted) setError("Não foi possível carregar seus projetos.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isDirty) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [isDirty]);

  async function handleCreateProject() {
    const project = createProject();
    try {
      await saveProject(project);
      setProjects((current) => [project, ...current]);
      setActiveProject(project);
      setIsDirty(false);
      setError("");
    } catch {
      setError("Não foi possível salvar o projeto neste dispositivo.");
    }
  }

  async function handleSaveProject() {
    if (!activeProject) return;
    const updated = { ...activeProject, updatedAt: new Date().toISOString() };
    try {
      await saveProject(updated);
      setActiveProject(updated);
      setIsDirty(false);
      setProjects((current) =>
        current
          .map((project) => (project.id === updated.id ? updated : project))
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      );
      setError("");
    } catch {
      setError("Falha ao salvar. Mantenha esta página aberta e tente novamente.");
    }
  }

  async function handleDeleteProject(project: Project) {
    if (!window.confirm(`Excluir "${project.title}" deste dispositivo?`)) return;
    try {
      await removeProject(project.id);
      setProjects((current) => current.filter((item) => item.id !== project.id));
      if (activeProject?.id === project.id) setActiveProject(null);
      setError("");
    } catch {
      setError("Não foi possível excluir o projeto.");
    }
  }

  function updateActiveProject(patch: Partial<Pick<Project, "title" | "story" | "animationTracks">>) {
    setActiveProject((current) => (current ? { ...current, ...patch } : current));
    setIsDirty(true);
  }

  function handleBackToProjects() {
    if (isDirty && !window.confirm("Existem alterações não salvas. Deseja descartá-las?")) {
      return;
    }
    setIsDirty(false);
    setActiveProject(null);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Walley Studio Ani — início">
          <span className="brand-mark">W</span>
          <span>Walley Studio <strong>Ani</strong></span>
        </a>
        <span className="phase-label">PRÉ-ALFA · FASE 6</span>
      </header>

      {activeProject ? (
        <section className="workspace">
          <button className="back-button" onClick={handleBackToProjects}>
            ← Voltar aos projetos
          </button>
          <div className="workspace-heading">
            <div>
              <p className="eyebrow">EDITOR DE HISTÓRIA</p>
              <h1>Seu próximo universo começa aqui.</h1>
              <p className="muted">Esta primeira versão salva seu roteiro neste dispositivo.</p>
            </div>
            <button className="primary-button" onClick={handleSaveProject}>Salvar projeto</button>
          </div>
          <label className="field-label" htmlFor="project-title">Nome do projeto</label>
          <input
            id="project-title"
            className="text-input"
            value={activeProject.title}
            maxLength={80}
            onChange={(event) => updateActiveProject({ title: event.target.value })}
          />
          <label className="field-label" htmlFor="project-story">Sua história</label>
          <textarea
            id="project-story"
            className="story-input"
            value={activeProject.story}
            onChange={(event) => updateActiveProject({ story: event.target.value })}
            placeholder="Conte sua ideia. Exemplo: uma jovem encontra uma carta misteriosa na antiga estação de trem..."
          />
          <div className="editor-note">
            <span className="status-dot" />
            {isDirty ? "Alterações ainda não salvas." : "Rascunho local salvo neste dispositivo."}
          </div>
          <SceneComposer
            key={activeProject.id}
            initialAnimationTracks={activeProject.animationTracks ?? {}}
            onAnimationTracksChange={(animationTracks) => updateActiveProject({ animationTracks })}
          />
        </section>
      ) : (
        <section className="dashboard">
          <div className="hero">
            <div className="hero-copy">
              <p className="eyebrow">ESTÚDIO DE ANIMAÇÃO 2.5D</p>
              <h1>Transforme suas histórias em mundos animados.</h1>
              <p className="hero-description">
                Crie projetos, organize suas ideias e prepare suas histórias para ganhar vida.
              </p>
              <button className="primary-button create-button" onClick={handleCreateProject}>
                <span aria-hidden="true">＋</span> Criar novo projeto
              </button>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="art-orbit orbit-one" />
              <div className="art-orbit orbit-two" />
              <div className="art-core">W</div>
              <div className="art-chip chip-top">2.5D</div>
              <div className="art-chip chip-bottom">STORY STUDIO</div>
            </div>
          </div>

          <div className="section-heading">
            <div>
              <p className="eyebrow">SUA BIBLIOTECA</p>
              <h2>Meus projetos</h2>
            </div>
            <span className="project-count">{projects.length} {projects.length === 1 ? "projeto" : "projetos"}</span>
          </div>

          {error && <p className="error-message" role="alert">{error}</p>}
          {loading ? (
            <div className="empty-state">Carregando seus projetos...</div>
          ) : projects.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">✦</div>
              <h3>Seu estúdio está pronto.</h3>
              <p>Crie o primeiro projeto para começar a organizar sua história.</p>
            </div>
          ) : (
            <div className="project-grid">
              {projects.map((project) => (
                <article className="project-card" key={project.id}>
                  <div className="project-cover"><span>W</span></div>
                  <div className="project-card-content">
                    <h3>{project.title || "Projeto sem título"}</h3>
                    <p>{project.story.trim() ? project.story.slice(0, 100) : "Nenhuma descrição adicionada ainda."}</p>
                    <div className="project-card-footer">
                      <span>Atualizado {formatDate(project.updatedAt)}</span>
                      <div className="card-actions">
                        <button className="text-button" onClick={() => setActiveProject(project)}>Abrir</button>
                        <button className="delete-button" onClick={() => handleDeleteProject(project)} aria-label={`Excluir ${project.title}`}>Excluir</button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

        </section>
      )}

      <ApiConnections context={activeProject?.story ?? ""} onInsert={activeProject ? (text) => updateActiveProject({ story: activeProject.story ? `${activeProject.story}\n\n${text}` : text }) : undefined} />

      {error && activeProject && <p className="error-message workspace-error" role="alert">{error}</p>}

      <footer className="footer">
        <span>Walley Studio Ani</span>
        <span>Construindo histórias, uma cena de cada vez.</span>
      </footer>
    </main>
  );
}
