# 前端工程化：从依赖解析到发布验证

## Rollup 的插件、external 和产物格式各负责什么？

从一个 SDK 入口追踪：解析插件负责找到裸模块导入的文件，CommonJS 插件把相应依赖转成可参与打包的模块，TypeScript 转译处理类型语法；再由 Rollup 从实际导出和副作用分析模块图。`external` 声明留给消费者提供的依赖；打 IIFE/UMD 且外置依赖时，还要用 `output.globals` 约定浏览器中的全局名称。ESM、CommonJS 和 script 标签的加载方式不同，发布库时核对 `package.json` 的 exports 与真实产物。

构建后分别从真实消费入口导入、加载，检查默认/具名导出与 source map。SDK 可把宿主已有的 React 放 peerDependencies 并外置，避免同一页面加载多份 React。若包的初始化有副作用，错误的 tree-shaking 声明可能让注册逻辑消失。[Rollup 配置](https://rollupjs.org/configuration-options/)

## 静态导入和 lazy 导入，怎样在 Network 中看出区别？

静态导入的组件常与应用入口合并或进入共享 chunk，生产环境未必存在与组件同名的文件。`const Chart = lazy(() => import("./Chart.jsx"))` 在首次渲染该组件时请求模块；预加载、缓存和提取共享依赖会改变请求时间。把图表放到点击才打开的面板，比较两种生产构建。打开 Network、禁用缓存并刷新，记录点击前后的 JS 请求与 initiator，同时观察 Suspense 的 fallback。开发服务器逐模块提供源码，看到的请求形态可能不同。[React lazy](https://react.dev/reference/react/lazy) · [Rollup 输出选项](https://rollupjs.org/configuration-options/)

## npm 安装、React 版本或 ESLint 解析失败，从哪里查？

用 `node -v`、`npm ls react react-dom` 对照锁文件和 peerDependencies。React 与对应 renderer 要用兼容版本；`use(promise)` 在 React 19 是稳定 API，复现更早的 canary 教程需查该预发布版本的 API 与配套 renderer。要固定单个版本可用 `npm install --save-exact 包名@版本`，团队用 `npm ci` 复现 lockfile。遇到 ERESOLVE 先找冲突的 peer 约束；遇到 EACCES 先看出错路径和 npm prefix、用户缓存目录的归属。新建本地 Vite 项目可用 `npm create vite@latest` 选模板，执行前核对所选版本的 Node 要求。[React 19](https://react.dev/blog/2024/12/05/react-19) · [Vite 7 的 Node 要求](https://vite.dev/blog/announcing-vite7)

报错位置在第一行 import 也可能是 lint 找不到 tsconfig。在同一工作目录运行命令行 lint，用 `eslint --print-config 文件名` 看实际解析器、扩展名和项目路径。检查 TS/TSX 是否包含在匹配规则内，使用类型信息时再检查 tsconfig 根目录与 include，多项目工作区特别容易从错误的 cwd 找文件。浏览器能运行 JSX 只说明转译成功，不能证明通过了类型检查。[ESLint 配置](https://eslint.org/docs/latest/use/configure/configuration-files)

## Monorepo 和 CI/CD 如何应用到前端团队？

典型仓库可以同时有 `apps/web` 与 `packages/ui`。应用声明对 UI 包的依赖，workspace 按本地包关系安装；共用锁文件和测试约定，应用与组件可在同一次变更里验证。是否部署、怎样发版本是另外的决定。代价是要维护依赖边界、任务顺序和受影响项目的检查。[npm workspaces](https://docs.npmjs.com/cli/v10/using-npm/workspaces/)

CI 对提交执行安装、lint、测试和构建。持续交付让通过检查的产物随时可以发布，持续部署会自动把符合条件的版本送到生产。看 Jenkins 合并流水线先找失败 stage、具体仓库、分支和第一条失败命令；一个仓库合并成功不能证明其余仓库成功。发布前用要上线的同一产物验证入口、静态资源基础路径、接口代理和 history 路由刷新。

## SPA 首页正常，刷新子路由却 404，怎么定位？

直接输入 `/reports/2025` 时是服务器先接到文档请求。History 模式需要让应用路由回落到入口 HTML，同时保留真实静态文件和 API 的独立规则。若 JS 文件也回落成 HTML，Network 会看到 200 和错误的 Content-Type，应用仍会白屏。区分请求的是页面、静态资源还是 API，并看响应体、日志与代理前后的路径。浏览器请求不应直连业务数据库，使用服务端 API 访问服务层与数据访问层。

## VS Code Webview、浏览器扩展和网页怎么区分运行环境？

Webview 渲染 HTML，扩展宿主负责工作区、命令与文件权限。用 `postMessage` 交换有类型的消息，校验消息和路径，释放 panel 时取消订阅。资源通过 webview URI 加载，并设置 CSP。恢复隐藏标签与重开工作区要区分临时 DOM 状态、可序列化 UI 状态和已保存文件。桌面 Node 环境里能运行的扩展，在 Web Extension Host 还要检查浏览器 API 和文件系统适配。[VS Code Webview](https://code.visualstudio.com/api/extension-guides/webview)

VS Code 扩展可分发 VSIX，通过“从 VSIX 安装”加载。Chrome 扩展使用 manifest、content script / service worker 等入口；开发联调用“加载已解压的扩展程序”，面向普通用户的分发受平台与 Chrome 渠道约束，打包为 CRX 不保证别人可以直接拖入安装。扩展重新出现时，区分浏览器同步、组织策略和仍开启的开发加载路径。[Chrome 扩展分发](https://developer.chrome.com/docs/extensions/how-to/distribute)

## DevTools 的感叹号或 VS Code 里的乱码该怎样定位？

先看标记的悬停说明和 Issues 面板，再检查 Network 的 throttling、请求阻止以及 Sources 的 Local Overrides。一个已启用的覆盖规则可以使刷新后一直看到旧 mock；验证时检查具体请求是否带覆盖标识。同步 XHR 也是可能被提示的问题，需根据该次页面的诊断判断。[Chrome Network 参考](https://developer.chrome.com/docs/devtools/network/reference/)

仅提示符图标呈方框时先检查终端字体是否包含对应字形；整份源文件中文都错则先尝试用正确编码**重新打开**，确认内容恢复后再决定是否转换并保存。定位 JS 函数的调用方可用 Go to References 跳到引用列表，Peek References 在当前位置展开引用。构建产物的压缩名称则要结合 source map 和运行时调用栈。
