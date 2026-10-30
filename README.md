# SVG 编辑器 CLI · Phase 1 初版框架

TypeScript 面向对象命令行工程，包含六种图形、嵌套容器、Command 编辑命令、快照撤销重做和受限 SVG 读写。

## 运行

需要 Node.js 22 或更新版本与 npm。

```powershell
npm install
npm run cli
```

输入 `help` 查看命令；使用 Ctrl+C 或 Ctrl+D 退出。命令与参数大小写敏感；带空格参数用双引号；只有整行以 `#` 开头时才作为注释。

每次启动 CLI 时，内存中都没有当前文档。`init` 创建空画布；`read` 才会加载已有 SVG。在 VS Code 中打开或预览一个文件，不会自动把它加载进 CLI。

### 新建图形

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

### 继续编辑已有文件

重新运行 `npm run cli` 后，在 `svg>` 下输入（这里假设 demo.svg 是上面的示例生成的文件）：

```text
read demo.svg
tree
move node 50 0
save
```

修改任何图形前先用 `tree` 确认 ID。例如要删除 `c1`，先读入含有该圆的 SVG，再执行 `delete c1`；重新 `init` 会得到一张没有 `c1` 的空画布。

### 默认保存路径

- `read a.svg` 后，无参数 `save` 始终写回 a.svg；中间执行 `save b.svg` 只另存一份，不切换默认路径。
- `init` 后还没有默认路径，必须先执行一次带路径的保存。第一次成功的 `save demo.svg` 将 demo.svg 设为默认路径，之后另存其他文件也不改变它。
- 再次 `read` 会切换当前文档和默认路径；再次 `init` 会清空当前画布和默认路径。
- 保存失败不会建立或改变默认路径，也不会清空撤销/重做历史。
- 成功保存后会按作业要求禁用 undo/redo，直到下一次成功编辑。需要撤销时请在保存前操作。

### 在 VS Code 中预览

1. 打开项目文件夹，在“终端 → 新建终端”中运行 `npm run cli`。
2. 使用 `init` 创建图形，或用 `read demo.svg` 加载已有文件；编辑后执行 `save demo.svg`。
3. 安装 Simon Siefke 的 Svg Preview 扩展，打开 demo.svg，在命令面板运行 `Svg Preview: Open Preview to the Side`。
4. 后续每次 CLI 编辑后都需要保存；如果预览未更新，运行 `Svg Preview: Reload Preview`。也可在浏览器打开文件并刷新。

CLI 操作的是内存文档，预览显示的是磁盘文件；两者通过 read/save 衔接。预览文件若有尚未保存的手工修改，请先处理这些修改再让 CLI 写入，避免覆盖。

## 开发检查

`tree` 使用紧凑几何信息（矩形 w/h、文本坐标、线段端点）；`show` 分行显示父容器、几何、样式与文本。叶子移动显示结果坐标，容器移动显示增量；undo/redo 显示对应图形和操作结果。

第二轮验收脚本及预期输出位于 `examples/round2.commands`、`round2.stdout.txt` 和 `round2.stderr.txt`。从项目根目录回放：

```powershell
Get-Content -Encoding UTF8 examples/round2.commands | npm run cli
```

脚本会创建 replay.svg，并故意触发“保存后禁止撤销”和“图形不存在”两条错误。预期输出文件对应 CLI 本身的两个输出流；npm 会额外输出启动信息。自动化 CLI 测试在临时目录运行实际入口并比对两个输出流，不覆盖本地预览文件。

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
