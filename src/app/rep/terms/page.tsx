import { redirect } from "next/navigation";
import { RepTermsAcceptance } from "@/components/rep-terms-acceptance";
import { requireRep } from "@/lib/auth";
import { REP_TERMS_VERSION } from "@/lib/rep-terms";

export const metadata = { title: "شروط عمل المندوب" };

export default async function RepTermsPage() {
  const rep = await requireRep(false);
  if (rep.termsVersion === REP_TERMS_VERSION) redirect("/rep");

  return (
    <main className="terms-page">
      <div className="terms-shell">
        <div className="terms-brand">
          <span>طلب لنك</span>
          <small>حساب المندوب: {rep.name}</small>
        </div>
        <RepTermsAcceptance />
        <p className="terms-version">نسخة الشروط: {REP_TERMS_VERSION}</p>
      </div>
    </main>
  );
}
