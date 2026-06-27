export default function CatalogLoading() {
  return (
    <div className="min-h-[100dvh] animate-pulse bg-zinc-50">
      <div className="h-28 border-b bg-white" />
      <div className="shell grid grid-cols-2 gap-4 py-16 md:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => <div key={index} className="aspect-[3/4] rounded-2xl bg-zinc-200" />)}
      </div>
    </div>
  );
}
