# 二阶魔方开发计划

## 概述

在现有 3x3 魔方复原网站基础上，新增二阶魔方（2x2 Pocket Cube）模式。用户可在 2x2 和 3x3 之间切换，2x2 模式同样支持 3D 渲染、手动上色、Kociemba 求解、复原动画。平台为 Web。

## 技术方案

| 维度 | 选择 | 理由 |
|------|------|------|
| 求解库 | pocketcube（npm） | 专为 2x2 设计，God's Number ≤11，实测 6ms 内求解 |
| 状态模型 | 24 facelet 数组（4/面×6面） | 与 3x3 的 54 facelet 同构，复用旋转数学 |
| 3D 渲染 | 复用 renderer.ts 架构，8 个 corner cubie | 2x2 只有 8 个角块，无棱块无中心块 |
| 面向法线求解 | 因 2x2 无固定中心，求解后需 whole-cube rotation 对齐标准朝向 | pocketcube 可解到任意整旋转等价态 |
| UI 切换 | 顶部 Tab 切换 2x2 / 3x3 | 两种模式共享控制面板布局，状态独立 |

## 功能模块

### 1. 魔方尺寸切换

- 页面顶部新增 2x2 / 3x3 Tab 切换
- 切换时清空当前状态，初始化对应尺寸的已复原魔方
- 切换时重新初始化 3D 场景、展开图、求解器

### 2. 二阶状态模型 (`cube/constants2.ts`, `cube/state2.ts`)

- `CubeState2x2`: 24 个 ColorName 元素的数组，U(0-3) R(4-7) F(8-11) D(12-15) L(16-19) B(20-23)
- 每 face 4 个贴纸，2×2 布局: `[0][1] / [2][3]`
- 贴纸索引映射 `getStickerIndex2x2(cx, cy, cz, faceIndex)`: cx/cy/cz ∈ {-1,+1}，复用 3x3 的面法线约定但 row/col 计算适配 2×2 网格
- `createSolvedState2x2()`, `createBlankState2x2()`

### 3. 二阶求解器 (`cube/solver2.ts`)

- 使用 `pocketcube` 库的 `Rubik` 类
- `initSolver2x2()`: 无需预计算（pocketcube 即时求解）
- `solveCube2x2(state)`: 将 24 facelet 转换为 pocketcube 内部状态 → 调用 `solve()` → 解析返回的 move 字符串
- `validateCube2x2(state)`: 验证每色 4 个、无重复角块等
- `generateScramble2x2(length)`: 生成随机打乱序列
- **朝向校正**: pocketcube 求解结果可能在任意整旋转等价态，需检测并追加 whole-cube rotation 对齐到 U=白/F=绿 标准朝向

### 4. 二阶 3D 渲染 (`cube/renderer2.ts`)

- 8 个 corner cubie（位于 (±1,±1,±1)），每个由黑色方块 + 3 面贴纸组成
- cubie 尺寸略大于 3x3（间距 1.1），让 2x2 在视觉上与 3x3 等大
- 复用 `MOVE_ROTATIONS` 旋转定义（2x2 的 6 面旋转与 3x3 完全一致）
- `createCube2x2(state)`, `updateColors2x2(state)`, `animateMove2x2(move, ...)`
- OrbitControls 共享同一场景

### 5. 二阶动画控制器

- 复用 `animator.ts` 逻辑，仅 moves 数组来源改为 solver2
- step slider、play/pause、keyboard shortcuts 全部复用

### 6. UI 适配 (`main.ts`)

- 尺寸 Tab 切换，控制面板按尺寸显示/隐藏不同功能
- 2D 展开图适配：每 face 2×2 网格（而非 3×3）
- 上色系统：6 色选择器复用，点击贴纸上色逻辑适配 2x2 facelet 索引
- 求解/打乱/复原动画按钮复用，调用对应尺寸的函数

## 是否有原型设计

否（设计引导工具未开启）

## 实施步骤

1. **安装 pocketcube 依赖 + 新建二阶核心模块** — 安装 pocketcube npm 包，创建 `constants2.ts`（类型、颜色、状态生成）和 `state2.ts`（状态管理/撤销重做）
2. **实现二阶求解器** — 创建 `solver2.ts`，封装 pocketcube 库调用、facelet↔pocketcube 状态转换、朝向校正逻辑
3. **实现二阶 3D 渲染器** — 创建 `renderer2.ts`，8 个 corner cubie 建模、贴纸交互、旋转动画、高亮
4. **改造 main.ts 支持双模式** — 添加尺寸 Tab 切换 UI，条件化初始化/求解/打乱/动画，2D 展开图适配 2×2
5. **验证与修复** — test_run 静态检查 + 完整流程冒烟测试（切换→打乱→上色→求解→动画复原）
