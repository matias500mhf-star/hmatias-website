import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const config = JSON.parse(
  await readFile(new URL("../wrangler.staging.jsonc", import.meta.url), "utf8")
);

test("staging assistant has its own Worker identity and AI binding", () => {
  assert.equal(config.name, "hmatias-ai-assistant-staging");
  assert.equal(config.main, "src/index.js");
  assert.deepEqual(config.ai, { binding: "AI" });
  assert.equal(config.workers_dev, true);
});

test("staging assistant only allows the isolated Astro preview origin", () => {
  const allowedOrigins = config.vars.ALLOWED_ORIGINS.split(",").map(value => value.trim());
  assert.ok(allowedOrigins.includes("https://pr-316.hmatias-pr316-preview.pages.dev"));
  assert.ok(allowedOrigins.includes("https://hmatias-astro-preview-git-qa-base-hmatias-astro-ebe7d7-hmatias.vercel.app"));
  assert.equal(allowedOrigins.length, 2);
  assert.equal(config.vars.SERVICE_NAME, "hmatias-ai-assistant-staging");
  assert.equal(Object.hasOwn(config.vars, "SOURCE_AO_PUBLIC_API_BASE"), false);
});

test("staging assistant rate limit is 20 requests per 60 seconds", () => {
  assert.equal(config.ratelimits.length, 1);
  assert.equal(config.ratelimits[0].name, "RATE_LIMITER");
  assert.match(config.ratelimits[0].namespace_id, /^\d+$/);
  assert.equal(config.ratelimits[0].simple.limit, 20);
  assert.equal(config.ratelimits[0].simple.period, 60);
});

test("staging assistant has no database, storage or production service bindings", () => {
  for (const key of [
    "d1_databases",
    "kv_namespaces",
    "r2_buckets",
    "services",
    "queues",
    "routes",
    "secrets"
  ]) {
    assert.equal(Object.hasOwn(config, key), false, key + " must not be configured");
  }
});
