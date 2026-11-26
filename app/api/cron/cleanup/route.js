/**
 * app/api/cron/cleanup/route.js
 *
 * GET / POST /api/cron/cleanup
 * Automated retention cleanup job per Architecture.md:
 * - Protected by CRON_SECRET.
 * - Deletes:
 *   1. Files past delete_after (delete_after < now).
 *   2. Files belonging to orders collected over 24 hours ago.
 *   3. Unattached uploads older than 24 hours (order_id is null and created_at < now - 24h).
 * - Batched deletion: removes paths from storage bucket `uploads` in chunks
 *   to stay well within Cloudflare Worker subrequest limits.
 * - Updates order_files: sets deleted_at = now() and clears path.
 * - Orders, bills, and payments are NEVER deleted.
 */
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServer } from "../../../../lib/supabase-server.js";

const BATCH_SIZE = 40; // well under 50 subrequests limit

export async function GET(request) {
  return handleCleanup(request);
}

export async function POST(request) {
  return handleCleanup(request);
}

async function handleCleanup(request) {
  try {
    // 1. Verify CRON_SECRET
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = request.headers.get("authorization") || "";
    const xCronSecret = request.headers.get("x-cron-secret") || "";
    const { searchParams } = new URL(request.url);
    const querySecret = searchParams.get("secret") || "";

    const providedSecret =
      authHeader.replace(/^Bearer\s+/i, "") || xCronSecret || querySecret;

    if (cronSecret && providedSecret !== cronSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const cookieStore = await cookies();
    const supabase = createSupabaseServer(cookieStore);
    const now = new Date();
    const nowIso = now.toISOString();
    const twentyFourHoursAgoIso = new Date(now.getTime() - 24 * 3600 * 1000).toISOString();

    // 2. Query expired files past delete_after
    const { data: expiredFiles, error: expErr } = await supabase
      .from("order_files")
      .select("id, file_path, delete_after, order_id")
      .is("deleted_at", null)
      .lt("delete_after", nowIso)
      .limit(200);

    // 3. Query unattached uploads older than 24 hours
    const { data: unattachedFiles, error: unattachedErr } = await supabase
      .from("order_files")
      .select("id, file_path, created_at, order_id")
      .is("deleted_at", null)
      .is("order_id", null)
      .lt("created_at", twentyFourHoursAgoIso)
      .limit(200);

    // 4. Query files of collected orders completed > 24 hours ago
    const { data: collectedOrders, error: colErr } = await supabase
      .from("orders")
      .select("id, completed_at, status")
      .eq("status", "collected")
      .lt("completed_at", twentyFourHoursAgoIso)
      .limit(200);

    let collectedOrderFiles = [];
    if (collectedOrders && collectedOrders.length > 0) {
      const orderIds = collectedOrders.map((o) => o.id);
      const { data: colFiles } = await supabase
        .from("order_files")
        .select("id, file_path, order_id")
        .is("deleted_at", null)
        .in("order_id", orderIds)
        .limit(200);

      collectedOrderFiles = colFiles || [];
    }

    // Merge and deduplicate files to purge
    const fileMap = new Map();
    [...(expiredFiles || []), ...(unattachedFiles || []), ...collectedOrderFiles].forEach(
      (f) => {
        if (f.file_path && !fileMap.has(f.id)) {
          fileMap.set(f.id, f);
        }
      }
    );

    const filesToPurge = Array.from(fileMap.values());
    const pathsToRemove = filesToPurge
      .map((f) => f.file_path)
      .filter((p) => p && typeof p === "string");

    let deletedFromStorageCount = 0;

    // Batched deletion from Supabase Storage (uploads bucket)
    for (let i = 0; i < pathsToRemove.length; i += BATCH_SIZE) {
      const chunk = pathsToRemove.slice(i, i + BATCH_SIZE);
      const { error: storageErr } = await supabase.storage
        .from("uploads")
        .remove(chunk);

      if (!storageErr) {
        deletedFromStorageCount += chunk.length;
      }
    }

    // Update order_files in DB: set deleted_at = nowIso
    if (filesToPurge.length > 0) {
      const fileIds = filesToPurge.map((f) => f.id);
      for (let i = 0; i < fileIds.length; i += BATCH_SIZE) {
        const idChunk = fileIds.slice(i, i + BATCH_SIZE);
        await supabase
          .from("order_files")
          .update({
            deleted_at: nowIso,
            file_path: "expired",
          })
          .in("id", idChunk);
      }
    }

    return NextResponse.json({
      ok: true,
      cleaned_count: filesToPurge.length,
      storage_deleted_count: deletedFromStorageCount,
      timestamp: nowIso,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Cleanup job failed", details: err?.message || String(err) },
      { status: 500 }
    );
  }
}
