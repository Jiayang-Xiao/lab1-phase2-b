# Lab1 Phase 2：成员 A 实现与验收报告

日期：2026-12-15。仓库：[mizuki0xdc/lab1](https://github.com/mizuki0xdc/lab1)，分支 phase2/member-a。

## 1. 范围与实际状态

完成成员 A 的稳定框架、四接口与注册事务、原有命令注册、配置加载器、dir 插件/适配器、历史指标脚本、兼容性测试和交接说明。六种旧图形通过宿主兼容 Provider 注册；成员 B 仍需迁移为自己负责的提供器并实现 stats、box、fill/label、modified-star 与 (box)。

没有把测试替身当成生产插件；test/fixtures/ProbeGroup.ts 只用于证明公开接口可支持复合图形，不算 box 实现。全组 VS Code/dsh 部分及 p2 发布不在本次完成声明中。

远程基线经 fetch 核实为 1ba8f92，本地原有未提交报告和 preview.svg 保留在原工作区。当前分支在独立工作区开发。远程没有 final 标签，因此基线以 phase1-baseline.json 的真实哈希记录，未补打历史标签。

## 2. 扩展点清单

| 接口及职责 | 内核调用位置 | 已有实现/验证替身 | 禁用或缺省行为 | 违约处理 |
|---|---|---|---|---|
| extensions/ShapeProvider.ts：创建与读回图形，可提供 syntax | application/ShapeFactory.create/read；infrastructure/SvgCodec.decode | host/BuiltinShapeProvider，兼容六种图形；ProbeGroup 测试 Provider | 未注册 create 类型报 unknown shape type；无 data-kind 提供器时回退 SVG 标签，g 忽略未知标记 | 注册时校验 type/create/read；返回 ID 不一致拒绝；validate 或全子树 ID 失败拒绝事务/读入 |
| extensions/Command.ts：命令元数据与执行 | application/Editor.execute/help | host/BuiltinCommand、plugins/command-dir/DirCommand | 未注册报 unknown command；无扩展时保留原命令；帮助按注册生成 | 检查名称、模式、参数元数据与 execute；非字符串结果报错；编辑命令异常恢复文档/历史 |
| extensions/TreeDecorator.ts：节点/根行标签与成功事件 | application/TreeFormatter.tree/children → ExtensionRegistry.decorate；Editor.notify | extensions.test.ts 的双标签与事件替身；生产标签由 B 实现 | 无装饰器时原 tree 输出逐字节不变 | decorate 抛错或多行/非字符串拒绝 tree；事件观察器异常报告 event failed，不撤回已成功编辑 |
| extensions/AttributeHandler.ts：属性领域语义 | host/BuiltinCommandsPlugin → SetCommand → ExtensionRegistry.applyAttribute | extensions.test.ts 的 label/部分失败/冲突替身；生产 box 处理器由 B 实现 | 无匹配走 Phase 1 白名单，未知属性报错 | handles 必须纯查询 boolean；多命中拒绝；apply 失败丢弃副本，redo 不变，不走默认回退 |

接口定义在 src/extensions，插件稳定入口为 src/public.ts。ExtensionRegistry 只依赖公开领域和接口，不导入具体插件。插件的实现采用类/实例，测试替身可在独立测试中提供最小上下文。

## 3. 模块与依赖

保留原路径降低迁移成本：src/domain 是公开领域，src/application 是用例与事务，src/extensions 是公开扩展契约，src/host 为组合根/加载器，src/infrastructure 为 Node/XML 适配，plugins/ 为独立功能包。src/application/commands 中原命令实现按内置插件实现分类；旧叶子类暂保留原路径由宿主适配，B 后续负责迁移。Group 是通用公开结构容器，用于文档树和复合类型。

### 重构前

```plantuml
@startuml
[main] --> [Editor]
[Editor] --> [Concrete edit commands]
[Editor] --> [History]
[Editor] --> [ShapeFactory]
[ShapeFactory] --> [Six concrete shapes]
[SvgCodec] --> [ShapeFactory]
@enduml
```

### 重构后

```plantuml
@startuml
[main / code assembly] --> [createHost]
[main / config assembly] --> [PluginLoader]
[PluginLoader] --> [ExtensionRegistry]
[createHost] --> [CompatibilityShapesPlugin]
[createHost] --> [BuiltinCommandsPlugin]
[CompatibilityShapesPlugin] --> [ShapeProvider]
[BuiltinCommandsPlugin] --> [Command]
[DirPlugin] --> [Command]
[DirPlugin] --> [DirectoryReader]
[NodeDirectoryReader] ..|> [DirectoryReader]
[Editor] --> [ExtensionRegistry]
[ShapeFactory] --> [ShapeProvider]
[TreeFormatter] --> [TreeDecorator]
[SetCommand call path] --> [AttributeHandler]
[ExtensionRegistry] --> [Domain abstractions]
@enduml
```

生产插件只导入 src/public.ts；NodeDirectoryReader 在宿主注入。加载器没有具体插件包名导入或字符串映射。新增功能通过注册，对象创建不再由内核枚举六个构造器。

## 4. 装配和配置

代码装配在 src/main.ts 中创建 DirPlugin + NodeDirectoryReader 并调用 registry.activate。配置装配由 PluginLoader.loadConfig/loadModule 解析模块、读取 package.json 并调用同一 activate。标准 CLI 命令：

```powershell
npm run cli
npm run cli -- --config plugins.config.json
npm run cli -- --config plugins.disabled.json
```

配置格式：

```json
{"plugins":[{"module":"./plugins/command-dir","options":{},"enabled":true}]}
```

plugins 为数组，module 为非空字符串，enabled 缺省 true，options 是原样传递的任意 JSON 数据。相对路径以配置文件目录为基准，包名按该目录下 Node 模块解析。按数组顺序逐一加载，enabled=false 不解析、不求值。具体模块要有 package.json，默认导出 Plugin 实例；contributes 的 shapes/commands/decorators/attributes 缺省为空，并比较类别和名称集合。

激活只注册到暂存表，校验通过才提交；失败丢弃当前插件全部注册。四类错误按作业格式报告；重复名称报 duplicate registration；配置语法/结构错误报 invalid plugin config 并继续默认内置能力。模块求值或依赖失败归类 failed to activate，不误报顶层插件不存在。

dir 的包声明位于 plugins/command-dir/package.json。默认导出从 PluginContext.directory 取宿主服务，命令本身不导入具体适配器。编译入口在 dist，构建脚本复制 manifest 并将 .ts 入口改为 .js。

## 5. dir 与适配器模式

Client：DirCommand。Target：DirectoryReader。Adapter：NodeDirectoryReader。Adaptee：Node fs.readdir / Dirent。

dir 无参数，无文档也能用，不进入历史，不改变 cwd/默认保存路径/文档。文件列表包含隐藏项，目录优先，文件随后，分组内使用固定字符串升序比较。符号链接显示 [LINK]，其他特殊项显示 [OTHER]，不遍历目标。每个标记后恰好两个空格。空目录输出 (empty directory)，失败为 cannot read directory: path。

## 6. ADR 与 B 接入

- [001：加载事务和清单校验](adr/001-registration-transactions.md)
- [002：属性事务与冲突拒绝](adr/002-attribute-transactions.md)
- [003：Provider 读回、降级与结构边界](adr/003-provider-readback.md)
- [004：目录适配器与确定性输出](adr/004-directory-adapter.md)

这些是成员 A 已实现的框架决策，尚未声称获得 B 的评审。B 的 dirty 策略、祖先传播及标签顺序应补充 ADR，正式 box 语义应配套独立测试。具体方法、步骤及注意事项见 [交接指南](member-b-handoff.md)。

## 7. Git 验收证据

| 节点 | 提交/分支 | 证据 |
|---|---|---|
| 远程 Phase 1 基线 | 1ba8f92 | fetch 已核实，phase1-baseline.json 记录 |
| 框架可扩展 | 9b4a358 | 接口、注册、加载器、事务；无生产 dir 插件 |
| 代码装配 dir | 46191ba，phase2/member-a 历史 | 运行代码只新增 plugins/command-dir 并改一个 src/main.ts；附测试和脚本生成的框架指标 |
| 配置装配 dir | fbb97f0，phase2/member-a-config | 从 9b4a358 出发，新增相同插件、只修改 plugins.config.json；src 无差异，另加测试 |

复查命令（必须先确认路径存在）：

```powershell
git diff --name-status 9b4a358 46191ba
git diff 9b4a358 46191ba -- src/application src/domain src/extensions src/infrastructure src/host
git diff --name-status 9b4a358 fbb97f0
git diff 9b4a358 fbb97f0 -- src
node scripts/verify-assemblies.mjs --code 46191ba --config fbb97f0
```

前两组内核差异为空。最后的脚本从两个实际提交生成临时 checkout，创建固定目录，在目录外捕获日志，对两个输出流逐字节对比。结果和哈希保存在 docs/evidence。主开发分支之后可继续完善通用接口，但不得将新提交冒充原 dir 接入的零改动证明。

## 8. 验证与未完成项

### 实际检查与纠正记录

- 初步上下文只有注册方法，不足以让复合 Provider 通过公开接口创建默认矩形/文字；补充 createShape 服务，并用 ProbeGroup 替身验证，避免要求 B 导入内部类。
- 初版 handles 纯查询检查只比较属性，无法发现文本或子树变化；改为包含文本和子树的指纹，新增变更 text 的违约测试。
- 插件可能在 context.edit 成功后再抛错；增加外层命令检查点和延迟成功事件，确保该异常也恢复文档和 redo。
- 工程 dir 测试包含宿主集成，不能单独代表插件独立测试；增加包内 3 项最小上下文用例，并为构建/指标排除 .test.ts。

### 验证结果

独立插件入口另行验证：npm run test:dir（等价 npm --prefix plugins/command-dir test）3/3 通过，仅依赖 DirCommand/DirPlugin、公开接口和最小上下文替身，不启动宿主或依赖其他插件。这 3 项独立用例与下述 48 项工程用例分别统计。

本次实际结果：48/48 项测试通过，类型检查与构建通过。运行环境 Node.js v24.14.1、npm 11.11.0，原始日志和摘要记录于 docs/evidence/validation.txt 与 validation.json。包含原 35 项测试、加载器故障路径、全类别注册回滚、属性事务、命令运行异常回滚、通用复合图形替身、目录适配器、当前双装配及真实历史基线比较。

未增加任何扩展时，通过 help + Phase 1 回放输入比较，stdout/stderr 与 1ba8f92 逐字节一致。对照的是明确哈希，不伪称已存在 final。

历史指标脚本读取 git ls-tree/git show，通过 TypeScript AST 计算圈复杂度，分组行数/文件职责导出到 docs/metrics；方法与排除范围见该目录 README。当前仅为 A 阶段指标；待确认 final 并完成小组 p2 后须重跑正式对比。没有自动打 final/p2。

仍待 B：独立六类 Provider 迁移、stats、box 和属性处理器、modified-star 与类型标签、相应独立测试和完整 box/stats 会话。仍待共同完成：B 的独立复现与评审、全组集成、课程最终提交和标签。
