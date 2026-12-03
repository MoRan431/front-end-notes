// 用点连接路径；忽略空键名这一层，保留 null / undefined 叶子。
export function squashObject(input) {
  const leaves = [];
  const ancestors = new Set();
  const paths = new Set();

  function walk(value, path) {
    if (value === null || typeof value !== "object") {
      const key = path.join(".");
      if (paths.has(key)) throw new TypeError(`路径冲突：${key}`);
      paths.add(key);
      leaves.push([key, value]);
      return;
    }

    if (ancestors.has(value)) throw new TypeError("循环引用无法展开成有限路径");
    ancestors.add(value);
    for (const [key, child] of Object.entries(value)) {
      walk(child, key === "" ? path : [...path, key]);
    }
    ancestors.delete(value);
  }

  walk(input, []);
  return Object.fromEntries(leaves);
}
