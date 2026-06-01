import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { type FaceName2, FACE_COLORS_2, type Move2 } from './constants2';

/** Internal black body color for cubies */
const INTERNAL_COLOR = 0x111111;
/** Gap between cubies (same as 3x3) */
const GAP = 1.02;
/** Cubie body size (slightly smaller than 3x3 proportionally) */
const CUBIE_SIZE = 0.92;
/** Sticker size (slightly smaller than face) */
const STICKER_SIZE = 0.80;

export type StickerClickCallback = (faceIndex: number, globalIndex: number) => void;
export type AnimationCompleteCallback = () => void;

interface StickerMesh extends THREE.Mesh {
  userData: {
    faceIndex: number;
    stickerIndex: number;
    globalIndex: number;
  };
}

interface Move2Animation {
  axis: THREE.Vector3;
  angle: number;
  currentAngle: number;
  cubies: THREE.Object3D[];
  originalParents: THREE.Object3D[];
  pivot: THREE.Group;
  onComplete: AnimationCompleteCallback;
}

export class CubeRenderer2 {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private cubeGroup: THREE.Group;
  private stickers: StickerMesh[] = [];
  private isAnimating = false;
  private moveAnimation: Move2Animation | null = null;
  private highlightFace = -1;
  private onStickerClick: StickerClickCallback | null = null;
  private raycaster = new THREE.Raycaster();
  private mouse = new THREE.Vector2();
  private animationId = 0;
  private container: HTMLElement;
  private boundOnClick: (event: MouseEvent) => void;
  private boundOnResize: () => void;

