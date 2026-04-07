export function fitText(text, { width, height, minSize = 12, maxSize, minLineSpacing = 0, wrap = true } = {}) {
  if (width && wrap) {
    text.setWordWrapWidth(width, true);
  }

  let fontSize = maxSize ?? parseInt(text.style.fontSize, 10) ?? 24;
  let lineSpacing = text.lineSpacing ?? 0;

  while (fontSize >= minSize) {
    text.setFontSize(fontSize);
    text.setLineSpacing(Math.max(minLineSpacing, lineSpacing));

    const bounds = text.getBounds();
    const fitsWidth = !width || bounds.width <= width + 1;
    const fitsHeight = !height || bounds.height <= height + 1;

    if (fitsWidth && fitsHeight) {
      break;
    }

    fontSize -= 1;
    if (lineSpacing > minLineSpacing) {
      lineSpacing -= 1;
    }
  }

  return text;
}
