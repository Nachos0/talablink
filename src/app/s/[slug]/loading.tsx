export default function CatalogLoading() {
  return (
    <div className="min-h-[100dvh] bg-background">
      <div className="h-28 border-b bg-card" />
      <div className="shell grid grid-cols-2 gap-4 py-16 md:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => <div key={index} className="aspect-[3/4] rounded-2xl bg-muted" />)}
      </div>
    </div>
  );
}
