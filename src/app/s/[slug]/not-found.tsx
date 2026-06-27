import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return <main className="grid min-h-[100dvh] place-items-center p-6 text-center"><div><p className="text-7xl font-bold text-zinc-200">404</p><h1 className="mt-4 text-2xl font-bold">Store not found</h1><p className="mt-2 text-muted-foreground">This link may be incorrect or no longer available.</p><Button className="mt-6" asChild><Link href="/">Back to TalabLink</Link></Button></div></main>;
}
