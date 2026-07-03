"use client";

import { useActionState } from "react";
import { LockKeyhole, LogIn, Phone, UserRound } from "lucide-react";
import { adminLogin, repLogin, sellerLogin } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";

export function AuthForm({
  role,
  devCredentials,
}: {
  role: "seller" | "admin" | "rep";
  devCredentials?: { phone: string; password: string } | null;
}) {
  const isSeller = role === "seller";
  const isPhoneLogin = role !== "admin";
  const action =
    role === "seller" ? sellerLogin : role === "rep" ? repLogin : adminLogin;
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <Card className="w-full max-w-md border-zinc-200 shadow-[0_25px_70px_-45px_rgba(24,24,27,.45)]">
      <CardHeader className="p-6 pb-4">
        <CardTitle className="text-2xl">
          {isSeller
            ? "دخول البائع"
            : role === "rep"
              ? "دخول المندوب"
              : "دخول الإدارة"}
        </CardTitle>
        <CardDescription>
          {isSeller
            ? "دير منتجاتك ومعلومات متجرك."
            : role === "rep"
              ? "تابع البائعين وعمولاتك."
              : "إدارة البائعين والاشتراكات."}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6 pt-2">
        <form action={formAction} className="space-y-5">
          {isPhoneLogin ? (
            <div className="field-group">
              <Label htmlFor={`${role}-phone`}>رقم الموبايل</Label>
              <div className="relative">
                <Phone className="pointer-events-none absolute start-3.5 top-3.5 size-4 text-muted-foreground" />
                <Input
                  id={`${role}-phone`}
                  name="phone"
                  dir="ltr"
                  inputMode="tel"
                  autoComplete="username"
                  className="ps-10 text-end"
                  placeholder="07XX XXX XXXX"
                  required
                />
              </div>
            </div>
          ) : (
            <div className="field-group">
              <Label htmlFor="admin-username">اسم المستخدم</Label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute start-3.5 top-3.5 size-4 text-muted-foreground" />
                <Input
                  id="admin-username"
                  name="username"
                  className="ps-10"
                  autoComplete="username"
                  required
                />
              </div>
            </div>
          )}
          <div className="field-group">
            <Label htmlFor={`${role}-password`}>كلمة المرور</Label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute start-3.5 top-3.5 size-4 text-muted-foreground" />
              <PasswordInput
                id={`${role}-password`}
                name="password"
                className="ps-10"
                autoComplete="current-password"
                required
              />
            </div>
          </div>
          {state.error && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-400/10 dark:text-red-300"
            >
              {state.error}
            </p>
          )}
          <Button className="w-full" type="submit" disabled={pending}>
            {pending ? (
              "جاري الدخول…"
            ) : (
              <>
                <LogIn /> تسجيل الدخول
              </>
            )}
          </Button>
        </form>
        {isSeller && devCredentials && (
          <p className="mt-5 text-center text-xs text-muted-foreground">
            حساب التطوير المحلي: {devCredentials.phone} / {devCredentials.password}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
