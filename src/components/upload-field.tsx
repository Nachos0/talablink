"use client";

/* eslint-disable @next/next/no-img-element */
import { useId, useState } from "react";
import { ImageUp, LoaderCircle } from "lucide-react";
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
      const response = await fetch("/api/uploads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: file.type, size: file.size }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      const put = await fetch(data.uploadUrl, { method: "PUT", headers: { "content-type": file.type }, body: file });
      if (!put.ok) throw new Error("Upload failed");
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
