export const THEME = {
  // Felt table background
  felt: {
    base: 0x2a6e5e,
    deep: 0x1d4f44,
    rim: 0x143a31,
  },
  
  // Wooden frame - warmer, more golden
  wood: {
    frameLight: 0xe1b27a,
    frameDark: 0x9c6c3d,
    frameEdge: 0x4f3219,
    grainHi: 0xf2cb95,
    grainLo: 0xa97a4b,
  },
  
  // Inside playing surface
  surface: {
    base: 0xd6a169,
    deep: 0xa8784a,
    edge: 0x6c4528,
  },
  
  // Triangle points - high contrast
  point: {
    light: 0xeed1a3,
    lightDark: 0xc59f6e,
    dark: 0x4a2d12,
    darkLight: 0x6e3f1c,
  },
  
  // Brass hinges in center bar
  brass: {
    light: 0xf3d488,
    base: 0xd1a64a,
    dark: 0x8a6a2a,
  },
  
  // Checkers
  checker: {
    whiteRim: 0xc9b899,
    whiteFace: 0xf5ecd6,
    whiteHi: 0xffffff,
    whiteRing: 0x9a8a6f,
    
    blackRim: 0x1a1a1a,
    blackFace: 0x2c2c2c,
    blackHi: 0x4a4a4a,
    blackRing: 0x000000,
  },
  
  // UI accents
  ui: {
    accent: 0xe8b863,
    danger: 0xc04540,
    success: 0x4caf50,
    text: 0xffffff,
  },
} as const;
