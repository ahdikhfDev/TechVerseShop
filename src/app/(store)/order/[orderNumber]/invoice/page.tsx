import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Brand } from "@/components/brand";
import { PrintButton } from "@/components/store/print-button";
import { OrderAccessForm } from "@/components/store/order-access-form";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/auth/session";
import { hasOrderAccessFromCookies } from "@/lib/auth/order-access";
import { prisma } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/date";
import { formatIDR } from "@/lib/money";
import { humanStatus } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Invoice", robots: { index: false } };

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true, payments: { orderBy: { attempt: "desc" } } },
  });
  if (!order) notFound();

  const user = await getCurrentUser();
  const staff = user?.role === "admin" || user?.role === "support";
  const allowed =
    staff ||
    (await hasOrderAccessFromCookies(orderNumber)) ||
    Boolean(user && (order.userId === user.id || order.email.toLowerCase() === user.email.toLowerCase()));

  if (!allowed) {
    return (
      <div className="container-page py-14">
        <div className="mx-auto max-w-md rounded-[1.4rem] border border-line bg-white p-7">
          <h1 className="text-2xl font-bold tracking-tight">Invoice {orderNumber}</h1>
          <OrderAccessForm orderNumber={orderNumber} />
        </div>
      </div>
    );
  }

  const paid = order.payments.find((payment) => payment.status === "paid");
  const isFinal = order.status === "fulfilled" || order.status === "refunded" || order.status === "partially_refunded";

  return (
    <div className="container-page py-8">
      <div className="mx-auto max-w-3xl">
        <div className="no-print mb-4 flex items-center justify-between">
          <Link href={`/order/${order.orderNumber}`} className="text-[12px] font-semibold text-muted hover:text-ink">
            ← Kembali ke pesanan
          </Link>
          <PrintButton />
        </div>

        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex items-start justify-between gap-6 border-b border-line p-7">
            <div>
              <Brand />
              <p className="mt-3 text-[11px] leading-relaxed text-muted">
                TechVerse · Produk digital untuk kreator
                <br />
                Jakarta, Indonesia · support@techverse.local
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-[28px] font-bold tracking-tight">INVOICE</p>
              <p className="mt-1 font-mono text-[12px] font-semibold">{order.orderNumber}</p>
              <p className="mt-1 text-[11px] text-muted">{formatDate(order.createdAt, "d MMMM yyyy")}</p>
              <div className="mt-2 flex justify-end">
                <Badge variant={isFinal ? "green" : "amber"}>{isFinal ? "LUNAS" : humanStatus(order.status).toUpperCase()}</Badge>
              </div>
            </div>
          </div>

          <div className="grid gap-6 border-b border-line p-7 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Ditagihkan kepada</p>
              <p className="mt-2 text-[13.5px] font-semibold">{order.name}</p>
              <p className="text-[12px] text-muted">{order.email}</p>
              {order.phone ? <p className="text-[12px] text-muted">{order.phone}</p> : null}
            </div>
            <div className="sm:text-right">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Info pembayaran</p>
              <p className="mt-2 text-[12px]">
                Metode: <strong>{paid?.method ?? "Midtrans"}</strong>
              </p>
              <p className="text-[12px] text-muted">
                Dibayar: {paid?.paidAt ? formatDateTime(paid.paidAt) : "Belum dibayar"}
              </p>
              <p className="text-[12px] text-muted">Mata uang: IDR</p>
            </div>
          </div>

          <div className="p-7">
            <table className="w-full text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-[10px] uppercase tracking-[0.14em] text-muted">
                  <th className="pb-2 font-semibold">Deskripsi</th>
                  <th className="pb-2 text-right font-semibold">Harga</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id} className="border-b border-line/70">
                    <td className="py-3">
                      <p className="font-semibold">{item.titleSnapshot}</p>
                      <p className="text-[11px] text-muted">
                        {item.itemType === "plan" ? "Langganan All-Access" : "Produk digital · akses permanen"}
                      </p>
                    </td>
                    <td className="py-3 text-right font-medium">{formatIDR(item.price - item.discount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="ml-auto mt-4 w-full max-w-xs space-y-2 text-[12.5px]">
              <div className="flex justify-between">
                <span className="text-muted">Subtotal</span>
                <span>{formatIDR(order.subtotal)}</span>
              </div>
              {order.discountTotal > 0 ? (
                <div className="flex justify-between">
                  <span className="text-muted">Diskon</span>
                  <span>-{formatIDR(order.discountTotal)}</span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-line pt-2 font-semibold">
                <span>Total</span>
                <span className="font-display text-[18px] font-bold">{formatIDR(order.total)}</span>
              </div>
            </div>

            <div className="mt-8 rounded-xl bg-mist p-4 text-[10.5px] leading-relaxed text-muted">
              <p className="font-semibold text-ink">Catatan</p>
              <p className="mt-1">
                Invoice ini dibuat otomatis dan sah tanpa tanda tangan. Produk digital tidak
                dikenakan pengiriman. Simpan invoice ini sebagai bukti pembelian. Refund mengikuti
                kebijakan yang berlaku di /refund.
              </p>
              <p className="mt-2">TechVerse · NPWP demo 00.000.000.0-000.000 · Jakarta, Indonesia</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
