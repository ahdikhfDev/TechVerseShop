import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Circle,
  Clock3,
  Lock,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LessonCompleteToggle } from "@/components/store/lesson-complete-toggle";
import { requireUser } from "@/lib/auth/session";
import { canAccessProduct } from "@/lib/access";
import { prisma } from "@/lib/db";
import { richText } from "@/lib/sanitize";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Course", robots: { index: false } };

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lesson?: string }>;
}) {
  const user = await requireUser();
  const { slug } = await params;
  const { lesson: lessonSlug } = await searchParams;

  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      modules: {
        orderBy: { sortOrder: "asc" },
        include: { lessons: { orderBy: { sortOrder: "asc" } } },
      },
    },
  });
  if (!product || product.kind !== "course") notFound();

  const allowed = await canAccessProduct(
    { userId: user.id, email: user.email },
    { id: product.id, includedInSubscription: product.includedInSubscription },
  );

  if (!allowed) {
    return (
      <div className="container-page py-14">
        <div className="mx-auto max-w-lg overflow-hidden rounded-[1.4rem] border border-line bg-white">
          { }
          <img src={product.coverUrl} alt="" className="aspect-[3/1] w-full object-cover" />
          <div className="p-7 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">
              <Lock className="size-6" />
            </span>
            <h1 className="mt-4 text-2xl font-bold tracking-tight">{product.title}</h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              Course ini belum ada di library kamu. Beli produknya, atau aktifkan All-Access untuk
              membuka seluruh course.
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Button asChild className="flex-1">
                <Link href={`/produk/${product.slug}`}>Lihat produk</Link>
              </Button>
              <Button asChild variant="outline" className="flex-1">
                <Link href="/all-access">
                  <Sparkles /> All-Access
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const lessons = product.modules.flatMap((module) =>
    module.lessons.map((lesson) => ({ ...lesson, moduleTitle: module.title, moduleId: module.id })),
  );
  const selected =
    lessons.find((lesson) => lesson.slug === lessonSlug) ?? lessons[0] ?? null;

  const progress = await prisma.lessonProgress.findMany({
    where: {
      userId: user.id,
      lesson: { module: { productId: product.id } },
    },
    select: { lessonId: true },
  });
  const completed = new Set(progress.map((row) => row.lessonId));
  const percent = lessons.length ? Math.round((completed.size / lessons.length) * 100) : 0;
  const selectedIndex = selected ? lessons.findIndex((lesson) => lesson.id === selected.id) : -1;
  const previous = selectedIndex > 0 ? lessons[selectedIndex - 1] : null;
  const next = selectedIndex >= 0 && selectedIndex < lessons.length - 1 ? lessons[selectedIndex + 1] : null;

  return (
    <div className="container-page py-8">
      <nav className="flex items-center gap-1.5 text-[11.5px] text-muted">
        <Link href="/library" className="hover:text-ink">Library</Link>
        <ChevronRight className="size-3" />
        <span className="truncate text-ink">{product.title}</span>
      </nav>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          { }
          <img src={product.coverUrl} alt="" className="hidden h-16 w-24 rounded-xl object-cover sm:block" />
          <div>
            <Badge>{product.modules.length} modul · {lessons.length} lesson</Badge>
            <h1 className="mt-2 text-[26px] font-bold leading-tight tracking-tight md:text-[32px]">
              {product.title}
            </h1>
            <p className="mt-1 text-[12px] text-muted">
              Progres kamu {completed.size}/{lessons.length} lesson · {percent}%
            </p>
          </div>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href={`/produk/${product.slug}`}>Detail produk</Link>
        </Button>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-mist">
        <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${percent}%` }} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[300px_1fr]">
        <aside className="lg:sticky lg:top-32 lg:self-start">
          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            <div className="border-b border-line bg-mist/60 px-4 py-3">
              <p className="flex items-center gap-1.5 text-[12px] font-bold">
                <BookOpen className="size-3.5" /> Kurikulum
              </p>
            </div>
            <div className="max-h-[540px] overflow-y-auto">
              {product.modules.map((module, moduleIndex) => (
                <div key={module.id}>
                  <p className="bg-mist/30 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                    {moduleIndex + 1}. {module.title}
                  </p>
                  <ul>
                    {module.lessons.map((lesson) => {
                      const active = selected?.id === lesson.id;
                      const done = completed.has(lesson.id);
                      return (
                        <li key={lesson.id}>
                          <Link
                            href={`/library/${product.slug}?lesson=${lesson.slug}`}
                            className={cn(
                              "flex items-center gap-2.5 px-4 py-2.5 text-[12px] transition",
                              active ? "bg-brand-soft/60 font-semibold text-brand" : "hover:bg-mist/60",
                            )}
                          >
                            {done ? (
                              <Check className="size-3.5 shrink-0 text-emerald-600" />
                            ) : active ? (
                              <PlayCircle className="size-3.5 shrink-0" />
                            ) : (
                              <Circle className="size-3.5 shrink-0 text-muted/50" />
                            )}
                            <span className="min-w-0 flex-1 truncate">{lesson.title}</span>
                            <span className="shrink-0 text-[9.5px] text-muted">
                              {Math.round((lesson.durationSeconds ?? 0) / 60)}m
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          {selected ? (
            <article className="overflow-hidden rounded-2xl border border-line bg-white">
              <div className="relative overflow-hidden bg-ink px-6 py-9 text-white">
                <div className="pointer-events-none absolute inset-0 opacity-[0.12] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:40px_40px]" />
                <div className="pointer-events-none absolute -right-10 -top-16 size-52 rounded-full bg-brand/40 blur-3xl" />
                <div className="relative">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-lime">
                    {selected.moduleTitle}
                  </p>
                  <h2 className="mt-2 max-w-2xl font-display text-[26px] font-bold leading-tight tracking-tight md:text-[32px]">
                    {selected.title}
                  </h2>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-white/60">
                    <span className="flex items-center gap-1">
                      <Clock3 className="size-3.5" /> {Math.round((selected.durationSeconds ?? 0) / 60)} menit
                    </span>
                    <span className="size-1 rounded-full bg-white/30" />
                    <span>Lesson {selectedIndex + 1} dari {lessons.length}</span>
                  </div>
                </div>
              </div>

              <div className="p-5 md:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                  <p className="text-[11px] text-muted">Materi pelajaran</p>
                  <LessonCompleteToggle lessonId={selected.id} completed={completed.has(selected.id)} />
                </div>
                {selected.content ? (
                  <div
                    className="prose-tv mt-4"
                    dangerouslySetInnerHTML={{ __html: richText(selected.content) }}
                  />
                ) : (
                  <p className="mt-4 text-[13px] text-muted">Materi lesson ini belum tersedia.</p>
                )}

                <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  {previous ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/library/${product.slug}?lesson=${previous.slug}`}>
                        <ArrowLeft /> Sebelumnya
                      </Link>
                    </Button>
                  ) : (
                    <Button asChild variant="outline" size="sm">
                      <Link href="/library">
                        <ArrowLeft /> Library
                      </Link>
                    </Button>
                  )}
                  {next ? (
                    <Button asChild size="sm">
                      <Link href={`/library/${product.slug}?lesson=${next.slug}`}>
                        Lesson berikutnya <ArrowRight />
                      </Link>
                    </Button>
                  ) : (
                    <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-[11.5px] font-semibold text-emerald-700">
                      Ini lesson terakhir
                    </span>
                  )}
                </div>
              </div>
            </article>
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-mist/40 p-10 text-center">
              <p className="text-[13px] text-muted">Belum ada lesson di course ini.</p>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between rounded-2xl border border-line bg-mist/50 px-5 py-4">
            <p className="text-[11.5px] text-muted">Selesaikan lesson untuk menaikkan progres.</p>
            <Link href="/bantuan" className="text-[11.5px] font-semibold text-brand hover:underline">
              Ada kendala?
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
