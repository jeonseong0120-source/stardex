import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const cardsDir = path.resolve("public/cards");
const thumbnailsDir = path.join(cardsDir, "thumbs");
const supportedExtensions = new Set([".png", ".jpg", ".jpeg"]);

await mkdir(thumbnailsDir, { recursive: true });
const files = await readdir(cardsDir);
const artworkFiles = files.filter((file) => supportedExtensions.has(path.extname(file).toLowerCase()));

await Promise.all(
  artworkFiles.map(async (file) => {
    const source = path.join(cardsDir, file);
    const destination = path.join(thumbnailsDir, `${path.parse(file).name}.webp`);

    await sharp(source)
      .resize({ width: 400, withoutEnlargement: true })
      .webp({ quality: 78, effort: 4 })
      .toFile(destination);
  }),
);

console.log(`Generated ${artworkFiles.length} card thumbnails in ${thumbnailsDir}`);
