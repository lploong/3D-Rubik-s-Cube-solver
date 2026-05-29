/**
 * 二阶魔方求解器 (2×2×2 / Pocket Cube)
 *
 * 基于 pocketcube 库实现 Kociemba-style 求解
 * 核心功能：
 * - 24-facelet 状态 ↔ pocketcube 内部位置编码 互转
 * - 求解（返回最少步骤的 Move2[]）
 * - 状态验证
 * - 随机打乱生成
 * - 移动应用到状态
 */

import { Rubik } from 'pocketcube';
import type { CubeState2, FaceName2, Move2 } from './constants2';
import { ALL_MOVES_2, inverseMove2 } from './constants2';

// ─── 内部常量 ───────────────────────────────────────────────

/**
 * 每个角位对应 3 个 facelet 索引及 twist 顺序
 *
 * pocketcube 的角位编号：
 *   0=DLB  1=DBR  2=DFL  3=DRF  4=ULB  5=UBR  6=UFL  7=URF
 *
 * twist 顺序：[主色面, twist1面, twist2面]
 *   twist 0 → 主色在主色面
 *   twist 1 → 主色在 twist1 面
 *   twist 2 → 主色在 twist2 面
 */
/**
 * faces 数组的顺序必须与 twistOrder 完全一致：
 *   faces[0] → twistOrder[0] 面 (主色面, twist=0)
 *   faces[1] → twistOrder[1] 面 (twist=1)
 *   faces[2] → twistOrder[2] 面 (twist=2)
 */
const CORNER_FACELETS: readonly { readonly faces: readonly [number, number, number]; readonly twistOrder: readonly [FaceName2, FaceName2, FaceName2] }[] = [
  { faces: [14, 18, 23], twistOrder: ['D', 'L', 'B'] },  // pos 0: DLB
  { faces: [15, 22, 7],  twistOrder: ['D', 'B', 'R'] },  // pos 1: DBR
  { faces: [12, 10, 19], twistOrder: ['D', 'F', 'L'] },  // pos 2: DFL
  { faces: [13, 6, 11],  twistOrder: ['D', 'R', 'F'] },  // pos 3: DRF
  { faces: [0, 21, 16],  twistOrder: ['U', 'B', 'L'] },  // pos 4: ULB  (faces reordered: U,B,L)
  { faces: [1, 5, 20],   twistOrder: ['U', 'R', 'B'] },  // pos 5: UBR  (faces reordered: U,R,B)
  { faces: [2, 17, 8],   twistOrder: ['U', 'L', 'F'] },  // pos 6: UFL  (faces reordered: U,L,F)
  { faces: [3, 9, 4],    twistOrder: ['U', 'F', 'R'] },  // pos 7: URF  (faces reordered: U,F,R)
];

/** 每个角块在复原状态下的 3 种颜色集合 */
const CORNER_COLORS: readonly (readonly FaceName2[])[] = [
  ['D', 'L', 'B'],  // corner 0: DLB
  ['D', 'B', 'R'],  // corner 1: DBR
  ['D', 'F', 'L'],  // corner 2: DFL
  ['D', 'R', 'F'],  // corner 3: DRF
  ['U', 'L', 'B'],  // corner 4: ULB
  ['U', 'B', 'R'],  // corner 5: UBR
  ['U', 'F', 'L'],  // corner 6: UFL
  ['U', 'R', 'F'],  // corner 7: URF
];

/** 每个角块的主色 (U 或 D) */
const CORNER_PRIMARY: readonly FaceName2[] = ['D', 'D', 'D', 'D', 'U', 'U', 'U', 'U'];

// ─── 状态编码：facelet → pocketcube position ──────────────

/**
 * 从 facelet 状态确定角位排列和 twist
 */
function faceletsToCornerState(
  state: CubeState2,
): { C: number[]; T: number[] } | null {
  const C: number[] = [];
  const T: number[] = [];

  for (let pos = 0; pos < 8; pos++) {
    const cf = CORNER_FACELETS[pos];
    const colors: [FaceName2, FaceName2, FaceName2] = [
      state[cf.faces[0]],
      state[cf.faces[1]],
      state[cf.faces[2]],
    ];

    // 识别角块
    const corner = identifyCorner(colors);
    if (corner === -1) return null;
    C.push(corner);

    // 确定 twist
    const primaryColor = CORNER_PRIMARY[corner];
    const primaryFaceIdx = colors.indexOf(primaryColor);
    if (primaryFaceIdx === -1) return null;
    T.push(primaryFaceIdx);
  }

  // 校验 twist 总和 ≡ 0 (mod 3)
  const twistSum = T.reduce((s, t) => s + t, 0);
  if (twistSum % 3 !== 0) return null;

  return { C, T };
}

