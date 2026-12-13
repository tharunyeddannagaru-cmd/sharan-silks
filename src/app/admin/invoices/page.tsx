import React from "react";
import { FileDown } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatINR } from "@/lib/types/database";

export const dynamic = "force-dynamic";

export default async function AdminInvoicesPage() {
  const { session, supabase } = await requireAdminPage();

  const { data: invoices } = await supabase
    .from("invoices")
    .select("*, orders(order_number, customer_name, customer_email)")
    .order("invoice_date", { ascending: false });

  return (
    <AdminShell adminEmail={session.email} roles={session.roles}>
      <div className="space-y-6">
        <div>
          <h1 className="font-heritage text-3xl font-bold text-[#350B0D]">Invoice Management</h1>
          <p className="text-xs text-[#6B5650]">Auto-numbered tax invoices with PDF download & print support</p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#C69A50]/35 bg-white luxury-shadow">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#C69A50]/30 bg-[#F4EADF] text-[#350B0D]">
              <tr>
                <th className="p-3.5">Invoice No</th>
                <th className="p-3.5">Order Ref</th>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Grand Total</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">PDF</th>
              </tr>
            </thead>
            <tbody>
              {(invoices ?? []).map((inv) => {
                const ord = inv.orders as unknown as {
                  order_number?: string;
                  customer_name?: string;
                  customer_email?: string;
                } | null;
                return (
                  <tr key={inv.id} className="border-b border-[#F4EADF]">
                    <td className="p-3.5 font-mono font-bold text-[#350B0D]">{inv.invoice_number}</td>
                    <td className="p-3.5 font-semibold">{ord?.order_number}</td>
                    <td className="p-3.5">
                      {ord?.customer_name}
                      <span className="block text-[10px] text-[#6B5650]">{ord?.customer_email}</span>
                    </td>
                    <td className="p-3.5">{new Date(inv.invoice_date).toLocaleDateString("en-IN")}</td>
                    <td className="p-3.5 font-bold">{formatINR(Number(inv.grand_total))}</td>
                    <td className="p-3.5 uppercase font-semibold">{inv.status}</td>
                    <td className="p-3.5 text-right">
                      <a
                        href={`/api/invoices/${inv.id}/pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded bg-[#350B0D] px-3 py-1.5 text-[#E6C58B]"
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        Download PDF
                      </a>
                    </td>
                  </tr>
                );
              })}
              {(invoices ?? []).length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[#6B5650]">
                    Invoices are generated automatically when orders are placed.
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
