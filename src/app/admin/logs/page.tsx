import React from "react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminActivityLogsPage() {
  const { session, supabase } = await requireAdminPage("logs");

  const { data: logs } = await supabase
    .from("admin_activity_logs")
    .select("*, profiles(email, full_name)")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <div className="space-y-6">
        <div>
          <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Admin Activity Logs</h1>
          <p className="text-xs text-[#6B5650]">
            Immutable audit trail of product, order, inventory, refund, coupon, CMS, and role updates
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#C69A50]/30 bg-[#F4EADF] text-[#350B0D]">
              <tr>
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">Admin</th>
                <th className="p-3.5">Module</th>
                <th className="p-3.5">Action</th>
                <th className="p-3.5">Record ID</th>
                <th className="p-3.5">Details / Diff</th>
              </tr>
            </thead>
            <tbody>
              {(logs ?? []).map((log) => {
                const admin = log.profiles as unknown as { email?: string; full_name?: string } | null;
                return (
                  <tr key={log.id} className="border-b border-[#F4EADF]">
                    <td className="p-3.5 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString("en-IN")}
                    </td>
                    <td className="p-3.5 font-semibold text-[#350B0D]">
                      {admin?.email || log.admin_user_id?.slice(0, 8) || "System"}
                    </td>
                    <td className="p-3.5 uppercase">{log.module || log.entity_type}</td>
                    <td className="p-3.5 font-semibold">{log.action}</td>
                    <td className="p-3.5 font-mono text-[10px]">{log.entity_id || "—"}</td>
                    <td className="p-3.5 max-w-sm truncate font-mono text-[10px] text-[#6B5650]">
                      {JSON.stringify(log.updated_value || log.details || {})}
                    </td>
                  </tr>
                );
              })}
              {(logs ?? []).length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#6B5650]">
                    No admin activities logged yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
