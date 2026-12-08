import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { addDays, formatDateTime, startOfJakartaDay } from "@/lib/date";

function csvCell(value: unknown): string {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session || (session.user.role !== "admin" && session.user.role !== "support")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const daysParam = Number(req.nextUrl.searchParams.get("days") ?? "30");
  const days = [7, 30, 90].includes(daysParam) ? daysParam : 30;
  const since = startOfJakartaDay(addDays(new Date(), -(days - 1)));

  const orders = await prisma.order.findMany({
    where: {
      createdAt: { gte: since },
      status: { in: ["fulfilled", "partially_refunded", "refunded"] },
    },
    include: {
      items: true,
      payments: { where: { status: "paid" }, take: 1 },
      refunds: { where: { status: "processed" } },
    },
    orderBy: { createdAt: "asc" },
  });

  const header = [
    "order_number",
    "created_at_wib",
    "email",
    "name",
    "status",
    "items",
    "subtotal",
    "discount",
    "total",
    "refunded",
    "method",
    "item_titles",
  ];
  const rows = orders.map((order) => {
    const refunded = order.refunds.reduce((sum, refund) => sum + refund.amount, 0);
    return [
      order.orderNumber,
      formatDateTime(order.createdAt),
      order.email,
      order.name,
      order.status,
      order.items.length,
      order.subtotal,
      order.discountTotal,
      order.total,
      refunded,
      order.payments[0]?.method ?? "",
      order.items.map((item) => item.titleSnapshot).join(" | "),
    ]
      .map(csvCell)
      .join(",");
  });

  const csv = `\uFEFF${header.join(",")}\n${rows.join("\n")}\n`;
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="techverse-orders-${days}d.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
