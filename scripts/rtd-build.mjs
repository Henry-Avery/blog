import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";

const canonical =
  process.env.READTHEDOCS_CANONICAL_URL || "https://docs.vllm.ai/projects/ascend-blog/";
const parsed = new URL(canonical);
const siteUrl = process.env.SITE_URL || parsed.origin;
const basePath = process.env.BASE_PATH || parsed.pathname.replace(/\/+$/, "") || "/";
const outputDir = process.env.READTHEDOCS_OUTPUT
  ? path.join(process.env.READTHEDOCS_OUTPUT, "html")
  : path.resolve("dist");

const env = { ...process.env, SITE_URL: siteUrl, BASE_PATH: basePath };
const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";

console.log(`[rtd-build] READTHEDOCS_CANONICAL_URL=${canonical}`);
console.log(`[rtd-build] Building with SITE_URL=${siteUrl} BASE_PATH=${basePath}`);

execFileSync(npmCmd, ["run", "build"], { stdio: "inherit", env });
execFileSync(npmCmd, ["run", "verify"], { stdio: "inherit", env });

if (process.env.READTHEDOCS_OUTPUT) {
  rmSync(outputDir, { recursive: true, force: true });
  mkdirSync(outputDir, { recursive: true });
  cpSync(path.resolve("dist"), outputDir, { recursive: true });
  console.log(`[rtd-build] Published verified static files to ${outputDir}`);
}
