"use client";

/* eslint-disable @next/next/no-img-element */
import { useId, useState } from "react";
import { ImageUp, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function UploadField({ label, value, onChange }: { label: string; value?: string | null; onChange: (url: string) => void }) {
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
      <Label htmlFor={id}>{label}</Label>
      {value && !previewFailed && <img src={value} alt="" onError={() => setPreviewFailed(true)} className="aspect-[3/1] w-full rounded-xl border bg-muted object-cover" />}
      {previewFailed && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">تعذر عرض الصورة. ارفعها مرة ثانية ثم احفظ التغييرات.</p>}
      <div className="flex gap-2"><Input dir="ltr" value={value || ""} onChange={event => { setPreviewFailed(false); onChange(event.target.value); }} placeholder="https://…" /><Button type="button" variant="outline" disabled={busy} onClick={() => document.getElementById(id)?.click()}>{busy ? <LoaderCircle className="animate-spin" /> : <ImageUp />} رفع</Button><input id={id} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={event => upload(event.target.files?.[0])} /></div>
      {value && !previewFailed && <p className="text-xs text-muted-foreground">تم رفع الصورة. اضغط حفظ لتثبيتها في الكاتالوج.</p>}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
