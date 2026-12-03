# 前端面试笔记与实验

这里收录前端面试和项目排查中容易答错、也能动手验证的问题。可以从一个反例开始：`[2, 10].sort()` 的第一项是什么？在列表最前面插入一行，正在编辑的输入框会跟着谁？缓存命中时，Network 面板一定会出现 304 吗？

## 按问题找笔记

| 你想弄清的问题 | 去哪里看 |
| --- | --- |
| 数字与中文怎么排序？深拷贝怎样保留环？数组与对象的展开有何不同？ | [JavaScript 语义与手写题](docs/javascript.md) |
| key、状态快照和 Effect 怎样配合？Suspense、错误边界与过渡分别何时生效？ | [React 渲染与异步 UI](docs/react.md) |
| 为什么拿到旧表单值？如何防止过期请求覆盖结果，又怎样测出这个问题？ | [表单、交互与接口契约](docs/forms-testing.md) |
| 新鲜缓存与 304 怎样区分？如何限制上传并发、显示下载进度、在 iframe 间传消息？ | [浏览器、HTTP 与异步请求](docs/browser-network.md) |
| 白屏先看什么？如何手算 CLS、理解 INP，或验证 SDK 有没有重复上报？ | [前端监控与性能指标](docs/performance.md) |
| 不定高列表怎样找首个可见行？瀑布流为什么按最短列触发分页？ | [虚拟列表与瀑布流](docs/virtualization.md) |
| 排序后如何定位可编辑记录？透视表小计怎么验算？Excel 导出保留了什么？ | [大表格、透视与写回](docs/tables.md) |
| 外边距为何折叠？筛选弹层该往哪边开？SVG 如何画多边形和描边动画？ | [CSS、SVG 与可视化](docs/layout-graphics.md) |
| 如何验证懒加载？Rollup 输出给谁使用？为什么 SPA 刷新子路由会 404？ | [前端工程化与发布排查](docs/engineering.md) |
| cherry-pick 为什么会冲突？reset 改了哪一层？worktree 如何并行开发？ | [Git 工作区与提交图](docs/git.md) |

面试前快速回顾可以先读[原笔记速查](src/notes.txt)。想练习项目题，可以从“编辑状态跟错行”“并发上传超限”或“页面布局抖动”中挑一个，先说明可观察的现象，再用代码、Network 记录或一组数字验证判断。

## 本地运行

使用 Node.js 22.12+ 的 22.x 或满足 Vite 7 要求的更新 LTS 版本。安装锁定依赖后启动项目。

```sh
npm ci
npm run dev
```

打开终端打印的本地地址，按下表访问对应路径。

| 路径 | 怎么观察 |
| --- | --- |
| `/` | 打开控制台并刷新，比较父子组件的 layout Effect 和普通 Effect；开发模式下根 StrictMode 会额外执行检查。 |
| `/?demo=list` | 1000 条记录只挂载视口附近的行。拖动滚动条观察行号替换，调整窗口宽度观察换行后的高度。 |
| `/async-error.html` | 打开控制台再点击按钮，观察定时器回调抛出的错误和外层 try/catch 的执行边界。 |
| `/float.html` | 在 Elements 面板切换父元素的 overflow，观察父子外边距折叠。 |
| `/测试水平居中再向右偏移.html` | 父宽 500px、子宽 100px，验证子元素左边缘与父元素相距 300px。 |
| `/theme.html` | 切换明暗主题并刷新，检查根元素的类名、CSS 自定义属性及本地保存的选择。 |

## 运行手写题和回归检查

```sh
npm test
npm run lint
npm run build
npm run preview
```

测试覆盖深拷贝的共享引用与环、深层数组展开、对象路径冲突，以及上传乱序完成与失败时的并发上限。上传实验使用模拟响应；对接真实服务时需要实现 `POST /upload-endpoint`，请求字段与续传约定见[分片上传笔记](docs/browser-network.md)。生产预览可以对照开发环境的 Effect 日志。[测试用例](test/examples.test.js)
