export function TextPage({
  eyebrow,
  title,
  updated,
  children,
}: {
  eyebrow?: string;
  title: string;
  updated?: string;
  children: React.ReactNode;
}) {
  return (
    <article className="container-page max-w-3xl py-12 md:py-20">
      <header className="mb-10 text-center">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-3 font-serif text-5xl">{title}</h1>
        {updated && <p className="mt-3 text-sm text-muted">Last updated {updated}</p>}
      </header>
      <div className="prose-kalp">{children}</div>
    </article>
  );
}

export const POLICIES_UPDATED = "17 December 2026";
