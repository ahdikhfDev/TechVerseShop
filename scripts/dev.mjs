import { spawn } from "node:child_process";
import net from "node:net";
import process from "node:process";

const PORT = Number(process.env.PORT ?? 3001);
const PG_PORT = Number(process.env.PG_PORT ?? 5433);
const npx = "npx";
const shell = process.platform === "win32";

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    socket.setTimeout(800);
    socket.on("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.on("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.on("error", () => resolve(false));
  });
}

async function waitForPort(port, attempts = 60) {
  for (let index = 0; index < attempts; index += 1) {
    if (await isPortOpen(port)) return true;
    await delay(1000);
  }
  return false;
}

function run(command, args, options = {}) {
  return spawn(command, args, {
    stdio: "inherit",
    env: process.env,
    shell,
    ...options,
  });
}

async function waitForExit(child) {
  return new Promise((resolve) => child.on("exit", (code) => resolve(code ?? 0)));
}

async function main() {
  let postgres = null;

  if (!(await isPortOpen(PG_PORT))) {
    console.log(`[dev] Port ${PG_PORT} kosong, menjalankan PostgreSQL embedded...`);
    postgres = run(npx, ["tsx", "scripts/postgres.ts"]);
    const ready = await waitForPort(PG_PORT);
    if (!ready) {
      console.error("[dev] PostgreSQL gagal start. Cek .pgdata dan log di atas.");
      postgres.kill();
      process.exit(1);
    }
  } else {
    console.log(`[dev] PostgreSQL sudah berjalan di port ${PG_PORT}.`);
  }

  console.log("[dev] Menerapkan migrasi database...");
  const migrate = run(npx, ["prisma", "migrate", "deploy"]);
  const migrateCode = await waitForExit(migrate);
  if (migrateCode !== 0) {
    console.error("[dev] Migrasi gagal.");
    postgres?.kill();
    process.exit(migrateCode);
  }

  console.log(`[dev] Menjalankan Next.js di http://localhost:${PORT}`);
  const next = run(npx, ["next", "dev", "-p", String(PORT)]);
  console.log("[dev] Menjalankan worker (email & maintenance)...");
  const worker = run(npx, ["tsx", "scripts/worker.ts"]);

  const shutdown = () => {
    next.kill();
    worker.kill();
    postgres?.kill();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  const code = await waitForExit(next);
  worker.kill();
  postgres?.kill();
  process.exit(code);
}

main().catch((error) => {
  console.error("[dev]", error);
  process.exit(1);
});
