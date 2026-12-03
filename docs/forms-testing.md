# 表单、交互与接口契约

## 为什么手点查询有数据，字段一变化就查却拿到旧值？

假设从“上海”改选“南京”，在同一个 onChange 里先更新状态、再读取上一次渲染的 state 拼请求，两次调用读到的值可能不同。用这次事件的 nextValue 直接构造查询，或订阅已提交的筛选条件，选一种触发来源。`setTimeout(fn, 0)` 只是把读取移到后续任务，不能表达“表单数据已经就绪”。

远程下拉再加一层时序：选 A 发请求 1，选 B 发请求 2，第二个先返回。把父字段放入请求参数与缓存键，切换时清除失效的子项；用 AbortController 或递增序号使过时响应失效。验证时刻意让 A 的响应比 B 晚返回，并检查表单值、显示 label 和最终提交参数。[React 状态快照](https://react.dev/learn/state-as-a-snapshot) · [Ant Design Form](https://ant.design/components/form/)

## Ant Design 的 initialValues、name 和联动订阅分别负责什么？

`Form.Item name` 是表单 store 的字段路径，嵌套路径可写 `["address", "city"]`。HTML 中的 id 或 name 可能由控件生成，无法单凭 DOM 属性还原任意 NamePath。可从组件源码、React DevTools 的 props 或 `form.getFieldsValue(true)` 核实模型。`initialValues` 用于初始化；详情异步回来后用 `setFieldsValue` 写入。校验规则和渲染依赖分别检查，不要期待改一个 required 星号就清除已产生的错误。

Ant Design 的 `setFieldsValue` 通常不会触发 `onValuesChange`，这是为避免程序写值产生循环。要响应字段当前值可以使用 `Form.useWatch`；业务若在写入后必须请求，也可以显式传入新的字段集。按事件日志区分用户操作和程序写入。[Ant Design Form FAQ](https://ant.design/components/form/#faq)

## 何时直接执行按钮动作，何时弹 Popconfirm？

让一次点击只进入一个分支。无需确认时直接执行；需要确认时设置受控 `open`，由 `onConfirm` 执行，取消只关闭。不要在按钮 onClick 和确认回调里同时提交。异步执行中禁用重复提交，用 finally 复位；多个独立按钮各自有进行中状态。同一服务端写操作还需幂等，按钮禁用只覆盖本次交互。[Ant Design Popconfirm](https://ant.design/components/popconfirm/)

## 如何验证 CIDR 或接口 JSON，才能告诉用户哪一部分错了？

以只接受 IPv4 前缀的输入框为例，先按一个 `/` 分出地址与前缀。地址必须恰好四段十进制数字，每段 0–255；前缀是十进制整数 0–32，空段和多余分隔符直接报错。`192.0.2.0/24` 合法，`192.0.2.256/24` 地址越界，`192.0.2.0/33` 前缀越界。是否接受前导零、是否必须为对齐的网络地址都要单独约定。支持 IPv6 时应使用对应的解析器。

接口模型可用 JSON Schema 描述。例：在 `$defs.address` 中定义地址形状，用 `"$ref": "#/$defs/address"` 复用；`#/$defs/address` 是 JSON Pointer 片段，`$anchor` 可给子模式命名，树形 children 可以引用节点自身。`properties` 里的声明不会自动把字段变为必填，要加 `required`。编辑器用 `json.schemas` 关联文件可以获得补全，接口入站数据仍要实际执行校验。[JSON Schema 复用与递归](https://json-schema.org/understanding-json-schema/structuring)

## 维护 Ext JS 老项目时，怎样跟踪选择器、下拉和 save？

经典 MVC Controller 的 `refs` 用 selector 查找组件并根据 ref 名称生成 getter；getter 返回的是匹配的组件，`initData` 等方法由该组件实现。方法未定义时检查 selector 实际命中的 xtype、实例是否已创建、方法属于 view 还是 controller。ComboBox 的 `displayField` 决定可读文字，`valueField` 决定提交值，`queryMode` 区分本地过滤和远程查询。

`model.save()` 根据模型状态选择 create/update 等操作，再由 proxy 配置映射到 HTTP 方法。新记录与已有记录各保存一次，检查模型 id、phantom、proxy 类型、actionMethods、实际 URL 和 payload。REST proxy 与普通 Ajax proxy 的默认方法可不同，只有接口明确要求 POST 时才改映射。[Ext JS Model](https://docs.sencha.com/extjs/6.2.2/classic/Ext.data.Model.html) · [Ext JS ComboBox](https://docs.sencha.com/extjs/6.2.2/classic/Ext.form.field.ComboBox.html)

## 如何把一次前后端分歧变成可重复的测试？

用一个最小请求记录方法、路径、参数、状态码、响应示例、期望与实得。约定空列表、分页末尾、无权限、会话过期、业务校验失败的返回；单个接口 500 不应让全站退出登录。按状态和业务错误码分别处理，并保留 requestId 便于跨端定位。把相同夹具用于 mock、契约测试和组件测试，能发现“HTTP 200 但 UI 取错字段”这类错误。

Jest 或 Node 的测试运行器可负责组织断言、替身和生命周期。共享只读配置可放测试套件，当前 case 的请求、响应与令牌放单例测试上下文，避免先后顺序依赖。React Testing Library 的 `renderHook` 可以通过 `result.current` 读取 Hook 当次返回，`rerender` 检查参数变化，`unmount` 验证清理。对用户能看到的行为，先检查按钮状态、结果列表和错误文案。[Testing Library API](https://testing-library.com/docs/react-testing-library/api/)
