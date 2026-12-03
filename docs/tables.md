# 大表格与透视表：坐标、聚合和写回

## 点击的位置、显示序号与原始记录有什么区别？

表头、行号列、排序、分组、树展开和转置都会改变屏幕位置。业务更新应先从可编辑的数据单元格拿记录 ID 和字段，再改数据模型。普通 VTable ListTable 中，`getTableIndexByField(field)` 在非转置时找**列**，转置时找**行**；`getTableIndexByRecordIndex` 沿记录方向定位，`getCellAddrByFieldRecord` 组合二者。点击时可用 `getCellOriginRecord(col, row)` 取当前记录，先排除表头与汇总区域。排序后的显示序号与原数据索引需分开。持有业务 ID 时可在源记录建索引再换算位置；插入、删除或更换数据后同步更新索引。[ListTable 源码](https://github.com/VisActor/VTable/blob/develop/packages/vtable/src/ListTable.ts)

## 行号、勾选和远程下拉为什么不能共用显示文字作值？

行号列 `rowSeriesNumber` 可承担序号、复选框等显示功能。`format` 改呈现，勾选状态仍需单独维护；跨页选择用业务 ID 集合，表头全选要先约定作用于当前页、过滤结果或整个数据集。编辑器下拉应分别保存 value 与 label。项目封装的 `source` 回调签名可能不同，先从实际的编辑器类型、注册点和调用点核实参数；远程选项还要防止前一行晚到的结果覆盖当前行。[VTable 行号列](https://visactor.io/vtable/guide/basic_function/row_series_number)

## 透视表的一格究竟在算什么？小计为什么会错？

明细如下。行维度选品类，列维度选季度，指标分别是收入和件数。

| 品类 | 季度 | 收入 | 件数 |
| --- | --- | ---: | ---: |
| 茶 | Q1 | 100 | 2 |
| 茶 | Q1 | 60 | 3 |
| 茶 | Q2 | 80 | 1 |

“茶 × Q1”的收入是 160，件数是 5。均价应为 160 / 5 = 32；先算两行均价再取算术平均会得到 35。指标默认求和时是每个指标在当前维度交集内分别求和。比例、去重人数、库存快照需要各自的聚合语义；后端已返回小计时要防止与明细再次相加。

`rows/columns` 描述维度，`indicators` 标识指标。`aggregationRules` 定义根据哪些字段、如何聚合，`derivedFieldRules` 可先从日期派生年/月。`totals.row/column` 控制相应方向的小计与总计，`subTotalsDimensions` 指定在哪些维度分组处展示小计。排查一个错误总数时先过滤出组成该格的明细，手算后再看配置。[VTable 透视分析](https://visactor.io/vtable/guide/data_analysis/pivot_table_dataAnalysis)

## 不同形状的透视表、树表头和图表怎样共用数据接口？

明细契约可以分三层：记录数组、字段元数据（键、类型、单位）、展示配置（行列维度顺序、指标与聚合规则）。例如同一份 `{ category, quarter, revenue, units }` 明细可交换 category 与 quarter 的位置，无需改记录结构。小数据可在前端聚合；服务端聚合则返回明确粒度、维度路径和汇总标识，避免前端误以为收到原始明细。

自定义 `rowTree/columnTree` 时用维度键和值建立路径，指标节点对应 indicatorKey；区分空值、缺失组合与数值零。`indicatorsAsCol` 控制指标轴的方向，corner 控制行列交角表头的呈现。`extensionRows` 可描述额外的行维度组，需明确各组与记录的关联。透视图还需把聚合后的维度和指标映射到图表通道，不能只改 label 来交换数据轴。[VTable 数据格式](https://www.visactor.io/vtable/guide/data/data_format) · [VTable 透视分析](https://visactor.io/vtable/guide/data_analysis/pivot_table_dataAnalysis)

## 为什么折叠后合并单元格有空白，或重新展开后改错记录？

为每个分组保留稳定节点 ID，折叠态只控制可见行投影；过滤、折叠或分页后根据当前投影重算合并范围。冻结区与可滚动区可能独立绘制，文本对齐和跨视口显示要在两边验证。取事件数据时区分明细、组头、汇总、空白占位。保存可见行号后再编辑，在用户重排时很容易写错。

用一个小夹具重现：两组各两行，折叠第一组、滚到第二组、编辑一格、展开第一组。核对模型只改了第二组的目标 ID，再试快速滚动、冻结列、筛选和大批量载入。分批取得数据降低首屏等待，窗口化降低渲染量，两者都要测。[虚拟列表的窗口验证](virtualization.md)

## SpreadJS 中编辑模型、汇总格与 Excel 导出怎么配合？

把每个可编辑格映射到 `业务 ID + 字段`，保留从记录定位单元格的反向索引。显示文本、底层数值、公式和业务模型分别检查；重新加载后还能得到同一结果才算写回成功。汇总格通常由明细派生，允许直接编辑时必须先定义分摊规则和舍入差额的去向。批量写入时可暂挂绘制并在 finally 中恢复；挂起事件是另一项操作，需主动安排必要的模型同步，防止事件写回再触发自己。

工作表序列化、Excel 导出、图表和打印可能依赖不同模块。选型时用同一份含公式、合并、冻结和编辑的样本做导出再导入测试，同时核对具体版本支持的功能和授权范围。[SpreadJS 双向同步](https://developer.mescius.com/kb/how-to-enable-two-way-communication-between-spreadjs-and-javascript-spreadjs) · [事件暂停与恢复](https://developer.mescius.com/spreadjs/docs/BestPractices/UsingsuspendEventandresumeEvent)

## 为何几千条 records 最终只有几十个可见表头？

行数常取决于不同维度路径的个数和树的展开状态，列来自列维度与指标组合。示例的三条明细就只产生一个“茶”行头。若接口采用“一个单元格一条 record”的长表结构，要给每条记录标清行路径、列路径、指标和数值；前端收到的 record 数从来不等同于屏幕行数。下钻是从大类进入子类或明细，上钻是退回上一粒度；树形缩进、展开图标和自定义排序只改变呈现，需要新粒度数据时才发起查询。

`corner.titleOnDimension` 控制角表头展示哪一轴的维度标题，`rowHierarchyIndent` 控制树缩进；`textStick` 影响超出可视区的单元格文字呈现。将其与冻结整行整列、合并单元格和过滤记录分别验证。列的 `readOnly` 若被同步判定，返回 Promise 会被当作真值；只有类型与调用点显式支持异步结果时才可以 await 权限，否则先取权限再生成编辑配置。[VTable](https://github.com/VisActor/VTable)

## 从 Canvas 表格导出 Excel，能得到哪些东西？

优先导出底层值、数值格式和可推导的合并范围。Canvas 自绘内容、图表、图片、交互控件与 Excel 单元格没有一一对应关系；能否导出成图片、公式或文本要看导出器支持和项目的自定义转换。用一个含小数、日期、合并格和自绘内容的样本，实际打开工作簿核对值、类型与样式。要在 Excel 中继续计算的金额应存数字，显示格式单独设置。[VTable 导出工具](https://github.com/VisActor/VTable/tree/develop/packages/vtable-export)
