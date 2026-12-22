import type { NewsKind } from "@/data/news";

const STYLE: Record<NewsKind, string> = {
  施行: "bg-blue-600 text-white",
  成立: "bg-emerald-600 text-white",
  公布: "bg-amber-500 text-white",
  その他: "bg-gray-500 text-white",
};

/** ニュースの種類(施行・成立・公布など)のラベル。 */
export default function KindBadge({ kind, className = "" }: { kind: NewsKind; className?: string }) {
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${STYLE[kind]} ${className}`}>{kind}</span>;
}
