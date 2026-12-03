// 练习范围：数组、普通对象及其自有可枚举数据属性。函数值沿用原引用。
export function deepClone(target, seen = new WeakMap()) {
  if (target === null || typeof target !== "object") return target;
  if (seen.has(target)) return seen.get(target);

  const proto = Object.getPrototypeOf(target);
  if (!Array.isArray(target) && proto !== null && proto !== Object.prototype) {
    throw new TypeError("此练习仅支持数组和普通对象");
  }

  const copy = Array.isArray(target) ? new Array(target.length) : Object.create(proto);
  seen.set(target, copy); // 先登记，环和共享引用才能指向同一个副本。
  for (const key of Reflect.ownKeys(target)) {
    const property = Object.getOwnPropertyDescriptor(target, key);
    if (!property.enumerable) continue;
    if (!("value" in property)) throw new TypeError("此练习仅复制数据属性");
    Object.defineProperty(copy, key, {
      ...property,
      value: deepClone(property.value, seen),
    });
  }
  return copy;
}
