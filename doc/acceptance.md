# Phase 1 要求与验证对应表

日期：2026-10-30。测试通过代表下列自动化检查通过；浏览器渲染仍需人工验收。

本轮结果：表中自动化检查全部通过，npm test 合计 35/35；npm run typecheck、npm run build 通过。相较第一轮新增 21 项测试。

| 作业要求 | 验证位置与用例 | 验证内容 |
|---|---|---|
| 六类创建、in 嵌套、容器移动/缩放 | editor.test.ts：all six shapes | 全类型几何和父子结构 |
| 全部 set 白名单与公共属性 | output.test.ts：六类 whitelisted attribute 用例 | 每个合法属性的设置、撤销、重做；非法属性与负描边宽度拒绝 |
| tree/show 与成功反馈 | output.test.ts：assignment format、move feedback | 固定预期格式、父级、样式、文字、结果坐标、恢复提示 |
| 编辑粒度与结构恢复 | output.test.ts：十项 history restores 用例 | create/delete/move/scale/set/group/ungroup/addto/front/back 前后完整树一致性 |
| 显示与失败命令保留 redo，新编辑清空 redo | editor.test.ts：group is one undo unit | 栈行为及失败原子性 |
| 文档操作禁止历史，查询 canvas 不影响历史 | editor.test.ts：document commands block history | init/read/save/resize 屏障和查询 |
| 非法嵌套、祖先同时分组、根级解组禁止 | editor.test.ts：cycles…、nested ungroup… | 错误后结构不变 |
| 浮点、ID 大小写、缺省样式 | output.test.ts：floating coordinates… | 小数运算、不同 ID 共存、序列化不补 fill/stroke |
| 多步命令中途失败无残留 | output.test.ts：overflow halfway… | 递归修改已有部分成功后出现非有限数，仍保留原文档与历史 |
| XML 转义、缺 ID 自动分配与冲突避让 | editor.test.ts：SVG round trip… | 文本、结构往返，警告与重复 ID |
| 启动空文档、read 后继续编辑 | session.test.ts：new sessions…、restarted editor… | 从保存文件中恢复 c1，再删除保存 |
| 默认保存路径与文件失败 | session.test.ts：save without a path… 等 | 另存不切换默认路径，失败不改路径/文档/历史 |
| REPL 回放、统一 error 前缀、文件落盘 | cli.test.ts：actual CLI replays… | 真正运行 main.ts，比对 examples/round2 的两个输出流并读回产物 |

## 执行

```powershell
npm run typecheck
npm test
npm run build
```

## 仍需人工或课程确认

- 浏览器或 VS Code Svg Preview 检查颜色、文字、遮挡顺序和整体移动缩放。当前未声明完成视觉验收。
- 外部 SVG 的 transform、文本样式等导入范围仍按 doc/README.md 的支持边界确认。
- 最终检查教师仓库访问权限、提交截止时间和 final 标签。
