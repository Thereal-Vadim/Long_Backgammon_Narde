import { Container, Graphics } from 'pixi.js';
import gsap from 'gsap';
import type { BoardLayout } from './Board';

export class HighlightLayer extends Container {
  private layout: BoardLayout;
  private pulseTween: gsap.core.Tween | null = null;
  private markers: Graphics[] = [];
  private selectionRing: Graphics | null = null;

  constructor(layout: BoardLayout) {
    super();
    this.layout = layout;
  }

  setSelectionRing(pointIndex: number | null, isTopOfStack: boolean) {
    if (this.selectionRing) {
      this.selectionRing.destroy();
      this.selectionRing = null;
    }
    if (pointIndex === null) return;

    const pos = this.layout.pointPositions[pointIndex];
    if (!pos) return;
    void isTopOfStack;

    const r = pos.width * 0.45;
    const cx = pos.x + pos.width / 2;
    const cy = pos.isTop ? pos.y + r + 4 : pos.y + pos.height - r - 4;

    const ring = new Graphics();
    ring.circle(cx, cy, r * 1.05).stroke({ color: 0xfff0a8, width: 3, alpha: 0.95 });
    ring.circle(cx, cy, r * 1.18).stroke({ color: 0xfff0a8, width: 1.5, alpha: 0.5 });
    this.addChild(ring);
    this.selectionRing = ring;

    gsap.to(ring, { alpha: 0.5, duration: 0.7, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  }

  showDestinations(points: number[]) {
    this.clearDestinations();
    if (points.length === 0) return;

    const refPos = this.layout.pointPositions[0];
    const r = refPos.width * 0.4;

    points.forEach((p) => {
      if (p < 0 || p >= 24) return; // bear-off handled separately
      const pos = this.layout.pointPositions[p];
      const cx = pos.x + pos.width / 2;
      // Place marker at the FIRST checker slot (closest to outer frame)
      const cy = pos.isTop ? pos.y + r + 8 : pos.y + pos.height - r - 8;

      const marker = new Graphics();
      // Glow halo
      marker.circle(0, 0, r * 1.5).fill({ color: 0x86f0a8, alpha: 0.18 });
      marker.circle(0, 0, r * 1.2).fill({ color: 0x6fdc9a, alpha: 0.45 });
      // Solid disc
      marker.circle(0, 0, r * 0.95).fill({ color: 0xffffff, alpha: 0.95 });
      marker.circle(0, 0, r * 0.95).stroke({ color: 0x3aa66a, width: 3 });
      // Inner ring
      marker.circle(0, 0, r * 0.45).fill({ color: 0x6fdc9a, alpha: 0.85 });
      marker.position.set(cx, cy);
      this.addChild(marker);
      this.markers.push(marker);

      gsap.to(marker.scale, {
        x: 1.2,
        y: 1.2,
        duration: 0.85,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    });
  }

  clearDestinations() {
    if (this.pulseTween) {
      this.pulseTween.kill();
      this.pulseTween = null;
    }
    this.markers.forEach((m) => {
      gsap.killTweensOf(m.scale);
      m.destroy();
    });
    this.markers = [];
  }

  clearAll() {
    this.clearDestinations();
    this.setSelectionRing(null, false);
  }
}
