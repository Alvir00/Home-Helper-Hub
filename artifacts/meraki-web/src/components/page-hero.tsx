import type { ReactNode } from "react";

/**
 * Shared header for the public pages: a monospace eyebrow, a big tight headline
 * and a short grey introduction, all centered on the white canvas.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <section className="border-b border-border bg-background">
      <div className="container mx-auto px-4 md:px-6 py-12 md:py-16 text-center">
        <p className="eyebrow mb-5">{eyebrow}</p>
        <h1 className="display-title mx-auto max-w-4xl">{title}</h1>
        {description && <p className="body-lead mt-6">{description}</p>}
        {children && <div className="mt-7">{children}</div>}
      </div>
    </section>
  );
}
