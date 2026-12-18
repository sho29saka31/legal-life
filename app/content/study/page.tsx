import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import ContentNotice from "@/components/ContentNotice";
import CourseProgress from "@/components/study/CourseProgress";
import CourseIcon from "@/components/study/CourseIcon";
import { IconBook } from "@/components/icons";
import { isViewer, requireViewer } from "@/lib/server/preview";
import { STUDY_ARTICLES, lessonsOf, quizCount } from "@/data/study";

export async function generateMetadata(): Promise<Metadata> {
  if (!(await isViewer())) return {};
  return pageMetadata({
    title: "法令学習",
    path: "/content/study",
    description:
      "日本国憲法をはじめとする法令を、1枚ずつのスライドと練習問題で学べる学習コンテンツのページです(正式公開前)。",
    index: false,
  });
}

export default async function StudyPage() {
  await requireViewer();
  return (
    <>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="rounded-3xl bg-white border border-gray-200 p-6 sm:p-8 mb-8 text-center shadow-sm">
          <IconBook className="w-12 h-12 mx-auto text-primary-dark" strokeWidth={1.6} aria-hidden="true" />
          <h1 className="text-2xl sm:text-3xl font-bold mt-2">法令学習</h1>
          <p className="text-gray-600 mt-3 leading-relaxed">
            暮らしに関わりの深い法令を、スライドを1枚ずつ読み進めて、練習問題で確かめながら学びます。
            <br className="hidden sm:inline" />
            登録もログインも要りません。進み具合は、このブラウザだけに保存されます。
          </p>
        </div>

        <ul className="grid gap-5 sm:grid-cols-2">
          {STUDY_ARTICLES.map((a) => {
            const lessons = lessonsOf(a);
            const quizzes = lessons.reduce((n, l) => n + quizCount(l), 0);
            return (
              <li key={a.slug} className="flex">
                <Link
                  href={`/content/study/${a.slug}`}
                  className="group flex flex-col w-full bg-white border-2 border-gray-200 rounded-3xl overflow-hidden transition hover:-translate-y-1 hover:shadow-xl"
                  style={{ ["--c" as string]: a.color }}
                >
                  <div className="px-5 py-6 text-white flex items-center gap-4" style={{ background: `linear-gradient(135deg, ${a.color}, ${a.color}cc)` }}>
                    <CourseIcon icon={a.icon} className="w-14 h-14 flex-none" />
                    <div>
                      <span className="inline-block text-xs font-bold bg-white/25 rounded-full px-2.5 py-0.5">{a.level}</span>
                      <h2 className="text-xl font-bold mt-1 leading-snug">{a.title}</h2>
                    </div>
                  </div>
                  <div className="p-5 flex flex-col flex-1">
                    <p className="text-sm text-gray-600 leading-relaxed flex-1">{a.summary}</p>
                    <p className="text-xs text-gray-500 mt-3">
                      全{lessons.length}レッスン ・ 練習問題{quizzes}問
                    </p>
                    <CourseProgress slug={a.slug} total={lessons.length} color={a.color} className="mt-3" />
                    <span className="mt-4 text-center rounded-full py-2.5 font-bold text-white" style={{ backgroundColor: a.color }}>
                      学習する
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <ContentNotice />
    </>
  );
}
