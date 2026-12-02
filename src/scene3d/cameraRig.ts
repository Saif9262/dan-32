import * as THREE from 'three';
import type { SensitivityLevel } from '../types/game.ts';

export class FirstPersonCameraRig {
  public camera: THREE.PerspectiveCamera;
  private basePos = new THREE.Vector3(0, 1.66, 1.46);
  private defaultYaw = 0;
  private defaultPitch = -0.46;

  private targetYaw = 0;
  private targetPitch = -0.46;
  private currentYaw = 0;
  private currentPitch = -0.46;

  private readonly defaultFov = 56;
  private readonly minFov = 32;
  private readonly maxFov = 82;
  private targetFov = 56;
  private currentFov = 56;

  private gyroOffsetYaw = 0;
  private gyroOffsetPitch = 0;
  private gyroBaseAlpha: number | null = null;
  private gyroBaseBeta: number | null = null;

  public touchEnabled = true;
  public gyroEnabled = false;
  public sensitivity: SensitivityLevel = 'medium';

  private dragging = false;
  private dragMoved = false;
  private downX = 0;
  private downY = 0;
  private lastX = 0;
  private lastY = 0;

  private _euler = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(this.defaultFov, aspect, 0.05, 40);
    this.camera.position.copy(this.basePos);
    this.applyRotationImmediate();
  }

  private getSensitivityScalar(): number {
    switch (this.sensitivity) {
      case 'low':
        return 0.0024;
      case 'medium':
        return 0.0042;
      case 'high':
        return 0.0068;
    }
  }

  public resetView(): void {
    this.targetYaw = this.defaultYaw;
    this.targetPitch = this.defaultPitch;
    this.targetFov = this.defaultFov;
    this.gyroBaseAlpha = null;
    this.gyroBaseBeta = null;
    this.gyroOffsetYaw = 0;
    this.gyroOffsetPitch = 0;
  }

  public onWheel(deltaY: number): void {
    // Scroll up (negative deltaY) zooms in (smaller FOV); scroll down zooms out
    const clampedDelta = THREE.MathUtils.clamp(deltaY, -160, 160);
    const zoomStep = clampedDelta * 0.045;
    this.targetFov = THREE.MathUtils.clamp(this.targetFov + zoomStep, this.minFov, this.maxFov);
  }

  public onPinchZoom(deltaDistancePx: number): void {
    // Spreading fingers apart (>0) zooms in (smaller FOV); pinching together (<0) zooms out
    const clampedDelta = THREE.MathUtils.clamp(deltaDistancePx, -120, 120);
    this.targetFov = THREE.MathUtils.clamp(
      this.targetFov - clampedDelta * 0.14,
      this.minFov,
      this.maxFov,
    );
  }

  public zoomBy(deltaFov: number): void {
    this.targetFov = THREE.MathUtils.clamp(this.targetFov + deltaFov, this.minFov, this.maxFov);
  }

  public cancelDrag(): void {
    this.dragging = false;
    this.dragMoved = false;
  }

  public onPointerDown(clientX: number, clientY: number): void {
    this.dragging = true;
    this.dragMoved = false;
    this.downX = clientX;
    this.downY = clientY;
    this.lastX = clientX;
    this.lastY = clientY;
  }

  public onPointerMove(clientX: number, clientY: number): boolean {
    if (!this.dragging || !this.touchEnabled) return false;
    if (!this.dragMoved) {
      if (Math.hypot(clientX - this.downX, clientY - this.downY) <= 9) {
        return false;
      }
      this.dragMoved = true;
      this.lastX = clientX;
      this.lastY = clientY;
      return true;
    }
    const dx = clientX - this.lastX;
    const dy = clientY - this.lastY;
    this.lastX = clientX;
    this.lastY = clientY;

    const sens = this.getSensitivityScalar();
    this.targetYaw = THREE.MathUtils.clamp(this.targetYaw + dx * sens, -1.32, 1.32);
    this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + dy * sens, -1.25, 0.45);
    return true;
  }

  public onPointerUp(): boolean {
    const wasDrag = this.dragMoved;
    this.dragging = false;
    this.dragMoved = false;
    return wasDrag;
  }

  public handleDeviceOrientation(e: DeviceOrientationEvent): void {
    if (!this.gyroEnabled || e.alpha === null || e.beta === null) return;
    if (this.gyroBaseAlpha === null || this.gyroBaseBeta === null) {
      this.gyroBaseAlpha = e.alpha;
      this.gyroBaseBeta = e.beta;
    }

    let dAlpha = e.alpha - this.gyroBaseAlpha;
    if (dAlpha > 180) dAlpha -= 360;
    if (dAlpha < -180) dAlpha += 360;

    const dBeta = e.beta - this.gyroBaseBeta;
    const mult = this.sensitivity === 'low' ? 0.4 : this.sensitivity === 'high' ? 1.0 : 0.7;

    this.gyroOffsetYaw = THREE.MathUtils.clamp(THREE.MathUtils.degToRad(dAlpha) * mult, -0.5, 0.5);
    this.gyroOffsetPitch = THREE.MathUtils.clamp(THREE.MathUtils.degToRad(dBeta) * mult, -0.35, 0.35);
  }

  public update(delta: number): void {
    const desiredYaw = THREE.MathUtils.clamp(this.targetYaw + this.gyroOffsetYaw, -1.36, 1.36);
    const desiredPitch = THREE.MathUtils.clamp(this.targetPitch + this.gyroOffsetPitch, -1.40, 0.64);

    this.currentYaw = THREE.MathUtils.damp(this.currentYaw, desiredYaw, 10, delta);
    this.currentPitch = THREE.MathUtils.damp(this.currentPitch, desiredPitch, 10, delta);
    this.currentFov = THREE.MathUtils.damp(this.currentFov, this.targetFov, 12, delta);

    if (Math.abs(this.camera.fov - this.currentFov) > 0.01) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    this.applyRotationImmediate();
  }

  private applyRotationImmediate(): void {
    this._euler.set(this.currentPitch, this.currentYaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(this._euler);
  }

  public resize(width: number, height: number): void {
    if (height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
}
