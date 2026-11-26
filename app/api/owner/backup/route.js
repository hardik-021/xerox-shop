/**
 * app/api/owner/backup/route.js
 *
 * GET  /api/owner/backup - Download backup JSON or sales CSV, and log to backup_log.
 * POST /api/owner/backup - Record backup event and return status.
 */
import { NextResponse } from "next/server";
import { requireOwner } from "../../../../lib/auth.js";
import { formatBackupJson, generateSalesCsv } from "../../../../lib/backup.js";
import { isBackupStale } from "../../../../lib/retention.js";
import { DEFAULT_SETTINGS, DEFAULT_CATEGORIES } from "../../../../lib/catalog.js";

export async function GET(request) {
  try {
    const { supabase } = await requireOwner();
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format");
    const checkStatusOnly = searchParams.get("status") === "1";

    // Fetch latest backup log
    const { data: latestLogs } = await supabase
      .from("backup_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5);

    const latestBackupDate = latestLogs && latestLogs[0] ? latestLogs[0].created_at : null;
    const staleness = isBackupStale(latestBackupDate);

    if (checkStatusOnly) {
      return NextResponse.json({
        ok: true,
        last_backup: latestBackupDate,
        is_stale: staleness.isStale,
        days_ago: staleness.daysAgo,
      });
    }

    // Fetch all database tables (catalog + orders + settings)
    const [
      { data: services },
      { data: categories },
      { data: options },
      { data: fields },
      { data: settingsData },
      { data: orders },
    ] = await Promise.all([
      supabase.from("services").select("*"),
      supabase.from("service_categories").select("*"),
      supabase.from("service_options").select("*"),
      supabase.from("service_fields").select("*"),
      supabase.from("settings").select("*").limit(1).maybeSingle(),
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
    ]);

    const settings = settingsData || DEFAULT_SETTINGS;
    const dateStr = new Date().toISOString().split("T")[0];

    // Log manual backup to backup_log table
    try {
      await supabase.from("backup_log").insert({
        kind: "manual",
        status: "ok",
        created_at: new Date().toISOString(),
        note: format === "csv" ? "Sales CSV download" : "Manual JSON backup download",
      });
    } catch {
      // Ignore if backup_log table not present yet
    }

    // Format 1: Sales CSV
    if (format === "csv") {
      const csv = generateSalesCsv(orders || []);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="sales_chamunda_${dateStr}.csv"`,
        },
      });
    }

    // Format 2: Full System JSON
    const backupData = formatBackupJson({
      services: services || [],
      categories: categories || DEFAULT_CATEGORIES,
      options: options || [],
      fields: fields || [],
      settings,
      orders: orders || [],
      backupLogs: latestLogs || [],
    });

    const jsonString = JSON.stringify(backupData, null, 2);

    return new NextResponse(jsonString, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="backup_chamunda_${dateStr}.json"`,
      },
    });
  } catch (err) {
    if (err?.redirectTo) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Backup generation failed" }, { status: 500 });
  }
}
