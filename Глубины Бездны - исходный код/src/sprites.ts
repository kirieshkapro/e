// All pixel art is hand-authored here. Each character is one pixel.
export const PALETTE: Record<string, string> = {
  k: "#140c1c",
  w: "#f4efe2",
  g: "#7d8590",
  G: "#c2c9d2",
  b: "#2f5fbf",
  B: "#6fa8ff",
  r: "#b3263a",
  R: "#ff6b5b",
  o: "#e07a2f",
  y: "#ffd23f",
  n: "#6b4228",
  N: "#a0673d",
  s: "#f0c09a",
  e: "#2f9e44",
  E: "#86e07b",
  p: "#6a2fa8",
  P: "#b98aff",
  c: "#3fe0e0",
  d: "#3a2f45",
};

export const MAPS = {
  player: [
    [
      "......kkkk......",
      ".....kbbbbk.....",
      "....kbbBBbbk....",
      "...kbbBBBBbbk...",
      "...kbksssskbk...",
      "...kbkcssckbk...",
      "...kbksssskbk...",
      "..kbbbkkkkbbbk..",
      ".kbbBbbbbbbBbbk.",
      ".kbBbbbyybbbBbk.",
      ".kskbbbyybbbksk.",
      "..kkbbbbbbbbkk..",
      "...kbbbbbbbbk...",
      "...kbbbkkbbbk...",
      "...knnk..knnk...",
      "...kkkk..kkkk...",
    ],
    [
      "......kkkk......",
      ".....kbbbbk.....",
      "....kbbBBbbk....",
      "...kbbBBBBbbk...",
      "...kbksssskbk...",
      "...kbkcssckbk...",
      "...kbksssskbk...",
      "..kbbbkkkkbbbk..",
      ".kbbBbbbbbbBbbk.",
      ".kbBbbbyybbbBbk.",
      ".kskbbbyybbbksk.",
      "..kkbbbbbbbbkk..",
      "...kbbbbbbbbk...",
      "...kbbbbbbbbk...",
      "....knnkknnk....",
      "....kkkkkkkk....",
    ],
  ],
  slime: [
    [
      "................",
      "................",
      "................",
      "................",
      "......kkkk......",
      "....kkEEEEkk....",
      "...kEEEwEEEEk...",
      "..kEEEwwEEEEEk..",
      "..keeEEEEEEeek..",
      ".keekkeeeekkeek.",
      ".keekweeeekweek.",
      ".keeeeeeeeeeeek.",
      ".keeeekkkkeeeek.",
      ".keeeeeeeeeeeek.",
      "..kkeeeeeeeekk..",
      "....kkkkkkkk....",
    ],
  ],
  bat: [
    [
      "................",
      "................",
      "................",
      ".k............k.",
      ".kk..........kk.",
      ".kpk..k..k..kpk.",
      ".kppk.kkkk.kppk.",
      ".kpppkppppkpppk.",
      ".kpPpkyppykpPpk.",
      "..kpPkppppkPpk..",
      "...kkkpwwpkkk...",
      "......kppk......",
      ".......kk.......",
      "................",
      "................",
      "................",
    ],
    [
      "................",
      "................",
      "................",
      "................",
      "................",
      "......k..k......",
      "......kkkk......",
      ".....kppppk.....",
      "..kkkkyppykkkk..",
      ".kpPpkppppkpPpk.",
      ".kppkkpwwpkkppk.",
      ".kpk..kppk..kpk.",
      ".kk....kk....kk.",
      ".k............k.",
      "................",
      "................",
    ],
  ],
  skeleton: [
    [
      "................",
      ".....kkkkk......",
      "....kwwwwwk.....",
      "....kwrwrwk.....",
      "....kwwwwwk.....",
      ".....kwkwk......",
      "......kwk.......",
      "....kkwwwkk..n..",
      "...kwkGwGkwk.n..",
      "...kwkwGwkwwwnw.",
      "...kwkGwGk...n..",
      "....kkwkk....n..",
      ".....kwk.....n..",
      "....kwk.kwk.....",
      "....kwk.kwk.....",
      "....kkk.kkk.....",
    ],
    [
      "................",
      ".....kkkkk......",
      "....kwwwwwk.....",
      "....kwrwrwk.....",
      "....kwwwwwk.....",
      ".....kwkwk......",
      "......kwk.......",
      "....kkwwwkk..n..",
      "...kwkGwGkwk.n..",
      "...kwkwGwkwwwnw.",
      "...kwkGwGk...n..",
      "....kkwkk....n..",
      ".....kwk.....n..",
      "....kwk..kwk....",
      "...kwk...kwk....",
      "...kkk...kkk....",
    ],
  ],
  eye: [
    [
      "................",
      ".....kkkkkk.....",
      "...kkrRRRRrkk...",
      "..krRwwwwwwRrk..",
      ".krRwwwwwwwwRrk.",
      ".krwRwwwwwwRwrk.",
      "krwwwwwwwwwwwwrk",
      "krwwwwwwwwwwwwrk",
      "krwwwwwwwwwwwwrk",
      "krwwwwwwwwwwwwrk",
      ".krwRwwwwwwRwrk.",
      ".krRwwwwwwwwRrk.",
      "..krRwwwwwwRrk..",
      "...kkrRRRRrkk...",
      ".....kkkkkk.....",
      "................",
    ],
  ],
  imp: [
    [
      "................",
      "...k........k...",
      "...kRk....kRk...",
      "....krkkkkrk....",
      "....krrrrrrk....",
      "...krryrryrrk...",
      "...krrrrrrrrk...",
      "...krrkwwkrrk...",
      "....krrrrrrk....",
      "..kkkrrRRrrkkk..",
      ".krrkrRRRRrkrrk.",
      "..kk.krrrrk.kk..",
      ".....krrrrk.....",
      ".....krkkrk.....",
      ".....krk.krk....",
      ".....kkk.kkk....",
    ],
    [
      "................",
      "...k........k...",
      "...kRk....kRk...",
      "....krkkkkrk....",
      "....krrrrrrk....",
      "...krryrryrrk...",
      "...krrrrrrrrk...",
      "...krrkwwkrrk...",
      "....krrrrrrk....",
      "..kkkrrRRrrkkk..",
      ".krrkrRRRRrkrrk.",
      "..kk.krrrrk.kk..",
      ".....krrrrk.....",
      ".....krrrrk.....",
      "....krk..krk....",
      "....kkk..kkk....",
    ],
  ],
  boss: [
    [
      ".k............k.",
      ".kGk........kGk.",
      "..kGk.kkkk.kGk..",
      "..kGkkppppkkGk..",
      "...kkppppppkk...",
      "...kppppppppk...",
      "..kpyykppkyypk..",
      "..kppppppppppk..",
      "..kppkwkwkwkpk..",
      ".kkpppkkkkkppkk.",
      "kPPkppppppppkPPk",
      "kPkkpPppppPpkkPk",
      ".kk.kppppppk.kk.",
      "....kppppppk....",
      "...kppk..kppk...",
      "...kkkk..kkkk...",
    ],
  ],
  heart: [
    [
      ".kk.kk..",
      "kRRkrrk.",
      "kRrrrrk.",
      "krrrrrk.",
      ".krrrk..",
      "..krk...",
      "...k....",
      "........",
    ],
  ],
  heartEmpty: [
    [
      ".kk.kk..",
      "kddkddk.",
      "kdddddk.",
      "kdddddk.",
      ".kdddk..",
      "..kdk...",
      "...k....",
      "........",
    ],
  ],
  coin: [
    [
      "..kkkk..",
      ".kyyyyk.",
      "kyywyyyk",
      "kywyyoyk",
      "kyyyyoyk",
      "kyyyooyk",
      ".kooook.",
      "..kkkk..",
    ],
  ],
  chest: [
    [
      "................",
      "................",
      "................",
      "................",
      "..kkkkkkkkkkkk..",
      ".knnnnnnnnnnnnk.",
      ".kNNNNNNNNNNNNk.",
      ".knnnnnnnnnnnnk.",
      ".kkkkkkyykkkkkk.",
      ".knnnnnyynnnnnk.",
      ".kNNNNNkkNNNNNk.",
      ".knnnnnnnnnnnnk.",
      ".kNNNNNNNNNNNNk.",
      ".knnnnnnnnnnnnk.",
      ".kkkkkkkkkkkkkk.",
      "................",
    ],
  ],
} satisfies Record<string, string[][]>;

