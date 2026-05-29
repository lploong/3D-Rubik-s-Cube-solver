// Animation controller for 2x2 solution playback
import type { Move2, CubeState2 } from './constants2';
import { inverseMove2 } from './constants2';
import { CubeRenderer2 } from './renderer2';
import { applyMoveToState2 } from './solver2';

export type PlaybackState2 = 'idle' | 'playing' | 'paused' | 'stepping';

export interface AnimationController2 {
  moves: Move2[];
  currentIndex: number;
  playbackState: PlaybackState2;
  speed: number; // 0.25 to 3.0
  onStateChange: ((state: PlaybackState2, index: number) => void) | null;
}

export function createAnimationController2(): AnimationController2 {
  return {
    moves: [],
    currentIndex: -1,
    playbackState: 'idle',
    speed: 1.0,
    onStateChange: null,
  };
}

/** Set moves for animation */
export function setMoves2(controller: AnimationController2, moves: Move2[]): void {
  controller.moves = moves;
  controller.currentIndex = -1;
  controller.playbackState = 'idle';
  notifyChange2(controller);
}

/** Play the solution animation from current position */
export function play2(
  controller: AnimationController2,
  renderer: CubeRenderer2,
  currentState: CubeState2,
  onMoveApplied: (newState: CubeState2, moveIndex: number) => void
): void {
  if (controller.moves.length === 0) return;
  if (controller.currentIndex >= controller.moves.length - 1) return;

  controller.playbackState = 'playing';
  notifyChange2(controller);

  executeNextMove2(controller, renderer, currentState, onMoveApplied);
}

function executeNextMove2(
  controller: AnimationController2,
  renderer: CubeRenderer2,
  currentState: CubeState2,
  onMoveApplied: (newState: CubeState2, moveIndex: number) => void
): void {
  if (controller.playbackState !== 'playing' && controller.playbackState !== 'stepping') return;
  if (controller.currentIndex >= controller.moves.length - 1) {
    controller.playbackState = 'idle';
    notifyChange2(controller);
    return;
  }

  const nextIndex = controller.currentIndex + 1;
  const move = controller.moves[nextIndex];
  const duration = 400 / controller.speed;

  renderer.animateMove(move, duration, () => {
    const newState = applyMoveToState2(currentState, move);
    controller.currentIndex = nextIndex;
    onMoveApplied(newState, nextIndex);

    if (controller.playbackState === 'playing') {
      setTimeout(() => {
        executeNextMove2(controller, renderer, newState, onMoveApplied);
      }, 80 / controller.speed);
    } else {
      controller.playbackState = 'paused';
      notifyChange2(controller);
    }
  });
}

/** Pause the animation */
export function pause2(controller: AnimationController2): void {
  if (controller.playbackState === 'playing') {
    controller.playbackState = 'paused';
    notifyChange2(controller);
  }
}

/** Resume the animation */
export function resume2(
  controller: AnimationController2,
  renderer: CubeRenderer2,
  currentState: CubeState2,
  onMoveApplied: (newState: CubeState2, moveIndex: number) => void
): void {
  if (controller.playbackState === 'paused' || controller.playbackState === 'stepping') {
    play2(controller, renderer, currentState, onMoveApplied);
  }
}

/** Step forward one move with animation */
export function stepForward2(
  controller: AnimationController2,
  renderer: CubeRenderer2,
  currentState: CubeState2,
  onMoveApplied: (newState: CubeState2, moveIndex: number) => void
): void {
  if (controller.currentIndex >= controller.moves.length - 1) return;
  if (renderer.getIsAnimating()) return;

  controller.playbackState = 'stepping';
  executeNextMove2(controller, renderer, currentState, onMoveApplied);
}

/** Step backward one move with animation (plays inverse move) */
export function stepBackward2(
  controller: AnimationController2,
  renderer: CubeRenderer2,
  currentState: CubeState2,
  onMoveApplied: (newState: CubeState2, moveIndex: number) => void
): void {
  if (controller.currentIndex < 0) return;
  if (renderer.getIsAnimating()) return;

  const currentMove = controller.moves[controller.currentIndex];
  const invMove = inverseMove2(currentMove);
  const prevIndex = controller.currentIndex - 1;
  const duration = 400 / controller.speed;

  controller.playbackState = 'stepping';

  renderer.animateMove(invMove, duration, () => {
    const prevState = applyMoveToState2(currentState, invMove);
    controller.currentIndex = prevIndex;
    onMoveApplied(prevState, prevIndex);

    controller.playbackState = 'paused';
    notifyChange2(controller);
  });
}

/** Jump to a specific step index by replaying from the beginning */
export function jumpToStep2(
  controller: AnimationController2,
  targetIndex: number,
  originalState: CubeState2,
  renderer: CubeRenderer2,
  onMoveApplied: (newState: CubeState2, moveIndex: number) => void
): void {
  if (targetIndex < -1 || targetIndex >= controller.moves.length) return;

  let currentState = [...originalState] as CubeState2;
  for (let i = 0; i <= targetIndex; i++) {
    currentState = applyMoveToState2(currentState, controller.moves[i]);
  }

  controller.currentIndex = targetIndex;
  controller.playbackState = targetIndex < 0 ? 'idle' : 'paused';

  renderer.updateColors(currentState);
  onMoveApplied(currentState, targetIndex);
  notifyChange2(controller);
}

/** Reset animation to beginning */
export function resetAnimation2(controller: AnimationController2): void {
  controller.currentIndex = -1;
  controller.playbackState = 'idle';
  notifyChange2(controller);
}

/** Set playback speed */
export function setSpeed2(controller: AnimationController2, speed: number): void {
  controller.speed = Math.max(0.25, Math.min(3.0, speed));
}

function notifyChange2(controller: AnimationController2): void {
  if (controller.onStateChange) {
    controller.onStateChange(controller.playbackState, controller.currentIndex);
  }
}
