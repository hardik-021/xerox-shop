/**
 * app/api/upload-url/route.js
 *
 * POST /api/upload-url
 * Generates signed upload URL for a customer file directly to the private `uploads` bucket.
 * Enforces:
 * - Rate limit: 20 upload links per hour per IP.
 * - File size <= 20 MB (refuses 25 MB files).
 * - MIME types: PDF, JPG, PNG, WEBP.
 * - Stores unattached record in `order_files` table with 24-hour expiration.
 */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { checkRateLimit, getClientIp } from "../../../lib/rate-limit.js";
import { createSupabaseServer, hasSupabaseConfig } from "../../../lib/supabase-server.js";

const ALLOWED_MIME = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 20 * 1024 * 1024; // 20 MB

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    const rateCheck = await checkRateLimit(`upload:${ip}`, 20, 3600000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: "Too many upload requests. Please try again later." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { file_name, file_size, mime_type, field_key = "file" } = body;

    if (!file_name || !file_size || !mime_type) {
      return NextResponse.json(
        { error: "file_name, file_size, and mime_type are required." },
        { status: 400 }
      );
    }

    // 20 MB Size check
    if (file_size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 20 MB limit. Please choose a smaller file." },
        { status: 400 }
      );
    }

    // MIME type check
    if (!ALLOWED_MIME.includes(mime_type.toLowerCase())) {
      return NextResponse.json(
        { error: "Only PDF, JPG, PNG, and WebP files are allowed." },
        { status: 400 }
      );
    }

    const cleanName = file_name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uniquePrefix = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const storagePath = `files/${uniquePrefix}_${cleanName}`;
    const deleteAfter = new Date(Date.now() + 24 * 3600 * 1000).toISOString();

    let fileId = uniquePrefix;
    let uploadUrl = null;

    if (hasSupabaseConfig()) {
      const cookieStore = await cookies();
      const supabase = createSupabaseServer(cookieStore);

      // Create signed upload URL in 'uploads' private bucket (15 minutes expiry)
      const { data: signedData, error: signErr } = await supabase.storage
        .from("uploads")
        .createSignedUploadUrl(storagePath);

      if (signErr) {
        return NextResponse.json(
          { error: "Failed to generate upload URL. Check bucket permissions." },
          { status: 500 }
        );
      }

      uploadUrl = signedData?.signedUrl;

      // Insert unattached record in order_files table using actual schema columns
      const { data: fileRow, error: dbErr } = await supabase
        .from("order_files")
        .insert({
          field_key,
          file_path: storagePath,
          file_name: cleanName,
          file_size: file_size,
          mime_type: mime_type.toLowerCase(),
          delete_after: deleteAfter,
        })
        .select("id")
        .single();

      if (dbErr) {
        return NextResponse.json(
          { error: `Failed to register upload record: ${dbErr.message}` },
          { status: 500 }
        );
      }

      if (fileRow) {
        fileId = fileRow.id;
      }
    }

    return NextResponse.json({
      ok: true,
      file_id: fileId,
      upload_url: uploadUrl,
      path: storagePath,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Upload request failed. Please try again." },
      { status: 500 }
    );
  }
}
