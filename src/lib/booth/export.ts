import { canvasToBlob } from "./canvas";

export type ExportFormat = "png" | "jpg" | "webp" | "pdf";

export const EXPORT_FORMATS: {
  id: ExportFormat;
  label: string;
  hint: string;
}[] = [
  { id: "png", label: "PNG", hint: "Best quality" },
  { id: "jpg", label: "JPG", hint: "Smaller file, works everywhere" },
  { id: "webp", label: "WebP", hint: "Smallest file" },
  { id: "pdf", label: "PDF", hint: "Ready to print, 300 DPI" },
];

const EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

/** Points per pixel when the print is laid out at 300 DPI. */
const PT_PER_PX = 72 / 300;

/**
 * Wrap one JPEG in a single-page PDF sized to the image. JPEG data can go into
 * a PDF as-is (DCTDecode), so no PDF library is needed.
 */
function jpegToPdf(jpeg: Uint8Array, width: number, height: number): Blob {
  const pageW = +(width * PT_PER_PX).toFixed(2);
  const pageH = +(height * PT_PER_PX).toFixed(2);
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (p: Uint8Array | string) => {
    const bytes = typeof p === "string" ? enc.encode(p) : p;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (n: number, body: string) => {
    offsets[n] = length;
    push(`${n} 0 obj\n${body}\nendobj\n`);
  };

  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
  );
  offsets[4] = length;
  push(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
  );
  push(jpeg);
  push("\nendstream\nendobj\n");
  const content = `q ${pageW} 0 0 ${pageH} 0 0 cm /Im0 Do Q`;
  object(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  object(6, "<< /Title (photo booth) /Producer (photo booth) >>");

  const xrefAt = length;
  let xref = "xref\n0 7\n0000000000 65535 f \n";
  for (let n = 1; n <= 6; n++) {
    xref += `${String(offsets[n]).padStart(10, "0")} 00000 n \n`;
  }
  push(xref);
  push(
    `trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`,
  );
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

/** Encode the finished print in `format`, and return the file name to use. */
export async function exportPrint(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  baseName: string,
): Promise<{ blob: Blob; name: string }> {
  let blob: Blob;
  if (format === "pdf") {
    const jpeg = await canvasToBlob(canvas, "image/jpeg", 0.95);
    blob = jpegToPdf(
      new Uint8Array(await jpeg.arrayBuffer()),
      canvas.width,
      canvas.height,
    );
  } else if (format === "jpg") {
    blob = await canvasToBlob(canvas, "image/jpeg", 0.92);
  } else if (format === "webp") {
    // Browsers without WebP encoding hand back a PNG; the name follows suit.
    blob = await canvasToBlob(canvas, "image/webp", 0.9);
  } else {
    blob = await canvasToBlob(canvas, "image/png");
  }
  return { blob, name: `${baseName}.${EXT[blob.type] ?? "png"}` };
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
