const WIDTH = 1080;
const HEIGHT = 1920;
const TITLE_WIDTH = 880;

function wrap(ctx: CanvasRenderingContext2D, text: string) {
  const lines = [""];
  for (const word of text.split(/\s+/)) {
    const line = `${lines.at(-1)} ${word}`.trim();
    if (ctx.measureText(line).width <= TITLE_WIDTH)
      lines[lines.length - 1] = line;
    else lines.push(word);
  }
  return lines.filter(Boolean);
}

/** Draws a 9:16 card for Instagram Stories. The poster must be same-origin. */
export async function storyImage(
  poster: HTMLImageElement,
  title: string,
  originalTitle: string | undefined,
  on: string
): Promise<Blob> {
  const { fontFamily } = getComputedStyle(document.body);
  await Promise.all([
    poster.decode(),
    document.fonts.load(`400 40px ${fontFamily}`),
    document.fonts.load(`600 40px ${fontFamily}`),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";

  // Blur by enlarging a tiny copy: Safari has no canvas `filter`.
  const tiny = document.createElement("canvas");
  tiny.width = 4;
  tiny.height = 6;
  const tinyCtx = tiny.getContext("2d")!;
  tinyCtx.imageSmoothingQuality = "high";
  tinyCtx.drawImage(poster, 0, 0, 4, 6);
  ctx.drawImage(tiny, 0, 0, WIDTH, HEIGHT);
  const shade = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  shade.addColorStop(0, "rgba(16, 15, 15, 0.3)");
  shade.addColorStop(0.45, "rgba(16, 15, 15, 0.65)");
  shade.addColorStop(0.8, "rgb(16, 15, 15)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Instagram covers about 250px at the top and 340px at the bottom.
  const scale = Math.min(760 / poster.naturalWidth, 900 / poster.naturalHeight);
  const width = poster.naturalWidth * scale;
  const height = poster.naturalHeight * scale;
  const left = (WIDTH - width) / 2;
  const top = 300 + (900 - height) / 2;
  ctx.beginPath();
  ctx.roundRect(left, top, width, height, 22);
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
  ctx.shadowBlur = 90;
  ctx.shadowOffsetY = 30;
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.clip();
  ctx.drawImage(poster, left, top, width, height);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = "#fffcf0";
  let size = 64;
  let lines: string[];
  do {
    ctx.font = `600 ${size}px ${fontFamily}`;
    lines = wrap(ctx, title);
  } while (lines.length > 2 && size > 40 && (size -= 4));
  let y = top + height + 110;
  for (const line of lines) {
    ctx.fillText(line, WIDTH / 2, y, TITLE_WIDTH);
    y += size * 1.15;
  }

  if (originalTitle) {
    ctx.fillStyle = "#cecdc3";
    ctx.font = `300 40px ${fontFamily}`;
    ctx.fillText(originalTitle, WIDTH / 2, y, TITLE_WIDTH);
    y += 55;
  }

  y += 20;
  ctx.fillStyle = "#9f9d96";
  ctx.font = `500 26px ${fontFamily}`;
  ctx.fillText(on, WIDTH / 2, y);
  ctx.fillRect(WIDTH / 2 - 180, y - 10, 140, 2);
  ctx.fillRect(WIDTH / 2 + 40, y - 10, 140, 2);
  ctx.fillStyle = "#fffcf0";
  ctx.font = `600 46px ${fontFamily}`;
  ctx.fillText("Acervo PVCA", WIDTH / 2, y + 66);

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Empty canvas"))),
      "image/jpeg",
      0.95
    )
  );
}
