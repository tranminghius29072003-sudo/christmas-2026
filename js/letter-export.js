/**
 * High-resolution PNG keepsake card exporter (1080x1350) using native 2D Canvas.
 */

function wrapText(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function exportLetterAsPNG(content) {
  const w = 1080;
  const h = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Deep winter night background
  const bg = ctx.createRadialGradient(w / 2, h * 0.4, 80, w / 2, h * 0.45, h * 0.78);
  bg.addColorStop(0, '#13424a');
  bg.addColorStop(0.55, '#0a1b22');
  bg.addColorStop(1, '#050c12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle decorative stars
  for (let i = 0; i < 65; i++) {
    const sx = ((i * 197) % w);
    const sy = ((i * 313) % h);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(243, 210, 122, 0.5)' : 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(sx, sy, 1.5 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // Parchment card
  const padX = 110;
  const padY = 155;
  const cardW = w - padX * 2;
  const cardH = h - padY * 2;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 45;
  ctx.shadowOffsetY = 20;

  const paper = ctx.createLinearGradient(padX, padY, padX + cardW, padY + cardH);
  paper.addColorStop(0, '#faf4e8');
  paper.addColorStop(0.6, '#f4ede0');
  paper.addColorStop(1, '#e8dcc6');
  ctx.fillStyle = paper;
  ctx.beginPath();
  ctx.roundRect(padX, padY, cardW, cardH, 28);
  ctx.fill();
  ctx.restore();

  // Inner gold hairline border
  ctx.strokeStyle = 'rgba(168, 124, 48, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(padX + 26, padY + 26, cardW - 52, cardH - 52, 18);
  ctx.stroke();

  // Gold wax seal at top center
  const sealX = w / 2;
  const sealY = padY;
  const sealGrad = ctx.createRadialGradient(sealX - 12, sealY - 12, 6, sealX, sealY, 44);
  sealGrad.addColorStop(0, '#f8df96');
  sealGrad.addColorStop(0.65, '#c9a24e');
  sealGrad.addColorStop(1, '#8c631c');
  ctx.fillStyle = sealGrad;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 44, 0, Math.PI * 2);
  ctx.fill();

  // Star inside wax seal
  ctx.fillStyle = '#3a260a';
  ctx.font = '34px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', sealX, sealY + 2);

  // Date label
  ctx.fillStyle = '#6c5b48';
  ctx.font = '600 20px "Be Vietnam Pro", sans-serif';
  ctx.letterSpacing = '4px';
  ctx.fillText(content.dateLabel || 'ĐÊM 24.12.2026', w / 2, padY + 95);

  // Heading
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7a4e14';
  ctx.font = 'italic 600 62px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(`Gửi ${content.recipient},`, padX + 76, padY + 185);

  // Body paragraphs
  ctx.fillStyle = '#2c231f';
  ctx.font = '400 28px "Be Vietnam Pro", sans-serif';
  let cursorY = padY + 265;
  const textMaxW = cardW - 152;
  const lineH = 48;

  for (const para of content.letterParagraphs) {
    const lines = wrapText(ctx, para, textMaxW);
    for (const line of lines) {
      if (cursorY > padY + cardH - 180) break;
      ctx.fillText(line, padX + 76, cursorY);
      cursorY += lineH;
    }
    cursorY += 26;
  }

  // Signature
  ctx.textAlign = 'right';
  ctx.fillStyle = '#6c5b48';
  ctx.font = '400 24px "Be Vietnam Pro", sans-serif';
  ctx.fillText(content.signOff || 'Thương,', padX + cardW - 76, padY + cardH - 125);

  ctx.fillStyle = '#7a4e14';
  ctx.font = 'italic 600 54px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(content.sender, padX + cardW - 76, padY + cardH - 68);

  // Footer credit
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(243, 210, 122, 0.58)';
  ctx.font = '400 20px "Be Vietnam Pro", sans-serif';
  ctx.fillText('MERRY CHRISTMAS 2026 · MÙA ĐÔNG ẤM ÁP', w / 2, h - 68);

  const link = document.createElement('a');
  link.download = `Thu-Giang-Sinh-2026-${content.recipient.replace(/\s+/g, '-')}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
