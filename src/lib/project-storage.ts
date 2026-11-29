export interface Project {
  id: string;
  title: string;
  story: string;
  createdAt: string;
  updatedAt: string;
}

const DATABASE_NAME = "walley-studio-ani";
const STORE_NAME = "projects";
const FALLBACK_KEY = "walley-studio-ani:projects";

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
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Não foi possível abrir o armazenamento local."));
    request.onblocked = () => reject(new Error("O armazenamento está bloqueado por outra aba."));
  });
}

function readFallback(): Project[] {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    return raw ? (JSON.parse(raw) as Project[]) : [];
  } catch {
    return [];
  }
}

function writeFallback(projects: Project[]): void {
  localStorage.setItem(FALLBACK_KEY, JSON.stringify(projects));
}

export async function listProjects(): Promise<Project[]> {
  try {
    const database = await openDatabase();
    const projects = await new Promise<Project[]>((resolve, reject) => {
      const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).getAll();
      request.onsuccess = () => resolve(request.result as Project[]);
      request.onerror = () => reject(request.error);
    });
    database.close();

    // Import any projects previously saved by the fallback while IndexedDB was unavailable.
    const fallbackProjects = readFallback();
    const mergedById = new Map<string, Project>(projects.map((project) => [project.id, project] as const));
    const migrationProjects: Project[] = [];

    fallbackProjects.forEach((fallbackProject) => {
      const currentProject = mergedById.get(fallbackProject.id);
      if (!currentProject || fallbackProject.updatedAt > currentProject.updatedAt) {
        mergedById.set(fallbackProject.id, fallbackProject);
        migrationProjects.push(fallbackProject);
      }
    });

    if (migrationProjects.length > 0) {
      try {
        const migrationDatabase = await openDatabase();
        await new Promise<void>((resolve, reject) => {
          const transaction = migrationDatabase.transaction(STORE_NAME, "readwrite");
          const store = transaction.objectStore(STORE_NAME);
          migrationProjects.forEach((project) => store.put(project));
          transaction.oncomplete = () => resolve();
          transaction.onerror = () => reject(transaction.error);
          transaction.onabort = () => reject(transaction.error ?? new Error("Migração local cancelada."));
        });
        migrationDatabase.close();
        try {
          localStorage.removeItem(FALLBACK_KEY);
        } catch {
          // Keep the fallback copy if browser storage is restricted.
        }
      } catch {
        // Return the merged list even if the migration cannot be persisted yet.
      }
    }

    return Array.from(mergedById.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return readFallback().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
}

export async function saveProject(project: Project): Promise<void> {
  try {
    const database = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(project);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error ?? new Error("Salvamento cancelado."));
    });
    database.close();
  } catch {
    const projects = readFallback().filter((item) => item.id !== project.id);
    writeFallback([project, ...projects]);
  }
}

export async function removeProject(id: string): Promise<void> {
  try {
    const database = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error ?? new Error("Exclusão cancelada."));
    });
    database.close();
  } catch {
    writeFallback(readFallback().filter((project) => project.id !== id));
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
