import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/seo";
import { isViewer, requireViewer } from "@/lib/server/preview";
import { STUDY_ARTICLES, findStudyArticle, lessonsOf } from "@/data/study";
import LessonPlayer from "@/components/study/LessonPlayer";

export const dynamicParams = false;

export function generateStaticParams() {
  return STUDY_ARTICLES.flatMap((a) => lessonsOf(a).map((l) => ({ slug: a.slug, lesson: String(l.index + 1) })));
}

type Props = { params: Promise<{ slug: string; lesson: string }> };

async function load(params: Props["params"]) {
  const { slug, lesson } = await params;
  const a = findStudyArticle(slug);
  const lessons = a ? lessonsOf(a) : [];
  const l = lessons[Number(lesson) - 1];
  return a && l ? { a, lessons, l } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!(await isViewer())) return {};
  const d = await load(params);
  if (!d) return {};
  return pageMetadata({
    title: `${d.l.title} | ${d.a.title}`,
    path: `/content/study/${d.a.slug}/${d.l.index + 1}`,
    description: d.a.summary,
    index: false,
  });
}

export default async function LessonPage({ params }: Props) {
  await requireViewer();
  const d = await load(params);
  if (!d) notFound();
  const next = d.lessons[d.l.index + 1];
  return (
    <LessonPlayer
      key={`${d.a.slug}/${d.l.index}`}
      slug={d.a.slug}
      courseTitle={d.a.title}
      color={d.a.color}
      lessonIndex={d.l.index}
      lessonCount={d.lessons.length}
      lessonTitle={d.l.title}
      slides={d.l.slides}
      nextHref={next ? `/content/study/${d.a.slug}/${next.index + 1}` : null}
      nextTitle={next?.title ?? null}
    />
  );
}
