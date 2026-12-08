import { copyFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";

const source = join(process.cwd(), "node_modules", "qrcodejs", "qrcode.min.js");
const target = join(process.cwd(), "public", "vendor", "qrcode.min.js");

await mkdir(dirname(target), { recursive: true });
await copyFile(source, target);
console.log("Copied QR Code vendor asset");
