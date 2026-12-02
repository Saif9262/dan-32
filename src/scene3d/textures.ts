import * as THREE from 'three';
import type { CardThemeId, RoomEnvironmentId } from '../types/game.ts';

interface CardThemePalette {
  bg: string;
  bgInner: string;
  border: string;
  accent: string;
  text: string;
  backBg: string;
  backPattern: string;
}

const CARD_THEMES: Record<CardThemeId, CardThemePalette> = {
  classic_white: {
    bg: '#fcfaf4',
    bgInner: '#f4efe3',
    border: '#1f4d36',
    accent: '#b8892d',
    text: '#16281e',
    backBg: '#123e2a',
    backPattern: '#d4a843',
  },
  black_gold: {
    bg: '#161618',
    bgInner: '#212024',
    border: '#d4a843',
    accent: '#f0cf7b',
    text: '#f5e1a4',
    backBg: '#0f0f11',
    backPattern: '#d4a843',
  },
  modern_blue: {
    bg: '#f2f7fc',
    bgInner: '#e3eef9',
    border: '#1b4978',
    accent: '#2c74b3',
    text: '#0e2945',
    backBg: '#153659',
    backPattern: '#7fb3e6',
  },
  vintage: {
    bg: '#efe3c8',
    bgInner: '#e4d3b0',
    border: '#693c1e',
    accent: '#8f5529',
    text: '#381e0d',
    backBg: '#5c3118',
    backPattern: '#d9b578',
  },
  emerald_green: {
    bg: '#0f3624',
    bgInner: '#144730',
    border: '#d4a843',
    accent: '#e8c56e',
    text: '#f7f1e1',
    backBg: '#082115',
    backPattern: '#c79b3b',
  },
  colorful: {
    bg: '#fff9f0',
    bgInner: '#fff1db',
    border: '#b53737',
    accent: '#1a7a5e',
    text: '#22223b',
    backBg: '#8c2832',
    backPattern: '#f2c14e',
  },
};

export class ProceduralTextureBank {
  private anisotropy: number;
  private cardFrontCache = new Map<string, THREE.CanvasTexture>();
  private cardBackCache = new Map<string, THREE.CanvasTexture>();
  private miscCache = new Map<string, THREE.CanvasTexture>();

  constructor(maxAnisotropy: number) {
    this.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  }

