# JavaScript：从反例理解语义

## 为什么 10 会排在 2 前面？中文怎么排？

`sort()` 会修改原数组。省略比较函数时，普通元素先转成字符串，再按 UTF-16 码元序列比较。数字、大小写混排的英文和中文都可能与人的预期不同。比较函数要能返回负数、零、正数，返回布尔值会破坏比较关系。

```js
[2, 10, 1].sort()                     // [1, 10, 2]
[2, 10, 1].sort((a, b) => a - b)       // [1, 2, 10]
const names = ["张三", "李四"];
const byName = new Intl.Collator("zh-CN", { numeric: true });
const sorted = [...names].sort(byName.compare); // 保留输入顺序不变
```

稀疏数组排序还会移动空槽。想保留原数组可复制后排序，支持的环境也可用 `toSorted()`。[ECMAScript 数组方法](https://tc39.es/ecma262/multipage/indexed-collections.html#sec-array.prototype.sort) · [Intl.Collator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Collator)

## 对象、数组、空值怎么区分？默认值为什么吃掉了 0？

`typeof null === "object"`，数组也返回 `"object"`。判断非空对象可写 `value !== null && typeof value === "object"`，判断数组用 `Array.isArray(value)`。校验一个记录还要检查它的字段。`Object.hasOwn(row, "quantity")` 能区分字段缺失与值为 `undefined`。选默认值时，`count ?? 1` 保留合法的 `0`，`count || 1` 会把它替换。查询表单可以依字段规则区分空白字符串、空数组和合法的 `0`、`false`。

## 赋值、提升和短路分别返回什么？

`a = 3` 这个表达式的值是 `3`，所以 `b = (a = 3)` 会给两个已声明的变量赋值。`var` 声明在函数或全局作用域内提前建立绑定并初始化为 `undefined`，赋值仍在原位置执行。`let/const` 在初始化前处于暂时性死区，提前读取会抛错。

`&&` 的优先级高于 `||`，两者都从左到右短路并返回操作数。例如 `"" || (0 && load())` 返回 `0`，不会调用 `load`。`a || b && c` 和 `(a || b) && c` 在 `a` 为真值时可能返回不同结果。涉及按钮可见性或权限时，用括号把业务分组写出来。[MDN 运算符优先级](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Operator_precedence)

## 怎样生成互相独立的对象，或按 ID 合并两个数组？

`Array(3).fill({})` 的三个位置指向同一对象。`Array.from({ length: 3 }, (_, id) => ({ id }))` 为每一项调用一次工厂。按 ID 合并时先说清覆盖单位和输出顺序。

```js
const oldRows = [{ id: 2, value: "旧" }, { id: 1, value: "保留" }];
const updates = [{ id: 2, value: "新" }, { id: 3, value: "追加" }];
const byId = new Map(oldRows.map(row => [row.id, row]));
for (const row of updates) byId.set(row.id, row);
const merged = [...byId.values()]; // id 依次为 2、1、3，整条记录被替换
```

同一个键再次 `set` 会保留第一次插入的位置。如果接口只返回改动字段，需显式合并字段，同时约定嵌套对象与空值的覆盖策略。`1` 和 `"1"` 是不同的键。

## 金额保留两位、判断整数和生成标识分别用什么？

`(2).toFixed(2)` 返回字符串 `"2.00"`。接口若需要数值，转回 `Number` 会丢失末尾的零。浮点误差会影响舍入，涉及结算时先约定精度、币种和舍入规则，可用最小货币单位的整数计算。`Number.isInteger("2")` 是 `false`，先区分输入字符串与数值，并在处理编号时保留前导零。`Number("")` 是 `0`，`Number("12x")` 是 `NaN`。

在支持的安全上下文中，`crypto.randomUUID()` 可生成 v4 UUID。它适合请求关联 ID、记录首次创建时的临时标识。每次 React render 都生成新 ID 会让列表项重新挂载。[Number.toFixed](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/toFixed) · [Crypto.randomUUID](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID)

## 深拷贝到底要保留什么？

设 `a.left` 和 `a.right` 指向同一对象，且 `a.self === a`。合理的图拷贝应满足 `b !== a`、`b.self === b`、`b.left === b.right` 和 `b.left !== a.left`。递归前就登记 `原对象 → 副本` 才能满足这些约束。仓库的实现支持数组与普通数据对象，保留自有可枚举字符串键、Symbol 键及稀疏长度。函数沿用引用，访问器和特殊对象会显式报错。[运行示例](../src/algorithm/deepcopy.js)

`JSON.stringify` 会丢掉对象上的 `undefined`、函数和 Symbol 键，`NaN/Infinity` 变成 `null`，遇到环会抛错。浏览器的 `structuredClone` 可复制环、Date、Map、Set 等受支持类型，遇到函数会抛 `DataCloneError`。选方案前先列出要保留的类型和引用关系。[结构化克隆算法](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm)

## 展平数组和展平对象各有什么歧义？

数组练习用显式迭代器栈深度优先遍历有限无环的嵌套数组，避免深递归和 `push(...大数组)` 的参数个数上限。遍历与输出规模成正比，辅助栈随嵌套深度增长。`flatten([, [2]])` 得到 `[undefined, 2]`，内置 `flat(Infinity)` 会跳过空槽。[数组展开](../src/algorithm/flatArray.js)

对象练习只处理普通数据与数组的自有可枚举字符串键。`{ a: { "": [null] } }` 输出 `{ "a.0": null }`，空容器没有叶子。字面键 `"a.b"` 和路径 `a → b` 会重名，实现会报告冲突。路径上的环会报错，同一个对象出现在两条独立路径则两处都遍历。[对象路径展开](../src/algorithm/flaObj.js)

## 中文字符、Base64 与 URL 编码解决什么问题？

`/\p{Script=Han}/u` 识别汉字脚本，比硬编码基本区间覆盖得广。是否允许标点、数字和其他文字要单独定义。`btoa` 接受每个字符对应单字节的字符串；处理中文先用 `TextEncoder` 得到 UTF-8 字节，解码时反向操作。Base64 可还原，适合传输字节，保密需要独立的加密协议。`encodeURIComponent` 编码单个 URL 组件，构建查询参数可以把原值交给 `URLSearchParams`，提前编码一次会让百分号再次被编码。[Unicode 属性](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape) · [btoa](https://developer.mozilla.org/en-US/docs/Web/API/Window/btoa)

## 两个数组各写一行 forEach，第二个为什么报错？

如果上一行是 `[1].forEach(log)`，下一行以 `[2]` 开头，语法允许把它接在上一表达式后面，解析成对 `forEach` 返回值取下标再调用。换行并不总会插入分号。表达式末尾写分号，或避免下一条语句直接以 `[`、`(` 开头。另一个常见坑是 `file.response?.rows.map(fn)` 只对 response 做空值保护；rows 也可能缺失时先检查它的类型。

要把数组中的空格替换成“空格”，可用 `items.map(x => x === " " ? "空格" : x)`。只替换第一次命中时先用 `findIndex` 并处理 -1。把字段名数组变成待填写对象可用 `Object.fromEntries(keys.map(k => [k, undefined]))`；JSON 序列化时对象里这些 undefined 字段会被省略。只接受布尔假值用 `value === false`，`!value` 还会匹配 0 和空字符串等。[自动分号插入](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Lexical_grammar#automatic_semicolon_insertion)

## 文件大小和日期为什么“算对了但显示错了”？

格式化文件大小时先确认输入单位，再选 1000 的 SI（kB、MB）或 1024 的 IEC（KiB、MiB），0 单独处理。例如 1,048,576 字节是 1 MiB。日期要区分只含年月日的业务日期、带时区的时间点、用户界面的本地显示。`toISOString()` 返回 UTC，直接截前十位在本地午夜附近可能得到前一天。可用带明确 locale 和 timeZone 的 `Intl.DateTimeFormat` 格式化时间点；跨端传递时约定 ISO 字串或毫秒时间戳。

## 同一明文两次加密结果不同，怎样判断实现是否正确？

先比较解密后的**原始字节**。随机填充可以使同一明文每次生成不同密文。前后端要约定公私钥配对、算法与填充、字符编码、密文表示；Base64 中的加号若当成表单编码的空格处理，会破坏传输。用非敏感样本分别验证 ASCII、中文和长度上限，检查库返回的失败值。调试记录仅保留长度与步骤，避免将私钥或业务明文写进日志。[JSEncrypt 项目文档](https://github.com/travist/jsencrypt)
