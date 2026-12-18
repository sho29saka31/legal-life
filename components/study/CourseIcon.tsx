import { IconGraduation, IconScroll, IconShield } from "@/components/icons";
import type { StudyArticle } from "@/data/study";

const ICONS = { scroll: IconScroll, graduation: IconGraduation, shield: IconShield } as const;

/** コースのアイコン(白い線の SVG。色のついた見出しの上で使う)。 */
export default function CourseIcon({ icon, className = "w-12 h-12" }: { icon: StudyArticle["icon"]; className?: string }) {
  const I = ICONS[icon];
  return <I className={className} strokeWidth={1.6} aria-hidden="true" />;
}
