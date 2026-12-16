# CLI file inventory (script generated)

Baseline: 1ba8f9243564bd01e01fda31926e74530febee3a

Target: f00464753a45efb5d236826f6f4dec639401ef7b

| File | Category | Responsibility | Lines | Cyclomatic |
|---|---|---|---:|---:|
| plugins/builtin-shapes/BuiltinProvider.ts | plugin | Exports BuiltinProvider | 29 | 13 |
| plugins/builtin-shapes/BuiltinShapesPlugin.ts | plugin | Exports BuiltinShapesPlugin | 22 | 2 |
| plugins/builtin-shapes/Circle.ts | plugin | Exports Circle | 10 | 1 |
| plugins/builtin-shapes/Ellipse.ts | plugin | Exports Ellipse | 10 | 1 |
| plugins/builtin-shapes/GeometricShape.ts | plugin | Exports GeometricShape | 47 | 27 |
| plugins/builtin-shapes/Line.ts | plugin | Exports Line | 13 | 3 |
| plugins/builtin-shapes/Rect.ts | plugin | Exports Rect | 11 | 1 |
| plugins/builtin-shapes/Text.ts | plugin | Exports Text | 31 | 8 |
| plugins/builtin-shapes/index.ts | plugin | Module entry or assembly | 2 | 0 |
| plugins/command-dir/DirCommand.ts | plugin | Exports DirCommand | 20 | 10 |
| plugins/command-dir/activate.ts | plugin | Module entry or assembly | 2 | 0 |
| plugins/command-dir/index.ts | plugin | Exports DirPlugin | 6 | 3 |
| plugins/command-stats/StatsCommand.ts | plugin | Exports StatsCommand | 25 | 6 |
| plugins/command-stats/StatsPlugin.ts | plugin | Exports StatsPlugin | 8 | 1 |
| plugins/command-stats/activate.ts | plugin | Module entry or assembly | 2 | 0 |
| plugins/command-stats/index.ts | plugin | Module entry or assembly | 1 | 0 |
| plugins/shape-box/Box.ts | plugin | Exports Box | 77 | 33 |
| plugins/shape-box/BoxAttribute.ts | plugin | Exports BoxAttribute | 18 | 5 |
| plugins/shape-box/BoxPlugin.ts | plugin | Exports BoxPlugin | 13 | 1 |
| plugins/shape-box/BoxProvider.ts | plugin | Exports BoxProvider | 38 | 10 |
| plugins/shape-box/BoxTypeLabel.ts | plugin | Exports BoxTypeLabel | 7 | 2 |
| plugins/shape-box/index.ts | plugin | Module entry or assembly | 2 | 0 |
| plugins/tree-modified-star/ModifiedStar.ts | plugin | Exports ModifiedStar | 47 | 24 |
| plugins/tree-modified-star/ModifiedStarPlugin.ts | plugin | Exports ModifiedStarPlugin | 8 | 1 |
| plugins/tree-modified-star/index.ts | plugin | Module entry or assembly | 2 | 0 |
| src/application/Editor.ts | kernel | Exports Editor | 106 | 35 |
| src/application/EditorSession.ts | kernel | Exports EditorSession | 20 | 6 |
| src/application/History.ts | kernel | Exports History | 56 | 11 |
| src/application/HistoryEntry.ts | kernel | Exports HistoryEntry | 11 | 1 |
| src/application/ShapeFactory.ts | kernel | Exports ShapeFactory | 19 | 7 |
| src/application/TreeFormatter.ts | kernel | Exports TreeFormatter | 36 | 11 |
| src/application/commands/AddToCommand.ts | plugin | Exports AddToCommand | 17 | 4 |
| src/application/commands/Command.ts | plugin | Exports Command | 6 | 0 |
| src/application/commands/CommandArguments.ts | plugin | Exports CommandArguments | 15 | 8 |
| src/application/commands/CreateCommand.ts | plugin | Exports CreateCommand | 24 | 5 |
| src/application/commands/DeleteCommand.ts | plugin | Exports DeleteCommand | 18 | 4 |
| src/application/commands/GroupCommand.ts | plugin | Exports GroupCommand | 15 | 3 |
| src/application/commands/MoveCommand.ts | plugin | Exports MoveCommand | 17 | 3 |
| src/application/commands/ReorderCommand.ts | plugin | Exports ReorderCommand | 17 | 4 |
| src/application/commands/ScaleCommand.ts | plugin | Exports ScaleCommand | 20 | 6 |
| src/application/commands/SetCommand.ts | plugin | Exports SetCommand | 21 | 5 |
| src/application/commands/UngroupCommand.ts | plugin | Exports UngroupCommand | 13 | 3 |
| src/application/ports/DocumentStore.ts | kernel | Exports DocumentStore | 6 | 0 |
| src/cli/Repl.ts | assembly | Exports Repl | 29 | 8 |
| src/cli/Tokenizer.ts | assembly | Exports Tokenizer | 29 | 14 |
| src/domain/EditorError.ts | kernel | Exports EditorError | 12 | 5 |
| src/domain/SvgDocument.ts | kernel | Exports SvgDocument | 108 | 47 |
| src/domain/shapes/Group.ts | kernel | Exports Group | 40 | 18 |
| src/domain/shapes/Shape.ts | kernel | Exports Shape | 70 | 37 |
| src/extensions/AttributeHandler.ts | kernel | Exports AttributeHandler | 7 | 0 |
| src/extensions/Command.ts | kernel | Exports Command | 8 | 0 |
| src/extensions/DirectoryReader.ts | kernel | Exports DirectoryEntry, DirectoryReader | 8 | 0 |
| src/extensions/ExecutionContext.ts | kernel | Exports ExecutionContext | 15 | 0 |
| src/extensions/ExtensionRegistry.ts | kernel | Exports ExtensionRegistry | 125 | 83 |
| src/extensions/Plugin.ts | kernel | Exports Contributions, PluginManifest, PluginContext, Plugin | 24 | 0 |
| src/extensions/ShapeProvider.ts | kernel | Exports ShapeRecord, ShapeProvider | 13 | 0 |
| src/extensions/TreeDecorator.ts | kernel | Exports EditorEvent, TreeContext, TreeDecorator | 15 | 0 |
| src/host/BuiltinCommand.ts | assembly | Exports BuiltinCommand | 7 | 2 |
| src/host/BuiltinCommandsPlugin.ts | assembly | Exports BuiltinCommandsPlugin | 50 | 24 |
| src/host/PluginLoader.ts | assembly | Exports PluginLoader | 42 | 23 |
| src/host/bootstrap.ts | assembly | Module entry or assembly | 39 | 6 |
| src/infrastructure/FileDocumentStore.ts | assembly | Exports FileDocumentStore | 26 | 6 |
| src/infrastructure/NodeDirectoryReader.ts | assembly | Exports NodeDirectoryReader | 11 | 7 |
| src/infrastructure/SvgCodec.ts | assembly | Exports SvgCodec | 101 | 50 |
| src/main.ts | assembly | Module entry or assembly | 26 | 1 |
| src/public.ts | kernel | Module entry or assembly | 12 | 0 |

Physical lines; AST cyclomatic sum per implemented function: 1 + if/conditional/loops/catch/case/&&/||/??. Nested functions counted separately. Baseline concrete leaves and command implementations classify as plugin for before/after comparability; structural Group remains kernel.
