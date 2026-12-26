// Only generated files go here. Keep models and worker offline at runtime.
import { copyFileSync, mkdirSync } from "node:fs";

const out = "public/ocr/";
mkdirSync(out, { recursive: true });
copyFileSync("node_modules/tesseract.js/dist/worker.min.js", out + "worker.js");
copyFileSync("node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js", out + "core.js");
for (const lang of ["eng", "deu"]) {
  const name = lang + ".traineddata.gz";
  copyFileSync("node_modules/@tesseract.js-data/" + lang + "/4.0.0_best_int/" + name, out + name);
}
