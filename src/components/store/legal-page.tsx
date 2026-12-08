import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function LegalPage({
  eyebrow,
  title,
  intro,
  updated,
  sections,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  updated: string;
  sections: Array<{ title: string; body: string[] }>;
  children?: React.ReactNode;
}) {
  return (
    <div className="container-page py-9">
      <div className="mx-auto max-w-3xl">
        <nav className="flex items-center gap-1.5 text-[11.5px] text-muted">
          <Link href="/" className="hover:text-ink">Beranda</Link>
          <ChevronRight className="size-3" />
          <span className="text-ink">{eyebrow}</span>
        </nav>
        <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.18em] text-brand">{eyebrow}</p>
        <h1 className="mt-2 font-display text-[34px] font-bold leading-tight tracking-tight md:text-[42px]">
          {title}
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{intro}</p>
        <p className="mt-3 text-[11px] text-muted">Terakhir diperbarui: {updated}</p>

        <div className="prose-tv mt-8 rounded-2xl border border-line bg-white p-6 md:p-8">
          {sections.map((section) => (
            <section key={section.title}>
              <h2>{section.title}</h2>
              {section.body.map((paragraph) => (
                <p key={paragraph.slice(0, 40)}>{paragraph}</p>
              ))}
            </section>
          ))}
          {children}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-mist/50 px-4 py-3 text-[11.5px] text-muted">
          <span>Ada pertanyaan tentang dokumen ini?</span>
          <Link href="/bantuan" className="font-semibold text-brand hover:underline">Hubungi support</Link>
        </div>
      </div>
    </div>
  );
}
