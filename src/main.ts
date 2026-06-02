import './index.css';
import {
  type CubeState, type ColorName, type Move, type FaceName,
  FACE_COLORS, ALL_MOVES, createSolvedState, createBlankState,
} from './cube/constants';
import {
  type CubeState2, type Move2, type FaceName2 as FaceName2Type,
  FACE_COLORS_2, ALL_MOVES_2, createSolvedState2, createBlankState2, inverseMove2,
} from './cube/constants2';
import {
  type CubeStateHistory, createHistory, pushState, undo, redo,
  applyColorChange, toSolverState,
} from './cube/state';
import {
  type CubeStateHistory2, type NullableCubeState2, createHistory2, pushState2, undo2, redo2,
  applyColorChange2,
} from './cube/state2';
import { initKociembaSolver, solveCube, validateCube, applyMoveToState } from './cube/solver';
import { solveCube2, validateCube2, applyMoveToState2 as applyMoveToState2Fn } from './cube/solver2';
import { CubeRenderer } from './cube/renderer';
import { CubeRenderer2 } from './cube/renderer2';
import {
  type AnimationController, createAnimationController,
  play, pause, stepForward, stepBackward, jumpToStep,
} from './cube/animator';
import {
  type AnimationController2, createAnimationController2,
  play2, pause2, stepForward2, stepBackward2, jumpToStep2,
} from './cube/animator2';

// ─── Cube Mode ───────────────────────────────────────
type CubeMode = '3x3' | '2x2';
let cubeMode: CubeMode = '3x3';

// ─── 3x3 State ───────────────────────────────────────
let renderer3: CubeRenderer | null = null;
let history3: CubeStateHistory = createHistory(createSolvedState());
let animController3: AnimationController = createAnimationController();
let solveOriginalState3: CubeState = createSolvedState();
let solverReady = false;

// ─── 2x2 State ───────────────────────────────────────
let renderer2: CubeRenderer2 | null = null;
let history2: CubeStateHistory2 = createHistory2(createSolvedState2());
let animController2: AnimationController2 = createAnimationController2();
let solveOriginalState2: CubeState2 = createSolvedState2();
let solver2Ready = true; // pocketcube needs no init

// ─── Mode getters ────────────────────────────────────
function currentHistory(): CubeStateHistory | CubeStateHistory2 {
  return cubeMode === '3x3' ? history3 : history2;
}
function currentRenderer(): CubeRenderer | CubeRenderer2 | null {
  return cubeMode === '3x3' ? renderer3 : renderer2;
}

// ─── DOM refs ────────────────────────────────────────
let canvas3: HTMLDivElement;
let canvas2: HTMLDivElement;
let solveBtn: HTMLButtonElement;
let scrambleBtn: HTMLButtonElement;
let resetBtn: HTMLButtonElement;
let undoBtn: HTMLButtonElement;
let redoBtn: HTMLButtonElement;
let paintBtn: HTMLButtonElement;
let playBtn: HTMLButtonElement;
let prevBtn: HTMLButtonElement;
let nextBtn: HTMLButtonElement;
let stepSlider: HTMLInputElement;
let speedSlider: HTMLInputElement;
let speedLabel: HTMLSpanElement;
let moveListEl: HTMLDivElement;
let statusEl: HTMLDivElement;
let moveCountEl: HTMLSpanElement;
let scrambleDisplay: HTMLDivElement;
let tab3x3: HTMLButtonElement;
let tab2x2: HTMLButtonElement;
let netContainer: HTMLDivElement;

let paintMode = false;
let selectedColor: string = 'U';

