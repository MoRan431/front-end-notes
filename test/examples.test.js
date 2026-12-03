import test from "node:test";
import assert from "node:assert/strict";
import { deepClone } from "../src/algorithm/deepcopy.js";
import { flatten } from "../src/algorithm/flatArray.js";
import { squashObject } from "../src/algorithm/flaObj.js";
import { uploadChunksWithConcurrency as upload } from "../src/utils/uploadChunksWithConcurrency.js";

test("克隆保留环、共享引用、Symbol 键和稀疏数组", () => {
  const symbol = Symbol();
  const child = Object.create(null);
  const object = { a: child, [symbol]: child, holes: new Array(3) };
  object.self = object;
  const copy = deepClone(object);
  assert.equal(copy.self, copy);
  assert.equal(copy[symbol], copy.a);
  assert.notEqual(copy.a, child);
  assert.equal(Object.getPrototypeOf(copy.a), null);
  assert.equal(copy.holes.length, 3);
  assert.equal(0 in copy.holes, false);
  assert.throws(() => deepClone(new Map()), TypeError);
});

test("数组展开可处理深层嵌套和空槽", () => {
  let value = "end";
  for (let i = 0; i < 12000; i++) value = [value];
  assert.deepEqual(flatten([new Array(1), value, [], 0]), [undefined, "end", 0]);
});

test("对象路径处理空键、共享分支和路径歧义", () => {
  const leaf = { "": [null, undefined] };
  assert.deepEqual(squashObject({ a: leaf, b: leaf }), {
    "a.0": null, "a.1": undefined, "b.0": null, "b.1": undefined,
  });
  const cyclic = {};
  cyclic.me = cyclic;
  assert.throws(() => squashObject(cyclic), /循环/);
  assert.throws(() => squashObject({ "a.b": 1, a: { b: 2 } }), /冲突/);
});

test("上传乱序完成时仍限流，跳过已有分片并保留尾片", async t => {
  const active = new Map();
  const sizes = new Map();
  let peak = 0;
  t.mock.method(globalThis, "fetch", async (_url, { body }) => {
    const index = Number(body.get("chunkIndex"));
    sizes.set(index, body.get("file").size);
    return new Promise(resolve => {
      active.set(index, () => { active.delete(index); resolve({ ok: true }); });
      peak = Math.max(peak, active.size);
    });
  });
  const done = upload(new Blob(["12345678901"]), "hash", 2, 6, [1]);
  for (const index of [2, 3, 4, 5, 0]) {
    assert.ok(active.has(index));
    active.get(index)();
    await new Promise(resolve => setTimeout(resolve, 0));
  }
  assert.deepEqual(await done, [0, 2, 3, 4, 5]);
  assert.equal(peak, 3);
  assert.equal(sizes.get(5), 1);
});

test("失败停止派发、等在途请求结束并向调用方报告", async t => {
  const requests = [];
  t.mock.method(globalThis, "fetch", () => new Promise(resolve => requests.push(resolve)));
  const done = upload(new Blob(["123456"]), "hash", 1, 6, []);
  assert.equal(requests.length, 3);
  requests[0]({ ok: false, status: 503 });
  await new Promise(resolve => setTimeout(resolve, 0));
  requests[1]({ ok: true });
  requests[2]({ ok: true });
  await assert.rejects(done, /503/);
  assert.equal(requests.length, 3);
  assert.deepEqual(await upload(new Blob([]), "hash", 1, 0, []), []);
});
