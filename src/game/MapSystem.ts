import { TileType, Tile, MAP_WIDTH, MAP_HEIGHT, TILE_SIZE } from './types';

// Color palettes for rich tiles
const COLORS = {
  stoneFloor: 0x3a3a4a,
  stoneDark: 0x2e2e3e,
  stoneLight: 0x4a4a5c,
  stoneGrid: 0x33334a,
  wall: 0x5a5060,
  wallTop: 0x6e6578,
  wallShadow: 0x2a2530,
  woodFloor: 0x8b6914,
  woodDark: 0x6b5210,
  woodLight: 0xa07818,
  woodGrain: 0x7a5e12,
  water1: 0x1a6090,
  water2: 0x1870a0,
  water3: 0x1580b0,
  waterEdge: 0x104870,
  grass: 0x3a7a30,
  grassDark: 0x2e6828,
  grassLight: 0x4a8a3a,
  dock: 0x9a7a20,
  dockDark: 0x7a6018,
};

interface Decoration {
  x: number;
  y: number;
  type: string;
}

/** Generates and manages a rich tile-based map */
export class MapSystem {
  tiles: Tile[][] = [];
  private decorations: Decoration[] = [];
  private waterPhase = 0;
  private waterGraphics: Phaser.GameObjects.Graphics | null = null;
  private grassTexLoaded = false;

  constructor() {
    this.generate();
  }

  /** Call in scene.preload() */
  static preload(scene: Phaser.Scene): void {
    scene.load.image('grass_tile', '/sprites/grass_tile_32.png');
  }

  generate(): void {
    this.tiles = [];
    this.decorations = [];

    // Pre-define map layout
    const layout = this.createLayout();

    for (let y = 0; y < MAP_HEIGHT; y++) {
      const row: Tile[] = [];
      for (let x = 0; x < MAP_WIDTH; x++) {
        const type = layout[y]?.[x] ?? TileType.FLOOR_STONE;
        const collision = type === TileType.WALL || type === TileType.WATER;
        row.push({ position: { x, y }, type, collision });
      }
      this.tiles.push(row);
    }

    // Add decorations
    this.addDecorations();
  }