// ─── SVG Icons ───────────────────────────────────────
const icons = {
  cube: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="8" height="8" rx="1"/><rect x="14" y="2" width="8" height="8" rx="1"/><rect x="2" y="14" width="8" height="8" rx="1"/><rect x="14" y="14" width="8" height="8" rx="1"/></svg>`,
  play: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3"/></svg>`,
  pause: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="3" width="4" height="18" rx="1"/><rect x="15" y="3" width="4" height="18" rx="1"/></svg>`,
  prev: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="19 20 9 12 19 4 19 20"/><rect x="5" y="4" width="3" height="16" rx="1"/></svg>`,
  next: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 4 15 12 5 20 5 4"/><rect x="16" y="4" width="3" height="16" rx="1"/></svg>`,
  undo: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>`,
  redo: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.13-9.36L23 10"/></svg>`,
  shuffle: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>`,
  reset: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.13-9.36L23 10"/></svg>`,
  paint: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>`,
  solve: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>`,
  speed: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  list: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`,
};

// ─── Net (unfolded cube) rendering ──────────────────
function renderNet(): void {
  const container = document.getElementById('net-container');
  if (!container) return;

  const is3x3 = cubeMode === '3x3';
  const state = is3x3 ? history3.present : history2.present;
  const colors = is3x3 ? FACE_COLORS : FACE_COLORS_2;
  const perFace = is3x3 ? 9 : 4;
  const n = is3x3 ? 3 : 2;

  // Layout:       U
  //             L F R B
  //               D
  const facePositions: { face: number; col: number; row: number }[] = [
    { face: 0, col: 1, row: 0 }, // U
    { face: 4, col: 0, row: 1 }, // L
    { face: 2, col: 1, row: 1 }, // F
    { face: 1, col: 2, row: 1 }, // R
    { face: 5, col: 3, row: 1 }, // B
    { face: 3, col: 1, row: 2 }, // D
  ];

  const cellSize = is3x3 ? '1.3rem' : '1.65rem';

  let html = `<div class="net-grid" style="display:grid; grid-template-columns:repeat(${n * 4}, ${cellSize}); grid-template-rows:repeat(${n * 3}, ${cellSize}); gap:1px; justify-content:center;">`;

  for (let gridRow = 0; gridRow < 3 * n; gridRow++) {
    for (let gridCol = 0; gridCol < 4 * n; gridCol++) {
      const faceRow = Math.floor(gridRow / n);
      const faceCol = Math.floor(gridCol / n);
      const innerRow = gridRow % n;
      const innerCol = gridCol % n;

      const fp = facePositions.find(p => p.row === faceRow && p.col === faceCol);

      if (fp) {
        const faceIdx = fp.face;
        const stickerIdx = innerRow * n + innerCol;
        const globalIdx = faceIdx * perFace + stickerIdx;
        const colorName = state[globalIdx];
        const color = colorName ? (colors[colorName as keyof typeof colors] || '#333') : '#222';
        html += `<div class="net-cell" data-idx="${globalIdx}" style="background:${color};"></div>`;
      } else {
        html += `<div class="net-cell net-empty"></div>`;
      }
    }
  }

  html += '</div>';
  container.innerHTML = html;

  // Click handler for paint mode
  if (paintMode) {
    container.classList.add('paint-active');
    container.querySelectorAll('.net-cell[data-idx]').forEach(cell => {
      cell.addEventListener('click', () => {
        const idx = Number((cell as HTMLElement).dataset.idx);
        if (is3x3) {
          handleStickerClick3(idx);
        } else {
          handleStickerClick2(idx);
        }
      });
    });
  } else {
    container.classList.remove('paint-active');
  }
}

// ─── Build UI ────────────────────────────────────────
function buildUI() {
  const app = document.getElementById('app')!;

  app.innerHTML = `
    <div class="app-container">
      <header class="app-header">
        <h1 class="app-title">
          ${icons.cube}
          Rubik's Cube Solver
        </h1>
        <div style="display:flex;align-items:center;gap:0.75rem;">
          <span class="app-subtitle">Kociemba Two-Phase</span>
          <div class="mode-tabs">
            <button class="mode-tab active" id="tab-3x3">3×3</button>
            <button class="mode-tab" id="tab-2x2">2×2</button>
          </div>
        </div>
      </header>

      <div class="app-content">
        <div class="cube-panel">
          <div class="cube-viewport" id="cube-viewport">
            <div id="canvas-3x3" style="width:100%;height:100%"></div>
            <div id="canvas-2x2" style="width:100%;height:100%;display:none"></div>
          </div>
          <div class="net-container" id="net-container"></div>
          <div class="cube-actions">
            <button class="btn btn-primary btn-lg" id="solve-btn">
              ${icons.solve}
              求解
            </button>
            <button class="btn btn-secondary" id="scramble-btn">${icons.shuffle} 打乱</button>
            <button class="btn btn-secondary" id="reset-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
              重置
            </button>
            <div style="flex:1"></div>
            <button class="btn btn-icon btn-secondary" id="undo-btn" disabled title="撤销 (Ctrl+Z)">
              ${icons.undo}
            </button>
            <button class="btn btn-icon btn-secondary" id="redo-btn" disabled title="重做 (Ctrl+Y)">
              ${icons.redo}
            </button>
          </div>
        </div>

        <div class="control-panel">
          <div class="panel-section">
            <div class="section-title">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
              状态
            </div>
            <div class="status" id="status">就绪</div>
          </div>

          <div class="panel-section" id="scramble-section" style="display:none">
            <div class="section-title">
              ${icons.shuffle}
              打乱序列
            </div>
            <div class="scramble-display" id="scramble-display">-</div>
          </div>

          <div class="panel-section">
            <div class="section-title">
              ${icons.paint}
              手动上色
            </div>
            <button class="btn btn-secondary" id="paint-btn" style="width:100%;margin-bottom:0.4rem">上色模式</button>
            <div class="color-palette" id="color-palette" style="display:none"></div>
          </div>

          <div class="panel-section">
            <div class="section-title">
              ${icons.solve}
              复原动画
              <span class="move-count-badge" id="move-count" style="display:none">0 步</span>
            </div>
            <div class="animation-controls">
              <button class="btn btn-icon btn-secondary" id="prev-btn" disabled title="上一步 (←)">
                ${icons.prev}
              </button>
              <button class="btn btn-icon btn-play" id="play-btn" disabled title="播放/暂停 (Space)">
                ${icons.play}
              </button>
              <button class="btn btn-icon btn-secondary" id="next-btn" disabled title="下一步 (→)">
                ${icons.next}
              </button>
            </div>
            <div class="step-slider-container" id="step-slider-container" style="display:none">
              <input type="range" class="step-slider" id="step-slider" min="-1" max="-1" value="-1">
            </div>
            <div class="speed-control">
              ${icons.speed}
              <span>速度</span>
              <input type="range" class="speed-slider" id="speed-slider" min="0.25" max="3" step="0.25" value="1">
              <span class="speed-value" id="speed-label">1.0x</span>
            </div>
          </div>

          <div class="panel-section">
            <div class="section-title">
              ${icons.list}
              移动列表
            </div>
            <div class="move-list" id="move-list">-</div>
            <div class="keyboard-hint">
              <span><kbd>Space</kbd> 播放</span>
              <span><kbd>←</kbd><kbd>→</kbd> 步进</span>
              <span><kbd>R</kbd> 重置</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Store refs
  canvas3 = document.getElementById('canvas-3x3') as HTMLDivElement;
  canvas2 = document.getElementById('canvas-2x2') as HTMLDivElement;
  solveBtn = document.getElementById('solve-btn') as HTMLButtonElement;
  scrambleBtn = document.getElementById('scramble-btn') as HTMLButtonElement;
  resetBtn = document.getElementById('reset-btn') as HTMLButtonElement;
  undoBtn = document.getElementById('undo-btn') as HTMLButtonElement;
  redoBtn = document.getElementById('redo-btn') as HTMLButtonElement;
  paintBtn = document.getElementById('paint-btn') as HTMLButtonElement;
  playBtn = document.getElementById('play-btn') as HTMLButtonElement;
  prevBtn = document.getElementById('prev-btn') as HTMLButtonElement;
  nextBtn = document.getElementById('next-btn') as HTMLButtonElement;
  stepSlider = document.getElementById('step-slider') as HTMLInputElement;
  speedSlider = document.getElementById('speed-slider') as HTMLInputElement;
  speedLabel = document.getElementById('speed-label') as HTMLSpanElement;
  moveListEl = document.getElementById('move-list') as HTMLDivElement;
  statusEl = document.getElementById('status') as HTMLDivElement;
  moveCountEl = document.getElementById('move-count') as HTMLSpanElement;
  scrambleDisplay = document.getElementById('scramble-display') as HTMLDivElement;
  tab3x3 = document.getElementById('tab-3x3') as HTMLButtonElement;
  tab2x2 = document.getElementById('tab-2x2') as HTMLButtonElement;
  netContainer = document.getElementById('net-container') as HTMLDivElement;

  buildColorPalette();
  bindEvents();
}

