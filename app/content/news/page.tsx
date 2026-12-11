import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import ContentNotice from "@/components/ContentNotice";
import { isViewer, requireViewer } from "@/lib/server/preview";
import { NEWS_SORTED, formatDate } from "@/data/news";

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

export default async function NewsPage() {
  await requireViewer();
  return (
    <>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold">法令ニュース</h1>
          <p className="text-sm text-gray-500 mt-2">
            法令の改正・制定・施行の情報を、出典とあわせてわかりやすくお伝えします。
          </p>
        </div>
        <ul className="grid gap-4">
          {NEWS_SORTED.map((n) => (
            <li key={n.slug}>
              <Link
                href={`/content/news/${n.slug}`}
                className="block bg-white border border-gray-200 rounded-xl p-5 transition-all duration-300 hover:border-primary hover:shadow-[0_10px_25px_rgba(0,200,233,0.15)]"
              >
                <p className="text-xs text-gray-500 flex items-center gap-2">
                  <time dateTime={n.date}>{formatDate(n.date)}</time>
                  <span className="rounded-full bg-primary/10 text-primary-dark px-2 py-0.5 font-bold">{n.kind}</span>
                </p>
                <h2 className="text-lg font-bold mt-1">{n.title}</h2>
                <p className="text-sm text-gray-600 mt-1 leading-relaxed">{n.summary}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <ContentNotice />
    </>
  );
}
