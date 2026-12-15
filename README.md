# Phase 2 · 成员 A：插件框架与宿主

开发分支：phase2/member-a。基于 GitHub main 的已提交版本 1ba8f9243564bd01e01fda31926e74530febee3a。成员 B 的 stats、box、属性处理器和树标签生产插件待接入，六种旧图形目前由兼容 Provider 注册。

## 启动

需要 Node.js 22+、npm；本轮实际验证为 Node.js 24。

```powershell
npm ci
npm run cli
npm run cli -- --config plugins.config.json
npm run cli -- --config plugins.disabled.json
```

第一条 CLI 使用代码装配，第二条通过配置加载同一个 dir 插件；第三条禁用新增扩展保留 Phase 1 默认能力。输入 dir 即可查看进程工作目录，不必先 init。普通编辑仍使用 init/read、create/move/set/tree、save。

```powershell
npm run typecheck
npm test
npm run test:dir
npm run build
node dist/src/main.js
node dist/src/main.js --config dist/plugins.config.json
```

构建复制插件 package.json 并将入口改为编译后的 .js。dir 插件目录是独立包，命令依赖公开 DirectoryReader 接口，不导入宿主或 Node fs。

## 交付与交接

- [成员 A 报告与扩展点清单](doc/README.md)
- [成员 B 接入指南](doc/member-b-handoff.md)
- [ADR](doc/adr/001-registration-transactions.md)
- [历史指标说明](docs/metrics/README.md)
- scripts/verify-assemblies.mjs：从两个独立演示提交取出代码，固定目录逐字节对比。

原 Phase 1 基线没有 final 标签；本分支不伪造历史标签，也不创建代表全组完成的 p2。最后由小组确认基线、合入 B 的成果后生成 final→p2 指标和正式标签。
