import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import ContentNotice from "@/components/ContentNotice";
import KindBadge from "@/components/KindBadge";
import { IconArrowRight, IconNewspaper } from "@/components/icons";
import { isViewer, requireViewer } from "@/lib/server/preview";
import { NEWS_SORTED, formatDate, type NewsItem } from "@/data/news";

export async function generateMetadata(): Promise<Metadata> {
  if (!(await isViewer())) return {};
  return pageMetadata({
    title: "法令ニュース",
    path: "/content/news",
    description:
      "法令の制定・改正・施行に関するニュースを、暮らしや仕事への影響とあわせてわかりやすく解説するページです(正式公開前)。",
    index: false,
  });
}

/** 月ごとに、新しい順で並べる。 */
function byMonth(items: NewsItem[]): [string, NewsItem[]][] {
  const m = new Map<string, NewsItem[]>();
  for (const n of items) {
    const [y, mo] = n.date.split("-").map(Number);
    const key = `${y}年${mo}月`;
    m.set(key, [...(m.get(key) ?? []), n]);
  }
  return [...m];
}

export default async function NewsPage() {
  await requireViewer();
  const [top, ...rest] = NEWS_SORTED;
  return (
    <>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <header className="flex items-end justify-between border-b-4 border-primary pb-3 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <IconNewspaper className="w-8 h-8 text-primary-dark" aria-hidden="true" />
              法令ニュース
            </h1>
            <p className="text-sm text-gray-600 mt-1">法令の改正・制定・施行を、出典とあわせてお伝えします。</p>
          </div>
        </header>

        {top && (
          <Link
            href={`/content/news/${top.slug}`}
            className="block bg-white rounded-2xl border border-gray-200 overflow-hidden mb-8 shadow-sm transition hover:shadow-xl"
          >
            <div className="h-2 bg-primary" />
            <div className="p-6 sm:p-8">
              <p className="flex items-center gap-2 text-sm text-gray-500">
                <span className="font-bold text-primary-dark">最新</span>
                <KindBadge kind={top.kind} />
                <time dateTime={top.date}>{formatDate(top.date)}</time>
              </p>
              <h2 className="text-xl sm:text-2xl font-bold mt-3 leading-snug">{top.title}</h2>
              <p className="mt-3 leading-8 text-gray-700">{top.summary}</p>
              <p className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-primary-dark">
                続きを読む
                <IconArrowRight className="w-4 h-4" aria-hidden="true" />
              </p>
            </div>
          </Link>
        )}

        {byMonth(rest).map(([month, items]) => (
          <section key={month} className="mb-8">
            <h2 className="text-sm font-bold text-gray-600 mb-3 flex items-center gap-3">
              <span>{month}</span>
              <span className="flex-1 h-px bg-gray-300" />
            </h2>
            <ul className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-200 overflow-hidden shadow-sm">
              {items.map((n) => (
                <li key={n.slug}>
                  <Link href={`/content/news/${n.slug}`} className="block px-5 py-4 transition hover:bg-[#f2fbfd]">
                    <p className="flex items-center gap-2 text-xs text-gray-500">
                      <KindBadge kind={n.kind} />
                      <time dateTime={n.date}>{formatDate(n.date)}</time>
                    </p>
                    <h3 className="font-bold text-lg mt-1 leading-snug">{n.title}</h3>
                    <p className="text-sm text-gray-600 mt-1 leading-7 line-clamp-2">{n.summary}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <ContentNotice />
    </>
  );
}