/**
 * 根据三种颜色识别角块编号
 */
function identifyCorner(colors: [FaceName2, FaceName2, FaceName2]): number {
  const colorSet = new Set(colors);
  for (let i = 0; i < 8; i++) {
    if (CORNER_COLORS[i].every((c) => colorSet.has(c))) {
      return i;
    }
  }
  return -1;
}

/**
 * 将 C[] (角块排列) 和 T[] (twist) 编码为 pocketcube 的 position 数字
 *
 * 编码方式（与 pocketcube 源码一致）：
 * 1. 对 C[7]..C[0] 计算 Lehmer code（阶乘数系）
 * 2. 将 T[6]..T[0] 按基 3 追加
 * 3. position = perm_code * 3^7 + twist_code
 */
function encodePosition(C: number[], T: number[]): number {
  // Lehmer code
  const sorted: number[] = [8];
  let perm = 0;
  for (let i = 7; i >= 0; i--) {
    const idx = sorted.findIndex((k) => C[i] < k);
    sorted.splice(idx, 0, C[i]);
    perm = perm * (8 - i) + idx;
  }

  // Twist code
  let result = perm;
  for (let i = 6; i >= 0; i--) {
    result = result * 3 + T[i];
  }

  return result;
}

// ─── 公共 API ───────────────────────────────────────────────

/**
 * 检查求解器是否可用（pocketcube 无需异步初始化，始终可用）
 */
export function isSolver2Ready(): boolean {
  return true;
}

/**
 * 初始化求解器（pocketcube 无需预计算，直接 resolve）
 */
export async function initSolver2(): Promise<void> {
  // pocketcube 不需要异步初始化
}

/**
 * 验证二阶魔方状态
 */
