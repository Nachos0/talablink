import Link from "next/link";
import { ArrowRight, Handshake } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RepToolHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <header className="border-b bg-white">
      <div className="shell flex min-h-20 items-center gap-3 py-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/rep" aria-label="العودة للوحة المندوب">
            <ArrowRight />
          </Link>
        </Button>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-white">
          <Handshake className="size-5" />
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold">{title}</h1>
          <p className="truncate text-sm text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
    </header>
  );
}
