import { Container, Graphics, FillGradient } from 'pixi.js';
import { THEME } from './theme';

export interface BoardLayout {
  // Mapping point index (0-23) to its on-screen rectangle
  pointPositions: { x: number; y: number; width: number; height: number; isTop: boolean }[];
  // Center of each home tray for borne-off checkers
  bearOffPositions: { white: { x: number; y: number }; black: { x: number; y: number } };
  // Center of dice tray on each side
  diceTray: { x: number; y: number; width: number; height: number };
  // Whole board bounds
  bounds: { x: number; y: number; width: number; height: number };
}

/**
 * Draws a beautiful wooden long-backgammon board with felt background.
 * Returns the layout so other systems (Checker, Dice) can position themselves.
 */
export class Board extends Container {
  layout!: BoardLayout;
  stageWidth: number;
  stageHeight: number;

  constructor(stageWidth: number, stageHeight: number) {
    super();
    this.stageWidth = stageWidth;
    this.stageHeight = stageHeight;
    this.draw();
  }

  resize(stageWidth: number, stageHeight: number) {
    this.stageWidth = stageWidth;
    this.stageHeight = stageHeight;
    this.removeChildren();
    this.draw();
  }

  private draw() {
    const W = this.stageWidth;
    const H = this.stageHeight;
    
    this.drawFeltBackground(W, H);

    // Leave a light safe area for the top bar while keeping the board large.
    const minDim = Math.min(W, H);
    const horizontalPadding = minDim * 0.04;
    const topHudSpace = Math.min(Math.max(H * 0.09, 68), 86);
    const bottomSafeSpace = Math.min(Math.max(H * 0.025, 18), 30);
    const boardW = W - horizontalPadding * 2;
    const boardH = H - topHudSpace - bottomSafeSpace;
    const boardX = horizontalPadding;
    const boardY = topHudSpace;

    this.drawWoodenFrame(boardX, boardY, boardW, boardH);
    
    const frameThickness = Math.min(boardW, boardH) * 0.045;
    const innerX = boardX + frameThickness;
    const innerY = boardY + frameThickness;
    const innerW = boardW - frameThickness * 2;
    const innerH = boardH - frameThickness * 2;

    // Center bar splits the playing surface in half
    const barWidth = innerW * 0.05;
    const halfWidth = (innerW - barWidth) / 2;
    
    this.drawPlayingSurface(innerX, innerY, halfWidth, innerH);
    this.drawPlayingSurface(innerX + halfWidth + barWidth, innerY, halfWidth, innerH);

    this.drawCenterBar(innerX + halfWidth, innerY, barWidth, innerH);

    // Calculate point positions
    const pointWidth = halfWidth / 6;
    const pointHeight = innerH * 0.42;
    const pointPositions: BoardLayout['pointPositions'] = new Array(24);

    // Top row: left half = 12..17, right half = 18..23
    for (let i = 0; i < 6; i++) {
      pointPositions[12 + i] = {
        x: innerX + i * pointWidth,
        y: innerY,
        width: pointWidth,
        height: pointHeight,
        isTop: true,
      };
      pointPositions[18 + i] = {
        x: innerX + halfWidth + barWidth + i * pointWidth,
        y: innerY,
        width: pointWidth,
        height: pointHeight,
        isTop: true,
      };
    }
    
    // Bottom row: from left to right we want indices 11..6 then 5..0
    for (let i = 0; i < 6; i++) {
      pointPositions[11 - i] = {
        x: innerX + i * pointWidth,
        y: innerY + innerH - pointHeight,
        width: pointWidth,
        height: pointHeight,
        isTop: false,
      };
      pointPositions[5 - i] = {
        x: innerX + halfWidth + barWidth + i * pointWidth,
        y: innerY + innerH - pointHeight,
        width: pointWidth,
        height: pointHeight,
        isTop: false,
      };
    }

    for (let i = 0; i < 24; i++) {
      const pos = pointPositions[i];
      // Alternate triangle colors based on visual column
      const colIndex = Math.floor((pos.x - innerX) / pointWidth);
      const isLight = (colIndex + (pos.isTop ? 0 : 1)) % 2 === 0;
      this.drawTriangle(pos.x, pos.y, pos.width, pos.height, pos.isTop, isLight);
      // Carved recesses where checkers will rest
      this.drawCheckerRecesses(pos.x, pos.y, pos.width, pos.height, pos.isTop);
    }

    // Decorative rosette in the center of each half
    const rosetteSize = Math.min(halfWidth, innerH * 0.5) * 0.3;
    this.drawRosette(innerX + halfWidth / 2, innerY + innerH / 2, rosetteSize);
    this.drawRosette(innerX + halfWidth + barWidth + halfWidth / 2, innerY + innerH / 2, rosetteSize);

    this.layout = {
      pointPositions,
      bearOffPositions: {
        white: { x: innerX + innerW + frameThickness * 0.5, y: innerY + innerH * 0.75 },
        black: { x: innerX + innerW + frameThickness * 0.5, y: innerY + innerH * 0.25 },
      },
      diceTray: {
        x: innerX + halfWidth + barWidth,
        y: innerY + innerH * 0.5 - innerH * 0.1,
        width: halfWidth,
        height: innerH * 0.2,
      },
      bounds: { x: boardX, y: boardY, width: boardW, height: boardH },
    };
  }

