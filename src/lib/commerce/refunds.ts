import { prisma, transaction } from "../db";
import { AppError } from "../errors";
import { audit } from "../audit";
import { enqueueEmail } from "../email";
import { revokeOrderAccess } from "../access";

export async function approveRefund(refundId: string, actorUserId: string, notes?: string) {
  const refund = await prisma.refund.findUnique({ where: { id: refundId } });
  if (!refund) throw new AppError("NOT_FOUND");
  if (refund.status === "processed") return refund;
  if (refund.status === "rejected") throw new AppError("REFUND_NOT_ALLOWED");
  return prisma.refund.update({
    where: { id: refundId },
    data: {
      status: "approved",
      approvedByUserId: actorUserId,
      decidedAt: new Date(),
      notes: notes ?? refund.notes,
    },
  });
}

export async function rejectRefund(refundId: string, actorUserId: string, notes: string) {
  const refund = await prisma.refund.findUnique({ where: { id: refundId } });
  if (!refund) throw new AppError("NOT_FOUND");
  if (refund.status === "processed") throw new AppError("REFUND_NOT_ALLOWED");
  const updated = await prisma.refund.update({
    where: { id: refundId },
    data: {
      status: "rejected",
      approvedByUserId: actorUserId,
      decidedAt: new Date(),
      notes,
    },
  });
  await audit({
    actorUserId,
    action: "refund.reject",
    entityType: "refund",
    entityId: refundId,
    after: { reason: notes },
  });
  return updated;
}

export async function processRefund(refundId: string, actorUserId: string, notes?: string) {
  const result = await transaction(async (tx) => {
    const refund = await tx.refund.findUnique({
      where: { id: refundId },
      include: { payment: true, order: true },
    });
    if (!refund) throw new AppError("NOT_FOUND");
    if (refund.status === "processed") return { refund, already: true, full: false };
    if (refund.status === "rejected") throw new AppError("REFUND_NOT_ALLOWED");

    const processed = await tx.refund.aggregate({
      where: {
        paymentId: refund.paymentId,
        status: "processed",
        id: { not: refund.id },
      },
      _sum: { amount: true },
    });
    const alreadyRefunded = processed._sum.amount ?? 0;
    if (alreadyRefunded + refund.amount > refund.payment.amount) {
      throw new AppError("REFUND_EXCEEDS_PAYMENT");
    }
    const totalRefunded = alreadyRefunded + refund.amount;
    const full = totalRefunded >= refund.payment.amount;
    const now = new Date();

    const updated = await tx.refund.update({
      where: { id: refund.id },
      data: {
        status: "processed",
        approvedByUserId: refund.approvedByUserId ?? actorUserId,
        processedByUserId: actorUserId,
        decidedAt: refund.decidedAt ?? now,
        processedAt: now,
        notes: notes ?? refund.notes,
      },
    });
    await tx.payment.update({
      where: { id: refund.paymentId },
      data: { status: full ? "refunded" : "partially_refunded" },
    });
    await tx.order.update({
      where: { id: refund.orderId },
      data: { status: full ? "refunded" : "partially_refunded" },
    });
    if (full) {
      await revokeOrderAccess(tx, refund.orderId, "Refund diproses");
    }
    await audit(
      {
        actorUserId,
        action: "refund.process",
        entityType: "refund",
        entityId: refund.id,
        after: { amount: refund.amount, full, orderNumber: refund.order.orderNumber },
      },
      tx,
    );
    return { refund: updated, already: false, full, order: refund.order, totalRefunded };
  });

  if (!result.already && result.order) {
    await enqueueEmail({
      to: result.order.email,
      template: "refund_processed",
      userId: result.order.userId,
      orderId: result.order.id,
      data: {
        name: result.order.name,
        orderNumber: result.order.orderNumber,
        reason: notes ?? result.refund.reason,
      },
    }).catch(() => undefined);
    await audit({
      actorUserId,
      action: "refund.email_queued",
      entityType: "order",
      entityId: result.order.id,
      after: { refundId },
    });
  }
  return result;
}

export async function refundSummary(orderId: string) {
  const refunds = await prisma.refund.findMany({
    where: { orderId },
    orderBy: { createdAt: "desc" },
  });
  return {
    refunds,
    refunded: refunds.filter((r) => r.status === "processed").reduce((sum, r) => sum + r.amount, 0),
  };
}
