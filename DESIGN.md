# DESIGN.md

## 品牌与视觉方向

- 深色主题，减少视觉疲劳，突出魔方颜色
- 参考 csTimer 风格：更冷的蓝灰调、紧凑布局、工具化 UI
- 强调魔方贴纸颜色的视觉对比度
- 信息密度优先，功能区域清晰分隔
- 紧凑 Header (标题 + Tab 一行)，最大化3D视口空间

## Design Tokens

### 色彩

- 强调色: `#58a6ff` (GitHub-style Blue, 用于按钮、活跃状态、徽章)
- 强调色暗: `#1f6feb`
- 强调色背景: `rgba(56, 139, 253, 0.1)`
- 强调色辉光: `rgba(56, 139, 253, 0.15)`
- 背景层级: `#0d1117` (base) → `#161b22` (surface) → `#1c2128` (elevated) → `#21262d` (overlay) → `#292e36` (hover)
- 边框: `#30363d` (default) / `#21262d` (muted) / `rgba(56,139,253,0.4)` (accent)
- 文字层级: `#e6edf3` → `#8b949e` → `#6e7681`
- 危险色: `#f85149`
- 成功色: `#3fb950`
- 警告色: `#d29922`

### 魔方配色

- 白(U): `#FFFFFF`, 黄(D): `#FFD500`, 绿(F): `#009B48`
- 蓝(B): `#0046AD`, 橙(L): `#FF5800`, 红(R): `#B71234`

### 圆角

- sm: 6px, md: 8px, lg: 12px, xl: 16px

### 阴影

- sm: `0 1px 3px rgba(0,0,0,0.3)`
- md: `0 4px 16px rgba(0,0,0,0.3)`
- lg: `0 8px 32px rgba(0,0,0,0.4)`
- glow: `0 0 20px rgba(56,139,253,0.12)`

### 字体

- UI: 系统字体栈 (-apple-system, BlinkMacSystemFont, Segoe UI, PingFang SC)
- 等宽: 'SF Mono', 'JetBrains Mono', 'Fira Code', ui-monospace, monospace (移动列表、打乱序列、速度值)

### 过渡

- fast: 0.12s ease
- normal: 0.2s ease

## 布局与响应式

- Header: 标题 + Subtitle + Mode Tab 一行排列
- 桌面端: 左侧 3D 魔方 + 右侧控制面板 (300px 固定宽度)
- 移动端 (≤900px): 上下布局，控制面板 100% 宽度
- 控制面板使用分组卡片 (panel-section) 布局
- 3D 视口 aspect-ratio: 4/3, min-height 280px, max-height 480px

## 组件规范

- 按钮: 6px 圆角, 紧凑尺寸 (0.4rem 0.7rem padding), 主色蓝底白字
- 播放按钮: 42px 圆形, 蓝色, hover 发光效果
- 图标按钮: 34px 正方形
- 卡片: 12px 圆角, 1px border, hover 边框变蓝
- 标题: 0.68rem, 大写字母, 宽字距, 含图标 + 徽章
- 步数徽章: 圆角药丸, 蓝色背景, 右对齐于标题行
- 打乱序列: 等宽字体, 宽字距, 独立卡片区域
- 移动标签: 4px 圆角, 等宽字体, 已完成=蓝底, 下一步=实心蓝+发光
- 键盘快捷键提示: 底部小字, kbd 标签
- 展开图: 十字形 grid 布局, 仅上色模式下可点击

## 交互与状态

- 按钮悬停: 背景变亮 + 边框变深
- 按钮点击: scale(0.97) 微缩效果
- 禁用态: 0.3 透明度
- 上色模式: 按钮高亮为蓝色背景
- 颜色选择: 蓝色外框 + 光晕
- 面板卡片悬停: 边框变蓝色
- 状态文本: 支持 success/error/warn/default 颜色变体
- 播放按钮悬停: 蓝色发光效果
