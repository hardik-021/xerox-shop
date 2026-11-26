/**
 * app/api/owner/orders/[id]/file/route.js
 *
 * GET /api/owner/orders/[id]/file?file_id=<uuid>
 * Generates a signed download URL for an uploaded customer file or screenshot proof.
 * Checks delete_after and refuses expired files per Architecture.md.
 * Requires authenticated owner session.
 */
import { NextResponse } from "next/server";
import { requireOwner } from "../../../../../../lib/auth.js";
import { isFileExpired } from "../../../../../../lib/owner-orders.js";

export async function GET(request, { params }) {
  try {
    const { supabase } = await requireOwner();
    const { searchParams } = new URL(request.url);
    const fileId = searchParams.get("file_id");

    if (!fileId) {
      return NextResponse.json({ error: "Missing file_id" }, { status: 400 });
    }

    const { data: file, error: fileErr } = await supabase
      .from("order_files")
      .select("*")
      .eq("id", fileId)
      .maybeSingle();

    if (fileErr || !file) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    // Check retention expiry
    if (isFileExpired(file)) {
      return NextResponse.json(
        { error: "This file has expired and is no longer available.", expired: true },
        { status: 410 }
      );
    }

    // Generate signed download URL (300 seconds / 5 mins valid)
    const { data: signedData, error: signErr } = await supabase.storage
      .from("uploads")
      .createSignedUrl(file.file_path, 300, {
        download: file.file_name || true,
      });

    if (signErr || !signedData?.signedUrl) {
      return NextResponse.json(
        { error: "Failed to generate download URL" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      download_url: signedData.signedUrl,
      file_name: file.file_name,
    });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Download request failed" }, { status: 500 });
  }
}
