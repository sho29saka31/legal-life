"use client";

import { useMemo, useSyncExternalStore } from "react";

// 学習の進み具合は、このブラウザの localStorage にだけ置く(アカウントにも DB にも保存しない)。
const KEY = "legal-life:study-progress:v1";
const EVENT = "legal-life:study-progress";

/** コースの slug → レッスン番号 → その結果(最初の答えで正解した問題の数 / 問題の数) */
export type Progress = Record<string, Record<string, { score: number; total: number }>>;

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

export function useProgress(): Progress {
  const raw = useSyncExternalStore(subscribe, read, () => "{}");
  return useMemo(() => {
    try {
      const v = JSON.parse(raw);
      return v && typeof v === "object" ? (v as Progress) : {};
    } catch {
      return {};
    }
  }, [raw]);
}

export function markLessonDone(course: string, lesson: number, score: number, total: number) {
  try {
    const p = JSON.parse(read()) as Progress;
    const prev = p[course]?.[lesson];
    // やり直しで点が下がっても、いちばん良い結果を残す
    if (prev && prev.score >= score) return;
    p[course] = { ...p[course], [lesson]: { score, total } };
    localStorage.setItem(KEY, JSON.stringify(p));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // 保存できない環境(プライベートモードなど)では、進み具合を残さない
  }
}

export const doneCount = (p: Progress, course: string) => Object.keys(p[course] ?? {}).length;