  constructor(container: HTMLElement) {
    this.container = container;
    this.boundOnClick = this.onClick.bind(this);
    this.boundOnResize = this.onResize.bind(this);

    // Scene
    this.scene = new THREE.Scene();

    // Camera
    const width = container.clientWidth;
    const height = container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    this.camera.position.set(3.5, 2.8, 3.5);
    this.camera.lookAt(0, 0, 0);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);
    container.appendChild(this.renderer.domElement);

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 3;
    this.controls.maxDistance = 12;

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambient);
    const directional = new THREE.DirectionalLight(0xffffff, 0.8);
    directional.position.set(5, 10, 7);
    this.scene.add(directional);
    const backLight = new THREE.DirectionalLight(0xffffff, 0.3);
    backLight.position.set(-5, -3, -5);
    this.scene.add(backLight);

    // Cube group
    this.cubeGroup = new THREE.Group();
    this.scene.add(this.cubeGroup);

    // Build 2x2 cube (8 corner cubies)
    this.buildCube();

    // Events
    this.renderer.domElement.addEventListener('click', this.boundOnClick);
    window.addEventListener('resize', this.boundOnResize);

    // Start render loop
    this.animate();
  }

  private buildCube(): void {
    for (const cx of [-1, 1]) {
      for (const cy of [-1, 1]) {
        for (const cz of [-1, 1]) {
          this.createCubie(cx, cy, cz);
        }
      }
    }
  }

  private createCubie(cx: number, cy: number, cz: number): void {
    const cubie = new THREE.Group();
    cubie.position.set(cx * GAP, cy * GAP, cz * GAP);
    cubie.userData = { x: cx, y: cy, z: cz };

    // Black body
    const bodyGeom = new THREE.BoxGeometry(CUBIE_SIZE, CUBIE_SIZE, CUBIE_SIZE);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: INTERNAL_COLOR,
      roughness: 0.8,
      metalness: 0.1,
    });
    const body = new THREE.Mesh(bodyGeom, bodyMat);
    cubie.add(body);

    // Add stickers on exposed faces (corners have 3 exposed faces)
    const offset = CUBIE_SIZE / 2 + 0.005;

    // Top face (U) - only if cy === 1
    if (cy === 1) {
      this.addSticker(cubie, cx, cy, cz,
        new THREE.Vector3(0, offset, 0),
        new THREE.Euler(-Math.PI / 2, 0, 0),
        0, STICKER_SIZE
      );
    }

    // Bottom face (D) - only if cy === -1
    if (cy === -1) {
      this.addSticker(cubie, cx, cy, cz,
        new THREE.Vector3(0, -offset, 0),
        new THREE.Euler(Math.PI / 2, 0, 0),
        3, STICKER_SIZE
      );
    }

    // Right face (R) - only if cx === 1
    if (cx === 1) {
      this.addSticker(cubie, cx, cy, cz,
        new THREE.Vector3(offset, 0, 0),
        new THREE.Euler(0, Math.PI / 2, 0),
        1, STICKER_SIZE
      );
    }

    // Left face (L) - only if cx === -1
    if (cx === -1) {
      this.addSticker(cubie, cx, cy, cz,
        new THREE.Vector3(-offset, 0, 0),
        new THREE.Euler(0, -Math.PI / 2, 0),
        4, STICKER_SIZE
      );
    }

    // Front face (F) - only if cz === 1
    if (cz === 1) {
      this.addSticker(cubie, cx, cy, cz,
        new THREE.Vector3(0, 0, offset),
        new THREE.Euler(0, 0, 0),
        2, STICKER_SIZE
      );
    }

    // Back face (B) - only if cz === -1
    if (cz === -1) {
      this.addSticker(cubie, cx, cy, cz,
        new THREE.Vector3(0, 0, -offset),
        new THREE.Euler(0, Math.PI, 0),
        5, STICKER_SIZE
      );
    }

    this.cubeGroup.add(cubie);
  }

  private addSticker(
    cubie: THREE.Group,
    cx: number, cy: number, cz: number,
    position: THREE.Vector3,
    rotation: THREE.Euler,
    faceIndex: number,
    size: number
  ): void {
    const stickerGeom = new THREE.PlaneGeometry(size, size);
    const stickerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(INTERNAL_COLOR),
      roughness: 0.3,
      metalness: 0.05,
      side: THREE.FrontSide,
    });

    const sticker = new THREE.Mesh(stickerGeom, stickerMat) as unknown as StickerMesh;
    sticker.position.copy(position);
    sticker.rotation.copy(rotation);
    sticker.userData = {
      faceIndex,
      stickerIndex: this.getStickerIndex(cx, cy, cz, faceIndex),
      globalIndex: faceIndex * 4 + this.getStickerIndex(cx, cy, cz, faceIndex),
    };

    cubie.add(sticker);
    this.stickers.push(sticker);
  }

  /** Get sticker index (0-3) within a face based on cubie position */
  private getStickerIndex(cx: number, cy: number, cz: number, faceIndex: number): number {
    // 2x2: row and col are 0 or 1 (from -1 and +1 coordinates)
    let row: number, col: number;
    switch (faceIndex) {
      case 0: // U - front(z=1)=row1, back(z=-1)=row0; left(x=-1)=col0, right(x=1)=col1
        row = (cz + 1) / 2; col = (cx + 1) / 2; break;
      case 1: // R - top(y=1)=row0, bottom(y=-1)=row1; front(z=1)=col0, back(z=-1)=col1
        row = (1 - cy) / 2; col = (1 - cz) / 2; break;
      case 2: // F - top(y=1)=row0, bottom(y=-1)=row1; left(x=-1)=col0, right(x=1)=col1
        row = (1 - cy) / 2; col = (cx + 1) / 2; break;
      case 3: // D - front(z=1)=row0, back(z=-1)=row1; left(x=-1)=col0, right(x=1)=col1
        row = (1 - cz) / 2; col = (cx + 1) / 2; break;
      case 4: // L - top(y=1)=row0, bottom(y=-1)=row1; front(z=1)=col1, back(z=-1)=col0
        row = (1 - cy) / 2; col = (cz + 1) / 2; break;
      case 5: // B - top(y=1)=row0, bottom(y=-1)=row1; left(x=1)=col0, right(x=-1)=col1
        row = (1 - cy) / 2; col = (1 - cx) / 2; break;
      default:
        row = 0; col = 0;
    }
    return row * 2 + col;
  }

  /** Update sticker colors from cube state (null = uncolored, shows as dark gray) */
  updateColors(state: (FaceName2 | null)[]): void {
    for (const sticker of this.stickers) {
      const { globalIndex } = sticker.userData;
      const colorName = state[globalIndex];
      if (colorName !== null && colorName in FACE_COLORS_2) {
        (sticker.material as THREE.MeshStandardMaterial).color.set(FACE_COLORS_2[colorName]);
      } else {
        (sticker.material as THREE.MeshStandardMaterial).color.set(0x2a2a2a);
      }
    }
  }

  /** Highlight a specific face during animation */
  highlightMovingFace(faceIndex: number): void {
    this.highlightFace = faceIndex;
    for (const sticker of this.stickers) {
      if (sticker.userData.faceIndex === faceIndex) {
        const mat = sticker.material as THREE.MeshStandardMaterial;
        mat.emissive = new THREE.Color(0x333333);
      }
    }
  }

  clearHighlight(): void {
    this.highlightFace = -1;
    for (const sticker of this.stickers) {
      const mat = sticker.material as THREE.MeshStandardMaterial;
      mat.emissive = new THREE.Color(0x000000);
    }
  }

  /** Set sticker click handler */
  setStickerClickHandler(handler: StickerClickCallback): void {
    this.onStickerClick = handler;
  }

  private onClick(event: MouseEvent): void {
    if (this.isAnimating || !this.onStickerClick) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);

    const meshes = this.stickers.map(s => s as THREE.Mesh);
    const intersects = this.raycaster.intersectObjects(meshes, false);

    if (intersects.length > 0) {
      const hit = intersects[0].object as unknown as StickerMesh;
      this.onStickerClick(hit.userData.faceIndex, hit.userData.globalIndex);
    }
  }

  /** Get move axis and angle for animation */
  private getMove2AxisAndAngle(move: Move2): { axis: THREE.Vector3; angle: number } {
    const PI2 = Math.PI / 2;
    switch (move) {
      case 'U': return { axis: new THREE.Vector3(0, 1, 0), angle: -PI2 };
      case "U'": return { axis: new THREE.Vector3(0, 1, 0), angle: PI2 };
      case 'U2': return { axis: new THREE.Vector3(0, 1, 0), angle: Math.PI };
      case 'D': return { axis: new THREE.Vector3(0, -1, 0), angle: -PI2 };
      case "D'": return { axis: new THREE.Vector3(0, -1, 0), angle: PI2 };
      case 'D2': return { axis: new THREE.Vector3(0, -1, 0), angle: Math.PI };
      case 'R': return { axis: new THREE.Vector3(1, 0, 0), angle: -PI2 };
      case "R'": return { axis: new THREE.Vector3(1, 0, 0), angle: PI2 };
      case 'R2': return { axis: new THREE.Vector3(1, 0, 0), angle: Math.PI };
      case 'L': return { axis: new THREE.Vector3(-1, 0, 0), angle: -PI2 };
      case "L'": return { axis: new THREE.Vector3(-1, 0, 0), angle: PI2 };
      case 'L2': return { axis: new THREE.Vector3(-1, 0, 0), angle: Math.PI };
      case 'F': return { axis: new THREE.Vector3(0, 0, 1), angle: -PI2 };
      case "F'": return { axis: new THREE.Vector3(0, 0, 1), angle: PI2 };
      case 'F2': return { axis: new THREE.Vector3(0, 0, 1), angle: Math.PI };
      case 'B': return { axis: new THREE.Vector3(0, 0, -1), angle: -PI2 };
      case "B'": return { axis: new THREE.Vector3(0, 0, -1), angle: PI2 };
      case 'B2': return { axis: new THREE.Vector3(0, 0, -1), angle: Math.PI };
    }
    return { axis: new THREE.Vector3(0, 1, 0), angle: 0 };
  }

  /** Get face index from move name */
  private getMove2FaceIndex(move: Move2): number {
    const base = move.charAt(0);
    switch (base) {
      case 'U': return 0;
      case 'R': return 1;
      case 'F': return 2;
      case 'D': return 3;
      case 'L': return 4;
      case 'B': return 5;
      default: return 0;
    }
  }

  /** Get which cubies belong to a face */
  private getCubiesForFace(faceIndex: number): THREE.Object3D[] {
    return this.cubeGroup.children.filter(cubie => {
      const { x, y, z } = cubie.userData;
      switch (faceIndex) {
        case 0: return y === 1;   // U
        case 1: return x === 1;   // R
        case 2: return z === 1;   // F
        case 3: return y === -1;  // D
        case 4: return x === -1;  // L
        case 5: return z === -1;  // B
        default: return false;
      }
    });
  }

  /** Animate a single move */
  animateMove(move: Move2, duration: number, onComplete: AnimationCompleteCallback): void {
    if (this.isAnimating) return;

    const { axis, angle } = this.getMove2AxisAndAngle(move);
    const faceIndex = this.getMove2FaceIndex(move);
    const cubies = this.getCubiesForFace(faceIndex);

    // Highlight moving face
    this.highlightMovingFace(faceIndex);

    // Create pivot at origin
    const pivot = new THREE.Group();
    this.scene.add(pivot);

    // Remember original parents
    const originalParents = cubies.map(c => c.parent!);

    // Move2 cubies to pivot
    for (const cubie of cubies) {
      const worldPos = new THREE.Vector3();
      cubie.getWorldPosition(worldPos);
      const worldQuat = new THREE.Quaternion();
      cubie.getWorldQuaternion(worldQuat);

      this.cubeGroup.remove(cubie);
      pivot.add(cubie);

      cubie.position.copy(worldPos);
      cubie.quaternion.copy(worldQuat);
    }

    this.isAnimating = true;
    this.moveAnimation = {
      axis,
      angle,
      currentAngle: 0,
      cubies,
      originalParents,
      pivot,
      onComplete,
    };

    // Animate in render loop
    const startTime = performance.now();
    const animateStep = (time: number) => {
      if (!this.moveAnimation) return;

      const elapsed = time - startTime;
      const t = Math.min(elapsed / duration, 1);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      const targetAngle = this.moveAnimation.angle * eased;
      const deltaAngle = targetAngle - this.moveAnimation.currentAngle;

      pivot.rotateOnAxis(this.moveAnimation.axis, deltaAngle);
      this.moveAnimation.currentAngle = targetAngle;

      if (t >= 1) {
        this.finishMove2Animation();
        return;
      }

      requestAnimationFrame(animateStep);
    };

    requestAnimationFrame(animateStep);
  }

  private finishMove2Animation(): void {
    if (!this.moveAnimation) return;

    const { cubies, pivot, onComplete } = this.moveAnimation;

    for (let i = 0; i < cubies.length; i++) {
      const cubie = cubies[i];

      const worldPos = new THREE.Vector3();
      cubie.getWorldPosition(worldPos);
      const worldQuat = new THREE.Quaternion();
      cubie.getWorldQuaternion(worldQuat);

      pivot.remove(cubie);
      this.cubeGroup.add(cubie);

      const groupWorldPos = new THREE.Vector3();
      this.cubeGroup.getWorldPosition(groupWorldPos);
      const groupWorldQuat = new THREE.Quaternion();
      this.cubeGroup.getWorldQuaternion(groupWorldQuat);
      const invGroupQuat = groupWorldQuat.invert();

      cubie.position.copy(worldPos.sub(groupWorldPos).applyQuaternion(invGroupQuat));
      cubie.quaternion.copy(invGroupQuat.multiply(worldQuat));

      // Round position to nearest grid point
      cubie.position.x = Math.round(cubie.position.x / GAP) * GAP;
      cubie.position.y = Math.round(cubie.position.y / GAP) * GAP;
      cubie.position.z = Math.round(cubie.position.z / GAP) * GAP;

      // Snap cubie's grid coordinates
      cubie.userData.x = Math.round(cubie.position.x / GAP);
      cubie.userData.y = Math.round(cubie.position.y / GAP);
      cubie.userData.z = Math.round(cubie.position.z / GAP);

      // Update sticker faceIndex and globalIndex after rotation
      this.updateStickerData(cubie);
    }

    // Remove pivot
    this.scene.remove(pivot);

    this.isAnimating = false;
    this.moveAnimation = null;
    this.clearHighlight();
    onComplete();
  }

  /** Update sticker faceIndex/globalIndex after a rotation animation */
  private updateStickerData(cubie: THREE.Object3D): void {
    const { x: cx, y: cy, z: cz } = cubie.userData;

    for (const child of cubie.children) {
      if (!(child as THREE.Mesh).isMesh) continue;
      const sticker = child as unknown as StickerMesh;
      if (sticker.userData.globalIndex === undefined) continue;

      const stickerNormal = new THREE.Vector3(0, 0, 1);
      stickerNormal.applyQuaternion(sticker.getWorldQuaternion(new THREE.Quaternion()));

      let faceIndex: number;
      if (stickerNormal.y > 0.9) faceIndex = 0;
      else if (stickerNormal.x > 0.9) faceIndex = 1;
      else if (stickerNormal.z > 0.9) faceIndex = 2;
      else if (stickerNormal.y < -0.9) faceIndex = 3;
      else if (stickerNormal.x < -0.9) faceIndex = 4;
      else if (stickerNormal.z < -0.9) faceIndex = 5;
      else continue;

      const stickerIndex = this.getStickerIndex(cx, cy, cz, faceIndex);
      sticker.userData.faceIndex = faceIndex;
      sticker.userData.stickerIndex = stickerIndex;
      sticker.userData.globalIndex = faceIndex * 4 + stickerIndex;
    }
  }

  private animate = (): void => {
    this.animationId = requestAnimationFrame(this.animate);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  private onResize(): void {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  /** Reset camera to default view */
  resetCamera(): void {
    this.camera.position.set(3.5, 2.8, 3.5);
    this.camera.lookAt(0, 0, 0);
    this.controls.reset();
  }

  /** Check if currently animating */
  getIsAnimating(): boolean {
    return this.isAnimating;
  }

  /** Dispose of resources */
  dispose(): void {
    cancelAnimationFrame(this.animationId);
    this.renderer.domElement.removeEventListener('click', this.boundOnClick);
    window.removeEventListener('resize', this.boundOnResize);
    this.renderer.dispose();
    this.controls.dispose();

    if (this.container.contains(this.renderer.domElement)) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
