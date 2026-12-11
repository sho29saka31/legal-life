import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import ContentNotice from "@/components/ContentNotice";
import { isViewer, requireViewer } from "@/lib/server/preview";
import { STUDY_ARTICLES } from "@/data/study";

export async function generateMetadata(): Promise<Metadata> {
  if (!(await isViewer())) return {};
  return pageMetadata({
    title: "法令学習",
    path: "/content/study",
    description:
      "日本国憲法をはじめとする法令の条文について、意義やしくみをわかりやすく学べる学習コンテンツのページです(正式公開前)。",
    index: false,
  });
}

export default async function StudyPage() {
  await requireViewer();
  return (
    <>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold">法令学習</h1>
          <p className="text-sm text-gray-500 mt-2">
            暮らしに関わりの深い法令を、条文とあわせてわかりやすく解説します。
            <br />
            学びたいテーマを選んでください。
          </p>
        </div>
        <ul className="grid gap-4">
          {STUDY_ARTICLES.map((a) => (
            <li key={a.slug}>
              <Link
                href={`/content/study/${a.slug}`}
                className="block bg-white border border-gray-200 rounded-xl p-5 transition-all duration-300 hover:border-primary hover:shadow-[0_10px_25px_rgba(0,200,233,0.15)]"
              >
                <h2 className="text-lg font-bold">{a.title}</h2>
                <p className="text-sm text-gray-600 mt-1 leading-relaxed">{a.summary}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <ContentNotice />
    </>
  );
}
