/**
 * 扫描 public/img/ 目录，生成图片路径列表
 *
 * 用法：node scripts/scan-images.cjs
 * 输出：src/config/image-pool.ts（自动生成，勿手动编辑）
 */

const fs = require("fs");
const path = require("path");

const IMG_DIR = path.join(__dirname, "..", "public", "img");
const OUTPUT = path.join(__dirname, "..", "src", "config", "image-pool.ts");

const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"];

function scanImages() {
  if (!fs.existsSync(IMG_DIR)) {
    console.log("⚠ img 目录不存在，创建空列表");
    fs.mkdirSync(IMG_DIR, { recursive: true });
    writeOutput([]);
    return;
  }

  const files = fs.readdirSync(IMG_DIR);
  const images = files
    .filter((f) => IMAGE_EXTENSIONS.includes(path.extname(f).toLowerCase()))
    .sort(); // 按文件名排序保持一致性

  writeOutput(images);
  console.log(`✅ 扫描完成：${images.length} 张图片`);
  images.forEach((f) => console.log(`   /img/${f}`));
}

function writeOutput(images) {
  const content = `/**
 * 图片池 —— 由 scripts/scan-images.cjs 自动生成
 * 请勿手动编辑此文件！
 * 运行 pnpm scan 重新扫描
 */

export const IMAGE_POOL: string[] = ${JSON.stringify(
    images.map((f) => `/img/${f}`),
    null,
    2
  )};
`;

  fs.writeFileSync(OUTPUT, content, "utf-8");
}

scanImages();
