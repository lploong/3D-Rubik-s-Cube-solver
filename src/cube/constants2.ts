/**
 * 二阶魔方 (2×2×2 / Pocket Cube) 常量与类型定义
 *
 * 状态模型：24 个 facelet，每面 4 个
 * 面顺序：U(0-3) R(4-7) F(8-11) D(12-15) L(16-19) B(20-23)
 * 每面布局：[0][1] / [2][3]
 */

/** 面名称，同时代表该面中心颜色 */
export type FaceName2 = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';

/** 二阶魔方状态：24 个 facelet 颜色 */
export type CubeState2 = FaceName2[];

/** 标准 18 种旋转记号（2×2 同样适用） */
export type Move2 = 'U' | "U'" | 'U2' | 'D' | "D'" | 'D2' | 'R' | "R'" | 'R2' | 'L' | "L'" | 'L2' | 'F' | "F'" | 'F2' | 'B' | "B'" | 'B2';

/** 面名称数组（与状态索引对应） */
export const FACE_NAMES_2: FaceName2[] = ['U', 'R', 'F', 'D', 'L', 'B'];

/** 每面 facelet 数量 */
export const FACELETS_PER_FACE_2 = 4;

/** 总 facelet 数量 */
export const TOTAL_FACELETS_2 = 24;

/** 面颜色映射（与 3×3 相同的配色方案） */
export const FACE_COLORS_2: Record<FaceName2, string> = {
  U: '#FFFFFF', // 白
  R: '#B71234', // 红
  F: '#009B48', // 绿
  D: '#FFD500', // 黄
  L: '#FF5800', // 橙
  B: '#0046AD', // 蓝
};

/** 所有 18 种标准旋转 */
export const ALL_MOVES_2: Move2[] = [
  'U', "U'", 'U2',
  'D', "D'", 'D2',
  'R', "R'", 'R2',
  'L', "L'", 'L2',
  'F', "F'", 'F2',
  'B', "B'", 'B2',
];

/** 创建已复原状态 */
export function createSolvedState2(): CubeState2 {
  return [...'UUUURRRRFFFFDDDDLLLLBBBB'] as CubeState2;
}

/** 创建空白状态（用于手动上色） */
export function createBlankState2(): (FaceName2 | null)[] {
  return new Array(TOTAL_FACELETS_2).fill(null);
}

/**
 * 获取逆旋转
 */
export function inverseMove2(move: Move2): Move2 {
  if (move.endsWith('2')) return move;
  if (move.endsWith("'")) return move.charAt(0) as Move2;
  return (move + "'") as Move2;
}
