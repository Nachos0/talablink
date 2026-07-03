"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const PasswordInput = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, ...props }, ref) => {
    const inputRef = React.useRef<HTMLInputElement>(null);
    const [copied, setCopied] = React.useState(false);
    React.useImperativeHandle(ref, () => inputRef.current!);

    return (
      <div className="relative">
        <Input ref={inputRef} type="password" className={cn("pe-11", className)} {...props} />
        <button
          type="button"
          className="absolute end-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition-[color,background-color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-95 disabled:opacity-40"
          onClick={async () => {
            if (!inputRef.current?.value) return;
            await navigator.clipboard.writeText(inputRef.current.value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          aria-label={copied ? "تم نسخ كلمة المرور" : "نسخ كلمة المرور"}
          title={copied ? "تم النسخ" : "نسخ"}
        >
          {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
        </button>
      </div>
    );
  },
);
PasswordInput.displayName = "PasswordInput";
