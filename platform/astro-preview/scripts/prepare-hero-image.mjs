import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "src/data/hmatias-architectural-hero.webp.b64");
const destination = resolve(root, "public/images/hmatias-architectural-hero.webp");
const encoded = (await readFile(source, "utf8")).replace(/\\s+/g, "");
const image = Buffer.from(encoded, "base64");

if (
  image.length < 8_000 ||
  image.length > 100_000 ||
  image.subarray(0, 4).toString("ascii") !== "RIFF" ||
  image.subarray(8, 12).toString("ascii") !== "WEBP"
) {
  throw new Error("The experimental architectural hero image is not a valid WebP asset.");
}

await mkdir(dirname(destination), { recursive: true });
await writeFile(destination, image);
console.log(`Prepared conceptual architectural hero image (${image.length} bytes).`);
