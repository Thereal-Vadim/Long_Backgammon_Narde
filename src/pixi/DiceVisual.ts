import { Container, Graphics, FillGradient } from 'pixi.js';
import gsap from 'gsap';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

const PIP_LAYOUTS: Record<number, [number, number][]> = {
  1: [[0.5, 0.5]],
  2: [[0.25, 0.25], [0.75, 0.75]],
  3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]],
  4: [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]],
  5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]],
  6: [[0.25, 0.25], [0.75, 0.25], [0.25, 0.5], [0.75, 0.5], [0.25, 0.75], [0.75, 0.75]],
};

export class DiceVisual extends Container {
  private shadow: Graphics;
  private dieBody: Container;
  private dieFace: Graphics;
  private pips: Graphics;
  private size: number;
  private rolling = false;

  constructor(size = 56) {
    super();
    this.size = size;

    this.shadow = new Graphics();
    this.shadow.ellipse(0, size * 0.5, size * 0.55, size * 0.16).fill({ color: 0x000000, alpha: 0.45 });
    this.addChild(this.shadow);

    this.dieBody = new Container();
    this.addChild(this.dieBody);

    this.dieFace = new Graphics();
    this.drawFace();
    this.dieBody.addChild(this.dieFace);

    this.pips = new Graphics();
    this.dieBody.addChild(this.pips);
  }

  private drawFace() {
    const s = this.size;
    const half = s / 2;
    const r = s * 0.18;

    const grad = new FillGradient(-half, -half, half, half);
    grad.addColorStop(0, 0xfffaee);
    grad.addColorStop(0.45, 0xfaf2dd);
    grad.addColorStop(1, 0xe1d5b6);

    // Soft shadow under die (subtle)
    this.dieFace
      .roundRect(-half + 2, -half + 4, s - 4, s - 4, r)
      .fill({ color: 0x4a3a1d, alpha: 0.28 });
    
    // Die body
    this.dieFace
      .roundRect(-half, -half, s, s, r)
      .fill(grad);

    // Inner highlight (top-left glossy stripe)
    this.dieFace
      .roundRect(-half + 4, -half + 4, s - 8, s * 0.35, r * 0.6)
      .fill({ color: 0xffffff, alpha: 0.18 });

    // Bottom shadow (gives 3D depth)
    this.dieFace
      .roundRect(-half + 4, half - s * 0.2, s - 8, s * 0.18, r * 0.5)
      .fill({ color: 0x886a3a, alpha: 0.15 });

    // Edge stroke
    this.dieFace
      .roundRect(-half, -half, s, s, r)
      .stroke({ color: 0xc9b78a, width: 1.5, alpha: 0.8 });
  }

  setValue(value: number) {
    this.pips.clear();
    const s = this.size;
    const half = s / 2;
    const pipR = s * 0.085;
    const positions = PIP_LAYOUTS[value] || [];
    positions.forEach(([px, py]) => {
      const x = -half + px * s;
      const y = -half + py * s;
      this.pips.circle(x, y, pipR).fill({ color: 0x2c1f0e });
      // Specular dot to make pips look like inset
      this.pips.circle(x - pipR * 0.4, y - pipR * 0.4, pipR * 0.3).fill({ color: 0xffffff, alpha: 0.5 });
    });
  }

  /**
   * Animates a "physical" roll: dice flies onto the board with bounces, spin, shadow, and haptics.
   */
  async roll(startX: number, startY: number, endX: number, endY: number, finalValue: number): Promise<void> {
    if (this.rolling) return;
    this.rolling = true;

    this.position.set(startX, startY);
    this.dieBody.y = -10;
    this.dieBody.rotation = 0;
    this.shadow.alpha = 0.45;
    this.shadow.scale.set(1, 1);
    this.pips.clear(); // hide pips during roll
    this.alpha = 1;

    const totalDuration = 0.95;
    
    // Choose a random "intermediate" face to flicker through during the roll
    let flickerInterval: ReturnType<typeof setInterval> | null = null;
    let flickerValue = Math.floor(Math.random() * 6) + 1;
    flickerInterval = setInterval(() => {
      flickerValue = Math.floor(Math.random() * 6) + 1;
      this.setValue(flickerValue);
    }, 70);

    return new Promise((resolve) => {
      const tl = gsap.timeline({
        onComplete: () => {
          if (flickerInterval) clearInterval(flickerInterval);
          this.setValue(finalValue);
          this.rolling = false;
          // Final settle haptic
          Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
          resolve();
        },
      });

      // Trajectory (X/Y movement)
      tl.to(this, { x: endX, y: endY, duration: totalDuration, ease: 'power2.out' }, 0);

      // Tumble rotation
      const totalRotation = (Math.random() > 0.5 ? 1 : -1) * (Math.PI * (4 + Math.random() * 3));
      tl.to(this.dieBody, { rotation: totalRotation, duration: totalDuration, ease: 'power2.out' }, 0);

      // 3 bounces of decreasing height
      const bounces = [
        { height: 110, duration: 0.4 },
        { height: 50, duration: 0.28 },
        { height: 18, duration: 0.18 },
      ];

      let timeOffset = 0;
      bounces.forEach((bounce, idx) => {
        const halfDur = bounce.duration / 2;
        const isFinal = idx === bounces.length - 1;

        // Up
        tl.to(this.dieBody, { y: -bounce.height, duration: halfDur, ease: 'sine.out' }, timeOffset);
        tl.to(this.shadow.scale, { x: 0.55, y: 0.55, duration: halfDur, ease: 'sine.out' }, timeOffset);
        tl.to(this.shadow, { alpha: 0.12, duration: halfDur, ease: 'sine.out' }, timeOffset);

        // Down + impact
        tl.to(this.dieBody, {
          y: 0,
          duration: halfDur,
          ease: 'sine.in',
          onComplete: () => {
            // Squash/stretch on impact
            gsap.fromTo(this.dieBody.scale, { x: 1.1, y: 0.9 }, { x: 1, y: 1, duration: 0.12, ease: 'back.out(2)' });
            // Haptic feedback
            Haptics.impact({ style: isFinal ? ImpactStyle.Heavy : ImpactStyle.Light }).catch(() => {});
          },
        }, timeOffset + halfDur);
        tl.to(this.shadow.scale, { x: 1, y: 1, duration: halfDur, ease: 'sine.in' }, timeOffset + halfDur);
        tl.to(this.shadow, { alpha: 0.45, duration: halfDur, ease: 'sine.in' }, timeOffset + halfDur);
        timeOffset += bounce.duration;
      });
    });
  }
}