export function validateCube2(state: CubeState2): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const faceLabels: Record<string, string> = {
    U: '上(U)', R: '右(R)', F: '前(F)',
    D: '下(D)', L: '左(L)', B: '后(B)',
  };

  // 1. 检查每种颜色恰好 4 个
  const counts: Record<string, number> = {};
  for (const c of state) counts[c] = (counts[c] || 0) + 1;
  for (const face of ['U', 'R', 'F', 'D', 'L', 'B'] as FaceName2[]) {
    if (counts[face] !== 4) {
      errors.push(`${faceLabels[face]}面色数量为 ${counts[face] || 0}，应为 4`);
    }
  }
  if (errors.length > 0) return { valid: false, errors };

  // 2. 检查每个角块的颜色组合是否合法
  for (let pos = 0; pos < 8; pos++) {
    const cf = CORNER_FACELETS[pos];
    const colors: FaceName2[] = [state[cf.faces[0]], state[cf.faces[1]], state[cf.faces[2]]];
    const corner = identifyCorner(colors as [FaceName2, FaceName2, FaceName2]);
    if (corner === -1) {
      errors.push(`位置 ${pos} 的角块颜色组合不合法: ${colors.join(',')}`);
    }
  }
  if (errors.length > 0) return { valid: false, errors };

  // 3. 检查角块排列和 twist 是否合法（能编码为有效 position）
  const cornerState = faceletsToCornerState(state);
  if (!cornerState) {
    errors.push('角块状态不合法（排列或朝向冲突）');
    return { valid: false, errors };
  }

  // 4. 尝试在 pocketcube 中创建并验证
  try {
    const position = encodePosition(cornerState.C, cornerState.T);
    const rubik = Rubik.from(position);
    // pocketcube 的所有合法 position 都能成功创建 Rubik
    // 如果 isReinstated() 检查通过，说明已复原
    void rubik; // 确认创建成功
  } catch {
    errors.push('魔方状态不合法：无法转换为有效位置');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * 求解二阶魔方
 *
 * 注意：pocketcube 将魔方解到任意整旋转朝向的等价态
 * （因为二阶没有固定中心块）。求解后各面颜色统一即可视为复原。
 *
 * @returns Move2[] 求解步骤，或 null 表示无法求解
 */
export function solveCube2(state: CubeState2): Move2[] | null {
  try {
    // 检查是否已复原
    if (isSolved2(state)) return [];

    // 将 facelet 状态转换为 pocketcube position
    const cornerState = faceletsToCornerState(state);
    if (!cornerState) {
      console.error('[Solver2] Cannot convert facelet state to corner state');
      return null;
    }

    const position = encodePosition(cornerState.C, cornerState.T);
    const rubik = Rubik.from(position);

    // 求解
    const solutionStr = rubik.solve();
    if (!solutionStr || solutionStr.trim() === '') {
      // 可能已经复原
      return [];
    }

    console.log('[Solver2] Solution:', solutionStr);
    return parsePocketMoves(solutionStr);
  } catch (err) {
    console.error('[Solver2] Error during solve:', err);
    return null;
  }
}

/**
 * 检查二阶魔方是否已复原
 * （各面颜色统一，不要求特定朝向）
 */
export function isSolved2(state: CubeState2): boolean {
  for (let f = 0; f < 6; f++) {
    const base = state[f * 4];
    for (let i = 1; i < 4; i++) {
      if (state[f * 4 + i] !== base) return false;
    }
  }
  return true;
}

/**
 * 解析 pocketcube 求解字符串为 Move2 数组
 *
 * pocketcube.solve() 返回格式如 "L' R2 U'"
 */
function parsePocketMoves(str: string): Move2[] {
  const moves: Move2[] = [];
  let i = 0;
  while (i < str.length) {
    if (str[i] === ' ') { i++; continue; }
    const base = str[i];
    i++;
    let suffix = '';
    if (i < str.length && (str[i] === "'" || str[i] === '2')) {
      suffix = str[i];
      i++;
    }
    const moveStr = base + suffix;
    if (ALL_MOVES_2.includes(moveStr as Move2)) {
      moves.push(moveStr as Move2);
    }
  }
  return moves;
}

/**
 * 生成随机打乱序列
 *
 * @param length 打乱步数（默认 10，二阶最多 11 步即可复原）
 */
export function generateScramble2(length: number = 10): Move2[] {
  const faces: FaceName2[] = ['U', 'D', 'R', 'L', 'F', 'B'];
  const modifiers = ['', "'", '2'];
  const scramble: Move2[] = [];
  let lastFace = '';

  for (let i = 0; i < length; i++) {
    let face: FaceName2;
    do {
      face = faces[Math.floor(Math.random() * 6)];
    } while (face === lastFace);
    lastFace = face;

    const mod = modifiers[Math.floor(Math.random() * 3)];
    scramble.push((face + mod) as Move2);
  }

  return scramble;
}

/**
 * 应用旋转到 24-facelet 状态（基于 3D 旋转数学）
 *
 * 与 renderer2.ts 中的 3D 渲染共享同一旋转逻辑，
 * 保证状态转换与视觉动画方向一致。
 */
export function applyMoveToState2(state: CubeState2, move: Move2): CubeState2 {
  const colors = [...state];
  const def = MOVE_ROTATIONS_2[move];
  if (!def) return state;

  const base = move.charAt(0);
  const layerCoord = (LAYER_COORDS_2 as Record<string, string>)[base];
  const layerVal = (LAYER_VALUES_2 as Record<string, number>)[base];

  const mapping: Record<number, number> = {};

  for (const cx of [-1, 1]) {
    for (const cy of [-1, 1]) {
      for (const cz of [-1, 1]) {
        const val = layerCoord === 'x' ? cx : layerCoord === 'y' ? cy : cz;
        if (val !== layerVal) continue;

        // 收集该 cubie 的所有外露面法线
        const normals: [number, number, number][] = [];
        if (cy === 1) normals.push([0, 1, 0]);
        if (cy === -1) normals.push([0, -1, 0]);
        if (cx === 1) normals.push([1, 0, 0]);
        if (cx === -1) normals.push([-1, 0, 0]);
        if (cz === 1) normals.push([0, 0, 1]);
        if (cz === -1) normals.push([0, 0, -1]);

        for (const n of normals) {
          const faceI = getFaceIndex2(n[0], n[1], n[2]);
          const stickerI = getStickerIndex2(cx, cy, cz, faceI);
          const globalI = faceI * 4 + stickerI;

          const newPos = applyRotation3D([cx, cy, cz], def.axis, def.angle);
          const newNormal = applyRotation3D(n, def.axis, def.angle);

          const ncx = Math.round(newPos[0]);
          const ncy = Math.round(newPos[1]);
          const ncz = Math.round(newPos[2]);

          const newFaceI = getFaceIndex2(newNormal[0], newNormal[1], newNormal[2]);
          const newStickerI = getStickerIndex2(ncx, ncy, ncz, newFaceI);
          const newGlobalI = newFaceI * 4 + newStickerI;

          mapping[globalI] = newGlobalI;
        }
      }
    }
  }

  const newColors = [...colors];
  for (const [oldI, newI] of Object.entries(mapping)) {
    newColors[newI] = colors[parseInt(oldI)];
  }
  return newColors as CubeState2;
}

// ─── 3D 旋转辅助函数 ───────────────────────────────────────

const PI = Math.PI;
const PI2 = PI / 2;

/** 18 种旋转的轴和角度定义（CW 围绕面法线的 -PI/2） */
const MOVE_ROTATIONS_2: Record<string, { axis: [number, number, number]; angle: number }> = {
  'U':  { axis: [0, 1, 0], angle: -PI2 },
  "U'": { axis: [0, 1, 0], angle: PI2 },
  'U2': { axis: [0, 1, 0], angle: PI },
  'D':  { axis: [0, -1, 0], angle: -PI2 },
  "D'": { axis: [0, -1, 0], angle: PI2 },
  'D2': { axis: [0, -1, 0], angle: PI },
  'R':  { axis: [1, 0, 0], angle: -PI2 },
  "R'": { axis: [1, 0, 0], angle: PI2 },
  'R2': { axis: [1, 0, 0], angle: PI },
  'L':  { axis: [-1, 0, 0], angle: -PI2 },
  "L'": { axis: [-1, 0, 0], angle: PI2 },
  'L2': { axis: [-1, 0, 0], angle: PI },
  'F':  { axis: [0, 0, 1], angle: -PI2 },
  "F'": { axis: [0, 0, 1], angle: PI2 },
  'F2': { axis: [0, 0, 1], angle: PI },
  'B':  { axis: [0, 0, -1], angle: -PI2 },
  "B'": { axis: [0, 0, -1], angle: PI2 },
  'B2': { axis: [0, 0, -1], angle: PI },
};

/** 旋转面 → 对应坐标轴 */
const LAYER_COORDS_2: Record<string, string> = {
  U: 'y', D: 'y', R: 'x', L: 'x', F: 'z', B: 'z',
};

/** 旋转面 → 对应坐标值 */
const LAYER_VALUES_2: Record<string, number> = {
  U: 1, D: -1, R: 1, L: -1, F: 1, B: -1,
};

/**
 * 2×2 贴纸索引映射
 *
 * 每面 2×2 布局：[0][1] / [2][3]
 * row 和 col 由 cubie 坐标决定
 */
function getStickerIndex2(cx: number, cy: number, cz: number, faceIndex: number): number {
  let row: number, col: number;
  switch (faceIndex) {
    case 0: row = (cz + 1) / 2; col = (cx + 1) / 2; break;  // U
    case 1: row = (1 - cy) / 2; col = (1 - cz) / 2; break;   // R
    case 2: row = (1 - cy) / 2; col = (cx + 1) / 2; break;    // F
    case 3: row = (1 - cz) / 2; col = (cx + 1) / 2; break;    // D
    case 4: row = (1 - cy) / 2; col = (cz + 1) / 2; break;    // L
    case 5: row = (1 - cy) / 2; col = (1 - cx) / 2; break;    // B
    default: row = 0; col = 0;
  }
  return row * 2 + col;
}

/**
 * 法向量 → 面索引
 */
function getFaceIndex2(nx: number, ny: number, nz: number): number {
  if (ny > 0.5) return 0;
  if (nx > 0.5) return 1;
  if (nz > 0.5) return 2;
  if (ny < -0.5) return 3;
  if (nx < -0.5) return 4;
  if (nz < -0.5) return 5;
  return -1;
}

/**
 * 3D 绕轴旋转
 */
function applyRotation3D(
  point: [number, number, number],
  axis: [number, number, number],
  angle: number,
): [number, number, number] {
  const [ax, ay, az] = axis;
  const len = Math.sqrt(ax * ax + ay * ay + az * az);
  const nax = ax / len, nay = ay / len, naz = az / len;

  if (Math.abs(nax) > 0.9) {
    const a = nax > 0 ? angle : -angle;
    const c = Math.cos(a), s = Math.sin(a);
    return [point[0], point[1] * c - point[2] * s, point[1] * s + point[2] * c];
  }
  if (Math.abs(nay) > 0.9) {
    const a = nay > 0 ? angle : -angle;
    const c = Math.cos(a), s = Math.sin(a);
    return [point[0] * c + point[2] * s, point[1], -point[0] * s + point[2] * c];
  }
  if (Math.abs(naz) > 0.9) {
    const a = naz > 0 ? angle : -angle;
    const c = Math.cos(a), s = Math.sin(a);
    return [point[0] * c - point[1] * s, point[0] * s + point[1] * c, point[2]];
  }
  return point;
}

// ─── 导出旋转定义（供 renderer2.ts 共享） ──────────────────

export { MOVE_ROTATIONS_2, LAYER_COORDS_2, LAYER_VALUES_2, getStickerIndex2, getFaceIndex2, applyRotation3D };
