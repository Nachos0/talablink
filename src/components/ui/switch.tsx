"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";

export function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return <SwitchPrimitive.Root className={cn("relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full bg-input transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/30 data-[state=checked]:bg-primary", className)} {...props}><SwitchPrimitive.Thumb className="pointer-events-none absolute left-0.5 top-0.5 block size-5 rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-5" /></SwitchPrimitive.Root>;
}
