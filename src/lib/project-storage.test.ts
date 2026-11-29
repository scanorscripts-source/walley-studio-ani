import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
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
});
