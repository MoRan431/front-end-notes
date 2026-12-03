# CSS 布局、SVG 与可视化

## 怎样验证一个子元素真正居中后又向右移动了 100px？

在 500px 宽、无边框和内边距的父容器里，100px 宽的子项居中后左边缘应在 200px，再右移 100px 应在 300px。水平主轴用 `justify-content: center`，再用 `transform: translateX(100px)` 移动绘制位置。`space-between` 只有一个子项时会落在主轴起点。外边距参与布局计算，不能把 `margin-left: 100px` 简单理解成从中心右移 100px。可以用两个元素的 `getBoundingClientRect().left` 相减验证。[居中偏移实验](../public/测试水平居中再向右偏移.html)

## 为什么改父元素的 overflow，子元素的顶部空白就变了？

普通块布局在满足条件时，父元素与第一个流内块级子元素的上外边距会折叠；正外边距折叠时通常取较大值。实验里父元素上 margin 为 30px，子元素为 40px。取消父元素的 `overflow: hidden` 观察内外间距，再将它改成 `display: flow-root`。两种写法都能建立独立的块格式化上下文（BFC），后者不需要裁剪溢出内容。边框、内边距、flex/grid 布局等也会改变折叠条件。[BFC 实验](../public/float.html) · [块格式化上下文](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Display/Block_formatting_context)

## 第一个 span、em 大小和占位文本分别由什么决定？

`div > span:first-of-type` 选择每个 div 直接子元素中的第一个 span，即使之前有别的标签。`span:first-child` 要求它是父元素的第一个元素子节点。若要任意深度中的第一个匹配，用 `container.querySelector("span")`。

