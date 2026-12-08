import { prisma } from "./db";
import { getSettings } from "./settings";
import { enqueueEmail } from "./email";
import { formatDate } from "./date";
import { audit } from "./audit";

/** Expire subscriptions after period end + grace. Access checks still rely on dates. */
export async function expireSubscriptions(now = new Date()): Promise<number> {
  const settings = await getSettings();
  const graceMs = settings.graceDays * 86_400_000;
  const candidates = await prisma.subscription.findMany({
    where: {
      status: { in: ["active", "cancelled"] },
      currentPeriodEnd: { lt: new Date(now.getTime() - graceMs) },
    },
    include: { user: true, plan: true },
    take: 100,
  });
  let count = 0;
  for (const subscription of candidates) {
    const changed = await prisma.subscription.updateMany({
      where: { id: subscription.id, status: { in: ["active", "cancelled"] } },
      data: { status: "expired" },
    });
    if (!changed.count) continue;
    count += 1;
    await audit({
      action: "subscription.expire",
      entityType: "subscription",
      entityId: subscription.id,
      after: { userId: subscription.userId, periodEnd: subscription.currentPeriodEnd },
    });
    await enqueueEmail({
      to: subscription.user.email,
      template: "subscription_expired",
      userId: subscription.userId,
      data: { name: subscription.user.name, planName: subscription.plan.name },
    }).catch(() => undefined);
  }
  return count;
}

/** H-3 and H-1 reminders, deduped by checking recent email logs. */
export async function sendSubscriptionReminders(now = new Date()): Promise<number> {
  const settings = await getSettings();
  if (!settings.subscriptionReminderH3 && !settings.subscriptionReminderH1) return 0;
  const soon = new Date(now.getTime() + 3.2 * 86_400_000);
  const subscriptions = await prisma.subscription.findMany({
    where: { status: "active", currentPeriodEnd: { gt: now, lte: soon } },
    include: { user: true, plan: true },
    take: 100,
  });
  let sent = 0;
  for (const subscription of subscriptions) {
    const daysLeft = Math.ceil((subscription.currentPeriodEnd.getTime() - now.getTime()) / 86_400_000);
    if (daysLeft > 3 && !settings.subscriptionReminderH3) continue;
    if (daysLeft < 1 && !settings.subscriptionReminderH1) continue;
    const recent = await prisma.emailLog.findFirst({
      where: {
        userId: subscription.userId,
        template: "subscription_reminder",
        createdAt: { gte: new Date(now.getTime() - 2.5 * 86_400_000) },
      },
      select: { id: true },
    });
    if (recent) continue;
    await enqueueEmail({
      to: subscription.user.email,
      template: "subscription_reminder",
      userId: subscription.userId,
      data: {
        name: subscription.user.name,
        planName: subscription.plan.name,
        periodEnd: `${formatDate(subscription.currentPeriodEnd, "d MMM yyyy")}`,
      },
    });
    sent += 1;
  }
  return sent;
}

export async function activeSubscriptionFor(userId: string, now = new Date()) {
  return prisma.subscription.findFirst({
    where: {
      userId,
      status: { in: ["active", "cancelled"] },
      currentPeriodEnd: { gt: now },
    },
    include: { plan: true },
    orderBy: { currentPeriodEnd: "desc" },
  });
}

export async function cancelSubscription(userId: string, subscriptionId: string) {
  const subscription = await prisma.subscription.findFirst({
    where: { id: subscriptionId, userId },
  });
  if (!subscription) return null;
  const updated = await prisma.subscription.update({
    where: { id: subscription.id },
    data: { cancelAtPeriodEnd: true, status: "cancelled", cancelledAt: new Date() },
  });
  await audit({
    actorUserId: userId,
    action: "subscription.cancel",
    entityType: "subscription",
    entityId: subscription.id,
  });
  return updated;
}
