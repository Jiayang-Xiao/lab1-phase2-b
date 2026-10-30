# Phase 1 架构与开发记录（初版）

## 一、架构方案

### 1. 模块划分

| 目录 | 职责 |
|---|---|
| `src/domain/` | 图形行为、几何属性校验、树结构、画布和领域错误；不处理终端或文件 |
| `src/domain/shapes/` | Shape 抽象、GeometricShape 共性行为、五种叶子和 Group 容器 |
| `src/application/` | 编辑会话、历史、图形工厂、命令路由和显示格式 |
| `src/application/commands/` | 每种编辑操作的 Command 实现与参数校验 |
| `src/application/ports/` | DocumentStore 存储接口 |
| `src/infrastructure/` | XML 编解码、本地文件读取和临时文件替换保存 |
| `src/cli/` | 输入分词、逐行 REPL 和统一错误输出 |
| `src/main.ts` | 组合入口，实例化并连接具体实现 |
| `test/`、`examples/` | 行为测试、可回放命令序列 |

PlantUML 组件图：

```plantuml
@startuml
component "main (composition root)" as Main
component "cli\nRepl / Tokenizer" as CLI
component "application\nEditor / Commands / History / Factory" as App
interface "DocumentStore" as Port
component "infrastructure\nFileDocumentStore / SvgCodec" as Infra
component "domain\nSvgDocument / Shape / Group / Leaves" as Domain
Main --> CLI
Main --> App
Main --> Infra
CLI --> App
CLI --> Domain : EditorError
App --> Domain
App --> Port
Infra ..|> Port
Infra --> Domain
Infra --> App : ShapeFactory
@enduml
```

### 2. 设计模式的选择与落地

- **Command（必选）**：CreateCommand、MoveCommand 等封装编辑操作，统一由 History.execute 执行；Editor 只负责路由和流程编排。front/back 共用 ReorderCommand，以方向参数表达差异。
- **Composite**：Shape 定义 move/scale/set/delete 所需的统一行为；Group 保存子节点并递归执行几何操作；SvgDocument 负责删除和层级变动，命令无需按图形类型分支。
- **快照 / Memento 思路**：History 保存编辑前文档，通过多态 clone 创建工作副本。命令失败丢弃副本；成功更新会话并入栈；undo/redo 在两个栈间转移文档。Command 不强制实现自身逆操作。
- **工厂**：ShapeFactory 在唯一的图形类型名路由处实例化六个具体类；后续可演化为 ShapeProvider 注册。
- **依赖倒置**：Editor 消费 DocumentStore 接口，FileDocumentStore 实现该接口；应用层不接触文件系统和 XML 库。

按名字分派仅两处：Editor.handlers 的命令名映射，以及 ShapeFactory.constructors 的类型名映射。**两处均为待重构点**：后续引入注册式扩展；本阶段保留显式注册以控制复杂度。按属性名进行白名单验证不承担图形类型分派。

### 3. 依赖方向规则

1. domain 只依赖 domain 与 TypeScript/JavaScript 标准能力，不导入 application、cli 或 infrastructure。
2. application 可以依赖 domain 和自身 ports，不导入 CLI、文件系统或 XML 实现。
3. infrastructure 可以依赖 application 的接口与工厂、domain，以及 Node 文件系统与 XML 库；不依赖 CLI。
4. cli 可以依赖 application，以及 domain 的 EditorError；不实例化基础设施。
5. main 是组合入口，可依赖上述模块；其他模块不反向依赖 main。

这些规则让图形行为可独立演进，让存储替换无需修改命令，也让后续增加其他交互入口时可以复用应用层。

### 4. 变化点假设

