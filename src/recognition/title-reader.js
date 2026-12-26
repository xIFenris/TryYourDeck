import { titleBox } from "./title-box.js";
import { createWorker, PSM } from "tesseract.js";

export async function readTitle(source, language, whole) {
  const width = source.videoWidth || source.width;
  const height = source.videoHeight || source.height;
  const crop = document.createElement("canvas");
  crop.width = 1000;
  crop.height = 140;
  const ctx = crop.getContext("2d");
  ctx.filter = "grayscale(1) contrast(160%)";
  const region = whole ? [width * .07, height * .047, width * .74, height * .066] : titleBox(width, height);
  ctx.drawImage(source, ...region, 0, 0, crop.width, crop.height);
  const worker = await createWorker(language, 1, {
    workerPath: "/ocr/worker.js", workerBlobURL: false, corePath: "/ocr/core.js",
    langPath: "/ocr", cacheMethod: "none"
  });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE });
    const { data } = await worker.recognize(crop);
    return data.text.trim().replace(/\s+/g, " ").slice(0, 100);
  } finally {
    await worker.terminate();
  }
}
