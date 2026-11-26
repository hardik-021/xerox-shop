/**
 * lib/pdf-pages.js
 *
 * Fast page count determination for uploaded PDFs using `pdf-lib`.
 * Handles both small and large documents (e.g. 5 pages up to 200+ pages)
 * without exceeding Cloudflare Worker CPU limits.
 */
import { PDFDocument } from "pdf-lib";

/**
 * Counts the pages in a PDF buffer.
 *
 * @param {ArrayBuffer | Uint8Array} buffer
 * @returns {Promise<number>} page count
 */
export async function countPdfPages(buffer) {
  try {
    // ignoreEncryption allows reading page count headers even if document permissions are restricted
    const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    return pdfDoc.getPageCount();
  } catch (err) {
    throw new Error(
      err.message?.includes("password")
        ? "This PDF is password protected. Remove the password and try again."
        : "Failed to read PDF pages. Please upload a valid uncorrupted PDF."
    );
  }
}

/**
 * Returns page count for a file based on its MIME type and buffer.
 * Images always count as 1 page per PRD.md.
 *
 * @param {string} mimeType
 * @param {ArrayBuffer | Uint8Array} [buffer]
 * @returns {Promise<number>}
 */
export async function determinePageCount(mimeType, buffer) {
  if (mimeType.startsWith("image/")) {
    return 1;
  }
  if (mimeType === "application/pdf" && buffer) {
    return countPdfPages(buffer);
  }
  return 1;
}
