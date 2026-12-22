"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Slide } from "@/data/study";
import { markLessonDone } from "@/lib/studyProgress";
import { IconArrowLeft, IconArrowRight, IconBook, IconCheckCircle, IconCircle, IconCircleX, IconCross, IconSparkles, IconTrophy } from "@/components/icons";

type Props = {
  slug: string;
  courseTitle: string;
  color: string;
  lessonIndex: number;
  lessonCount: number;
  lessonTitle: string;
  slides: Slide[];
  nextHref: string | null;
  nextTitle: string | null;
};

/** 1枚ずつ読み進め、練習問題に答えるレッスン画面。 */
export default function LessonPlayer(p: Props) {
  const [step, setStep] = useState(0);
  const [wrong, setWrong] = useState<number[]>([]); // いまの問題で、間違えた選択肢
  const [picked, setPicked] = useState<number | null>(null); // いまの問題で、正解した選択肢
  const [credited, setCredited] = useState<number[]>([]); // 最初の答えで正解した問題(スライドの番号。戻って解き直しても、二重に数えない)
  const quizTotal = p.slides.filter((s) => s.kind === "quiz").length;
  const finished = step >= p.slides.length;
  const slide = finished ? null : p.slides[step];
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (finished) markLessonDone(p.slug, p.lessonIndex, credited.length, quizTotal);
  }, [finished, p.slug, p.lessonIndex, quizTotal, credited.length]);

  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "start" });
  }, [step]);

  const go = () => {
    setWrong([]);
    setPicked(null);
    setStep((s) => s + 1);
  };

  const answer = (i: number, correct: number) => {
    if (picked !== null || wrong.includes(i)) return;
    if (i === correct) {
      if (wrong.length === 0) setCredited((c) => (c.includes(step) ? c : [...c, step]));
      setPicked(i);
    } else {
      setWrong((w) => [...w, i]);
    }
  };

  const pct = Math.round((Math.min(step, p.slides.length) / p.slides.length) * 100);
  const canNext = slide?.kind !== "quiz" || picked !== null;

  return (
    <div className="min-h-[70vh] pb-28" ref={topRef}>
      <header className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-gray-200">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href={`/content/study/${p.slug}`} className="flex-none inline-flex items-center gap-1 text-gray-500 hover:text-gray-800 text-sm font-bold" aria-label="レッスンをやめて、コースに戻る">
            <IconCross className="w-4 h-4" aria-hidden="true" />
            やめる
          </Link>
          <div className="flex-1 h-3 rounded-full bg-gray-200 overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, backgroundColor: p.color }} />
          </div>
          <span className="flex-none text-xs font-bold text-gray-500 tabular-nums">
            {Math.min(step + 1, p.slides.length)}/{p.slides.length}
          </span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-6">
        <p className="text-xs font-bold tracking-wide" style={{ color: p.color }}>
          {p.courseTitle} ・ レッスン {p.lessonIndex + 1}/{p.lessonCount}
        </p>
        <h1 className="text-xl font-bold mt-1 mb-5">{p.lessonTitle}</h1>

        {slide && (
          <section className="bg-white rounded-2xl border-2 border-gray-200 p-5 sm:p-7 shadow-sm">
            {slide.kind === "text" && <p className="text-[17px] leading-9">{slide.text}</p>}
            {slide.kind === "list" && (
              <ul className="space-y-3">
                {slide.items.map((it) => (
                  <li key={it} className="flex gap-3 leading-8">
                    <span className="flex-none mt-2.5 w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} aria-hidden="true" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            )}
            {slide.kind === "table" && (
              <div className="overflow-x-auto -mx-1">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr>
                      {slide.rows[0].map((h) => (
                        <th key={h} className="text-left text-white px-3 py-2 first:rounded-tl-lg last:rounded-tr-lg" style={{ backgroundColor: p.color }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {slide.rows.slice(1).map((row) => (
                      <tr key={row[0]} className="odd:bg-gray-50">
                        {row.map((c, i) => (
                          <td key={i} className={`border-b border-gray-200 px-3 py-2.5 align-top leading-6 ${i === row.length - 1 && row.length === 2 ? "whitespace-nowrap" : ""}`}>
                            {c}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {slide.kind === "quote" && (
              <blockquote className="rounded-xl p-5 border-l-8 bg-gray-50" style={{ borderColor: p.color }}>
                <p className="text-sm font-bold mb-2 flex items-center gap-1.5" style={{ color: p.color }}>
                  <IconBook className="w-4 h-4 flex-none" aria-hidden="true" />
                  {slide.cite}
                </p>
                <p className="leading-9" style={{ whiteSpace: "pre-line" }}>
                  {slide.text}
                </p>
              </blockquote>
            )}
            {slide.kind === "quiz" && (
              <div>
                <p className="inline-block text-xs font-bold text-white rounded-full px-3 py-1 mb-3" style={{ backgroundColor: p.color }}>
                  練習問題
                </p>
                <p className="text-lg font-bold leading-8 mb-4">{slide.quiz.question}</p>
                <ul className="space-y-3">
                  {slide.quiz.choices.map((c, i) => {
                    const isRight = picked === i;
                    const isWrong = wrong.includes(i);
                    return (
                      <li key={c}>
                        <button
                          type="button"
                          onClick={() => answer(i, slide.quiz.answer)}
                          disabled={picked !== null || isWrong}
                          className={`w-full text-left rounded-xl border-2 px-4 py-3.5 font-bold leading-6 transition ${
                            isRight
                              ? "border-green-500 bg-green-50 text-green-800"
                              : isWrong
                                ? "border-red-400 bg-red-50 text-red-700 line-through opacity-80"
                                : picked !== null
                                  ? "border-gray-200 text-gray-400"
                                  : "border-gray-300 hover:border-gray-500 hover:bg-gray-50"
                          }`}
                        >
                          <span className="inline-block w-6 text-gray-400 font-bold">{["A", "B", "C", "D"][i]}</span>
                          {c}
                          {isRight && <IconCircle className="inline-block ml-2 w-5 h-5 align-text-bottom text-green-600" strokeWidth={3} aria-label="正解" />}
                          {isWrong && <IconCircleX className="inline-block ml-2 w-5 h-5 align-text-bottom text-red-500" strokeWidth={2.5} aria-label="不正解" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <div aria-live="polite">
                  {wrong.length > 0 && picked === null && (
                    <p className="mt-4 rounded-xl bg-red-50 text-red-700 font-bold p-3">おしい! もう一度、考えてみましょう。</p>
                  )}
                  {picked !== null && (
                    <div className="mt-4 rounded-xl bg-green-50 border border-green-200 p-4">
                      <p className="font-bold text-green-700 mb-1 flex items-center gap-1.5">
                        {wrong.length === 0 ? <IconSparkles className="w-5 h-5" aria-hidden="true" /> : <IconCheckCircle className="w-5 h-5" aria-hidden="true" />}
                        {wrong.length === 0 ? "正解!" : "正解です!"}
                      </p>
                      <p className="leading-8 text-[#333]">{slide.quiz.explanation}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {finished && (
          <section className="bg-white rounded-2xl border-2 border-gray-200 p-7 text-center shadow-sm">
            <IconSparkles className="w-16 h-16 mx-auto" style={{ color: p.color }} strokeWidth={1.5} aria-hidden="true" />
            <h2 className="text-2xl font-bold mt-3">レッスン完了!</h2>
            {quizTotal > 0 && (
              <p className="mt-2 text-gray-600">
                練習問題は <strong className="text-2xl" style={{ color: p.color }}>{credited.length}</strong> / {quizTotal} 問、最初の答えで正解でした。
              </p>
            )}
            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              {p.nextHref ? (
                <Link href={p.nextHref} className="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-bold text-white" style={{ backgroundColor: p.color }}>
                  次のレッスンへ{p.nextTitle ? `: ${p.nextTitle}` : ""}
                  <IconArrowRight className="w-5 h-5 flex-none" aria-hidden="true" />
                </Link>
              ) : (
                <Link href={`/content/study/${p.slug}`} className="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-bold text-white" style={{ backgroundColor: p.color }}>
                  <IconTrophy className="w-5 h-5" aria-hidden="true" />
                  コースをクリア! 出典を見る
                </Link>
              )}
              <Link href={`/content/study/${p.slug}`} className="rounded-full px-6 py-3 font-bold border-2 border-gray-300 hover:bg-gray-50">
                コースに戻る
              </Link>
            </div>
          </section>
        )}
      </main>

      {!finished && (
        <div className="fixed inset-x-0 bottom-0 z-10 bg-white border-t border-gray-200">
          <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
            <button
              type="button"
              onClick={() => (setWrong([]), setPicked(null), setStep((s) => Math.max(0, s - 1)))}
              disabled={step === 0}
              className="inline-flex items-center gap-1 rounded-full px-5 py-3 font-bold border-2 border-gray-300 disabled:opacity-30"
            >
              <IconArrowLeft className="w-5 h-5" aria-hidden="true" />
              戻る
            </button>
            <button
              type="button"
              onClick={go}
              disabled={!canNext}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-bold text-white disabled:opacity-40 transition"
              style={{ backgroundColor: p.color }}
            >
              {canNext ? (
                step === p.slides.length - 1 ? (
                  "レッスンを終える"
                ) : (
                  <>
                    次へ
                    <IconArrowRight className="w-5 h-5" aria-hidden="true" />
                  </>
                )
              ) : (
                "答えを選んでください"
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
