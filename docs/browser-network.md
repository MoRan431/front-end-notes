# 浏览器、HTTP 与异步请求

## 缓存命中一定能在 Network 里看到 304 吗？

一个可缓存的 GET 响应带 `Cache-Control: max-age=600` 和 `ETag: "v1"`。首次返回 200 和实体。通常在新鲜期内再次使用时直接读缓存，开发者工具可能显示 `from memory cache` 或 `from disk cache`；这次读取没有新的 HTTP 响应。过期、刷新或指令要求验证时，客户端可以发条件请求。

| 接下来发生什么 | 请求和结果 |
| --- | --- |
| 缓存仍有实体和 ETag | 发送 `If-None-Match: "v1"`。服务端确认仍匹配可回 304，无消息体。缓存更新相应元数据，复用原实体。 |
| 只有时间验证器 | 把原 `Last-Modified` 带入 `If-Modified-Since`。两种条件同时出现时优先评估 `If-None-Match`。 |
| 内容已变，或缓存已清空 | 已变的资源通常回 200 与新实体。缓存清空后通常是无条件请求，客户端没有旧实体供 304 复用。 |

`max-age` 按响应年龄判断新鲜度，优先于 `Expires`。ETag 是服务端选择的不透明标识，可以是弱验证器，不必是文件哈希。`no-cache` 允许存储但复用前需验证；`no-store` 要求缓存不得存储此次消息。`private` 限制共享缓存。常见搭配是 HTML 可存储、每次验证，带内容哈希的静态资源长期缓存；部署时仍应保留旧 HTML 引用到的资源。[RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html) · [条件请求语义](https://www.rfc-editor.org/rfc/rfc9110.html#name-preconditions)

## 两个 Promise 同时启动，为什么分开 await 可能出现未处理拒绝？

`async` 函数同步执行到第一个真正的 `await`，随后把后续工作安排为 Promise 反应。若先创建 slow 和 fast，先 `await slow`、再 `await fast`，fast 提前拒绝时可能暂时没有处理器。相互独立且要求全部成功的任务，在创建后立即组合。

```js
const [profile, permissions] = await Promise.all([loadProfile(), loadPermissions()]);
```

`Promise.all` 遇到拒绝会尽快拒绝整体 Promise，其余请求仍可继续。需要每项结局时用 `allSettled`；有依赖关系时先 await 第一项再启动第二项。`catch` 返回普通值会让后继链恢复成功，想继续向上传递错误要 `throw`。同理，围住 `setTimeout` 注册语句的同步 `try/catch` 在回调运行时已退出。把处理器放到实际抛错的回调中，或把异步工作接入能被 await 的 Promise。[异步函数](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function) · [定时器实验](../public/async-error.html)

## 大文件如何限制并发和断点续传？

以大小 11 字节、分片大小 2 为例，分片编号为 0–5，第 5 片只有 1 字节。如果服务端已确认 1，客户端只发 0、2、3、4、5。`Blob.slice(start, end)` 的右端不包含在内。仓库示例最多开三个 worker，每个 worker 等自己的请求结束后再领一片。`Promise.race` 返回兑现的值，用这个分片编号去 Promise 数组里 `indexOf` 找不到原 Promise，容易误删仍在途的请求并突破上限。[上传实现](../src/utils/uploadChunksWithConcurrency.js) · [乱序与失败测试](../test/examples.test.js)

函数参数依次为文件、协议里的文件标识、分片字节数、从 0 开始扫描的分片数、已确认的数字编号。端点为 `POST /upload-endpoint`，表单字段为 `file`、`fileMD5`、`chunkIndex`、`totalChunks`。成功返回本轮上传的编号；遇到失败停止领取新片，等已发请求结束后向调用方抛错。重试前重新查服务端确认列表。生产服务还要定义分片幂等、完整性校验与最终合并，仓库提供客户端实现和模拟响应的测试。

## 下载大文件时，进度为什么有时无法显示百分比？

`await fetch()` 返回响应头后，正文可能仍在传输。检查 `response.ok`，再用 `response.body.getReader()` 逐块读取，每次累加 `value.byteLength`。`Content-Length` 缺失、内容编码后长度与读取字节口径不一致时，展示已接收字节数即可。有已知且同口径的总数才计算百分比。把所有块保存在数组里再创建 Blob，内存占用仍随文件变大；支持流式文件写入的环境可让 `pipeTo` 传播背压和失败。用户取消则中止 fetch 或流。

直接导航下载可由服务端返回 `Content-Disposition: attachment`，中文文件名可用 `filename*=UTF-8''...`。脚本 fetch 后需由前端触发保存；Blob URL 用完后释放。跨域脚本要读取 `Content-Disposition`，服务端还要通过 CORS 暴露这个响应头。请求头 `Content-Type` 描述发出去的正文，`Accept` 才表达希望接收的类型。[Fetch 流式读取](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#streaming_the_response_body) · [Content-Disposition](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Disposition)

## iframe 能读到父页面的 sessionStorage 吗？如何交换消息？

先比较协议、主机和端口，再看顶层浏览上下文。同一标签页中的同源父子页面通常共享该源的会话存储；跨源 iframe 有自己的存储分区，存储策略和 sandbox 也可能进一步限制访问。刷新通常保留数据。新标签页通常独立，有 opener 时初始值可能从打开者复制，此后各自变化。[sessionStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage)

跨源传业务消息可以用 `postMessage`。发送方指定准确的目标 origin；接收方验证 origin、`event.source` 以及消息结构。先等子页发 ready，再传首条数据，可以避免监听器还未安装。用 type 区分事件，用 requestId 匹配请求和回复，卸载时解除监听。[Window.postMessage](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage)

## SPA 的后退、hash 和页面浏览量如何关联？

`history.pushState` 新增会话历史条目，`replaceState` 改写当前条目；调用它们不会直接发出 `popstate`。前进后退遍历历史时可触发 `popstate`；改变 fragment 可触发 `hashchange`，用 pushState/replaceState 改 fragment 则不会触发 hashchange。路由库提供的 history/navigate 还可能包装了原生能力，要看对象的导入与版本。

统计 PV 优先订阅路由已提交事件。若同时监听多种信号，以明确的页面身份去重，单独记录初次进入。保存上个路由及进入时间，`document.referrer` 在同文档导航时不会随路由更新。产品是否把 query/hash 的变化计作新页需明确定义。[History API](https://developer.mozilla.org/en-US/docs/Web/API/History_API/Working_with_the_History_API)

## 如何 mock 接口，并确认页面真正用上了它？

在 Network 里找到页面实际发出的请求，核对 method、路径、参数、状态码和响应包裹层；例如渲染读 `data.rows`，只给一个顶层数组会得到空表。Chrome DevTools 的 Local Overrides 可用于替换响应体或头，启用后重发请求并检查 Network 中的实际响应。涉及新增、修改、删除等具有状态的流程时，使用能保存状态的 mock handler。预览与线上表现不同，还要比对最终请求 URL、静态资源版本、组件注册与环境配置。[Chrome DevTools 本地覆盖](https://developer.chrome.com/docs/devtools/overrides)

## 查询参数能放数组吗？hash 路由里的问号又在哪里？

URL 查询由键值对组成，数组表示法由接口约定。`const p = new URLSearchParams(); p.append("tag", "js"); p.append("tag", "css");` 产生 `tag=js&tag=css`，读取全部用 `p.getAll("tag")`。若直接传对象 `{ tag: ["js", "css"] }`，数组会转成一个含逗号的字符串。对于 `/app?lang=zh#/list?page=2`，`location.search` 只有 `?lang=zh`，路由内的 page 要按 router 的 hash 规则读取。`location.href` 是完整 URL，`document.documentElement` 是当前文档根元素，在 HTML 中通常是 html。[URLSearchParams](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams)

## 脚本在读流，为什么浏览器下载面板还没出现？

fetch 的响应属于页面；即使服务端给了 attachment，网络请求也不会自动成为浏览器下载管理器里的任务。`await response.blob()` 后再创建链接触发下载，用户可能要等整份内容到内存后才看到原生下载提示。希望浏览器从传输开始接管时，可使用直接指向下载地址的链接；需 POST 或自定义认证头的场景，可先创建导出任务，取得短时有效的下载地址再导航。页面内显示进度条和浏览器原生面板是两种独立的反馈渠道。[Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)

## 为什么请求头出现 keep-alive，离开页面时数据仍会丢？

HTTP/1.x 的 `Connection: keep-alive` 描述连接复用；fetch 的 `keepalive: true` 描述页面卸载后浏览器可继续处理这个小请求。后者受在途正文额度等限制，`sendBeacon` 也只表明浏览器是否接受排队。关键业务操作要在正常交互中等待服务端确认，并能幂等重试；离开页面的通知只能作为补充。[Fetch keepalive](https://developer.mozilla.org/en-US/docs/Web/API/Request/keepalive)
