import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomBytes } from "node:crypto";

export function newId() {
  return randomBytes(12).toString("hex");
}

export function newToken() {
  return randomBytes(24).toString("base64url");
}

function empty() {
  return { projects: [], answers: [], usage: [] };
}

export function createFileStore(file) {
  mkdirSync(dirname(file), { recursive: true });
  if (!existsSync(file)) writeFileSync(file, JSON.stringify(empty()));
  let queue = Promise.resolve();

  function read() {
    try {
      return JSON.parse(readFileSync(file, "utf8"));
    } catch {
      return empty();
    }
  }

  function write(data) {
    const next = `${file}.tmp`;
    writeFileSync(next, JSON.stringify(data));
    renameSync(next, file);
  }

  function run(fn) {
    const job = queue.then(() => fn(read()));
    queue = job.then(() => {}, () => {});
    return job;
  }

  return {
    kind: "file",
    async getProjectByToken(token) {
      const data = read();
      return data.projects.find((item) => item.token === token) || null;
    },
    async saveProject(project) {
      return run((data) => {
        const index = data.projects.findIndex((item) => item.id === project.id);
        if (index >= 0) data.projects[index] = project;
        else data.projects.push(project);
        write(data);
        return project;
      });
    },
    async listProjects() {
      return read().projects;
    },
    async addAnswers(rows) {
      return run((data) => {
        data.answers.push(...rows);
        write(data);
        return rows.length;
      });
    },
    async answersFor(projectId) {
      return read().answers.filter((item) => item.projectId === projectId);
    },
    async addUsage(row) {
      return run((data) => {
        data.usage.push(row);
        write(data);
        return row;
      });
    },
    async usageCount(projectId, kind, month) {
      return read().usage.filter((item) => item.projectId === projectId && item.kind === kind && item.month === month).length;
    },
  };
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS cj_projects (
  id text PRIMARY KEY,
  token text UNIQUE NOT NULL,
  body jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS cj_answers (
  id text PRIMARY KEY,
  project_id text NOT NULL,
  body jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS cj_usage (
  id text PRIMARY KEY,
  project_id text NOT NULL,
  kind text NOT NULL,
  month text NOT NULL
);
`;

export async function createPgStore(databaseUrl) {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({ connectionString: databaseUrl, max: 3 });
  await pool.query(SCHEMA);
  return {
    kind: "postgres",
    async getProjectByToken(token) {
      const result = await pool.query("SELECT body FROM cj_projects WHERE token = $1", [token]);
      return result.rows[0]?.body || null;
    },
    async saveProject(project) {
      await pool.query(
        `INSERT INTO cj_projects (id, token, body) VALUES ($1, $2, $3::jsonb)
         ON CONFLICT (id) DO UPDATE SET token = EXCLUDED.token, body = EXCLUDED.body`,
        [project.id, project.token, JSON.stringify(project)],
      );
      return project;
    },
    async listProjects() {
      const result = await pool.query("SELECT body FROM cj_projects");
      return result.rows.map((row) => row.body);
    },
    async addAnswers(rows) {
      for (const row of rows) {
        await pool.query(
          "INSERT INTO cj_answers (id, project_id, body) VALUES ($1, $2, $3::jsonb) ON CONFLICT (id) DO NOTHING",
          [row.id, row.projectId, JSON.stringify(row)],
        );
      }
      return rows.length;
    },
    async answersFor(projectId) {
      const result = await pool.query("SELECT body FROM cj_answers WHERE project_id = $1 ORDER BY body->>'at'", [projectId]);
      return result.rows.map((row) => row.body);
    },
    async addUsage(row) {
      await pool.query(
        "INSERT INTO cj_usage (id, project_id, kind, month) VALUES ($1, $2, $3, $4)",
        [row.id || newId(), row.projectId, row.kind, row.month],
      );
      return row;
    },
    async usageCount(projectId, kind, month) {
      const result = await pool.query(
        "SELECT count(*)::int AS n FROM cj_usage WHERE project_id = $1 AND kind = $2 AND month = $3",
        [projectId, kind, month],
      );
      return result.rows[0].n;
    },
  };
}

export async function openStore(env = process.env, root = process.cwd()) {
  const url = String(env.DATABASE_URL || "").trim();
  if (url) return createPgStore(url);
  const dir = String(env.DATA_DIR || "").trim() || join(root, "data");
  return createFileStore(join(dir, "watch.json"));
}
