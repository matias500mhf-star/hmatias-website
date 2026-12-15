import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(scriptDir, "../../../");
const imageDirectory = resolve(repositoryRoot, "images/catalogue/pavilhao-industrial");

const assets = [
  {
    output: "pavilhao-industrial-vista-geral-20220903.webp",
    parts: 4,
  },
  {
    output: "pavilhao-industrial-cofragem-fundacoes-20220702.webp",
    parts: 6,
  },
  {
    output: "pavilhao-industrial-estrutura-metalica-interior-20220903.webp",
    parts: 4,
  },
];

function reconstruct(asset) {
  const encoded = Array.from({ length: asset.parts }, (_, index) => {
    const partNumber = String(index + 1).padStart(2, "0");
    const partPath = resolve(
      imageDirectory,
      `${asset.output}.b64.part-${partNumber}`,
    );
    if (!existsSync(partPath)) {
      throw new Error(`Missing photo source part: ${asset.output}.part-${partNumber}`);
    }
    return readFileSync(partPath, "utf8").trim();
  }).join("");

  if (!encoded || encoded.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
    throw new Error(`Invalid or incomplete Base64 source for ${asset.output}`);
  }

  const bytes = Buffer.from(encoded, "base64");
  if (bytes.toString("base64") !== encoded) {
    throw new Error(`Base64 source did not round-trip for ${asset.output}`);
  }
  if (
    bytes.length < 10_000 ||
    bytes.subarray(0, 4).toString("ascii") !== "RIFF" ||
    bytes.subarray(8, 12).toString("ascii") !== "WEBP"
  ) {
    throw new Error(`Photo is not a valid WebP: ${asset.output}`);
  }
  if (bytes.readUInt32LE(4) + 8 !== bytes.length) {
    throw new Error(`WebP RIFF length mismatch: ${asset.output}`);
  }
  return bytes;
}

const checkOnly = process.argv.includes("--check");
mkdirSync(imageDirectory, { recursive: true });

for (const asset of assets) {
  const outputPath = resolve(imageDirectory, asset.output);
  const expected = reconstruct(asset);

  if (checkOnly) {
    if (!existsSync(outputPath)) {
      throw new Error(`Optimised photo is missing: ${asset.output}`);
    }
    const actual = readFileSync(outputPath);
    if (!actual.equals(expected)) {
      throw new Error(`Optimised photo differs from its verified source parts: ${asset.output}`);
    }
  } else {
    writeFileSync(outputPath, expected);
  }

  console.log(`${checkOnly ? "Verified" : "Prepared"} ${asset.output} (${expected.length} bytes)`);
}

console.log(`Pavilion photo assets ${checkOnly ? "verified" : "reconstructed"} successfully.`);
