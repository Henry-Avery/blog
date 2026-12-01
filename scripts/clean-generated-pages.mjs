import { globSync, unlinkSync } from "node:fs";

// A post or its last tag can disappear between two builds in the same checkout.
for (const page of globSync("dist/{posts,tags}/*/index.html")) {
  unlinkSync(page);
}
