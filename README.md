# SVG 编辑器 CLI · Phase 1 初版框架

TypeScript 面向对象命令行工程，包含六种图形、嵌套容器、Command 编辑命令、快照撤销重做和受限 SVG 读写。

## 运行

需要 Node.js 22 或更新版本与 npm。

```powershell
npm install
npm run cli
```

输入 `help` 查看命令；使用 Ctrl+C 或 Ctrl+D 退出。命令与参数大小写敏感；带空格参数用双引号；只有整行以 `#` 开头时才作为注释。

```text
init 800 600
create g node
create rect frame 20 20 160 60 #4a90d9 in node
create text title 40 55 "Hello SVG" in node
move node 100 0
undo
tree
save demo.svg
```

回放示例（从项目根目录执行）：

```powershell
Get-Content -Encoding UTF8 examples/flowchart.commands | npm run cli
```

`demo.svg` 可用浏览器打开。标准输入为管道时省略欢迎语和提示符，方便脚本回放。

## 开发检查

```powershell
npm run typecheck
npm test
npm run build
node dist/main.js
```

架构、过程记录、自查和当前局限见 [doc/README.md](doc/README.md)。初版只支持规定图形和属性的 SVG 子集，尚非通用 SVG 编辑器。

## Git 与提交

使用 Git 按真实开发阶段提交：初版框架、语义完善、测试与文档等。可通过 git remote -v 查看远程仓库地址。

完成作业并确认验收后，在截止时间前为最终提交创建并推送 `final` tag。本框架阶段不创建该标签。
