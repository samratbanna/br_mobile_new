import {degrees, ParseSpeeds, PDFDocument, PDFFont, rgb, StandardFonts} from 'pdf-lib';

const ANGLE = 28;
const MAX_ROWS = 4;

/**
 * Built-in PDF fonts only cover Latin text. Drop what they can't draw (e.g. a
 * Hindi name) so the mobile / email part of the mark still gets printed.
 */
const printable = (font: PDFFont, text: string) => {
  const supported = new Set(font.getCharacterSet());
  return Array.from(text)
    .filter(ch => supported.has(ch.codePointAt(0)!))
    .join('')
    .replace(/\s+/g, ' ')
    .replace(/^[\s·]+|[\s·]+$/g, '');
};

/**
 * Writes `text` into every page of the PDF itself, so it scrolls and zooms with
 * the page. Throws for files that can't be rewritten (password protected or
 * damaged) — the caller decides what to show instead.
 */
export const stampPdf = async (bytes: Uint8Array, text: string): Promise<Uint8Array> => {
  const pdf = await PDFDocument.load(bytes, {
    parseSpeed: ParseSpeeds.Fast,
    updateMetadata: false,
  });
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const mark = printable(font, text);
  if (!mark) throw new Error('Watermark text has no printable characters');

  const rad = (ANGLE * Math.PI) / 180;
  const unitWidth = font.widthOfTextAtSize(mark, 1);

  pdf.getPages().forEach(page => {
    const box = page.getCropBox();
    const turn = ((page.getRotation().angle % 360) + 360) % 360;
    const sideways = turn === 90 || turn === 270;
    // Page size as the reader sees it, after the page's own rotation
    const w = sideways ? box.height : box.width;
    const h = sideways ? box.width : box.height;

    // Sized from the page, so A4, slides and scans all look the same
    const size = Math.min(
      (w * 0.62) / (unitWidth * Math.cos(rad)),
      (h * 0.7) / (unitWidth * Math.sin(rad)),
      Math.min(w, h) * 0.05,
    );
    const halfText = (unitWidth * size) / 2;

    // First and last line stay fully on the page; short pages get fewer lines
    const edge = halfText * Math.sin(rad) + size;
    const span = Math.max(h - edge * 2, 0);
    const rows = Math.min(MAX_ROWS, Math.floor(span / (size * 4)) + 1);

    // Seen position → the page's own unrotated coordinates
    const toPage = (x: number, y: number) => {
      if (turn === 90) return {x: box.width - y, y: x};
      if (turn === 180) return {x: box.width - x, y: box.height - y};
      if (turn === 270) return {x: y, y: box.height - x};
      return {x, y};
    };

    for (let i = 0; i < rows; i++) {
      const cx = w / 2;
      const cy = rows === 1 ? h / 2 : edge + (span * i) / (rows - 1);
      const start = toPage(cx - halfText * Math.cos(rad), cy - halfText * Math.sin(rad));
      page.drawText(mark, {
        x: box.x + start.x,
        y: box.y + start.y,
        size,
        font,
        color: rgb(0.43, 0.43, 0.43),
        opacity: 0.32,
        rotate: degrees(ANGLE + turn),
      });
    }
  });

  return pdf.save({useObjectStreams: false, addDefaultPage: false, objectsPerTick: 1500});
};
