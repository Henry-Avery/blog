import {readdir, readFile, stat} from "node:fs/promises";
import path from "node:path";
const root = path.resolve("dist");
const base = (process.env.BASE_PATH || "/").replace(/\/$/, "") + "/";
const origin = "https://example.invalid";
let links = 0;
async function walk(dir) {
  for (const file of await readdir(dir, {withFileTypes:true})) {
    const entry = path.join(dir,file.name);
    if (file.isDirectory()) {await walk(entry);continue;}
    if (!entry.endsWith(".html")) continue;
    const page = base + path.relative(root,entry).split(path.sep).join("/");
    const html = await readFile(entry,"utf8");
    for (const [,raw] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      const url = new URL(raw, origin + page);
      if (url.origin !== origin) continue;
      const pathname = decodeURIComponent(url.pathname);
      if (!pathname.startsWith(base)) throw Error(page + " links outside site: " + raw);
      let target = path.join(root,pathname.slice(base.length));
      if ((await stat(target)).isDirectory()) target = path.join(target,"index.html");
      if (!(await stat(target)).isFile()) throw Error("Missing " + target);
      if (url.hash && target.endsWith(".html")) {
        const id = decodeURIComponent(url.hash.slice(1));
        if (!(await readFile(target,"utf8")).includes('id="' + id + '"')) throw Error("Missing anchor " + raw);
      }
      links++;
    }
  }
}
await walk(root);
console.log("Validated local links, anchors and resources:",links,"at",base);