export type SpriteName = keyof typeof MAPS;
export type Sprite = { img: HTMLCanvasElement; flash: HTMLCanvasElement; ice: HTMLCanvasElement; w: number; h: number };

export function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

export function get2d(c: HTMLCanvasElement) {
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  return ctx;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function buildSprites(): Record<SpriteName, Sprite[]> {
  const out = {} as Record<SpriteName, Sprite[]>;
  for (const name of Object.keys(MAPS) as SpriteName[]) {
    const frames: string[][] = MAPS[name];
    out[name] = frames.map((rows) => {
      const h = rows.length;
      const w = rows[0]?.length ?? 0;
      const img = makeCanvas(w, h);
      const flash = makeCanvas(w, h);
      const ice = makeCanvas(w, h);
      const a = get2d(img);
      const f = get2d(flash);
      const i = get2d(ice);
      rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          const ch = row[x] ?? ".";
          const col = PALETTE[ch];
          if (!col) continue;
          a.fillStyle = col;
          a.fillRect(x, y, 1, 1);
          f.fillStyle = "#ffffff";
          f.fillRect(x, y, 1, 1);
          const [r, g, b] = hexToRgb(col);
          const l = (r + g + b) / 3;
          i.fillStyle = `rgb(${Math.round(l * 0.55 + 60)},${Math.round(l * 0.7 + 90)},${Math.round(l * 0.6 + 140)})`;
          i.fillRect(x, y, 1, 1);
        }
      });
      return { img, flash, ice, w, h };
    });
  }
  return out;
}
