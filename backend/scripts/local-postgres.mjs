// Start an isolated PostgreSQL instance for this project, using installed PostgreSQL tools.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const local = path.join(root, ".local");
const data = path.join(local, "postgres");
const envPath = path.join(root, ".env");
const port = 55439;
let bin = process.env.PG_BIN || "";
if (!bin && process.platform === "win32") {
  const installed = path.join(process.env.ProgramFiles, "PostgreSQL");
  if (existsSync(installed)) {
    const version = readdirSync(installed).sort((a, b) => Number(b) - Number(a))[0];
    bin = path.join(installed, version, "bin");
  }
}

function run(name, args, input) {
  const exe = path.join(bin, name + (process.platform === "win32" ? ".exe" : ""));
  const result = spawnSync(exe, args, { input, encoding: "utf8", cwd: root, windowsHide: true });
  if (result.error || result.status !== 0) {
    throw new Error(result.error?.message || result.stderr || result.stdout || name + " failed.");
  }
}

if (process.argv.includes("--stop")) {
  run("pg_ctl", ["-D", data, "-m", "fast", "-w", "stop"]);
} else {
  mkdirSync(local, { recursive: true });
  if (!existsSync(envPath)) {
    const password = randomBytes(32).toString("hex");
    writeFileSync(envPath, `DATABASE_URL="postgresql://horology:${password}@127.0.0.1:${port}/postgres"\nAPP_URL="http://localhost:3000"\n`, { mode: 0o600, flag: "wx" });
  }
  const uri = readFileSync(envPath, "utf8").match(/^DATABASE_URL=["']?([^"'\s]+)/m)?.[1];
  const url = uri && new URL(uri);
  if (!url || url.hostname !== "127.0.0.1" || url.port !== String(port) || url.username !== "horology") {
    throw new Error("An existing .env uses another database. Use db:migrate with that database.");
  }
  if (!existsSync(path.join(data, "PG_VERSION"))) {
    const passwordFile = path.join(local, "init-" + randomBytes(12).toString("hex"));
    writeFileSync(passwordFile, decodeURIComponent(url.password) + "\n", { flag: "wx", mode: 0o600 });
    try {
      run("initdb", ["-D", data, "-U", "horology", "-A", "scram-sha-256", "--pwfile=" + passwordFile, "-E", "UTF8", "--locale=C"]);
    } finally {
      unlinkSync(passwordFile);
    }
  }
  const status = spawnSync(path.join(bin, "pg_ctl"), ["-D", data, "status"], { windowsHide: true });
  if (status.status !== 0) {
    run("pg_ctl", ["-D", data, "-l", path.join(local, "postgres.log"), "-o", `-h 127.0.0.1 -p ${port}`, "-w", "start"]);
  }
  console.info("Project PostgreSQL is ready on loopback port " + port + ".");
}
