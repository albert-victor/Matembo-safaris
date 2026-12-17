import { writeFileSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";

const ROOT = process.cwd();
/** Same emblem as homepage header (`index.html` → site-header__brand-emblem). */
const SOURCE = join(ROOT, "assets/about/descriptions.jpg");
const OUT = join(ROOT, "public");

async function main() {
  const icon32 = await sharp(SOURCE)
    .resize(32, 32, { fit: "cover", position: "centre" })
    .png({ compressionLevel: 9 })
    .toBuffer();
  writeFileSync(join(OUT, "favicon-32.png"), icon32);

  const icon16 = await sharp(icon32).resize(16, 16).png({ compressionLevel: 9 }).toBuffer();
  writeFileSync(join(OUT, "favicon-16.png"), icon16);

  const icon180 = await sharp(SOURCE)
    .resize(180, 180, { fit: "cover", position: "centre" })
    .png({ compressionLevel: 9 })
    .toBuffer();
  writeFileSync(join(OUT, "apple-touch-icon.png"), icon180);

  console.log("Generated favicon PNGs from assets/about/descriptions.jpg → public/");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});