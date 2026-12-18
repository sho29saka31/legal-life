"use client";

import Link from "next/link";
import { useProgress } from "@/lib/studyProgress";
import { IconCheck } from "@/components/icons";

export type LessonRow = { index: number; title: string; slides: number; quizzes: number };

/** コースのレッスン一覧。完了したレッスンにはチェックを付け、いちばん手前の未完了を「つづきから」にする。 */
export default function LessonList({ slug, color, lessons }: { slug: string; color: string; lessons: LessonRow[] }) {
  const done = useProgress()[slug] ?? {};
  const next = lessons.find((l) => !done[l.index])?.index ?? -1;
  return (
    <ol className="space-y-3">
      {lessons.map((l) => {
        const r = done[l.index];
        const isNext = l.index === next;
        return (
          <li key={l.index}>
            <Link
              href={`/content/study/${slug}/${l.index + 1}`}
              className="flex items-center gap-4 bg-white border-2 rounded-2xl p-4 transition hover:-translate-y-0.5 hover:shadow-lg"
              style={{ borderColor: isNext ? color : "#e5e7eb" }}
            >
              <span
                className="flex-none w-11 h-11 rounded-full grid place-items-center font-bold text-white text-lg"
                style={{ backgroundColor: r ? "#16a34a" : color }}
                aria-hidden="true"
              >
                {r ? <IconCheck className="w-6 h-6" strokeWidth={3} /> : l.index + 1}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block font-bold leading-snug">{l.title}</span>
                <span className="block text-xs text-gray-500 mt-0.5">
                  スライド{l.slides - l.quizzes}枚 ・ 練習問題{l.quizzes}問
                  {r && r.total > 0 ? ` ・ 前回 ${r.score}/${r.total}問 正解` : ""}
                </span>
              </span>
              <span
                className="flex-none text-sm font-bold rounded-full px-4 py-1.5 text-white"
                style={{ backgroundColor: r ? "#6b7280" : color }}
              >
                {r ? "もう一度" : isNext && Object.keys(done).length > 0 ? "つづきから" : "スタート"}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
