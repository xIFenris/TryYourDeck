// Fixed portrait guide for a single physical card, independent of the data provider.
export function pictureBox(width, height) {
  const h = Math.min(height * .94, width * .94 * 88 / 63);
  const w = h * 63 / 88;
  return [(width - w) / 2, (height - h) / 2, w, h];
}

export function makePicture(source, crop = true) {
  const width = source.videoWidth || source.width;
  const height = source.videoHeight || source.height;
  if (!width || !height) throw Error("Kein Kamerabild");
  const rect = crop ? pictureBox(width, height) : [0, 0, width, height];
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1200 / Math.max(rect[2], rect[3]));
  canvas.width = Math.round(rect[2] * scale);
  canvas.height = Math.round(rect[3] * scale);
  canvas.getContext("2d").drawImage(source, ...rect, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", .92);
}

export async function importPicture(file) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 12000000) {
    throw Error("Dateiformat oder Größe");
  }
  const bitmap = await createImageBitmap(file);
  try {
    return makePicture(bitmap, false);
  } finally {
    bitmap.close();
  }
}
