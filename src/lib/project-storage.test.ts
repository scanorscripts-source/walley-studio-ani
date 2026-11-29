import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createProject,
  listProjects,
  removeProject,
  saveProject,
} from "./project-storage";

function resetDatabase(): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase("walley-studio-ani");
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Database reset was blocked."));
  });
}

describe("local project storage", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("creates projects with a stable id and timestamps", () => {
    const project = createProject("Teste de história");

    expect(project.id).toBeTruthy();
    expect(project.title).toBe("Teste de história");
    expect(project.story).toBe("");
    expect(Number.isNaN(Date.parse(project.createdAt))).toBe(false);
    expect(project.updatedAt).toBe(project.createdAt);
  });

  it("saves and lists projects from IndexedDB", async () => {
    const older = {
      ...createProject("Projeto antigo"),
      updatedAt: "2026-01-01T10:00:00.000Z",
    };
    const newer = {
      ...createProject("Projeto recente"),
      updatedAt: "2026-01-02T10:00:00.000Z",
    };

    await saveProject(older);
    await saveProject(newer);

    const projects = await listProjects();
    expect(projects.map((project) => project.title)).toEqual([
      "Projeto recente",
      "Projeto antigo",
    ]);
  });

  it("updates an existing project instead of duplicating it", async () => {
    const project = createProject("Rascunho");
    await saveProject(project);
    await saveProject({ ...project, title: "Rascunho atualizado" });

    const projects = await listProjects();
    expect(projects).toHaveLength(1);
    expect(projects[0]?.title).toBe("Rascunho atualizado");
  });

  it("deletes a project by id", async () => {
    const project = createProject("Projeto para excluir");
    await saveProject(project);
    await removeProject(project.id);

    expect(await listProjects()).toEqual([]);
  });


  it("persists animation keyframes with the project and restores them", async () => {
    const project = {
      ...createProject("Animação persistente"),
      animationTracks: {
        "arm-left": [
          { time: 0, rotation: -0.4 },
          { time: 2.5, rotation: 0.8 },
        ],
        head: [{ time: 1, rotation: 0.2 }],
      },
    };

    await saveProject(project);
    const reopened = await listProjects();

    expect(reopened).toHaveLength(1);
    expect(reopened[0]?.animationTracks).toEqual(project.animationTracks);
  });

  it("continues to load legacy projects without animation data", async () => {
    const legacyProject = createProject("Projeto antigo");
    await saveProject(legacyProject);

    const reopened = await listProjects();

    expect(reopened[0]).toEqual(legacyProject);
    expect(reopened[0]?.animationTracks).toBeUndefined();
  });

  it("does not restore a deleted fallback project when IndexedDB returns", async () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
      clear: () => values.clear(),
      key: (index: number) => Array.from(values.keys())[index] ?? null,
      get length() {
        return values.size;
      },
    };
    const availableIndexedDB = indexedDB;
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("indexedDB", undefined);

    const project = createProject("Projeto removido durante indisponibilidade");
    await saveProject(project);
    await removeProject(project.id);

    vi.stubGlobal("indexedDB", availableIndexedDB);
    expect(await listProjects()).toEqual([]);
    expect(values.has("walley-studio-ani:deleted-projects")).toBe(false);
  });
});
