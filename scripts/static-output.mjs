import { access, cp, readdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const project = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = join(project, "dist");
const client = join(dist, "client");

if (process.argv[2] === "clean") {
  // Remove old build output, including obsolete SPA entry points.
  await rm(dist, { recursive: true, force: true });
} else if (process.argv[2] === "publish") {
  // Fail the build before publishing if either static page wasn't generated.
  for (const path of ["index.html", "index.pageContext.json", "updates/index.html", "updates/index.pageContext.json", "assets"]) {
    await access(join(client, path));
  }

  // Vike preview uses dist/client. Mirror only public files to dist/ for existing deployments.
  for (const entry of await readdir(client, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    if (entry.name === "client" || entry.name === "server") {
      throw new Error(`Reserved name in static output: ${entry.name}`);
    }
    await cp(join(client, entry.name), join(dist, entry.name), { recursive: true });
  }
  // This project is fully prerendered and doesn't publish a server bundle.
  await rm(join(dist, "server"), { recursive: true, force: true });
  console.log("Static pages ready in dist/ (also available in dist/client/).");
} else {
  throw new Error("Usage: node scripts/static-output.mjs clean|publish");
}