| 变化点 | 本阶段决策 |
|---|---|
| 新增图形、后续 box 插件 | Shape 多态 + 集中工厂；暂不实现插件加载协议，避免提前设计 |
| 新增命令 | 独立 Command 类 + 集中命令路由；未来提取描述符注册，统一生成 help |
| GUI 或 Agent 入口 | Editor 接收 token 数组，不绑定终端；Tokenizer 和 Repl 位于 CLI 层 |
| 存储位置变化 | 预留 DocumentStore 接口，可替换文件存储 |
| 更复杂 SVG 属性与 transform | 隔离在 SvgCodec 和形状行为中；当前明确拒绝不支持的属性，避免导入时静默丢失 |
| 更大文档与历史 | 先采用完整快照保证原子性；代价是每次编辑 O(节点数) 复制和历史内存开销，后续按需要改为增量逆操作 |
| 更丰富显示 | TreeFormatter 集中控制；当前 Shape.describe 提供基础内联属性，后续可改为展示适配器 |

## 二、过程记录

### 2026-10-19：第一轮框架

- 依据提供的 phase_cli_1.md 和前序任务分析搭建。开始时工作目录为空，无现有代码或 Git 仓库。
- 将 box 与插件阶段从本阶段功能范围中排除；create box 与其他未知类型统一报错。
- 为避免 group/addto 等多步操作失败后残留部分修改，决定所有编辑在文档副本中执行；成功后才替换当前文档。
- 同时使用 Command 与统一快照历史。这样无需在第一轮就分别实现所有复杂树编辑的逆操作，后续仍可替换历史策略。
- 导入前先扫描全部显式 ID，再为缺失 ID 分配名字，避免先出现的无名 rect 抢占后文已有 rect1。
- 未将 SVG transform 示例误当作本阶段已经完整支持的能力；当前导入遇到 transform 明确报错，作为后续确认项保留。
- 本节为本轮实际设计记录，不代写尚未发生的人工评审、纠错讨论或未来开发过程；后续应按真实迭代追加。
- 首轮行为测试 8 项通过；类型检查发现命令路由 Map 将返回值推断为纯 string，无法接纳异步 read/save。已显式声明 string | Promise<string>，统一同步与异步路由的类型。

### 2026-10-29：第一轮完善——使用流程与默认保存路径

- 用户在 VS Code 中预览含 c1 的 SVG，但重新启动 CLI 后执行 init，再 delete c1 得到不存在错误。核查确认：预览读取磁盘文件，CLI 编辑内存文档；init 新建空画布，必须 read 才能继续编辑已有文件。
- 在交互启动提示中加入 init/read 指引，在 help 和根目录 README 中补充新建、重新读入、编辑、保存与预览的完整流程。管道回放仍保持原有输出。
- 对照作业发现默认保存路径偏差：原 savedTo 每次覆盖路径，导致 read a.svg → save b.svg → save 最后写到 b.svg。改为只在缺少默认路径时记录第一次成功保存的路径；read 时明确设置默认路径，init 时重置。
- 新建文档采用“第一次成功保存确定默认路径”的约定；另存不改变该路径。此项是对作业未明确的新建文档行为的补充，已在帮助和使用说明中写明。
- 补充会话与真实临时文件回归测试，检查启动/重建空画布、重启后读入删除 c1、另存与默认路径、读入/新建重置路径，以及失败保存对文档和撤销/重做历史的影响。
- 本轮未改变模块目录或依赖方向；会话规则位于 application，终端指引位于 cli，存储仍经 DocumentStore 接口执行。
- 验证结果：新增 test/session.test.ts 的 6 项回归测试，合计 14/14 通过；npm run typecheck 和 npm run build 通过。

### 2026-10-30：第二轮完善——显示、历史反馈与验收覆盖

- 将 tree/show 的格式统一：Shape 提供样式和几何摘要的多态接口，GeometricShape 统一几何明细，Rect/Text/Line 覆盖紧凑显示；未增加按图形类型名分派。
- Command 增加 undoMessage(before)，各编辑命令提供撤销摘要；新增同名文件 HistoryEntry 保存前后快照与撤销/重做反馈。撤销仍恢复快照，重做直接恢复编辑后的快照，不重新执行命令。
- 移动叶子显示结果坐标，移动容器显示整体增量；删除撤销显示恢复的父容器，属性撤销显示原值或 unset。重做复用原成功反馈。
- 在修改输出后同步调整既有文本显示断言，并新增六类全部属性、十种编辑操作的双向历史恢复、浮点/大小写/缺省样式、嵌套编辑中途溢出等测试。
- 新增 examples/round2.commands 和两个预期输出文件；test/cli.test.ts 启动真实进程，在临时目录回放、比对 stdout/stderr，并检查生成 SVG 内容。
- 目录层次保持原方案；HistoryEntry 属于 application，图形摘要只依赖领域自身，终端和 XML 实现没有进入领域层。
- 验证结果：npm test 为 35/35 通过（含真实 CLI 回放），npm run typecheck 和 npm run build 均通过。要求与测试的对应关系见 [acceptance.md](acceptance.md)；浏览器视觉验收仍未完成。

