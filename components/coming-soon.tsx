export function ComingSoon({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <div className="rounded-3xl border border-line bg-white p-5 text-muted">{children}</div>
    </section>
  );
}
