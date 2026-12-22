import type { Source } from "@/data/study";

/** 学習・ニュース共通: 出典の一覧。 */
export function SourceList({ sources, checkedAt }: { sources: Source[]; checkedAt: string }) {
  return (
    <section className="mt-10 border-t border-gray-200 pt-6">
      <h2 className="text-lg font-bold mb-3">出典・根拠</h2>
      <ul className="list-disc pl-5 space-y-1.5 text-sm">
        {sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-primary-dark underline break-all">
              {s.label}
            </a>
          </li>
        ))}
      </ul>
      <p className="text-xs text-gray-500 mt-3">内容の確認日: {checkedAt.replaceAll("-", "/")}</p>
    </section>
  );
}

/** 学習・ニュース共通: ページ下部の注意書き。 */
export default function ContentNotice() {
  return (
    <div className="max-w-3xl mx-auto px-4 pb-10">
      <p className="text-xs text-gray-500 leading-relaxed bg-gray-50 border border-gray-200 rounded-lg p-4">
        このページは法令についての一般的な情報で、個別の事情についての法的助言ではありません。法令は改正されることがあるため、最新の条文はe-Gov法令検索などで確かめてください。具体的なトラブルは、弁護士や法テラス、消費生活センターなどの相談窓口にご相談ください。
      </p>
    </div>
  );
}
