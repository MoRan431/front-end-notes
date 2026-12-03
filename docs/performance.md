# 前端监控、白屏与性能指标

## 白屏时第一步看什么？

先保留日志再刷新，按文档 → JS/CSS → 应用挂载 → 接口数据 → 可见布局逐层排查。静态 chunk 取回的是 HTML，即使显示 200 也会有 MIME 或解析错误；动态 import 404 可出现在旧 HTML 引用已删除文件的部署窗口。根节点已有子元素但看不见时，检查尺寸、display、遮挡及样式；只有 loading 时看请求是否悬而未决、错误是否被吞掉。用具体失败资源或调用栈验证结论。

一个依赖主 bundle 才初始化的 SDK 很难观察 bundle 本身加载失败。可用轻量入口监听资源与运行时错误，结合 HTML 交付、服务端日志和合成探测。定时检查根容器是否持续为空只是一条线索，骨架屏、权限空态和慢加载都会干扰判断。[Chrome Network 参考](https://developer.chrome.com/docs/devtools/network/reference/)

## 怎样准确计算 CLS？试算两组偏移

一条意外布局偏移的分数为影响区域比例 × 移动距离比例。仅渲染新元素本身不一定产生偏移，要看可见的既有元素是否移动。忽略 `hadRecentInput` 为真的条目；例如点击后的短时间窗口通常可排除预期变化，滚动并不会普遍豁免偏移。把合格条目按会话窗口累加，相邻偏移间隔小于 1 秒且窗口最长约 5 秒，取分数最高的窗口。

| 偏移时间 | 该条得分 | 窗口结果 |
| --- | ---: | --- |
| 0.2 s、0.8 s | 0.04、0.05 | 第一组 0.09 |
| 2.1 s、2.6 s | 0.08、0.06 | 第二组 0.14 |

这个访问的 CLS 为 **0.14**。一次会话可持续发生偏移，单在 load 时读取会漏掉后续变化。给图片设定尺寸或宽高比、为异步卡片预留空间，再记录同样操作对照。iframe 内部偏移在顶层页面 JS 观测中存在盲区。[CLS 定义与限制](https://web.dev/articles/cls)

## FCP、LCP、INP 与 CLS 如何放进同一张报表？

FP 是首次绘制，FCP 是首次绘制文本、图片等内容；LCP 观察视口内最大候选内容的绘制时间，后加载的大图可能改变候选。INP 衡量一次访问中代表性较慢交互到下一帧绘制的延迟，涉及输入等待、处理、呈现。旧 SDK 中的 FID 只看首次输入开始处理前的等待，迁移报表时应另开指标。CLS 无单位。

Core Web Vitals 以 LCP ≤ 2.5 s、INP ≤ 200 ms、CLS ≤ 0.1 为良好阈值。站点汇总看真实访问的第 75 百分位，移动与桌面可分别分析；没有符合条件的交互时，INP 应记录为缺失。不要把样本缺失填成 0 再求分位。[Web Vitals](https://web.dev/articles/vitals)

## 采集器为什么要 buffered？性能监控 SDK 如何避免漏报或重复上报？

`PerformanceObserver.observe({ type: "paint", buffered: true })` 可请求已缓冲的该类型条目，适合脚本晚于首次绘制才加载的情况。先检查支持的 entry type，匹配 `first-paint` 与 `first-contentful-paint` 的名字；记录条目的 `startTime`。导航耗时从同一 navigation entry 的相应阶段相减；跨域资源的详细 timing 还受 `Timing-Allow-Origin` 等条件限制。

指标库已处理许多页面生命周期细节。集成 `web-vitals` 时可按需注册 `onLCP/onINP/onCLS`，用 metric.id 关联同一指标的更新，明确后端采用最新 value 或累加 delta。页面变为 hidden 时可尝试用 `sendBeacon` 或 `fetch(..., {keepalive:true})` 提交小批量数据；排队成功仍非服务端确认。初始化保持幂等，销毁时断开 observer、事件监听和定时器，检查后退缓存恢复场景。[PerformanceObserver](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver/observe) · [web-vitals](https://github.com/GoogleChrome/web-vitals)

## 怎样从一条报错追到用户遇到的操作？

运行时异常、资源加载失败、`unhandledrejection` 和业务请求失败分别接入。资源错误通常用捕获阶段监听，Promise 拒绝单独处理；HTTP 500 要检查 response.ok。记录版本、路由模板、时间、错误类型、请求耗时和可关联的 requestId。按版本配对 source map 定位源码，指纹去重、按会话采样、限制队列与重试次数。排除 SDK 自己的上报请求，避免反馈循环。SPA 的页面浏览量和停留时长还需要路由与可见性信号；页面打开十分钟并不代表用户看了十分钟。[SPA 路由记录](browser-network.md) · [全局错误事件](https://developer.mozilla.org/en-US/docs/Web/API/Window/error_event)

## DOMContentLoaded、load 和长任务说明了什么？

HTML 解析完成且 defer 脚本及默认延后的模块脚本执行后，文档才触发 DOMContentLoaded。样式表通常不直接阻塞 HTML 解析，但可能阻塞渲染以及等待样式的脚本；解析器遇到普通同步脚本会暂停。window 的 load 还要等参与加载事件的图片等资源完成。采集器晚注册时先检查 `document.readyState` 再决定立即读已有条目或等待事件。[DOMContentLoaded](https://developer.mozilla.org/en-US/docs/Web/API/Document/DOMContentLoaded_event)

在主线程连续运行超过 50ms 的任务属于长任务。一次 120ms 的任务中，超过 50ms 的 70ms 是阻塞部分；用户输入可能在这期间排队。在 Promise 微任务内继续循环仍可能长期占据主线程。可以拆分到后续任务、把纯计算移到 Worker，最后用 Performance 面板复测输入到下一帧的时间。[优化长任务](https://web.dev/articles/optimize-long-tasks)

## 怎样包装 XHR/fetch 才能保留原业务行为？

保存原方法与调用接收者，把参数、返回值和异常原样传下去。XHR 在 open/send 附近记录方法、URL 与开始时间，在 loadend 汇总结局，并区分 abort、timeout 和 error；fetch 的拒绝和 HTTP 错误状态需分开记录。记录请求元数据即可，读取正文会消费流。SDK 的采集或传输失败不能改变业务请求结果。销毁时只撤去仍属于本实例的包装，避免覆盖另一个工具后装的拦截器。

服务端按 release 与脚本 URL 匹配构建时上传的 source map；在入库前归一化路由和时间单位、裁剪敏感字段、校验事件格式与去重。用“SDK 重复初始化 → 发一个请求 → 销毁 → 再请求”验证没有重复记录，且两个请求的业务结果都正确。[XMLHttpRequest 事件](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest/loadend_event)
