// 深度优先展开数组，保留原例 for...of 把空槽读成 undefined 的行为。
export function flatten(arr) {
  const result = [];
  const iterators = [arr.values()];
  while (iterators.length) {
    const { done, value } = iterators.at(-1).next();
    if (done) {
      iterators.pop();
    } else if (Array.isArray(value)) {
      iterators.push(value.values());
    } else {
      result.push(value);
    }
  }
  return result;
}
