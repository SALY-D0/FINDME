import type { LucideIcon } from "lucide-react";

type PagePlaceholderProps = {
  title: string;
  eyebrow: string;
  description: string;
  icon: LucideIcon;
  actions?: React.ReactNode;
};

export function PagePlaceholder({ title, eyebrow, description, icon: Icon, actions }: PagePlaceholderProps) {
  return (
    <section className="page-hero">
      <div>
        <span className="eyebrow">
          <Icon size={16} aria-hidden="true" />
          {eyebrow}
        </span>
        <h1>{title}</h1>
        <p>{description}</p>
        {actions ? <div className="hero-actions">{actions}</div> : null}
      </div>
    </section>
  );
}