  private createLayout(): TileType[][] {
    const W = TileType.WALL;
    const S = TileType.FLOOR_STONE;
    const K = TileType.FLOOR_WOOD;
    const G = TileType.FLOOR_GRASS;
    const A = TileType.WATER;
    const D = TileType.DOCK;

    // Handcrafted map with varied terrain
    const map: TileType[][] = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
      map[y] = [];
      for (let x = 0; x < MAP_WIDTH; x++) {
        // Edges are walls
        if (x === 0 || y === 0 || x === MAP_WIDTH - 1 || y === MAP_HEIGHT - 1) {
          map[y][x] = W;
        }
        // Water area (right side lake)
        else if (x >= 22 && x <= 27 && y >= 2 && y <= 8) {
          map[y][x] = A;
        }
        // Dock next to water
        else if (x === 21 && y >= 3 && y <= 7) {
          map[y][x] = D;
        }
        // Wooden building area (top-left)
        else if (x >= 2 && x <= 8 && y >= 2 && y <= 6) {
          if (x === 2 || x === 8 || y === 2 || y === 6) {
            if (x === 5 && y === 6) map[y][x] = K; // door
            else map[y][x] = W;
          } else {
            map[y][x] = K;
          }
        }
        // Stone room (bottom-left)
        else if (x >= 2 && x <= 9 && y >= 14 && y <= 19) {
          if (x === 2 || x === 9 || y === 14 || y === 19) {
            if (x === 6 && y === 14) map[y][x] = S; // door
            else map[y][x] = W;
          } else {
            map[y][x] = S;
          }
        }
        // Grass area (center-bottom)
        else if (x >= 12 && x <= 20 && y >= 14 && y <= 19) {
          map[y][x] = G;
        }
        // Wooden bridge over grass
        else if (x >= 15 && x <= 17 && y >= 12 && y <= 13) {
          map[y][x] = K;
        }
        // Some interior walls for structure
        else if (x === 14 && y >= 4 && y <= 8) {
          map[y][x] = W;
        }
        else if (y === 11 && x >= 10 && x <= 13) {
          map[y][x] = W;
        }
        // Water stream (horizontal)
        else if (y === 11 && x >= 22 && x <= 28) {
          map[y][x] = A;
        }
        else if (y === 12 && x >= 24 && x <= 28) {
          map[y][x] = A;
        }
        // Stone path
        else if (y === 10 && x >= 1 && x <= 28) {
          map[y][x] = S;
        }
        // More grass patches
        else if (x >= 22 && x <= 27 && y >= 14 && y <= 19) {
          map[y][x] = G;
        }
        else {
          map[y][x] = S;
        }
      }
    }
    return map;
  }

  private addDecorations(): void {
    // Barrels near building
    this.decorations.push({ x: 9, y: 3, type: 'barrel' });
    this.decorations.push({ x: 9, y: 4, type: 'barrel' });
    this.decorations.push({ x: 10, y: 3, type: 'crate' });
    // Crates near dock
    this.decorations.push({ x: 20, y: 3, type: 'crate' });
    this.decorations.push({ x: 20, y: 4, type: 'crate' });
    this.decorations.push({ x: 20, y: 5, type: 'barrel' });
    // Grass decorations
    this.decorations.push({ x: 13, y: 15, type: 'bush' });
    this.decorations.push({ x: 16, y: 17, type: 'bush' });
    this.decorations.push({ x: 19, y: 15, type: 'tree_small' });
    this.decorations.push({ x: 24, y: 16, type: 'tree_small' });
    this.decorations.push({ x: 26, y: 18, type: 'bush' });
    // Interior decorations
    this.decorations.push({ x: 3, y: 3, type: 'table' });
    this.decorations.push({ x: 4, y: 3, type: 'chair' });
    // Stone room
    this.decorations.push({ x: 3, y: 15, type: 'torch' });
    this.decorations.push({ x: 8, y: 15, type: 'torch' });
  }

  getTile(x: number, y: number): Tile | null {
    if (x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) return null;
    return this.tiles[y][x];
  }

  isWalkable(x: number, y: number): boolean {
    const tile = this.getTile(x, y);
    if (!tile || tile.collision) return false;
    // Check decorations that block
    const blocked = this.decorations.some(
      d => d.x === x && d.y === y && ['barrel', 'crate', 'tree_small', 'table'].includes(d.type)
    );
    return !blocked;
  }

  render(scene: Phaser.Scene): void {
    this.grassTexLoaded = scene.textures.exists('grass_tile');

    const baseGraphics = scene.add.graphics();
    baseGraphics.setDepth(0);

    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const tile = this.tiles[y][x];
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;

        // Grass tiles use the uploaded texture
        if (tile.type === TileType.FLOOR_GRASS && this.grassTexLoaded) {
          const grassSprite = scene.add.image(px + TILE_SIZE / 2, py + TILE_SIZE / 2, 'grass_tile');
          grassSprite.setDisplaySize(TILE_SIZE, TILE_SIZE);
          grassSprite.setDepth(0);
        } else {
          this.drawTile(baseGraphics, tile, px, py, x, y);
        }
      }
    }

    // Render decorations
    this.renderDecorations(scene);

    // Create water layer for animation
    this.waterGraphics = scene.add.graphics();
    this.waterGraphics.setDepth(1);
    this.renderWater();

    // Start water animation
    scene.time.addEvent({
      delay: 600,
      callback: () => {
        this.waterPhase = (this.waterPhase + 1) % 3;
        this.renderWater();
      },
      loop: true,
    });
  }

  private drawTile(g: Phaser.GameObjects.Graphics, tile: Tile, px: number, py: number, tx: number, ty: number): void {
    const hash = (tx * 7 + ty * 13) % 5;

    switch (tile.type) {
      case TileType.FLOOR_STONE:
        g.fillStyle(hash < 2 ? COLORS.stoneFloor : COLORS.stoneDark);
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        g.lineStyle(1, COLORS.stoneGrid, 0.25);
        g.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
        // Stone texture details
        if (hash === 0) {
          g.fillStyle(COLORS.stoneLight, 0.3);
          g.fillRect(px + 4, py + 4, 8, 6);
        }
        if (hash === 3) {
          g.fillStyle(COLORS.stoneDark, 0.5);
          g.fillRect(px + 14, py + 12, 12, 10);
        }
        break;

      case TileType.WALL:
        // Wall body
        g.fillStyle(COLORS.wallShadow);
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        g.fillStyle(COLORS.wall);
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE - 6);
        g.fillStyle(COLORS.wallTop);
        g.fillRect(px + 1, py + 1, TILE_SIZE - 2, 8);
        // Brick pattern
        g.lineStyle(1, COLORS.wallShadow, 0.4);
        g.lineBetween(px, py + 10, px + TILE_SIZE, py + 10);
        g.lineBetween(px, py + 18, px + TILE_SIZE, py + 18);
        if (hash % 2 === 0) {
          g.lineBetween(px + 16, py + 10, px + 16, py + 18);
        } else {
          g.lineBetween(px + 8, py + 10, px + 8, py + 18);
        }
        break;

      case TileType.FLOOR_WOOD:
        g.fillStyle(hash < 3 ? COLORS.woodFloor : COLORS.woodLight);
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        // Wood grain lines
        g.lineStyle(1, COLORS.woodGrain, 0.4);
        g.lineBetween(px, py + 6, px + TILE_SIZE, py + 6);
        g.lineBetween(px, py + 16, px + TILE_SIZE, py + 16);
        g.lineBetween(px, py + 26, px + TILE_SIZE, py + 26);
        g.lineStyle(1, COLORS.woodDark, 0.2);
        g.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
        break;

      case TileType.FLOOR_GRASS:
        g.fillStyle(hash < 2 ? COLORS.grass : COLORS.grassDark);
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        // Grass tufts
        g.fillStyle(COLORS.grassLight, 0.5);
        if (hash === 0) {
          g.fillRect(px + 5, py + 8, 3, 5);
          g.fillRect(px + 20, py + 18, 3, 5);
        }
        if (hash === 2) {
          g.fillRect(px + 12, py + 4, 2, 4);
          g.fillRect(px + 24, py + 22, 2, 4);
        }
        g.lineStyle(1, COLORS.grassDark, 0.15);
        g.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
        break;

      case TileType.DOCK:
        g.fillStyle(COLORS.dock);
        g.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        g.lineStyle(2, COLORS.dockDark, 0.6);
        g.lineBetween(px + 4, py, px + 4, py + TILE_SIZE);
        g.lineBetween(px + 14, py, px + 14, py + TILE_SIZE);
        g.lineBetween(px + 24, py, px + 24, py + TILE_SIZE);
        g.lineStyle(1, COLORS.dockDark, 0.3);
        g.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
        break;

      case TileType.WATER:
        // Base water drawn separately for animation
        break;
    }
  }

  private renderWater(): void {
    if (!this.waterGraphics) return;
    this.waterGraphics.clear();

    const colors = [COLORS.water1, COLORS.water2, COLORS.water3];

    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const tile = this.tiles[y][x];
        if (tile.type !== TileType.WATER) continue;

        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        const phase = (x + y + this.waterPhase) % 3;

        // Animated water
        this.waterGraphics.fillStyle(colors[phase], 0.9);
        this.waterGraphics.fillRect(px, py, TILE_SIZE, TILE_SIZE);

        // Wave highlights
        const waveOffset = ((this.waterPhase + x) % 3) * 4;
        this.waterGraphics.fillStyle(0x60c0e0, 0.25);
        this.waterGraphics.fillRect(px + waveOffset, py + 6, 12, 2);
        this.waterGraphics.fillRect(px + waveOffset + 8, py + 18, 10, 2);

        // Edge darkening
        this.waterGraphics.lineStyle(1, COLORS.waterEdge, 0.3);
        this.waterGraphics.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
      }
    }
  }

  private renderDecorations(scene: Phaser.Scene): void {
    const g = scene.add.graphics();
    g.setDepth(3);

    this.decorations.forEach(d => {
      const px = d.x * TILE_SIZE;
      const py = d.y * TILE_SIZE;

      switch (d.type) {
        case 'barrel':
          // Shadow
          g.fillStyle(0x000000, 0.2);
          g.fillEllipse(px + 16, py + 28, 20, 8);
          // Body
          g.fillStyle(0x8b5e14);
          g.fillRect(px + 6, py + 6, 20, 22);
          g.fillStyle(0xa06a18);
          g.fillRect(px + 8, py + 8, 16, 18);
          // Bands
          g.fillStyle(0x666666);
          g.fillRect(px + 6, py + 10, 20, 2);
          g.fillRect(px + 6, py + 22, 20, 2);
          break;

        case 'crate':
          g.fillStyle(0x000000, 0.2);
          g.fillEllipse(px + 16, py + 28, 22, 8);
          g.fillStyle(0x9a7a20);
          g.fillRect(px + 4, py + 4, 24, 24);
          g.fillStyle(0x806418);
          g.fillRect(px + 6, py + 6, 20, 20);
          // Cross pattern
          g.lineStyle(2, 0x6a5414);
          g.lineBetween(px + 6, py + 6, px + 26, py + 26);
          g.lineBetween(px + 26, py + 6, px + 6, py + 26);
          break;

        case 'bush':
          g.fillStyle(0x000000, 0.15);
          g.fillEllipse(px + 16, py + 26, 22, 8);
          g.fillStyle(0x2a6a20);
          g.fillEllipse(px + 16, py + 18, 22, 16);
          g.fillStyle(0x3a8a30, 0.6);
          g.fillEllipse(px + 12, py + 15, 10, 10);
          g.fillEllipse(px + 20, py + 16, 10, 10);
          break;

        case 'tree_small':
          // Trunk
          g.fillStyle(0x5a4010);
          g.fillRect(px + 12, py + 16, 8, 14);
          // Canopy
          g.fillStyle(0x206818);
          g.fillEllipse(px + 16, py + 12, 26, 22);
          g.fillStyle(0x308a28, 0.5);
          g.fillEllipse(px + 14, py + 10, 14, 12);
          break;

        case 'table':
          g.fillStyle(0x7a5a12);
          g.fillRect(px + 4, py + 8, 24, 16);
          g.fillStyle(0x8a6a18);
          g.fillRect(px + 6, py + 10, 20, 12);
          break;

        case 'chair':
          g.fillStyle(0x6a4a10);
          g.fillRect(px + 10, py + 10, 12, 14);
          g.fillStyle(0x7a5a14);
          g.fillRect(px + 10, py + 4, 12, 8);
          break;

        case 'torch':
          // Wall bracket
          g.fillStyle(0x666666);
          g.fillRect(px + 13, py + 10, 6, 12);
          // Flame
          g.fillStyle(0xffaa00, 0.8);
          g.fillEllipse(px + 16, py + 8, 8, 10);
          g.fillStyle(0xff6600, 0.6);
          g.fillEllipse(px + 16, py + 6, 5, 6);
          // Glow
          g.fillStyle(0xffcc00, 0.08);
          g.fillEllipse(px + 16, py + 10, 28, 28);
          break;
      }
    });
  }
}
