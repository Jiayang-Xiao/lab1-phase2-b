# ADR 002：属性处理器的副本事务与冲突拒绝
状态：成员 A 的框架契约已实现，待成员 B 在 box 中采用并评审。日期：2026-12-15。

## 决定
AttributeHandler.handles(shape,attribute) 接收独立克隆的 Shape，只能返回 boolean，不得修改它。框架比较可序列化状态、文本和子树来拒绝可检测的纯查询违约；这不是针对恶意 JavaScript 的安全沙箱。

没有命中则 shape.set 走 Phase 1 白名单。多个命中拒绝为 conflicting attribute handlers，不依赖注册顺序隐式覆盖。单个命中在当前 History 副本文档上 apply；成功后 validate 全树再提交。失败不得退回默认处理或再次执行。

read(shape,attribute) 可选，用于报告原值；没有便捷读值时反馈 unset，快照仍可完整恢复。一个编辑命令只能调用一次 context.edit，多部件修改必须放进同一个 EditCommand.execute。多个 edit 或编辑后再抛错会回滚文档和历史，不发布成功事件。

## 选项与代价
拒绝冲突比优先级简单且可核查，代价是不能隐式叠加多个处理器。全量快照避免复杂逆操作遗漏，但增加内存和复制开销。处理器只能通过公开接口修改传入副本，不能捕获真实会话。
任意第三方副作用或处理器实例中的自行修改状态不在文档事务内；此类状态必须推迟到成功事件或从只读上下文派生。

## 验证
test/extensions.test.ts 检查单 set 修改多个字段的整体 undo/redo、失败保留 redo、不触发成功事件、多命中拒绝、默认属性和命令返回前异常回滚。生产 box 属性处理器由 B 实现。
