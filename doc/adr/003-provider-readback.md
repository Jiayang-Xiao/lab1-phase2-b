# ADR 003：提供器读回、降级与复合图形边界
状态：成员 A 的通用机制已实现，具体 box 不变量待 B 实现与确认。日期：2026-12-15。

## 决定
ShapeProvider.create 创建完整子树；read 接收 ShapeRecord 和已读回的 children。读回先按 data-kind 查询已注册 Provider，无匹配则按 SVG 标签选择默认 Provider。普通 g 提供器忽略未识别 data-kind，因而未知复合图形可降级为普通分组。

新增子树入文档前检查所有节点 ID，既查文档已有 ID，也查子树内部重复。读入先扫描全部显式 ID，重复则整个读入失败，不能靠降级规避。

Shape 提供 kind、getSerializationAttributes、validate、assertChildRemoval、assertUngroup 公开虚方法。B 的复合类须覆盖 clone 保留子类类型；validate 校验必要部件及类型；守卫拒绝必要部件删除/移走及解组；序列化属性返回 data-kind。对缺件/类型错的注册复合图形，建议 Provider.read 明确拒绝整个读入，不生成残缺对象；B 如选择警告降级，需补充 ADR 和测试。

## 选项与代价
未识别类型标记降级保留可见结构，但失去领域语义；已安装却结构损坏时拒绝更容易维护不变量。Provider 创建后、读回后及编辑事务提交前均验证，避免错误对象提交。
现有 Group 是公开结构容器抽象。六种旧图形暂由宿主 CompatibilityShapesPlugin/BuiltinShapeProvider 注册适配；B 可逐步替换为独立 Provider，不需改工厂或编解码器。

## 验证
test/provider.test.ts 使用 ProbeGroup 测试替身，验证公开 API 能支持创建、整树冲突、克隆、读回、降级与结构守卫。它不是生产 box 插件，也不算成员 B 的已完成成果。
