# React：从一次渲染推断下一次屏幕变化

## 列表头部插入一行，为什么编辑状态跑到别人身上？

给 A、B 两行各放一个输入框，在 B 输入文字，然后在最前面插入 X。如果用下标作 key，旧位置 1 现在代表 A，React 可能把 B 的组件状态或未受控输入值留在这个位置。用数据库 ID 可以让身份随数据移动。key 只需在同一父节点的兄弟中唯一，组件类型和在树中的位置也参与状态保留。key 不作为普通 prop 传入，也不保证跳过渲染；要在组件内读 ID，请单独传。顺序和身份都固定的展示列表可以使用下标。[列表与 key](https://react.dev/learn/rendering-lists) · [保留与重置状态](https://react.dev/learn/preserving-and-resetting-state)

## Hooks 复用什么？setState 会把两个字段绑定起来吗？

自定义 Hook 复用订阅、状态更新等逻辑，每个调用实例有独立的状态。可从 props/state 直接推导的值在渲染时计算，少维护一份需要同步的副本。类组件依然可以实现错误边界的生命周期。`this.setState({ a: this.state.b })` 只读取当次的值；以后替换 `b` 不会同步替换 `a`。若二者引用同一对象，原地改对象会让两者都读到改动，也会破坏 React 的更新判断。[复用 Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks) · [状态快照](https://react.dev/learn/state-as-a-snapshot)

## 为什么第一个 Effect 改了状态，第二个还打印旧值？

每次渲染创建一组捕获该次 props/state 的闭包。假设初值为 0，挂载时一个 Effect 调用 `setCount(1)`，另一个以 `[count]` 为依赖打印 count。第一次提交的闭包仍然打印 0，下一次提交打印 1。连续按前值累加时，用 `setCount(n => n + 1)`；打印值时先区分渲染、提交、事件处理和下一次提交。

`useEffect(fn)` 在每次提交后运行；`[]` 在挂载时设置，卸载时清理；`[x]` 在挂载及依赖按 `Object.is` 比较发生变化时运行，重新设置前先执行上一次清理。新建的对象引用即使字段相同也会重新触发。Effect 适合与外部系统同步，用户点击产生的提交请求可直接放在事件处理器。[useEffect](https://react.dev/reference/react/useEffect)

## 父子 Effect 日志应该怎样读？

首页有父、子各两个 layout Effect 和两个普通 Effect。打开控制台刷新，可在这棵树的初次提交中观察子组件同类日志先于父组件，以及 layout 组先于普通 Effect 组。`useLayoutEffect` 可以在浏览器绘制前测量 DOM 并同步调整布局，耗时工作会阻塞绘制。普通 Effect 在一些交互或同步更新下也可能早于绘制。不要把观察到的父子日志先后当成跨组件协作协议。

根入口启用了 `StrictMode`。开发模式会额外进行一轮设置与清理来检查对称性；当前日志示例只打印设置，所以会看到重复日志。生产构建的首次挂载可用于对照。[父组件](../src/components/Father.tsx) · [子组件](../src/components/Child.tsx) · [StrictMode](https://react.dev/reference/react/StrictMode) · [useLayoutEffect](https://react.dev/reference/react/useLayoutEffect)

## Suspense 什么时候显示 loading，什么时候显示错误？

以专辑页面为例，`lazy` 加载模块或 React 19 的 `use(albumsPromise)` 在渲染时读取未完成资源，会让最近的 Suspense 展示 fallback。完成后 React 重试渲染；读取已经拒绝的 Promise，会交给最近能捕获该渲染错误的 Error Boundary。普通 Effect 里的 fetch 需要自行维护加载、错误状态。原生 fetch 遇到 HTTP 404/500 仍会正常兑现，转换成错误要检查 `response.ok`。

```jsx
<ErrorBoundary fallback={<p>专辑加载失败</p>}>
  <Suspense fallback={<p>正在加载专辑…</p>}>
    <Albums albumsPromise={albumsPromise} />
  </Suspense>
</ErrorBoundary>
```

这里的 ErrorBoundary 由应用或库提供。Promise 应由框架或稳定的资源缓存提供；组件每次渲染都 `new Promise`，重试时会再次遇到新资源。排查 loading 一直转，先看 Promise 身份；排查错误面板不出现，检查是否把错误 catch 后返回了普通值。交换边界顺序不是触发错误处理的必要条件。重试失败资源时需要换掉已拒绝的缓存项，并重置错误边界。事件处理器和普通异步回调中的错误需在对应调用链处理。[use](https://react.dev/reference/react/use) · [Suspense](https://react.dev/reference/react/Suspense) · [错误边界](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary)

## 输入框、慢列表与嵌套边界怎样安排？

受控输入应立即更新。可把查询条件的另一次状态更新放入 `startTransition`，或把 `useDeferredValue(query)` 传给慢列表。输入显示新值时列表可继续显示上一版结果，并用 `query !== deferredQuery` 表示正在追赶。`startTransition` 会立即调用传入的函数，把符合条件的状态更新标记为可中断的过渡；它不会把同步大计算挪到其他线程。延迟值没有固定毫秒数，也不负责减少网络请求。

一个 Suspense 包裹的兄弟内容可以一起揭示。希望专辑先出现、评论稍后出现，可为评论设内层边界。已经揭示的内容在过渡或延迟值更新时可以保留，首次展示的新边界仍可显示 fallback。代码分割、请求开始时机和 UI 揭示顺序是三件可以独立观察的事。[useTransition](https://react.dev/reference/react/useTransition) · [useDeferredValue](https://react.dev/reference/react/useDeferredValue)

## 如何封装 WebSocket，卸载后为什么还会重连？

以连接 URL 为 Effect 依赖，在设置阶段创建连接和监听器，在清理中解除监听、取消重试定时器并关闭本次连接。原生 `WebSocket` 用 `addEventListener` 和 `close()`；Socket.IO 是另一套协议与客户端 API。发消息前检查 `readyState === WebSocket.OPEN`，按产品需求决定断线消息丢弃、排队或重试。追加消息用 `setMessages(prev => [...prev, message])`，长连接需限制历史条数。

重连应区分主动关闭与意外断开，可采用退避、上限及抖动；URL 改变后旧连接晚到的消息或定时器应失效。在根 StrictMode 下观察一次连接、清理、再连接，能揭露重复订阅问题。[WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket) · [useEffect](https://react.dev/reference/react/useEffect)

## 怎样测试异步渲染和指针交互？

在测试中 `const user = userEvent.setup()`，`await user.click(button)` 后用 `findByRole` 等待异步出现的 UI；查询当下是否缺席用 `queryByRole`。`act` 把测试动作引发的 React 更新冲刷到可断言状态，测试库的辅助函数已包裹常见操作。自己推进定时器或驱动外部订阅时，再用 `await act(async () => { … })`。指针按下与释放、不同目标间的移动可用 `user.pointer` 描述。JSDOM 不做真实排版，遮挡、坐标和点击区域要放到浏览器里验证。[React act](https://react.dev/reference/react/act) · [Testing Library 指针](https://testing-library.com/docs/user-event/pointer/)
