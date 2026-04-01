export function flatten(arr) {
  const result = [];

  for (const item of arr) {
    if (Array.isArray(item)) {
      result.push(...flatten(item));
    } else {
      result.push(item);
    }
  }

  return result;
}

// function flatten(arr) {
//   return arr.reduce((acc, cur) => {
//     return acc.concat(Array.isArray(cur) ? flatten(cur) : cur);
//   }, []);
// }
