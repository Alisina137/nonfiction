import fs from "node:fs/promises";
import path from "node:path";

const rawTarget = process.env.API_PROXY_TARGET?.trim() ?? "";
const target = rawTarget.replace(/\/+$/, "");

if (!target) {
  console.error(
    "API_PROXY_TARGET is required for the Netlify production build. " +
    "Set it to the deployed API origin, for example https://nonfiction-api.onrender.com."
  );
  process.exit(1);
}

let parsed;
try {
  parsed = new URL(target);
} catch {
  console.error(`API_PROXY_TARGET is not a valid URL: ${rawTarget}`);
  process.exit(1);
}

if (parsed.protocol !== "https:") {
  console.error("API_PROXY_TARGET must use https:// in production.");
  process.exit(1);
}

const publishDir = path.resolve(
  process.cwd(),
  "artifacts/nonfiction-studio/dist/public",
);

await fs.mkdir(publishDir, { recursive: true });

const redirects = [
  `/api/*  ${target}/api/:splat  200`,
  "/*  /index.html  200",
  "",
].join("\n");

await fs.writeFile(path.join(publishDir, "_redirects"), redirects, "utf8");

console.log(`Netlify redirects generated for API origin: ${target}`);
