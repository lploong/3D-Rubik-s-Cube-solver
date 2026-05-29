/**
 * 二阶魔方状态管理（撤销/重做历史栈）
 */

import type { CubeState2, FaceName2 } from './constants2';
import { TOTAL_FACELETS_2 } from './constants2';

/** 允许 null 的状态类型（上色过程中） */
export type NullableCubeState2 = (FaceName2 | null)[];

/** 历史栈结构 */
export interface CubeStateHistory2 {
  past: NullableCubeState2[];
  present: NullableCubeState2;
  future: NullableCubeState2[];
}

/** 创建历史栈 */
export function createHistory2(state: NullableCubeState2): CubeStateHistory2 {
  return { past: [], present: [...state], future: [] };
}

/** 推入新状态（清空 future） */
export function pushState2(history: CubeStateHistory2, state: NullableCubeState2): CubeStateHistory2 {
  return {
    past: [...history.past, history.present],
    present: [...state],
    future: [],
  };
}

/** 撤销 */
export function undo2(history: CubeStateHistory2): CubeStateHistory2 {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

/** 重做 */
export function redo2(history: CubeStateHistory2): CubeStateHistory2 {
  if (history.future.length === 0) return history;
  const next = history.future[0];
  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1),
  };
}

/** 修改单个 facelet 颜色 */
export function applyColorChange2(
  state: NullableCubeState2,
  index: number,
  color: FaceName2 | null,
): NullableCubeState2 {
  const newState = [...state];
  newState[index] = color;
  return newState;
}

/** 将可空状态转为求解器所需字符串（null 用 '?' 代替） */
export function toSolverStateString2(state: NullableCubeState2): string {
  return state.map((c) => c ?? '?').join('');
}

/** 检查是否所有 facelet 都已着色 */
export function isFullyColored2(state: NullableCubeState2): boolean {
  return state.every((c) => c !== null);
}

/**
 * 基本合法性验证
 * @returns 错误信息数组，空数组表示通过
 */
export function validateBasic2(state: NullableCubeState2): string[] {
  const errors: string[] = [];

  // 检查是否全部着色
  const nullCount = state.filter((c) => c === null).length;
  if (nullCount > 0) {
    errors.push(`还有 ${nullCount} 个色块未着色`);
    return errors;
  }

  // 检查每种颜色恰好 4 个
  const colorState = state as FaceName2[];
  const counts: Record<string, number> = {};
  for (const c of colorState) {
    counts[c] = (counts[c] || 0) + 1;
  }
  for (const face of ['U', 'R', 'F', 'D', 'L', 'B']) {
    if (counts[face] !== 4) {
      errors.push(`${face} 色有 ${counts[face] || 0} 个，应该为 4 个`);
    }
  }

  return errors;
}
