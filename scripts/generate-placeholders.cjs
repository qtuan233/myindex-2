/**
 * 生成电影级占位图片
 */

const sharp = require("sharp");

const W = 1920;
const H = 1080;

function createGradientSVG(topColor, bottomColor) {
  return `
    <svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color:${topColor};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${bottomColor};stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#g)" />
    </svg>
  `;
}

const images = [
  { name: "hero", top: "#1a1a2e", bottom: "#0f0f1a" },
  { name: "scene-01", top: "#2d1b00", bottom: "#1a0a00" },
  { name: "scene-02", top: "#1a1a3e", bottom: "#0d0d1f" },
  { name: "scene-03", top: "#0a2a2a", bottom: "#051515" },
  { name: "scene-04", top: "#1a1a2a", bottom: "#0f0f1a" },
  { name: "scene-05", top: "#2a1a1a", bottom: "#150a0a" },
  { name: "scene-06", top: "#0f0f2a", bottom: "#05051a" },
  { name: "ending", top: "#1a1520", bottom: "#0f0a15" },
];

async function generate() {
  for (const img of images) {
    const svg = createGradientSVG(img.top, img.bottom);
    await sharp(Buffer.from(svg))
      .jpeg({ quality: 85 })
      .toFile(`./public/images/${img.name}.jpg`);
    console.log(`Generated ${img.name}.jpg`);
  }
}

generate().catch(console.error);