  private drawFeltBackground(W: number, H: number) {
    const g = new Graphics();
    
    // Outer dark felt edge for vignette
    g.rect(0, 0, W, H).fill({ color: THEME.felt.rim });

    // Inner felt with vertical gradient
    const grad = new FillGradient(0, 0, 0, H);
    grad.addColorStop(0, THEME.felt.deep);
    grad.addColorStop(0.5, THEME.felt.base);
    grad.addColorStop(1, THEME.felt.deep);
    g.rect(W * 0.02, H * 0.02, W * 0.96, H * 0.96).fill(grad);

    this.addChild(g);
  }

  private drawWoodenFrame(x: number, y: number, w: number, h: number) {
    const g = new Graphics();

    // Drop shadow under whole board
    g.roundRect(x - 6, y - 4, w + 12, h + 14, 18)
      .fill({ color: 0x000000, alpha: 0.45 });

    // Outer dark bevel
    g.roundRect(x - 4, y - 4, w + 8, h + 8, 14)
      .fill({ color: THEME.wood.frameEdge });

    // Main frame body with vertical gradient
    const grad = new FillGradient(0, y, 0, y + h);
    grad.addColorStop(0, THEME.wood.frameLight);
    grad.addColorStop(0.45, THEME.wood.grainHi);
    grad.addColorStop(0.55, THEME.wood.frameDark);
    grad.addColorStop(1, THEME.wood.grainLo);
    g.roundRect(x, y, w, h, 10).fill(grad);
    
    // Faint horizontal grain bands
    for (let i = 0; i < 28; i++) {
      const ty = y + (h / 28) * i + Math.random() * 3;
      const alpha = 0.05 + Math.random() * 0.06;
      g.rect(x, ty, w, 0.9).fill({ color: THEME.wood.grainLo, alpha });
    }

    // Inner trim line (lighter)
    const frameThickness = Math.min(w, h) * 0.045;
    const innerX = x + frameThickness;
    const innerY = y + frameThickness;
    const innerW = w - frameThickness * 2;
    const innerH = h - frameThickness * 2;
    
    // Inner shadow (creates a recessed playing surface look)
    g.roundRect(innerX - 2, innerY - 2, innerW + 4, innerH + 4, 4)
      .stroke({ color: THEME.wood.frameEdge, width: 3, alpha: 0.7 });
    
    // Lighter inner trim
    g.roundRect(innerX - 1, innerY - 1, innerW + 2, innerH + 2, 3)
      .stroke({ color: THEME.wood.grainHi, width: 1, alpha: 0.5 });

    // Corner inlays - decorative diamonds in each corner
    const inlaySize = frameThickness * 0.45;
    const inlayPad = frameThickness / 2;
    [
      { cx: x + inlayPad, cy: y + inlayPad },
      { cx: x + w - inlayPad, cy: y + inlayPad },
      { cx: x + inlayPad, cy: y + h - inlayPad },
      { cx: x + w - inlayPad, cy: y + h - inlayPad },
    ].forEach(({ cx, cy }) => {
      // Brass diamond
      g.poly([
        cx, cy - inlaySize,
        cx + inlaySize, cy,
        cx, cy + inlaySize,
        cx - inlaySize, cy,
      ]).fill({ color: THEME.brass.dark, alpha: 0.6 });
      
      const diamondGrad = new FillGradient(cx - inlaySize, cy - inlaySize, cx + inlaySize, cy + inlaySize);
      diamondGrad.addColorStop(0, THEME.brass.light);
      diamondGrad.addColorStop(0.6, THEME.brass.base);
      diamondGrad.addColorStop(1, THEME.brass.dark);
      g.poly([
        cx, cy - inlaySize * 0.85,
        cx + inlaySize * 0.85, cy,
        cx, cy + inlaySize * 0.85,
        cx - inlaySize * 0.85, cy,
      ]).fill(diamondGrad);
      
      // Center dot
      g.circle(cx, cy, inlaySize * 0.18).fill({ color: THEME.wood.frameEdge });
    });

    this.addChild(g);
  }

  private drawPlayingSurface(x: number, y: number, w: number, h: number) {
    const g = new Graphics();

    const grad = new FillGradient(x, y, x, y + h);
    grad.addColorStop(0, THEME.surface.deep);
    grad.addColorStop(0.5, THEME.surface.base);
    grad.addColorStop(1, THEME.surface.deep);
    g.rect(x, y, w, h).fill(grad);

    // Inset shadow at top and bottom edges
    g.rect(x, y, w, 6).fill({ color: 0x000000, alpha: 0.3 });
    g.rect(x, y + h - 6, w, 6).fill({ color: 0x000000, alpha: 0.3 });

    this.addChild(g);
  }

