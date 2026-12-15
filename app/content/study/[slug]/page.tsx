import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/seo";
import { isViewer, requireViewer } from "@/lib/server/preview";
import { STUDY_ARTICLES, findStudyArticle } from "@/data/study";
import ContentNotice, { SourceList } from "@/components/ContentNotice";

export const dynamicParams = false;

export function generateStaticParams() {
  return STUDY_ARTICLES.map((a) => ({ slug: a.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!(await isViewer())) return {};
  const a = findStudyArticle((await params).slug);
  if (!a) return {};
  return pageMetadata({ title: a.title, path: `/content/study/${a.slug}`, description: a.summary, index: false });
}

export default async function StudyArticlePage({ params }: Props) {
  await requireViewer();
  const a = findStudyArticle((await params).slug);
  if (!a) notFound();
  return (
    <>
      <article className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/content/study" className="text-sm text-primary-dark underline">
          ← 法令学習の一覧へ
        </Link>
        <h1 className="text-2xl font-bold mt-4">{a.title}</h1>
        <p className="text-gray-600 mt-2 leading-relaxed">{a.summary}</p>

        {a.sections.map((s) => (
          <section key={s.heading} className="mt-8">
            <h2 className="text-xl font-bold border-l-4 border-primary pl-3 mb-3">{s.heading}</h2>
            {s.paragraphs?.map((p) => (
              <p key={p} className="leading-loose text-[#333] mb-3">
                {p}
              </p>
            ))}
            {s.list && (
              <ul className="list-disc pl-6 space-y-1.5 leading-relaxed mb-3">
                {s.list.map((li) => (
                  <li key={li}>{li}</li>
                ))}
              </ul>
            )}
            {s.table && (
              <div className="overflow-x-auto mb-3">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr>
                      {s.table[0].map((h) => (
                        <th key={h} className="text-left bg-gray-50 border border-gray-200 px-3 py-2">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {s.table.slice(1).map((row) => (
                      <tr key={row[0]}>
                        {row.map((c, i) => (
                          <td key={i} className="border border-gray-200 px-3 py-2 align-top">
                            {c}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {s.quotes?.map((q) => (
              <blockquote key={q.cite} className="bg-[#f5fcfe] border border-primary/30 rounded-lg p-4 my-3">
                <p className="text-sm font-bold text-primary-dark mb-1">{q.cite}</p>
                <p className="text-sm leading-loose" style={{ whiteSpace: "pre-line" }}>
                  {q.text}
                </p>
              </blockquote>
            ))}
          </section>
        ))}

        <SourceList sources={a.sources} checkedAt={a.checkedAt} />
      </article>
      <ContentNotice />
    </>
  );
}