## 三、一致性自查

### 1. 模块划分

第一版按以上目录实现；具体类各占同名文件。Command、DocumentStore 是接口，各占同名文件。main 为无类的装配入口。

当前实现未偏离方案，后续如移动职责或新增层，应在此追加修订记录。

### 2. 依赖方向

初版抽样：

- Shape、Group、SvgDocument 仅导入领域类。
- History 导入 Command、EditorSession 和 SvgDocument，不导入终端或文件模块。
- Editor 通过 DocumentStore 读写，不直接引用 FileDocumentStore。
- FileDocumentStore 引用应用接口；SvgCodec 引用 ShapeFactory 与 domain，符合允许方向。
- Repl 引用 Editor、Tokenizer、EditorError 和 Node 终端 API；具体存储仅在 main 装配。

目前没有发现上述规则的违反项。该检查是初版人工抽样，尚未建立自动依赖检查。

## 四、质量保证手段

### 可重复验证

```powershell
npm run typecheck
npm test
npm run build
Get-Content -Encoding UTF8 examples/flowchart.commands | npm run cli
```

test/editor.test.ts 覆盖：分词与颜色参数；六种图形；容器移动与缩放；分组单元撤销；显示/失败命令保留 redo；新编辑清空 redo；循环与祖先冲突；解组/删除后的顺序恢复；z-order；SVG 文本转义和读写往返；自动 ID 避让；文档命令的历史屏障；文件失败不改变文档和历史。

生成的 demo.svg 应在浏览器中进行人工视觉检查；当前测试不等同于浏览器渲染验收。

本轮实际验证结果（2026-10-19）：`npm run build` 通过严格 TypeScript 编译；`npm test` 为 8/8 通过；使用 `node dist/main.js` 回放流程图脚本成功，生成含 8 个元素的 demo.svg，中文文本与嵌套层级输出正确。尚未进行浏览器视觉验收。

### 初版支持边界与待确认项

1. 这是后续迭代的可运行框架，不声明已经完成全部作业验收。
2. SVG 读入仅覆盖六种图形和规定属性。暂不支持 transform、path、defs、样式表、tspan、单位后缀和非等同画布的 viewBox；不支持时明确报错。可能需要根据教师对“读入外部 SVG”的范围解释扩展。
3. 第二轮已统一 tree/show 并提供各编辑命令的撤销/重做摘要；空值或缺省属性通过省略或 unset 表达。保留作业之外的 SVG 属性范围限制。
4. 文档命令成功后清空旧历史并设置禁止标记；下一次成功编辑建立新历史。文档只规定禁用至下次编辑，没有明确旧历史保留策略，此处选择不跨文档或保存边界撤销。
5. 跨父容器 group 按编辑前文档深度优先顺序收编，放在首个选中节点原来的父级与位置。这是对未明确规则的初版解释，应确认。
6. front 将元素移到同级 SVG 子节点末尾（视觉最前），back 移到开头（视觉最后）。
7. canvas 无参数仅查询，不影响历史；init 只提供 w 时 h 使用默认值；help 无文档时可用。
8. 领域节点通过受控方法修改，应用层保证命令事务；直接绕过 History 调用底层树方法不属于 CLI 原子性保证范围。
9. 初版框架作为首个真实开发节点建立初始提交；后续继续按实际迭代提交。尚未创建 final tag，需在最终验收后、截止时间前创建并推送。
