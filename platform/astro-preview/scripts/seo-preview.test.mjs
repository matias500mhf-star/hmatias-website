import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));

async function htmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await htmlFiles(path));
    else if (entry.isFile() && entry.name.endsWith(".html")) files.push(path);
  }
  return files;
}

test("preview robots blocks crawling and does not advertise a sitemap", async () => {
  const robots = await readFile(join(dist, "robots.txt"), "utf8");
  assert.match(robots, /^User-agent: \*\s+Disallow: \/\s*$/);
  await assert.rejects(readFile(join(dist, "sitemap.xml"), "utf8"), { code: "ENOENT" });
});

test("every generated HTML page is explicitly non-indexable", async () => {
  const files = await htmlFiles(dist);
  assert.ok(files.length >= 40, "Expected the complete bilingual preview, found " + files.length + " HTML files");
  for (const file of files) {
    const html = await readFile(file, "utf8");
    const robotsTags = [...html.matchAll(/<meta\\b[^>]*\\bname=["']robots["'][^>]*>/gi)];
    assert.equal(robotsTags.length, 1, "Expected exactly one robots directive: " + file);
    const robotsContent = robotsTags[0][0].match(/\\bcontent=["']([^"']+)["']/i)?.[1] ?? "";
    const isRedirect = /<meta[^>]+http-equiv=["']refresh["']/i.test(html);
    assert.match(robotsContent, /\\bnoindex\\b/i, file);
    if (!isRedirect) assert.match(robotsContent, /\\bnofollow\\b/i, file);
  }
});

test("preview pages do not publish production canonicals", async () => {
  const files = await htmlFiles(dist);
  for (const file of files) {
    const html = await readFile(file, "utf8");
    const canonical = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
    if (canonical) assert.doesNotMatch(canonical[1], /^https:\/\/comercialhmatiasps\.com(?:\/|$)/i, file);
  }
});
