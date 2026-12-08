import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import path from "node:path";

const databaseDir = path.resolve(".pgdata");
const port = Number(process.env.PG_PORT ?? 5433);
const user = process.env.PG_USER ?? "postgres";
const password = process.env.PG_PASSWORD ?? "postgres";
const database = process.env.PG_DATABASE ?? "techverse";

const pg = new EmbeddedPostgres({
  databaseDir,
  port,
  user,
  password,
  persistent: true,
  autoRehydrateSymlinks: true,
  authMethod: "password",
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  onLog: (message) => {
    if (
      message.includes("LOG:") ||
      message.includes("ready to accept") ||
      message.includes("Success.") ||
      message.includes("shutting down")
    ) {
      console.log(`[postgres] ${message.trim()}`);
    }
  },
  onError: (error) => console.error("[postgres]", error),
});

if (!existsSync(path.join(databaseDir, "PG_VERSION"))) {
  console.log("[postgres] initialising cluster…");
  await pg.initialise();
}

await pg.start();

const client = pg.getPgClient();
await client.connect();
const existing = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [database]);
if (existing.rowCount === 0) {
  await pg.createDatabase(database);
  console.log(`[postgres] database ${database} created`);
}
await client.end();

console.log(`[postgres] PostgreSQL 16 siap di 127.0.0.1:${port}/${database}`);

let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  console.log("[postgres] menghentikan cluster…");
  await pg.stop().catch(() => undefined);
  process.exit(0);
}
process.on("SIGINT", () => void stop());
process.on("SIGTERM", () => void stop());

await new Promise(() => undefined);
