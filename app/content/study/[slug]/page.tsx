import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/seo";
import { isViewer, requireViewer } from "@/lib/server/preview";
import { STUDY_ARTICLES, findStudyArticle, lessonsOf, quizCount } from "@/data/study";
import ContentNotice, { SourceList } from "@/components/ContentNotice";
import CourseProgress from "@/components/study/CourseProgress";
import LessonList from "@/components/study/LessonList";
import CourseIcon from "@/components/study/CourseIcon";
import { IconArrowLeft } from "@/components/icons";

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

export default async function StudyCoursePage({ params }: Props) {
  await requireViewer();
  const a = findStudyArticle((await params).slug);
  if (!a) notFound();
  const lessons = lessonsOf(a);
  const quizzes = lessons.reduce((n, l) => n + quizCount(l), 0);
  return (
    <>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/content/study" className="inline-flex items-center gap-1 text-sm font-bold text-primary-dark hover:underline">
          <IconArrowLeft className="w-4 h-4" aria-hidden="true" />
          コースの一覧へ
        </Link>

        <header className="mt-4 rounded-3xl overflow-hidden bg-white border border-gray-200 shadow-sm">
          <div className="px-6 py-7 text-white" style={{ background: `linear-gradient(135deg, ${a.color}, ${a.color}cc)` }}>
            <div className="flex items-center gap-4">
              <CourseIcon icon={a.icon} className="w-16 h-16 flex-none" />
              <div>
                <span className="inline-block text-xs font-bold bg-white/25 rounded-full px-2.5 py-0.5">{a.level}</span>
                <h1 className="text-2xl font-bold mt-1 leading-snug">{a.title}</h1>
              </div>
            </div>
          </div>
          <div className="p-6">
            <p className="leading-8 text-[#333]">{a.summary}</p>
            <p className="text-sm text-gray-500 mt-2">
              全{lessons.length}レッスン ・ 練習問題{quizzes}問 ・ 目安 {Math.max(3, Math.round(lessons.reduce((n, l) => n + l.slides.length, 0) * 0.6))}分
            </p>
            <CourseProgress slug={a.slug} total={lessons.length} color={a.color} className="mt-4" />
          </div>
        </header>

        <h2 className="text-lg font-bold mt-8 mb-3">レッスン</h2>
        <LessonList
          slug={a.slug}
          color={a.color}
          lessons={lessons.map((l) => ({ index: l.index, title: l.title, slides: l.slides.length, quizzes: quizCount(l) }))}
        />

        <SourceList sources={a.sources} checkedAt={a.checkedAt} />
      </div>
      <ContentNotice />
    </>
  );
}
