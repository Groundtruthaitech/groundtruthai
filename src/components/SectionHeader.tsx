import type { ReactNode } from "react";

export function SectionHeader({
  eyebrow,
  title,
  children
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <div className="tracked-label">{eyebrow}</div>
        <h1 className="section-title mt-2">
          {title}
        </h1>
      </div>
      {children}
    </header>
  );
}
