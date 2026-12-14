import { Jimp } from 'jimp';
import fs from 'fs';
import path from 'path';

const outDir = path.join('public', 'menu-images');
fs.mkdirSync(outDir, { recursive: true });

// Exact proportional bounding boxes [x%, y%, w%, h%] for each dish photo inside the 3 collages
async function sliceGrid(filePath, rows, cols, yBoxes, xBoxes, startIndex) {
  const img = await Jimp.read(filePath);
  const W = img.bitmap.width;
  const H = img.bitmap.height;
  let id = startIndex;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [x1, x2] = xBoxes[c];
      const [y1, y2] = yBoxes[r];
      const crop = img.clone().crop({
        x: Math.round(W * x1),
        y: Math.round(H * y1),
        w: Math.round(W * (x2 - x1)),
        h: Math.round(H * (y2 - y1)),
      });
      const outPath = path.join(outDir, `dish_${id}.png`);
      await crop.write(outPath);
      console.log(`Saved ${outPath}`);
      id++;
    }
  }
}

async function run() {
  // Collage 1: Momo Junction (1..12) & Pizza Place (13..24) - 4 rows x 6 cols
  const cols6 = [
    [0.014, 0.168],
    [0.178, 0.332],
    [0.342, 0.496],
    [0.506, 0.660],
    [0.670, 0.824],
    [0.834, 0.986],
  ];
  const rows4_c1 = [
    [0.102, 0.280], // Momo Junction row 1 (1..6)
    [0.315, 0.493], // Momo Junction row 2 (7..12)
    [0.562, 0.740], // Pizza Place row 1 (13..18)
    [0.775, 0.953], // Pizza Place row 2 (19..24)
  ];
  await sliceGrid('source-images/collage1.png', 4, 6, rows4_c1, cols6, 1);

  // Collage 2: Wok & Roll (25..36) & Burger Craft Co. (37..48) - 4 rows x 6 cols
  const rows4_c2 = [
    [0.108, 0.282], // Wok & Roll row 1 (25..30)
    [0.318, 0.492], // Wok & Roll row 2 (31..36)
    [0.582, 0.756], // Burger Craft row 1 (37..42)
    [0.790, 0.964], // Burger Craft row 2 (43..48)
  ];
  await sliceGrid('source-images/collage2.png', 4, 6, rows4_c2, cols6, 25);

  // Collage 3: Dakshin Tiffin (49..60) - 3 rows x 4 cols
  const cols4 = [
    [0.024, 0.244],
    [0.268, 0.488],
    [0.512, 0.732],
    [0.756, 0.976],
  ];
  const rows3_c3 = [
    [0.088, 0.354], // Dakshin row 1 (49..52)
    [0.392, 0.658], // Dakshin row 2 (53..56)
    [0.696, 0.962], // Dakshin row 3 (57..60)
  ];
  await sliceGrid('source-images/collage3.png', 3, 4, rows3_c3, cols4, 49);

  console.log('ALL 60 EXACT DISH IMAGES EXTRACTED SUCCESSFULLY!');
}

run().catch(console.error);