  private drawCenterBar(x: number, y: number, w: number, h: number) {
    const g = new Graphics();

    // Bar body - darker wood
    const grad = new FillGradient(x, 0, x + w, 0);
    grad.addColorStop(0, THEME.wood.frameDark);
    grad.addColorStop(0.5, THEME.wood.frameLight);
    grad.addColorStop(1, THEME.wood.frameDark);
    g.rect(x, y, w, h).fill(grad);

    // Two brass hinges
    const hingeW = w * 1.4;
    const hingeH = h * 0.06;
    const hingeX = x + (w - hingeW) / 2;
    
    [y + h * 0.18, y + h * 0.76].forEach((hy) => {
      const hingeGrad = new FillGradient(0, hy, 0, hy + hingeH);
      hingeGrad.addColorStop(0, THEME.brass.light);
      hingeGrad.addColorStop(0.5, THEME.brass.base);
      hingeGrad.addColorStop(1, THEME.brass.dark);
      g.roundRect(hingeX, hy, hingeW, hingeH, 3).fill(hingeGrad);
      // Hinge screws
      g.circle(hingeX + hingeW * 0.15, hy + hingeH / 2, hingeH * 0.18).fill({ color: THEME.brass.dark });
      g.circle(hingeX + hingeW * 0.85, hy + hingeH / 2, hingeH * 0.18).fill({ color: THEME.brass.dark });
    });

    this.addChild(g);
  }

  private drawTriangle(x: number, y: number, w: number, h: number, isTop: boolean, isLight: boolean) {
    const g = new Graphics();
    const padding = w * 0.08;
    
    const baseColor = isLight ? THEME.point.light : THEME.point.dark;
    const tipColor = isLight ? THEME.point.lightDark : THEME.point.darkLight;
    
    const grad = new FillGradient(0, y, 0, y + h);
    if (isTop) {
      grad.addColorStop(0, baseColor);
      grad.addColorStop(1, tipColor);
    } else {
      grad.addColorStop(0, tipColor);
      grad.addColorStop(1, baseColor);
    }

    if (isTop) {
      g.poly([
        x + padding, y,
        x + w - padding, y,
        x + w / 2, y + h,
      ]);
    } else {
      g.poly([
        x + padding, y + h,
        x + w - padding, y + h,
        x + w / 2, y,
      ]);
    }
    g.fill(grad);

    this.addChild(g);
  }

  /**
   * Draws subtle circular recesses on each triangle — where checkers rest.
   * Concave look via thin ring + soft inner shadow.
   */
  private drawCheckerRecesses(x: number, y: number, w: number, h: number, isTop: boolean) {
    const container = new Container();
    const g = new Graphics();
    const checkerR = w * 0.42;
    const slotsCount = 5;
    const spacing = checkerR * 1.85;
    const cx = x + w / 2;
    const triPad = w * 0.08;
    
    for (let s = 0; s < slotsCount; s++) {
      const cy = isTop
        ? y + checkerR + 4 + s * spacing
        : y + h - checkerR - 4 - s * spacing;
      
      // Soft inner shadow at the top edge (light comes from above, recess curves down)
      g.ellipse(cx, cy - checkerR * 0.42, checkerR * 0.78, checkerR * 0.2)
        .fill({ color: 0x000000, alpha: 0.22 });
      
      // Light catching the bottom rim of the depression
      g.ellipse(cx, cy + checkerR * 0.55, checkerR * 0.6, checkerR * 0.12)
        .fill({ color: 0xffffff, alpha: 0.08 });
    }
    
    // Triangle mask: recesses only visible inside the triangle
    const mask = new Graphics();
    if (isTop) {
      mask.poly([
        x + triPad, y,
        x + w - triPad, y,
        x + w / 2, y + h,
      ]);
    } else {
      mask.poly([
        x + triPad, y + h,
        x + w - triPad, y + h,
        x + w / 2, y,
      ]);
    }
    mask.fill({ color: 0xffffff });
    
    container.addChild(g);
    container.addChild(mask);
    g.mask = mask;
    
    this.addChild(container);
  }

  private drawRosette(cx: number, cy: number, size: number) {
    const g = new Graphics();
    const petals = 12;
    
    // Outer ring
    g.circle(cx, cy, size).fill({ color: THEME.surface.deep, alpha: 0.45 });
    g.circle(cx, cy, size).stroke({ color: THEME.surface.edge, width: 1.5, alpha: 0.5 });

    // Petals
    for (let i = 0; i < petals; i++) {
      const angle = (i / petals) * Math.PI * 2;
      const px = cx + Math.cos(angle) * size * 0.55;
      const py = cy + Math.sin(angle) * size * 0.55;
      g.circle(px, py, size * 0.18).fill({ color: THEME.surface.edge, alpha: 0.5 });
    }
    
    // Center
    g.circle(cx, cy, size * 0.18).fill({ color: THEME.wood.frameDark, alpha: 0.65 });
    g.circle(cx, cy, size * 0.08).fill({ color: THEME.brass.base, alpha: 0.7 });
    
    this.addChild(g);
  }
}