  private configure(tex: THREE.CanvasTexture, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.anisotropy;
    if (repeatX !== 1 || repeatY !== 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    tex.needsUpdate = true;
    return tex;
  }

  public getCardFrontTexture(cardNumber: number, themeId: CardThemeId): THREE.CanvasTexture {
    const key = `${themeId}_${cardNumber}`;
    const cached = this.cardFrontCache.get(key);
    if (cached) return cached;

    const palette = CARD_THEMES[themeId] ?? CARD_THEMES.classic_white;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 384;
    const ctx = canvas.getContext('2d')!;

    // Base card fill
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, 256, 384);

    // Subtle inner panel
    ctx.fillStyle = palette.bgInner;
    ctx.fillRect(14, 14, 228, 356);

    // Outer & inner decorative frame
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 236, 364);

    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 18, 220, 348);

    // Strength tier subtle corner pips (1-10 bronze, 11-20 slate, 21-32 gold)
    const tierColor =
      cardNumber >= 21 ? palette.accent : cardNumber >= 11 ? palette.border : palette.text;

    // Prominent Top-Left Corner Number (always visible when cards overlap in fan)
    ctx.fillStyle = themeId === 'colorful' && cardNumber >= 21 ? '#b53737' : palette.text;
    ctx.font = '800 56px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(String(cardNumber), 24, 22);

    // Corner number (Bottom-Right rotated)
    ctx.save();
    ctx.translate(232, 360);
    ctx.rotate(Math.PI);
    ctx.font = 'bold 38px "JetBrains Mono", monospace';
    ctx.fillText(String(cardNumber), 0, 0);
    ctx.restore();

    // Subtle central medallion ring
    ctx.beginPath();
    ctx.arc(128, 200, 66, 0, Math.PI * 2);
    ctx.strokeStyle = tierColor;
    ctx.lineWidth = cardNumber >= 21 ? 3 : 1.5;
    ctx.stroke();

    // Large center number
    ctx.fillStyle = themeId === 'colorful' && cardNumber >= 21 ? '#b53737' : palette.text;
    ctx.font = 'bold 96px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(cardNumber), 128, 204);

    // Subtle bottom label
    ctx.fillStyle = palette.accent;
    ctx.font = '600 13px "Hind Siliguri", sans-serif';
    ctx.fillText('DAN 32', 128, 342);

    const tex = this.configure(new THREE.CanvasTexture(canvas));
    this.cardFrontCache.set(key, tex);
    return tex;
  }

  public getCardBackTexture(themeId: CardThemeId): THREE.CanvasTexture {
    const cached = this.cardBackCache.get(themeId);
    if (cached) return cached;

    const palette = CARD_THEMES[themeId] ?? CARD_THEMES.classic_white;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 384;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#f5efe2';
    ctx.fillRect(0, 0, 256, 384);

    ctx.fillStyle = palette.backBg;
    ctx.fillRect(12, 12, 232, 360);

    // Woven nakshi lattice pattern
    ctx.strokeStyle = palette.backPattern;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 1.5;
    for (let y = 20; y < 364; y += 22) {
      for (let x = 20; x < 236; x += 22) {
        ctx.strokeRect(x, y, 16, 16);
      }
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = palette.backPattern;
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, 216, 344);

    // Center emblem "৩২"
    ctx.beginPath();
    ctx.arc(128, 192, 46, 0, Math.PI * 2);
    ctx.fillStyle = palette.backBg;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = palette.backPattern;
    ctx.font = 'bold 42px "Fraunces", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('32', 128, 194);

    const tex = this.configure(new THREE.CanvasTexture(canvas));
    this.cardBackCache.set(themeId, tex);
    return tex;
  }

  public getMatTexture(): THREE.CanvasTexture {
    const key = 'shitalpati_mat';
    if (this.miscCache.has(key)) return this.miscCache.get(key)!;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Warm cane/reed base
    ctx.fillStyle = '#c8aa74';
    ctx.fillRect(0, 0, 512, 512);

    // Woven reed strips
    for (let y = 0; y < 512; y += 8) {
      for (let x = 0; x < 512; x += 16) {
        const shade = ((x + y) / 8) % 2 === 0 ? '#d5b983' : '#b8965d';
        ctx.fillStyle = shade;
        ctx.fillRect(x, y, 14, 6);
      }
    }

    // Traditional Bangladeshi red & deep green woven border on mat edges
    ctx.strokeStyle = '#7f2424';
    ctx.lineWidth = 22;
    ctx.strokeRect(18, 18, 476, 476);

    ctx.strokeStyle = '#184a32';
    ctx.lineWidth = 8;
    ctx.strokeRect(38, 38, 436, 436);

    // Center subtle floral/diamond motif
    ctx.save();
    ctx.translate(256, 256);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = 'rgba(127, 36, 36, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(-72, -72, 144, 144);
    ctx.restore();

    const tex = this.configure(new THREE.CanvasTexture(canvas));
    this.miscCache.set(key, tex);
    return tex;
  }

  public getRoomWallTexture(env: RoomEnvironmentId): THREE.CanvasTexture {
    const key = `wall_${env}`;
    if (this.miscCache.has(key)) return this.miscCache.get(key)!;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    if (env === 'bamboo_room') {
      ctx.fillStyle = '#a6824e';
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 24) {
        for (let x = 0; x < 512; x += 24) {
          ctx.fillStyle = (x / 24 + y / 24) % 2 === 0 ? '#b8945e' : '#8a683a';
          ctx.fillRect(x + 1, y + 1, 22, 22);
        }
      }
    } else if (env === 'traditional_village' || env === 'simple_rural') {
      ctx.fillStyle = env === 'traditional_village' ? '#d4c3a3' : '#dfd7c8';
      ctx.fillRect(0, 0, 512, 512);
      // Subtle plaster texture
      for (let i = 0; i < 2400; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(90,70,45,0.06)' : 'rgba(255,255,255,0.06)';
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
      }
      // Lower dado band
      ctx.fillStyle = env === 'traditional_village' ? '#7a4d30' : '#6f7e6e';
      ctx.fillRect(0, 380, 512, 132);
    } else if (env === 'luxury_living') {
      ctx.fillStyle = '#e7dfd1';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = '#c4a66a';
      ctx.lineWidth = 6;
      ctx.strokeRect(24, 24, 464, 340);
      ctx.fillStyle = '#33251d';
      ctx.fillRect(0, 410, 512, 102);
    } else if (env === 'nighttime_baithak') {
      ctx.fillStyle = '#b49e7c';
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = '#573d28';
      ctx.fillRect(0, 390, 512, 122);
    } else {
      // modern_living or daytime_courtyard
      ctx.fillStyle = '#e6e3da';
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = '#c8d1c7';
      ctx.fillRect(0, 405, 512, 107);
    }

    const tex = this.configure(new THREE.CanvasTexture(canvas), 2, 1);
    this.miscCache.set(key, tex);
    return tex;
  }

  public getFloorTexture(env: RoomEnvironmentId): THREE.CanvasTexture {
    const key = `floor_${env}`;
    if (this.miscCache.has(key)) return this.miscCache.get(key)!;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    if (env === 'simple_rural' || env === 'traditional_village' || env === 'bamboo_room') {
      ctx.fillStyle = '#8b7355';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 3000; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(60,40,20,0.08)' : 'rgba(220,195,155,0.05)';
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
      }
    } else if (env === 'luxury_living') {
      ctx.fillStyle = '#d9cfbe';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = 'rgba(120,105,85,0.22)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 512; i += 128) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
    } else {
      // Polished cement / mosaic floor common in Bangladeshi homes
      ctx.fillStyle = '#9aa09a';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2000; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(40,45,40,0.08)';
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
      }
    }

    const tex = this.configure(new THREE.CanvasTexture(canvas), 4, 4);
    this.miscCache.set(key, tex);
    return tex;
  }

  public dispose(): void {
    this.cardFrontCache.forEach((t) => t.dispose());
    this.cardBackCache.forEach((t) => t.dispose());
    this.miscCache.forEach((t) => t.dispose());
    this.cardFrontCache.clear();
    this.cardBackCache.clear();
    this.miscCache.clear();
  }
}
