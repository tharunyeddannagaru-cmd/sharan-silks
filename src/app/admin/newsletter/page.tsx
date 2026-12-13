import React from "react";
import { Download } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminNewsletterPage() {
  const { session, supabase } = await requireAdminPage();
  const { data: subs } = await supabase
    .from("newsletter_subscribers")
    .select("*")
    .order("subscribed_at", { ascending: false });

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Newsletter Subscribers</h1>
            <p className="text-xs text-[#6B5650]">Export and manage Royal Loom Journal subscribers</p>
          </div>
          <a
            href="/api/admin/reports/export?type=newsletter"
            className="inline-flex items-center gap-2 rounded-lg bg-[#350B0D] px-4 py-2 text-xs font-bold uppercase text-[#E6C58B]"
          >
            <Download className="h-4 w-4" />
            Export Subscribers CSV
          </a>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#C69A50]/30 bg-[#F4EADF] text-[#350B0D]">
              <tr>
                <th className="p-3.5">Email</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Subscribed Date</th>
              </tr>
            </thead>
            <tbody>
              {(subs ?? []).map((s) => (
                <tr key={s.id} className="border-b border-[#F4EADF]">
                  <td className="p-3.5 font-semibold">{s.email}</td>
                  <td className="p-3.5 uppercase">{s.status}</td>
                  <td className="p-3.5">{new Date(s.subscribed_at).toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
              {(subs ?? []).length === 0 && (
                <tr>
                  <td colSpan={3} className="p-8 text-center text-[#6B5650]">
                    No subscribers yet.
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
