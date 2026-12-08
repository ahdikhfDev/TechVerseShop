import type { NextRequest } from "next/server";
import { fail, ok, parseBody } from "@/lib/api";
import { guard } from "@/lib/auth/guard";
import { lessonProgressSchema } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { canAccessProduct } from "@/lib/access";
import { AppError } from "@/lib/errors";
import { newId } from "@/lib/ids";

export async function POST(req: NextRequest) {
  try {
    const session = await guard(req);
    if (!session) throw new AppError("UNAUTHORIZED");
    const input = await parseBody(req, lessonProgressSchema);
    const lesson = await prisma.lesson.findUnique({
      where: { id: input.lessonId },
      include: { module: { include: { product: true } } },
    });
    if (!lesson) throw new AppError("NOT_FOUND");
    const product = lesson.module.product;
    const allowed = await canAccessProduct(
      { userId: session.user.id, email: session.user.email },
      { id: product.id, includedInSubscription: product.includedInSubscription },
    );
    if (!allowed) throw new AppError("SUBSCRIPTION_REQUIRED");

    if (input.completed) {
      await prisma.lessonProgress.upsert({
        where: { userId_lessonId: { userId: session.user.id, lessonId: lesson.id } },
        create: { id: newId(), userId: session.user.id, lessonId: lesson.id },
        update: {},
      });
    } else {
      await prisma.lessonProgress.deleteMany({
        where: { userId: session.user.id, lessonId: lesson.id },
      });
    }
    const completedIds = await prisma.lessonProgress.findMany({
      where: { userId: session.user.id, lesson: { module: { productId: product.id } } },
      select: { lessonId: true },
    });
    return ok({ completedLessonIds: completedIds.map((row) => row.lessonId) }, req);
  } catch (error) {
    return fail(error, req);
  }
}
