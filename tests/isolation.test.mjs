import test from "node:test";
import assert from "node:assert/strict";

const base = process.env.TEST_URL || "http://localhost:3000";
const url = base + "/api/items";

async function session() {
  const response = await fetch(url);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), []);
  const header = response.headers.get("set-cookie");
  assert.match(header, /HttpOnly/i);
  return header.split(";")[0];
}

function post(cookie, body) {
  return fetch(url, { method: "POST", headers: { cookie, "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

test("requires a browser session and validates input", async () => {
  assert.equal((await post("", {})).status, 403);
  assert.equal((await post(await session(), {})).status, 400);
});

test("saves records, isolates workspaces and enforces domain rules", async () => {
  const owner = await session();
  const other = await session();
  const payload = { name: "Launch", medium: "social", source: "tg", url: "https://example.org/?x=1&utm_source=old#here" };
  const response = await post(owner, payload);
  assert.equal(response.status, 200);
  const [record] = await response.json();
  assert.ok(record.id);
  assert.equal(record.owner, undefined);
  assert.deepEqual(await (await fetch(url, { headers: { cookie: other } })).json(), []);
  assert.equal((await (await fetch(url, { headers: { cookie: owner } })).json())[0].id, record.id);
  const path = base + "/r/" + record.id;
  assert.equal((await fetch(path)).status, 200);
  assert.equal((await post(owner, payload)).status, 409);
  assert.equal((await post(owner, { ...payload, url: "javascript:alert(1)" })).status, 400);
  const click = () => fetch(path + "/go", { method: "POST", redirect: "manual" });
  const result = await click();
  assert.equal(result.status, 303);
  const target = new URL(result.headers.get("location"));
  assert.deepEqual(target.searchParams.getAll("utm_source"), ["tg"]);
  assert.equal(target.hash, "#here");
  assert.equal(target.searchParams.get("x"), "1");
  const change = { id: record.id, active: false };
  assert.equal((await post(other, change)).status, 409);
  const [paused] = await (await post(owner, change)).json();
  assert.equal(paused._count.clicks, 1);
  assert.equal((await click()).status, 410);
});