设置 `font-size: 2em` 时相对父元素字号计算；用于 padding 等属性时 `em` 相对本元素字号。`rem` 以根元素字号为基准。输入框说明太长时优先提供可见 label 或帮助文字；`::placeholder` 适合样式提示，占位文本会在输入后消失。控制文本换行要分清字符串是否含换行符，以及渲染端是否保留空白，例如 `white-space: pre-wrap`。[MDN 长度单位](https://developer.mozilla.org/en-US/docs/Web/CSS/length) · [first-of-type](https://developer.mozilla.org/en-US/docs/Web/CSS/:first-of-type)

## 下拉筛选器为什么会被表格遮住？怎样决定向上还是向下展开？

先找裁剪祖先（overflow）与层叠上下文。提高弹层自身的 z-index 无法越过祖先的裁剪。可把弹层挂到合适的 overlay 容器，用按钮的 bounding rect 定位。将视口底部到按钮底部的空间与弹层所需高度比较；下方不足且上方更宽裕就向上展开，两侧都不足时限制高度并允许滚动。用 fixed 定位时按视口坐标计算，挂到滚动容器内则要换算成该容器的坐标。窗口缩放、滚动和内容高度变化后重新定位。键盘打开、Esc 关闭及焦点返回也应一并验证。[getBoundingClientRect](https://developer.mozilla.org/en-US/docs/Web/API/Element/getBoundingClientRect)

## 主题切换、HSL 和自定义下划线如何实现？

将背景、文字与主色声明为根元素上的 CSS 自定义属性，通过根类名覆盖，再把用户选择存进 localStorage。实验页刷新后会恢复手动选择；如果产品支持跟随系统，另行区分“系统 / 浅色 / 深色”，系统模式监听 `prefers-color-scheme`。[主题切换实验](../public/theme.html)

`hsl(45deg 100% 50%)` 是色相 45 度、饱和度 100%、明度 50% 的颜色。透明度可写在斜杠后。给文字加下划线可以组合 `text-decoration-color`、`text-decoration-thickness` 和 `text-underline-offset`；需要渐变、动画或独立宽度时再考虑背景或伪元素。[HSL](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/hsl)

## 怎样看懂 SVG 的 viewBox、正多边形和 CSS 属性？

`viewBox="0 0 100 100"` 建立用户坐标系，外部 width/height 决定实际视口大小；默认适配会保持宽高比。SVG 中 x 向右、y 向下。以 (50, 50) 为圆心、40 为半径，用等角步长生成 n 个点。减去 π/2 可让第一个顶点朝上。

```js
const n = 5;
const points = Array.from({ length: n }, (_, i) => {
  const angle = i * 2 * Math.PI / n - Math.PI / 2;
  return [50 + 40 * Math.cos(angle), 50 + 40 * Math.sin(angle)].join(",");
}).join(" ");
// <polygon points={points} fill="none" stroke="currentColor" />
```

`fill` 控制填充，`stroke` 控制轮廓；如 `fill` 这样的呈现属性也可用 CSS 指定，适用的样式规则可覆盖属性值。圆的 `r` 还属于可用 CSS 表述的几何属性。内联 SVG 的 DOM 可被页面 CSS 选中，用 `<img>` 引用的外部 SVG 有不同的样式边界。[SVG 坐标系](https://developer.mozilla.org/en-US/docs/Web/SVG/Tutorials/SVG_from_scratch/Positions) · [SVG 属性](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute)

## 一张多年趋势图应该先确定什么？

先写下一行数据代表的粒度，例如“一个地区一年的一个指标”，并写清单位、币种、缺失与零的含义。比较增长率和比较绝对量是两个问题。趋势用共享时间轴，跨地区比较时统一统计口径；比例与金额尽量分图展示。地图轮廓只能表达空间分布，比较精确数值可配排序条形图或数据表。图例、tooltip 和可访问文本要使用同一套单位。

使用 ECharts 时把原始记录放进 `dataset`，用 `encode` 绑定维度与视觉通道；切年份时更新数据而非反复创建图表。容器从隐藏变为可见或改变大小时重新测量并 resize，卸载时 dispose。SVG、Canvas、WebGL 的选择应基于元素数量、交互和真实设备测量。[ECharts dataset](https://echarts.apache.org/handbook/en/concepts/dataset/)

## 如何决定筛选弹层向左还是向右？placeholder 截断后怎么读全？

取触发器和实际可见容器的 rect。向右展开可用宽度为 `container.right - trigger.left`，向左展开可用宽度为 `trigger.right - container.left`。优先选能放下弹层的一侧，都放不下就选较宽侧并设 max-width；很宽的选项可在弹层内部横向滚动。默认 placement 与最终渲染位置可能因自动翻转而不同，弹层显示后可比较两个 rect 核实。占位文字太长时，为空输入框提供完整的可访问说明，需悬停展示时让提示也能通过键盘聚焦触发。

`flex: auto` 相当于 `1 1 auto`；想让子项依据自身宽度且不伸缩，可显式覆盖为 `flex: none`。子项拒绝缩小造成省略号不生效时，检查它的 `min-width: auto`，按布局需要改为 0。用 Computed 面板找到实际生效的 flex 和 margin 规则并缩小选择器作用范围。[Flex](https://developer.mozilla.org/en-US/docs/Web/CSS/flex)

## SVG 描边动画为什么看起来像在画线？

`stroke-dasharray` 定义“画多长、空多长”的重复模式，`stroke-dashoffset` 改变模式起点。把路径归一化为 `pathLength="1"`，配 `stroke-dasharray="1 1"`，让 dashoffset 从 1 变为 0，即可在一个路径长度内逐渐显露。做循环虚线时可将 offset 移动一个完整周期（实线长 + 空隙长），首尾衔接。实际单位也可以通过 `getTotalLength()` 测量。开启减少动态效果偏好时提供静态完整图形。[stroke-dasharray](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/stroke-dasharray)

## 地图上哪些数据适合做 3D？分档颜色怎样读？

地形高度、建筑层数等有真实第三维的数据自然适合 3D；用柱高表达地区总量时注意透视和遮挡，保留俯视、数值提示与可访问的表格。跨年份对比时使用一致的分档边界与单位，给缺失数据独立颜色，检查极值是否让大多数地区挤在一个色阶。支持键盘或按钮选择地区，保留恢复视角的入口。判断展示是否成功的办法是请读者在两张图上回答同一个具体问题，例如“哪三个地区增幅最高”。
