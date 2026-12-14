import { glob, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { parse, serialize } from "parse5";

const origin = "https://example.invalid";

function* elements(node) {
  if (node.attrs) yield node;
  for (const child of node.childNodes ?? []) yield* elements(child);
}

// Validate the deployed URLs first. Only rewrite the disposable review copy.
export async function verify(dir, { portable = false, base = process.env.BASE_PATH || "/" } = {}) {
  const root = path.resolve(dir);
  const prefix = base.replace(/\/+$/, "") + "/";
  const anchors = new Map();
  const fragments = [];
  let links = 0;
  for await (const file of glob("**/*.html", { cwd: root })) {
    const entry = path.join(root, file);
    const page = prefix + file.split(path.sep).join("/");
    const document = parse(await readFile(entry, "utf8"));
    const ids = new Set();
    anchors.set(entry, ids);
    for (const { attrs } of elements(document)) {
      for (const attr of attrs) {
        const raw = attr.value;
        if (attr.name === "id") ids.add(raw);
        if (attr.name !== "src" && attr.name !== "href") continue;
        const url = new URL(raw, origin + page);
        if (url.origin !== origin) continue;
        const pathname = decodeURIComponent(url.pathname);
        let target = path.join(root, pathname.slice(prefix.length));
        if (!pathname.startsWith(prefix) || (target !== root && !target.startsWith(root + path.sep))) {
          throw Error(page + " links outside site: " + raw);
        }
        let info = await stat(target, { throwIfNoEntry: false });
        if (info?.isDirectory()) {
          target = path.join(target, "index.html");
          info = await stat(target, { throwIfNoEntry: false });
        }
        if (!info?.isFile()) throw Error(page + " missing local file: " + raw);
        if (url.hash && target.endsWith(".html")) {
          fragments.push({ page, target, raw, id: decodeURIComponent(url.hash.slice(1)) });
        }
        if (portable && !raw.startsWith("#")) {
          const relative = path.relative(path.dirname(entry), target);
          attr.value = relative.split(path.sep).map(encodeURIComponent).join("/") + url.search + url.hash;
        }
        links++;
      }
    }
    if (portable) await writeFile(entry, serialize(document));
  }
  if (!anchors.has(path.join(root, "index.html"))) throw Error("Missing site index");
  for (const { page, target, raw, id } of fragments) {
    if (!anchors.get(target)?.has(id)) throw Error(page + " missing anchor " + raw);
  }
  console.log("Validated local links, anchors and resources:", links, "at", prefix);
}

if (import.meta.main) await verify("dist");
