"use client";

/* eslint-disable @next/next/no-img-element */
import { useId, useState } from "react";
import { ImagePlus, ImageUp, LoaderCircle, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function UploadField({ label, value, onChange, allowUrl = false }: { label: string; value?: string | null; onChange: (url: string) => void; allowUrl?: boolean }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [previewFailed, setPreviewFailed] = useState(false);
  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true); setError("");
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/uploads", { method: "POST", body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Upload failed");
      setPreviewFailed(false);
      onChange(data.publicUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="field-group">
      <Label>{label}</Label>
      <label
        htmlFor={id}
        aria-busy={busy}
        className={`group relative flex min-h-28 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed bg-muted/40 transition-[border-color,background-color,transform] duration-200 active:scale-[0.99] ${busy ? "pointer-events-none opacity-70" : "hover:border-primary/50 hover:bg-primary/5"}`}
      >
        {busy ? (
          <span className="flex flex-col items-center gap-2 px-4 py-6 text-sm font-medium text-muted-foreground">
            <LoaderCircle className="size-6 animate-spin text-primary" />
            جاري رفع الصورة…
          </span>
        ) : value && !previewFailed ? (
          <>
            <img src={value} alt={label} onError={() => setPreviewFailed(true)} className="aspect-[3/1] w-full object-cover" />
            <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-black/65 px-3 py-2 text-sm font-medium text-white backdrop-blur-sm">
              <ImageUp className="size-4" /> تغيير الصورة
            </span>
          </>
        ) : (
          <span className="flex flex-col items-center gap-2 px-4 py-6 text-center text-sm font-medium text-muted-foreground">
            <ImageUp className="size-6 text-primary" />
            اضغط لرفع الصورة
            <small className="font-normal">JPG أو PNG أو WebP أو AVIF — حتى 5 MB</small>
          </span>
        )}
      </label>
      <input id={id} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={event => { upload(event.target.files?.[0]); event.target.value = ""; }} />
      {allowUrl && (
        <div className="space-y-2">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            أو استخدم رابط صورة
            <span className="h-px flex-1 bg-border" />
          </div>
          <Input
            type="text"
            inputMode="url"
            dir="ltr"
            value={value || ""}
            onChange={(event) => {
              setPreviewFailed(false);
              onChange(event.target.value);
            }}
            placeholder="https://example.com/product.jpg"
            aria-label="رابط صورة المنتج"
          />
        </div>
      )}
      {previewFailed && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-400/10 dark:text-red-300">تعذر عرض الصورة. ارفعها مرة ثانية ثم احفظ التغييرات.</p>}
      {value && !previewFailed && <p className="text-xs text-muted-foreground">تم رفع الصورة. اضغط حفظ لتثبيتها.</p>}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

export function MultiUploadField({ value, onChange, max = 8 }: { value: string[]; onChange: (urls: string[]) => void; max?: number }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const selected = Array.from(files).slice(0, max - value.length);
    if (!selected.length) return setError(`تقدر تضيف لحد ${max} صور`);
    setBusy(true); setError("");
    const uploaded: string[] = [];
    try {
      for (const file of selected) {
        const body = new FormData();
        body.set("file", file);
        const response = await fetch("/api/uploads", { method: "POST", body });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Upload failed");
        uploaded.push(data.publicUrl);
      }
      onChange([...value, ...uploaded]);
    } catch (cause) {
      if (uploaded.length) onChange([...value, ...uploaded]);
      setError(cause instanceof Error ? cause.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field-group">
      <div>
        <Label>صور المنتج</Label>
        <p className="mt-1 text-xs text-muted-foreground">الصورة الأولى هي الغلاف. تقدر تختار أكثر من صورة دفعة وحدة.</p>
      </div>
      {value.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {value.map((url, index) => (
            <div key={`${url}-${index}`} className="group relative aspect-square overflow-hidden rounded-xl border bg-muted">
              <img src={url} alt={`صورة المنتج ${index + 1}`} className="h-full w-full object-cover" />
              {index === 0 && <span className="absolute start-1.5 top-1.5 rounded-md bg-black/70 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-sm">الغلاف</span>}
              <button
                type="button"
                onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}
                className="absolute end-1.5 top-1.5 grid size-7 place-items-center rounded-lg bg-black/70 text-white backdrop-blur-sm transition-transform duration-150 active:scale-95"
                aria-label={`حذف الصورة ${index + 1}`}
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      {value.length < max && (
        <label htmlFor={id} aria-busy={busy} className={`flex min-h-24 cursor-pointer items-center justify-center rounded-xl border border-dashed bg-muted/40 px-4 text-center transition-[border-color,background-color,transform] duration-200 active:scale-[.99] ${busy ? "pointer-events-none opacity-70" : "hover:border-primary/50 hover:bg-primary/5"}`}>
          <span className="flex flex-col items-center gap-2 text-sm font-medium text-muted-foreground">
            {busy ? <LoaderCircle className="size-6 animate-spin text-primary" /> : <ImagePlus className="size-6 text-primary" />}
            {busy ? "جاري رفع الصور…" : value.length ? "إضافة صور ثانية" : "اختيار صور المنتج"}
            <small className="font-normal">JPG أو PNG أو WebP أو AVIF — حتى 5 MB للصورة</small>
          </span>
        </label>
      )}
      <input id={id} className="sr-only" type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => { upload(event.target.files); event.target.value = ""; }} />
      <p className="text-xs text-muted-foreground">{value.length} / {max} صور</p>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
