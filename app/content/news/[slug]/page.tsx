import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/seo";
import { isViewer, requireViewer } from "@/lib/server/preview";
import { NEWS_ITEMS, findNews, formatDate } from "@/data/news";
import ContentNotice, { SourceList } from "@/components/ContentNotice";

export const dynamicParams = false;

export function generateStaticParams() {
  return NEWS_ITEMS.map((n) => ({ slug: n.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!(await isViewer())) return {};
  const n = findNews((await params).slug);
  if (!n) return {};
  return pageMetadata({ title: n.title, path: `/content/news/${n.slug}`, description: n.summary, index: false });
}

export default async function NewsArticlePage({ params }: Props) {
  await requireViewer();
  const n = findNews((await params).slug);
  if (!n) notFound();
  return (
    <>
      <article className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/content/news" className="text-sm text-primary-dark underline">
          ← 法令ニュースの一覧へ
        </Link>
        <p className="text-sm text-gray-500 mt-4 flex items-center gap-2">
          <time dateTime={n.date}>{formatDate(n.date)}</time>
          <span className="rounded-full bg-primary/10 text-primary-dark px-2 py-0.5 text-xs font-bold">{n.kind}</span>
        </p>
        <h1 className="text-2xl font-bold mt-1">{n.title}</h1>
        <div className="mt-6">
          {n.body.map((p) => (
            <p key={p} className="leading-loose text-[#333] mb-4">
              {p}
            </p>
          ))}
        </div>
        {n.points && (
          <section className="mt-6">
            <h2 className="text-xl font-bold border-l-4 border-primary pl-3 mb-3">ポイント</h2>
            <ul className="list-disc pl-6 space-y-2 leading-relaxed">
              {n.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </section>
        )}
        <SourceList sources={n.sources} checkedAt={n.checkedAt} />
      </article>
      <ContentNotice />
    </>
  );
}
