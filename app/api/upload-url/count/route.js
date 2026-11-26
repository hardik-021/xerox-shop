/**
 * app/api/upload-url/count/route.js
 *
 * POST /api/upload-url/count
 * Reads page count for an uploaded file:
 * - Images (JPG, PNG) return 1 page.
 * - PDFs are read using `pdf-lib` via `countPdfPages()`.
 */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { countPdfPages } from "../../../../lib/pdf-pages.js";
import { createSupabaseServer } from "../../../../lib/supabase-server.js";

export async function POST(request) {
  try {
    const body = await request.json();
    const { path, mime_type } = body;

    if (!mime_type) {
      return NextResponse.json({ error: "mime_type is required." }, { status: 400 });
    }

    // Images count as 1 page
    if (mime_type.startsWith("image/")) {
      return NextResponse.json({ pages: 1 });
    }

    if (mime_type === "application/pdf") {
      if (!path) {
        return NextResponse.json({ pages: 1 });
      }

      // Read PDF buffer from Supabase storage using secret key
      if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
        const cookieStore = await cookies();
        const supabase = createSupabaseServer(cookieStore);

        const { data: fileBlob, error: dlErr } = await supabase.storage
          .from("uploads")
          .download(path);

        if (dlErr || !fileBlob) {
          return NextResponse.json(
            { error: "Could not read uploaded PDF file." },
            { status: 400 }
          );
        }

        const arrayBuffer = await fileBlob.arrayBuffer();
        const pages = await countPdfPages(arrayBuffer);
        return NextResponse.json({ pages });
      } else {
        // Fallback if DB credentials are not yet configured in local test
        return NextResponse.json({ pages: 1 });
      }
    }

    return NextResponse.json({ pages: 1 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to count PDF pages." },
      { status: 400 }
    );
  }
}
