"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { salesMessages } from "@/lib/rep-content";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function MessageLibrary({ payment }: { payment: string }) {
  const [copied, setCopied] = useState("");
  const messages = [
    ...salesMessages,
    { title: "معلومات الدفع", niche: "دفع", text: payment },
  ];
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {messages.map((message) => (
        <Card key={message.title}>
          <CardContent className="flex h-full flex-col p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-bold">{message.title}</h2>
              <Badge variant="secondary">{message.niche}</Badge>
            </div>
            <p className="flex-1 text-sm leading-7 text-zinc-700">
              {message.text}
            </p>
            <Button
              className="mt-4 w-full"
              variant="outline"
              onClick={async () => {
                await navigator.clipboard.writeText(message.text);
                setCopied(message.title);
                setTimeout(() => setCopied(""), 1200);
              }}
            >
              {copied === message.title ? <Check /> : <Copy />}
              {copied === message.title ? "تم النسخ" : "نسخ الرسالة"}
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
