import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/seo";
import { isViewer, requireViewer } from "@/lib/server/preview";
import { NEWS_ITEMS, NEWS_SORTED, findNews, formatDate } from "@/data/news";
import ContentNotice, { SourceList } from "@/components/ContentNotice";
import KindBadge from "@/components/KindBadge";
import { IconArrowRight, IconCheckCircle, IconChevronRight } from "@/components/icons";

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
  const others = NEWS_SORTED.filter((x) => x.slug !== n.slug).slice(0, 3);
  return (
    <>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <nav aria-label="パンくず" className="text-sm text-gray-600 mb-4">
          <Link href="/content/news" className="font-bold text-primary-dark hover:underline">
            法令ニュース
          </Link>
          <IconChevronRight className="inline-block w-4 h-4 mx-1 align-text-bottom" aria-hidden="true" />
          <span>{n.kind}</span>
        </nav>

        <article className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="h-2 bg-primary" />
          <div className="px-5 sm:px-10 py-7 sm:py-10">
            <p className="flex items-center gap-2 text-sm text-gray-500">
              <KindBadge kind={n.kind} />
              <time dateTime={n.date}>{formatDate(n.date)}</time>
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold mt-3 leading-snug">{n.title}</h1>

            <p className="mt-6 rounded-xl bg-[#f2fbfd] border-l-4 border-primary px-4 py-3 leading-8 font-bold text-gray-800">{n.summary}</p>

            <div className="mt-8">
              {n.body.map((p) => (
                <p key={p} className="text-[17px] leading-9 text-[#222] mb-6">
                  {p}
                </p>
              ))}
            </div>

            {n.points && (
              <section className="mt-8 rounded-2xl bg-gray-50 border border-gray-200 p-5 sm:p-6">
                <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <IconCheckCircle className="w-6 h-6 text-primary-dark" aria-hidden="true" />
                  ポイント
                </h2>
                <ol className="space-y-4">
                  {n.points.map((p, i) => {
                    const colon = p.indexOf(": ");
                    const head = colon > 0 && colon < 24 ? p.slice(0, colon) : null;
                    return (
                      <li key={p} className="flex gap-3">
                        <span className="flex-none w-7 h-7 rounded-full bg-primary-dark text-white text-sm font-bold grid place-items-center" aria-hidden="true">
                          {i + 1}
                        </span>
                        <p className="leading-8">
                          {head && <strong className="block text-primary-dark">{head}</strong>}
                          {head ? p.slice(colon + 2) : p}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              </section>
            )}

            <SourceList sources={n.sources} checkedAt={n.checkedAt} />
          </div>
        </article>

        {others.length > 0 && (
          <section className="mt-10">
            <h2 className="text-lg font-bold mb-3 border-l-4 border-primary pl-3">ほかのニュース</h2>
            <ul className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-200 overflow-hidden">
              {others.map((o) => (
                <li key={o.slug}>
                  <Link href={`/content/news/${o.slug}`} className="block px-5 py-3.5 hover:bg-[#f2fbfd]">
                    <p className="flex items-center gap-2 text-xs text-gray-500">
                      <KindBadge kind={o.kind} />
                      <time dateTime={o.date}>{formatDate(o.date)}</time>
                    </p>
                    <p className="font-bold mt-1 leading-snug">{o.title}</p>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-center">
              <Link href="/content/news" className="inline-flex items-center gap-1 font-bold text-primary-dark hover:underline">
                ニュースの一覧へ
                <IconArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </p>
          </section>
        )}
      </div>
      <ContentNotice />
    </>
  );
}
