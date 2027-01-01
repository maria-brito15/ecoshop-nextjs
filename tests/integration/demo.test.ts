/**
 * Static demo (spec 020): the pieces that replace Redis and node:crypto in the browser.
 * The rest of the app runs unchanged there; `npm run demo:test` runs this whole suite over the
 * demo's database, and the journey in the browser is recorded in the capability's status.md.
 */
import test from "node:test";
import assert from "node:assert/strict";
import * as node from "node:crypto";
import * as browser from "../../demo/src/crypto";
import { createClient } from "../../demo/src/redis";
import path from "node:path";
import demoPath from "../../demo/src/path";

test("REQ-DEMO-11: createHash and randomBytes give what node:crypto gives", () => {
  for (const text of ["", "token", "açaí ♻"]) {
    assert.equal(browser.createHash("sha256").update(text).digest("hex"), node.createHash("sha256").update(text).digest("hex"));
  }
  const token = browser.randomBytes(32).toString("base64url");
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(token, browser.randomBytes(32).toString("base64url"));
});

test("REQ-DEMO-11: randomInt stays in the range, with the maximum excluded", () => {
  const seen = new Set(Array.from({ length: 500 }, () => browser.randomInt(3, 6)));
  assert.deepEqual([...seen].sort(), [3, 4, 5]);
  assert.ok(Array.from({ length: 200 }, () => browser.randomInt(2)).every((n) => n === 0 || n === 1));
});

test("REQ-DEMO-11: a refresh token is consumed once", async () => {
  const redis = createClient();
  await redis.set("refresh:a", "7", { EX: 60 });
  assert.equal(await redis.getDel("refresh:a"), "7");
  assert.equal(await redis.getDel("refresh:a"), null);
});

test("REQ-DEMO-11: the rate limit window counts, and NX does not restart it", async () => {
  const redis = createClient();
  const hit = () => redis.multi().set("rate_limit:x", 0, { EX: 60, NX: true }).incr("rate_limit:x").exec();
  assert.deepEqual(await hit(), ["OK", 1]);
  assert.deepEqual(await hit(), [null, 2]);
  const ttl = await redis.ttl("rate_limit:x");
  assert.ok(ttl > 0 && ttl <= 60);
});

test("REQ-DEMO-11: expired keys are gone, and a pattern finds only its keys", async () => {
  const redis = createClient();
  await redis.set("cache:old", "1", { EX: -1 });
  await redis.set("cache:products:1", "1");
  await redis.set("cache:brands", "1");
  assert.equal(await redis.get("cache:old"), null);
  const found: string[] = [];
  for await (const key of redis.scanIterator({ MATCH: "cache:products*" })) found.push(key);
  assert.deepEqual(found, ["cache:products:1"]);
});

test("REQ-DEMO-11: path gives what node:path gives for photo names", () => {
  for (const name of ["a.JPG", "a", ".png", "x/../y.webp", "a.b.gif", "a."]) {
    assert.equal(demoPath.extname(name), path.posix.extname(name), name);
    assert.equal(demoPath.basename(name), path.posix.basename(name), name);
  }
});
