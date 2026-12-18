"use client";

import { doneCount, useProgress } from "@/lib/studyProgress";

/** コースの進み具合(完了したレッスン数のバー)。 */
export default function CourseProgress({ slug, total, color, className = "" }: { slug: string; total: number; color: string; className?: string }) {
  const done = doneCount(useProgress(), slug);
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div className={className}>
      <div className="flex items-center justify-between text-xs font-bold text-gray-600 mb-1">
        <span>{done === total && total > 0 ? "🎉 クリア!" : `${done} / ${total} レッスン完了`}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-2.5 rounded-full bg-gray-200 overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}
