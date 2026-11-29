import type { PartAnimationTracks } from "../features/compositor/part-animation";

export interface Project {
  id: string;
  title: string;
  story: string;
  animationTracks?: PartAnimationTracks;
  createdAt: string;
  updatedAt: string;
}

const DATABASE_NAME = "walley-studio-ani";
const STORE_NAME = "projects";
const FALLBACK_KEY = "walley-studio-ani:projects";
const DELETED_KEY = "walley-studio-ani:deleted-projects";

function isAnimationTracks(value: unknown): value is PartAnimationTracks {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.values(value as Record<string, unknown>).every((frames) =>
    Array.isArray(frames) && frames.every((frame) =>
      !!frame &&
      typeof frame === "object" &&
      Number.isFinite((frame as Record<string, unknown>).time) &&
      Number.isFinite((frame as Record<string, unknown>).rotation),
    ),
  );
}

function isProject(value: unknown): value is Project {
  if (!value || typeof value !== "object") return false;
  const project = value as Record<string, unknown>;
  return (
    typeof project.id === "string" &&
    typeof project.title === "string" &&
    typeof project.story === "string" &&
    (project.animationTracks === undefined || isAnimationTracks(project.animationTracks)) &&
    typeof project.createdAt === "string" &&
    typeof project.updatedAt === "string"
  );
}

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `project-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB indisponível neste navegador."));
      return;
    }

    const request = indexedDB.open(DATABASE_NAME, 1);
    let settled = false;

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => {
      if (settled) {
        request.result.close();
        return;
      }
      settled = true;
      resolve(request.result);
    };
    request.onerror = () => {
      if (settled) return;
      settled = true;
      reject(request.error ?? new Error("Não foi possível abrir o armazenamento local."));
    };
    request.onblocked = () => {
      if (settled) return;
      settled = true;
      reject(new Error("O armazenamento está bloqueado por outra aba."));
    };
  });
}

function runTransaction(
  database: IDBDatabase,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    let transaction: IDBTransaction;
    try {
      transaction = database.transaction(STORE_NAME, mode);
      action(transaction.objectStore(STORE_NAME));
    } catch (error) {
      reject(error);
      return;
    }
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Falha na transação local."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Transação local cancelada."));
  });
}

function readFallback(): Project[] {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isProject) : [];
  } catch {
    return [];
  }
}

function writeFallback(projects: Project[]): void {
  localStorage.setItem(FALLBACK_KEY, JSON.stringify(projects));
}

function readDeletedIds(): string[] {
  try {
    const raw = localStorage.getItem(DELETED_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

function writeDeletedIds(ids: string[]): void {
  localStorage.setItem(DELETED_KEY, JSON.stringify(Array.from(new Set(ids))));
}

function clearFallbackEntries(projectId: string): void {
  writeFallback(readFallback().filter((project) => project.id !== projectId));
}

function clearDeletionMarker(projectId: string): void {
  writeDeletedIds(readDeletedIds().filter((id) => id !== projectId));
}

function sortProjects(projects: Project[]): Project[] {
  return projects.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function listProjects(): Promise<Project[]> {
  try {
    const database = await openDatabase();
    let storedProjects: Project[];
    try {
      storedProjects = await new Promise<Project[]>((resolve, reject) => {
        const request = database
          .transaction(STORE_NAME, "readonly")
          .objectStore(STORE_NAME)
          .getAll();
        request.onsuccess = () => resolve((request.result as unknown[]).filter(isProject));
        request.onerror = () => reject(request.error ?? new Error("Falha ao ler projetos."));
      });
    } finally {
      database.close();
    }

    const deletedIds = readDeletedIds();
    const deletedSet = new Set(deletedIds);
    const mergedById = new Map<string, Project>(
      storedProjects
        .filter((project) => !deletedSet.has(project.id))
        .map((project) => [project.id, project] as const),
    );
    const migrationProjects: Project[] = [];

    readFallback().forEach((fallbackProject) => {
      if (deletedSet.has(fallbackProject.id)) return;
      const currentProject = mergedById.get(fallbackProject.id);
      if (!currentProject || fallbackProject.updatedAt > currentProject.updatedAt) {
        mergedById.set(fallbackProject.id, fallbackProject);
        migrationProjects.push(fallbackProject);
      }
    });

    if (migrationProjects.length > 0 || deletedIds.length > 0) {
      try {
        const migrationDatabase = await openDatabase();
        try {
          await runTransaction(migrationDatabase, "readwrite", (store) => {
            migrationProjects.forEach((project) => store.put(project));
            deletedIds.forEach((id) => store.delete(id));
          });
          try {
            localStorage.removeItem(FALLBACK_KEY);
            localStorage.removeItem(DELETED_KEY);
          } catch {
            // Keep fallback data and deletion markers if browser storage is restricted.
          }
        } finally {
          migrationDatabase.close();
        }
      } catch {
        // Keep the merged in-memory result; retry migration on the next read.
      }
    }

    return sortProjects(Array.from(mergedById.values()));
  } catch {
    const deletedSet = new Set(readDeletedIds());
    return sortProjects(readFallback().filter((project) => !deletedSet.has(project.id)));
  }
}

export async function saveProject(project: Project): Promise<void> {
  try {
    const database = await openDatabase();
    try {
      await runTransaction(database, "readwrite", (store) => {
        store.put(project);
      });
    } finally {
      database.close();
    }

    try {
      clearFallbackEntries(project.id);
      clearDeletionMarker(project.id);
    } catch {
      // IndexedDB already contains the saved project; fallback cleanup can be retried.
    }
  } catch {
    const projects = readFallback().filter((item) => item.id !== project.id);
    writeDeletedIds(readDeletedIds().filter((id) => id !== project.id));
    writeFallback([project, ...projects]);
  }
}

export async function removeProject(id: string): Promise<void> {
  try {
    const database = await openDatabase();
    try {
      await runTransaction(database, "readwrite", (store) => {
        store.delete(id);
      });
    } finally {
      database.close();
    }

    try {
      clearFallbackEntries(id);
      clearDeletionMarker(id);
    } catch {
      // The IndexedDB deletion succeeded; stale fallback data is filtered during migration.
    }
  } catch {
    // A tombstone prevents an older IndexedDB copy from reappearing when storage recovers.
    writeDeletedIds([...readDeletedIds(), id]);
    clearFallbackEntries(id);
  }
}

export function createProject(title = "Minha primeira história"): Project {
  const now = new Date().toISOString();
  return {
    id: createId(),
    title,
    story: "",
    createdAt: now,
    updatedAt: now,
  };
}
