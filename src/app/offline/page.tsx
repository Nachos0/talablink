import Link from "next/link";
import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  return (
    <main className="grid min-h-[100dvh] place-items-center bg-background p-6 text-center">
      <div className="max-w-sm">
        <span className="mx-auto mb-5 grid size-20 place-items-center rounded-3xl bg-card text-muted-foreground shadow-sm">
          <WifiOff className="size-8" />
        </span>
        <h1 className="text-2xl font-bold">ماكو اتصال بالإنترنت</h1>
        <p className="mt-2 text-muted-foreground">
          تأكد من الشبكة وجرّب مرة ثانية.
        </p>
        <Button className="mt-6" asChild>
          <Link href="/">إعادة المحاولة</Link>
        </Button>
      </div>
    </main>
  );
}
