// Kinukuha ang text ng bawat page ng PDF gamit ang unpdf.
import { extractText } from "unpdf";

// Ibinabalik ang {pageCount, pages: [{page, text}]}.
export async function extractPages(bytes) {
  // Kinokopya ang buffer dahil maaaring i-detach ng pdf.js ang orihinal.
  const { totalPages, text } = await extractText(new Uint8Array(bytes), { mergePages: false });
  return {
    pageCount: totalPages,
    pages: text.map((t, i) => ({ page: i + 1, text: t })),
  };
}
