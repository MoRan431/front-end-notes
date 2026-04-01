import _ from "loadsh";
export function deepClone(target, map = new WeakMap()) {
  // 1. 处理非引用类型（直接返回值）
  if (target === null || typeof target !== "object") {
    return target;
  }

  // 2. 检查映射表：若已复制，直接返回副本（解决循环引用）
  if (map.has(target)) {
    return map.get(target);
  }

  // 3. 区分对象/数组，创建空副本
  let cloneObj;
  if (target instanceof Array) {
    cloneObj = [];
  } else {
    cloneObj = {};
  }

  // 4. 记录到映射表：先存「原对象→副本」，避免后续递归时重复创建
  map.set(target, cloneObj);

  // 5. 递归遍历属性，复制到副本
  for (const key in target) {
    // 只复制自身属性（跳过原型链属性）
    cloneObj[key] = deepClone(target[key], map); // 传递映射表
  }

  return cloneObj;
}
const symbol = Symbol();
// 测试循环引用
const obj = {
  regex: new RegExp(/\w+/),
  symbol,
  fun: function () {
    console.log("fun");
  },
  map: new Map(),
  un: undefined,
  nan: Infinity,
};
console.log("origin: ", obj);
console.log("copied: ", JSON.parse(JSON.stringify(obj)));
console.log("loash copied: ", _.cloneDeep(obj));

const sym = Symbol("sym");
const obj2 = {
  fn: () => {},
  undefined: undefined,
  [sym]: "a",
};
