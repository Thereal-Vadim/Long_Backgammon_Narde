import { Container, Graphics, FillGradient } from 'pixi.js';
import type { PlayerColor } from '../game/types';
import { THEME } from './theme';

export class Checker extends Container {
  private body: Graphics;
  color: PlayerColor;
  radius: number;

  constructor(color: PlayerColor, radius: number) {
    super();
    this.color = color;
    this.radius = radius;
    this.body = new Graphics();
    this.draw();
    this.addChild(this.body);
  }

  setRadius(r: number) {
    this.radius = r;
    this.body.clear();
    this.draw();
  }

  private draw() {
    const r = this.radius;
    const g = this.body;
    const isWhite = this.color === 'white';

    // Drop shadow under checker
    g.ellipse(0, r * 0.55, r * 0.95, r * 0.25).fill({ color: 0x000000, alpha: 0.3 });

    // Outer rim
    const rimColor = isWhite ? THEME.checker.whiteRim : THEME.checker.blackRim;
    g.circle(0, 0, r).fill({ color: rimColor });

    // Face with radial gradient (top-left highlight)
    const faceGrad = new FillGradient(-r * 0.5, -r * 0.5, r * 0.7, r * 0.7);
    if (isWhite) {
      faceGrad.addColorStop(0, THEME.checker.whiteHi);
      faceGrad.addColorStop(0.6, THEME.checker.whiteFace);
      faceGrad.addColorStop(1, THEME.checker.whiteRim);
    } else {
      faceGrad.addColorStop(0, THEME.checker.blackHi);
      faceGrad.addColorStop(0.6, THEME.checker.blackFace);
      faceGrad.addColorStop(1, THEME.checker.blackRing);
    }
    g.circle(0, 0, r * 0.92).fill(faceGrad);

    // Inner ring detail
    g.circle(0, 0, r * 0.7).stroke({
      color: isWhite ? THEME.checker.whiteRing : THEME.checker.blackHi,
      width: 1.5,
      alpha: 0.55,
    });
    g.circle(0, 0, r * 0.45).stroke({
      color: isWhite ? THEME.checker.whiteRing : THEME.checker.blackHi,
      width: 1,
      alpha: 0.4,
    });

    // Glossy highlight (top crescent)
    g.ellipse(-r * 0.18, -r * 0.4, r * 0.55, r * 0.18)
      .fill({ color: 0xffffff, alpha: isWhite ? 0.55 : 0.18 });
  }

  setSelected(selected: boolean) {
    this.scale.set(selected ? 1.1 : 1);
    this.body.tint = selected ? 0xffeec0 : 0xffffff;
  }
}