function buildColorPalette() {
  const palette = document.getElementById('color-palette')!;
  palette.innerHTML = '';

  const faceNames = ['U', 'R', 'F', 'D', 'L', 'B'] as const;
  const colorMap = cubeMode === '3x3' ? FACE_COLORS : FACE_COLORS_2;

  for (const c of faceNames) {
    const btn = document.createElement('button');
    btn.className = 'color-btn' + (c === selectedColor ? ' active' : '');
    btn.style.backgroundColor = colorMap[c];
    btn.dataset.color = c;
    btn.title = c;
    btn.addEventListener('click', () => {
      selectedColor = c;
      palette.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
    palette.appendChild(btn);
  }
}

// ─── Mode switching ──────────────────────────────────
function switchMode(mode: CubeMode) {
  if (mode === cubeMode) return;

  // Pause any playing animation
  if (cubeMode === '3x3') {
    pause(animController3);
  } else {
    pause2(animController2);
  }

  cubeMode = mode;

  // Show/hide canvases
  canvas3.style.display = mode === '3x3' ? '' : 'none';
  canvas2.style.display = mode === '2x2' ? '' : 'none';

  // Update tabs
  tab3x3.classList.toggle('active', mode === '3x3');
  tab2x2.classList.toggle('active', mode === '2x2');

  // Rebuild color palette
  buildColorPalette();

  // Rebuild renderer if needed
  if (mode === '2x2' && !renderer2) {
    initRenderer2();
  }
  if (mode === '3x3' && !renderer3) {
    initRenderer3();
  }

  updateUI();
}

// ─── Init renderers ──────────────────────────────────
function initRenderer3() {
  renderer3 = new CubeRenderer(canvas3);
  renderer3.updateColors(history3.present);
  renderer3.setStickerClickHandler((index: number) => handleStickerClick3(index));
}

function initRenderer2() {
  renderer2 = new CubeRenderer2(canvas2);
  renderer2.updateColors(history2.present);
  renderer2.setStickerClickHandler((index: number) => handleStickerClick2(index));
}

// ─── Sticker click handlers ──────────────────────────
function handleStickerClick3(index: number) {
  if (!paintMode) return;
  const newColor = selectedColor as ColorName;
  history3 = applyColorChange(history3, index, newColor);
  renderer3!.updateColors(history3.present);
  updateUI();
}

function handleStickerClick2(index: number) {
  if (!paintMode) return;
  const newColor = selectedColor as FaceName2Type;
  const newPresent = applyColorChange2(history2.present, index, newColor);
  history2 = { ...history2, past: [...history2.past, history2.present], present: newPresent, future: [] };
  renderer2!.updateColors(history2.present);
  updateUI();
}

// ─── Bind events ─────────────────────────────────────
function bindEvents() {
  // Mode tabs
  tab3x3.addEventListener('click', () => switchMode('3x3'));
  tab2x2.addEventListener('click', () => switchMode('2x2'));

  // Buttons
  solveBtn.addEventListener('click', handleSolve);
  scrambleBtn.addEventListener('click', handleScramble);
  resetBtn.addEventListener('click', handleReset);
  undoBtn.addEventListener('click', handleUndo);
  redoBtn.addEventListener('click', handleRedo);
  paintBtn.addEventListener('click', togglePaintMode);
  playBtn.addEventListener('click', handlePlay);
  prevBtn.addEventListener('click', handlePrev);
  nextBtn.addEventListener('click', handleNext);

  // Sliders
  stepSlider.addEventListener('input', handleStepSliderChange);
  speedSlider.addEventListener('input', () => {
    const speed = parseFloat(speedSlider.value);
    speedLabel.textContent = speed.toFixed(1) + 'x';
    if (cubeMode === '3x3') {
      animController3.speed = speed;
    } else {
      animController2.speed = speed;
    }
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

    switch (e.key) {
      case 'ArrowLeft':
        e.preventDefault();
        handlePrev();
        break;
      case 'ArrowRight':
        e.preventDefault();
        handleNext();
        break;
      case ' ':
        e.preventDefault();
        handlePlay();
        break;
      case 'r':
      case 'R':
        handleReset();
        break;
    }
  });
}

// ─── Solve ───────────────────────────────────────────
function handleSolve() {
  if (cubeMode === '3x3') {
    handleSolve3();
  } else {
    handleSolve2();
  }
}

function handleSolve3() {
  if (!solverReady) {
    setStatus('求解器未就绪，请稍候...', 'warn');
    return;
  }

  const state = history3.present;
  const solverState = toSolverState(state);
  if (!solverState) {
    setStatus('状态无效: 无法转换', 'error');
    return;
  }
  const validation = validateCube(solverState);
  if (!validation.valid) {
    setStatus('状态无效: ' + validation.errors.join(', '), 'error');
    return;
  }

  const solvedState = createSolvedState();
  if (state.every((c, i) => c === solvedState[i])) {
    setStatus('已经是还原状态', 'success');
    return;
  }

  const moves = solveCube(solverState);
  if (!moves) {
    setStatus('无法求解', 'error');
    return;
  }

  animController3 = {
    ...animController3,
    moves,
    currentIndex: -1,
    playbackState: 'idle',
  };

  solveOriginalState3 = [...history3.present] as CubeState;
  setStatus(`找到解法: ${moves.length} 步，点击播放查看`, 'success');
  updateUI();
}

function handleSolve2() {
  const nullableState = history2.present;
  if (nullableState.some(c => c === null)) {
    setStatus('请先为所有贴纸上色', 'error');
    return;
  }
  const state = nullableState as CubeState2;
  const validation = validateCube2(state);
  if (!validation.valid) {
    setStatus('状态无效: ' + validation.errors.join(', '), 'error');
    return;
  }

  const solvedState = createSolvedState2();
  if (state.every((c, i) => c === solvedState[i])) {
    setStatus('已经是还原状态', 'success');
    return;
  }

  const moves = solveCube2(state);
  if (!moves) {
    setStatus('无法求解', 'error');
    return;
  }

  animController2 = {
    ...animController2,
    moves,
    currentIndex: -1,
    playbackState: 'idle',
  };

  solveOriginalState2 = [...state] as CubeState2;
  setStatus(`找到解法: ${moves.length} 步，点击播放查看`, 'success');
  updateUI();
}

// ─── Status helper ───────────────────────────────────
function setStatus(text: string, type: 'default' | 'success' | 'error' | 'warn' = 'default') {
  statusEl.textContent = text;
  statusEl.className = 'status' + (type !== 'default' ? ` status-${type}` : '');
}

// ─── Scramble ────────────────────────────────────────
function handleScramble() {
  if (cubeMode === '3x3') {
    handleScramble3();
  } else {
    handleScramble2();
  }
}

function handleScramble3() {
  const faces: FaceName[] = ['U', 'D', 'R', 'L', 'F', 'B'];
  const mods: string[] = ['', "'", '2'];
  const len = 20;
  const moves: Move[] = [];
  let lastFace: FaceName = 'U';

  for (let i = 0; i < len; i++) {
    let face: FaceName;
    do {
      face = faces[Math.floor(Math.random() * 6)];
    } while (face === lastFace);
    lastFace = face;
    const mod = mods[Math.floor(Math.random() * 3)];
    moves.push((face + mod) as Move);
  }

  let state = createSolvedState();
  for (const move of moves) {
    state = applyMoveToState(state, move);
  }

  history3 = createHistory(state);
  renderer3!.updateColors(state);
  animController3 = createAnimationController();
  setStatus('已打乱');
  showScramble(moves.join(' '));
  updateUI();
}

function handleScramble2() {
  const faces: FaceName2Type[] = ['U', 'D', 'R', 'L', 'F', 'B'];
  const mods: string[] = ['', "'", '2'];
  const len = 10;
  const moves: Move2[] = [];
  let lastFace: FaceName2Type = 'U';

  for (let i = 0; i < len; i++) {
    let face: FaceName2Type;
    do {
      face = faces[Math.floor(Math.random() * 6)];
    } while (face === lastFace);
    lastFace = face;
    const mod = mods[Math.floor(Math.random() * 3)];
    moves.push((face + mod) as Move2);
  }

  let state = createSolvedState2();
  for (const move of moves) {
    state = applyMoveToState2Fn(state, move);
  }

  history2 = createHistory2(state);
  renderer2!.updateColors(state);
  animController2 = createAnimationController2();
  setStatus('已打乱');
  showScramble(moves.join(' '));
  updateUI();
}

// ─── Reset ───────────────────────────────────────────
function handleReset() {
  if (cubeMode === '3x3') {
    history3 = createHistory(createSolvedState());
    renderer3!.updateColors(history3.present);
    animController3 = createAnimationController();
  } else {
    history2 = createHistory2(createSolvedState2());
    renderer2!.updateColors(history2.present);
    animController2 = createAnimationController2();
  }
  setStatus('已重置');
  hideScramble();
  updateUI();
}

// ─── Undo / Redo ─────────────────────────────────────
function handleUndo() {
  if (cubeMode === '3x3') {
    const result = undo(history3);
    if (result) {
      history3 = result;
      renderer3!.updateColors(history3.present);
    }
  } else {
    const result = undo2(history2);
    if (result) {
      history2 = result;
      renderer2!.updateColors(history2.present);
    }
  }
  updateUI();
}

function handleRedo() {
  if (cubeMode === '3x3') {
    const result = redo(history3);
    if (result) {
      history3 = result;
      renderer3!.updateColors(history3.present);
    }
  } else {
    const result = redo2(history2);
    if (result) {
      history2 = result;
      renderer2!.updateColors(history2.present);
    }
  }
  updateUI();
}

// ─── Paint Mode ──────────────────────────────────────
function togglePaintMode() {
  paintMode = !paintMode;
  paintBtn.textContent = paintMode ? '退出上色' : '上色模式';
  paintBtn.classList.toggle('btn-active', paintMode);
  (document.getElementById('color-palette')!).style.display = paintMode ? '' : 'none';
  updateUI();
}

// ─── Scramble Display ────────────────────────────────
let currentScramble = '';
function showScramble(scramble: string) {
  currentScramble = scramble;
  const section = document.getElementById('scramble-section')!;
  section.style.display = '';
  scrambleDisplay.textContent = scramble;
}
function hideScramble() {
  currentScramble = '';
  const section = document.getElementById('scramble-section')!;
  section.style.display = 'none';
}

// ─── Animation controls ──────────────────────────────
function handlePlay() {
  if (cubeMode === '3x3') {
    handlePlay3();
  } else {
    handlePlay2();
  }
}

function handlePlay3() {
  if (animController3.moves.length === 0) return;

  if (animController3.playbackState === 'playing') {
    pause(animController3);
  } else {
    const state = toSolverState(history3.present) ?? createSolvedState();
    play(animController3, renderer3!, state, (newState: CubeState, _moveIndex: number) => {
      history3 = pushState(history3, newState);
      renderer3!.updateColors(newState);
      updateUI();
    });
  }
  updateUI();
}

function handlePlay2() {
  if (animController2.moves.length === 0) return;

  if (animController2.playbackState === 'playing') {
    pause2(animController2);
  } else {
    const state = (history2.present.some(c => c === null) ? createSolvedState2() : history2.present) as CubeState2;
    play2(animController2, renderer2!, state, (newState: CubeState2, _moveIndex: number) => {
      history2 = pushState2(history2, newState);
      renderer2!.updateColors(newState);
      updateUI();
    });
  }
  updateUI();
}

function handlePrev() {
  if (cubeMode === '3x3') {
    const state = toSolverState(history3.present) ?? createSolvedState();
    stepBackward(animController3, renderer3!, state, (newState: CubeState) => {
      history3 = pushState(history3, newState);
      renderer3!.updateColors(newState);
      updateUI();
    });
  } else {
    const state = (history2.present.some(c => c === null) ? createSolvedState2() : history2.present) as CubeState2;
    stepBackward2(animController2, renderer2!, state, (newState: CubeState2) => {
      history2 = pushState2(history2, newState);
      renderer2!.updateColors(newState);
      updateUI();
    });
  }
}

function handleNext() {
  if (cubeMode === '3x3') {
    const state = toSolverState(history3.present) ?? createSolvedState();
    stepForward(animController3, renderer3!, state, (newState: CubeState, _moveIndex: number) => {
      history3 = pushState(history3, newState);
      renderer3!.updateColors(newState);
      updateUI();
    });
  } else {
    const state = (history2.present.some(c => c === null) ? createSolvedState2() : history2.present) as CubeState2;
    stepForward2(animController2, renderer2!, state, (newState: CubeState2) => {
      history2 = pushState2(history2, newState);
      renderer2!.updateColors(newState);
      updateUI();
    });
  }
}

function handleStepSliderChange() {
  const targetStep = parseInt(stepSlider.value);
  if (cubeMode === '3x3') {
    jumpToStep(animController3, targetStep, solveOriginalState3, renderer3!, (newState: CubeState) => {
      history3 = pushState(history3, newState);
      renderer3!.updateColors(newState);
      updateUI();
    });
  } else {
    jumpToStep2(animController2, targetStep, solveOriginalState2, renderer2!, (newState: CubeState2) => {
      history2 = pushState2(history2, newState);
      renderer2!.updateColors(newState);
      updateUI();
    });
  }
  updateUI();
}

// ─── Update UI ───────────────────────────────────────
function updateUI() {
  const history = currentHistory();
  const is3x3 = cubeMode === '3x3';
  const animCtrl = is3x3 ? animController3 : animController2;

  // Undo/Redo
  undoBtn.disabled = history.past.length === 0;
  redoBtn.disabled = history.future.length === 0;

  // Solve button
  solveBtn.disabled = animCtrl.playbackState === 'playing';

  // Animation controls
  const hasMoves = animCtrl.moves.length > 0;

  // Move count badge
  if (hasMoves) {
    moveCountEl.style.display = '';
    moveCountEl.textContent = `${animCtrl.moves.length} 步`;
  } else {
    moveCountEl.style.display = 'none';
  }

  playBtn.disabled = !hasMoves;
  prevBtn.disabled = !hasMoves || animCtrl.currentIndex < 0;
  nextBtn.disabled = !hasMoves || animCtrl.currentIndex >= animCtrl.moves.length - 1;

  // Play button icon
  if (animCtrl.playbackState === 'playing') {
    playBtn.innerHTML = icons.pause;
  } else {
    playBtn.innerHTML = icons.play;
  }

  // Step slider
  const sliderContainer = document.getElementById('step-slider-container')!;
  if (hasMoves) {
    sliderContainer.style.display = '';
    stepSlider.min = '-1';
    stepSlider.max = String(animCtrl.moves.length - 1);
    stepSlider.value = String(animCtrl.currentIndex);
  } else {
    sliderContainer.style.display = 'none';
  }

  // Move list
  if (hasMoves) {
    const movesHtml = animCtrl.moves.map((m, i) => {
      const cls = i <= animCtrl.currentIndex ? 'move-done' : (i === animCtrl.currentIndex + 1 ? 'move-next' : '');
      return `<span class="move-tag ${cls}">${m}</span>`;
    }).join(' ');
    moveListEl.innerHTML = movesHtml;
  } else {
    moveListEl.innerHTML = '<span style="color:var(--text-muted);font-size:0.78rem;">尚无解法</span>';
  }

  // Status
  if (animCtrl.playbackState === 'playing') {
    setStatus(`播放中... (${animCtrl.currentIndex + 1}/${animCtrl.moves.length})`);
  } else if (animCtrl.playbackState === 'paused') {
    setStatus(`已暂停 (${animCtrl.currentIndex + 1}/${animCtrl.moves.length})`);
  }

  // Update net display
  renderNet();
}

// ─── App init ────────────────────────────────────────
export function initApp() {
  buildUI();
  initRenderer3();
  updateUI();

  // Initialize 3x3 solver
  initKociembaSolver().then(() => {
    solverReady = true;
    console.log('[App] 3x3 Solver ready');
    setStatus('就绪', 'success');
  });

  setStatus('3x3 求解器初始化中...', 'warn');
}

// Auto-start
initApp();
