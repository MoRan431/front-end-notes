// 实现一个函数，在将输入对象压扁成单层深度后，返回一个新对象，其中嵌套的键通过句点分隔符（.）"压扁"在一起。
// 例子 const object = { a: 5, b: 6, c: { f: 9, g: { m: 17, n: 3, }, }, };
// squashObject(object); // { a: 5, b: 6, 'c.f': 9, 'c.g.m': 17, 'c.g.n': 3 }
// 任何具有空值（null 和 undefined）的键仍然包含在返回的对象中。
// const object = { a: { b: null, c: undefined }, };
// squashObject(object); // { 'a.b': null, 'a.c': undefined }
// 它也应该适用于值是数组的属性：
// const object = { a: { b: [1, 2, 3], c: ['foo'] } };
// squashObject(object); // { 'a.b.0': 1, 'a.b.1': 2, 'a.b.2': 3, 'a.c.0': 'foo' }
// 空键应被视为该“层”不存在。
// const object = { foo: { '': { '': 1, bar: 2 }, }, };
// squashObject(object); // { foo: 1, 'foo.bar': 2 }

function squashObject(input) {
  const out = {};

  const isObjectLike = (v) => v !== null && typeof v === "object";

  function walk(value, pathParts) {
    // 不是对象/数组（含 null/undefined）就作为叶子写入
    if (!isObjectLike(value)) {
      const key = pathParts.join(".");
      // 顶层就不是对象/数组的情况：key 可能为空，这里按需要处理
      out[key] = value;
      return;
    }

    // 对象或数组：遍历其可枚举自有键（数组键是 "0","1"...）
    for (const k of Object.keys(value)) {
      const nextVal = value[k];

      // 空键：当作这一层不存在 => 不把 k 放进路径
      if (k === "") {
        walk(nextVal, pathParts);
      } else {
        walk(nextVal, pathParts.concat(k));
      }
    }
  }

  walk(input, []);
  return out;
}

// ====== examples ======
const object1 = {
  a: 5,
  b: 6,
  c: { f: 9, g: { m: 17, n: 3 } },
};
console.log(squashObject(object1));
// { a: 5, b: 6, 'c.f': 9, 'c.g.m': 17, 'c.g.n': 3 }

const object2 = { a: { b: null, c: undefined } };
console.log(squashObject(object2));
// { 'a.b': null, 'a.c': undefined }

const object3 = { a: { b: [1, 2, 3], c: ["foo"] } };
console.log(squashObject(object3));
// { 'a.b.0': 1, 'a.b.1': 2, 'a.b.2': 3, 'a.c.0': 'foo' }

const object4 = { foo: { "": { "": 1, bar: 2 } } };
console.log(squashObject(object4));
// { foo: 1, 'foo.bar': 2 }

