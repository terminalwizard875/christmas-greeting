import type { LucideIcon } from "lucide-react";

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  icon: Icon,
  centered = false,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  centered?: boolean;
}) {
  return (
    <div className={centered ? "cw-centered" : ""}>
      <p className="cw-eyebrow">
        {Icon ? <Icon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
        {eyebrow}
      </p>
      <h2 className="cw-section-title">{title}</h2>
      {subtitle ? <p className="cw-section-sub">{subtitle}</p> : null}
    </div>
  );
}
