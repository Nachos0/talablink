export default function SellerLoading() {
  return <div className="min-h-[100dvh] animate-pulse bg-zinc-50"><div className="h-18 border-b bg-white" /><div className="shell grid gap-5 py-10"><div className="h-20 w-72 rounded-2xl bg-zinc-200" /><div className="grid gap-3 sm:grid-cols-3">{Array.from({ length: 3 }).map((_, index) => <div className="h-28 rounded-2xl bg-zinc-200" key={index} />)}</div><div className="h-72 rounded-2xl bg-zinc-200" /></div></div>;
}
