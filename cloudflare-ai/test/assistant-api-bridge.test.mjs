import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";

const bridge = await readFile(new URL("../../assistant-api-bridge.js", import.meta.url), "utf8");

function executeBridge(origin) {
  const calls = [];
  const window = {
    location: { origin },
    fetch(input, init) {
      calls.push({ input, init });
      return Promise.resolve(new Response("ok"));
    }
  };
  runInNewContext(bridge, { window, Request, Response });
  return { window, calls };
}

test("SOURCE AO Vercel preview is routed to the isolated staging Worker", async () => {
  const { window, calls } = executeBridge("https://hmatias-astro-preview-git-qa-base-hmatias-astro-ebe7d7-hmatias.vercel.app");
  await window.fetch("https://api.comercialhmatiasps.com/api/ai", { method: "POST" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].input, "https://hmatias-ai-assistant-staging.matias500-mhf.workers.dev/api/ai");
});

test("legacy Pages preview is routed to the isolated staging Worker", async () => {
  const { window, calls } = executeBridge("https://pr-316.hmatias-pr316-preview.pages.dev");
  await window.fetch("https://api.comercialhmatiasps.com/api/ai");
  assert.equal(calls[0].input, "https://hmatias-ai-assistant-staging.matias500-mhf.workers.dev/api/ai");
});

test("production HMATIAS origin remains routed to the production AI Worker", async () => {
  const { window, calls } = executeBridge("https://comercialhmatiasps.com");
  await window.fetch("https://api.comercialhmatiasps.com/api/ai");
  assert.equal(calls[0].input, "https://hmatias-ai-assistant.matias500-mhf.workers.dev/api/ai");
});

test("unknown origins are never routed to the staging Worker", async () => {
  const { window, calls } = executeBridge("https://untrusted.example");
  await window.fetch("https://api.comercialhmatiasps.com/api/ai");
  assert.equal(calls[0].input, "https://hmatias-ai-assistant.matias500-mhf.workers.dev/api/ai");
});
