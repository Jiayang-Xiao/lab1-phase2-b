# CLI 历史指标

成员 B 集成阶段的[清单](member-b/files.md)及[指标](member-b/metrics.json)对比 `1ba8f92` 和 `f004647`。默认几何叶子与其基类已迁到 `plugins/builtin-shapes`，归入插件，通用 Group 和 Shape 仍属内核。历史基线中 GeometricShape 原归内核，因此增量包括分类迁移。之后的测试、回放工具与文档不计入运行源码。

```powershell
npm run metrics -- --from 1ba8f9243564bd01e01fda31926e74530febee3a --to f004647 --output docs/metrics/member-b
```

下面保留 A 阶段的计算口径和发布说明。

数字仅由 scripts/metrics.mjs 从 Git 历史生成，不扫描未提交工作区作为正式指标。包含文件清单、导出符号所表示的职责、物理行数与圈复杂度，按 kernel/assembly/plugin 分类。

- 范围：src/ 与 plugins/ 的已跟踪 .ts/.js/.mjs，不含 .d.ts。
- 排除：node_modules、dist、测试、文档、指标脚本；VS Code 扩展不混入 CLI。
- 原路径暂保留：application/commands 下内置命令实现与旧具体叶子归 plugin；结构性 Group 归 kernel；host、基础设施、CLI 入口归 assembly。分类规则写在脚本中，并随报告输出。
- 复杂度：每个带实现的函数基数 1，加 if、条件表达式、循环、catch、非 default case、&&/||/??；嵌套函数独立计算。它是已声明算法的函数复杂度总和，不冒称第三方工具的默认口径。

已存在 framework/：Phase 1 真实基线 1ba8f92 → 稳定框架提交 9b4a358。A 阶段最终运行源码指标见 member-a/。

member-a/ 的目标哈希在 JSON 中明确记录，指向本轮代码与测试完成的提交；随后只提交报告/指标文件，不改变统计范围内的运行源码。本报告不是全组 p2 的正式最终指标。

```powershell
npm run metrics -- --from 1ba8f9243564bd01e01fda31926e74530febee3a --to 9b4a358 --output docs/metrics/framework
npm run metrics -- --from final --to p2 --output docs/metrics/release
```

当前 final/p2 均未核实存在。正式命令在缺标签时会明确失败，不会悄悄改为 HEAD；由小组确认基线和完成整组交付后再运行。生成脚本、指标方法及 JSON 中的完整提交哈希可复核。
