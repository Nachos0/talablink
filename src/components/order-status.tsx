"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ChefHat, CircleDot, PackageCheck } from "lucide-react";

const statuses = [
  { id: "new", label: "طلب جديد", icon: CircleDot },
  { id: "confirmed", label: "تم التأكيد", icon: CheckCircle2 },
  { id: "preparing", label: "قيد التجهيز", icon: ChefHat },
  { id: "ready", label: "جاهز", icon: PackageCheck },
] as const;

export function OrderStatus({ orderId }: { orderId: string }) {
  const key = `talablink-order-status:${orderId}`;
  const [status, setStatus] = useState("new");

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      const saved = localStorage.getItem(key);
      if (active && statuses.some((item) => item.id === saved)) setStatus(saved!);
    });
    return () => { active = false; };
  }, [key]);

  return (
    <section className="border-b bg-muted/30 p-5 sm:p-6">
      <div className="mb-3">
        <h2 className="font-black">حالة الطلب</h2>
        <p className="mt-1 text-xs text-muted-foreground">محفوظة على هذا المتصفح وتبقى بعد تحديث الصفحة.</p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {statuses.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => {
              localStorage.setItem(key, id);
              setStatus(id);
            }}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition-[border-color,background-color,color,transform] duration-150 active:scale-[.98] ${status === id ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50"}`}
            aria-pressed={status === id}
          >
            <Icon className="size-4" />
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}
