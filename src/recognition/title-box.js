export function titleBox(width, height) {
  const w = Math.min(width * .86, height * 1.65);
  return [(width - w) / 2, height * .42, w, w * .14];
}

