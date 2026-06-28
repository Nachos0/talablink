"use client";

import { useState } from "react";
import { Check, ChevronDown, FileCheck2 } from "lucide-react";
import { acceptRepTerms } from "@/app/rep/actions";
import { REP_TERMS, REP_TERMS_VERSION } from "@/lib/rep-terms";

export function RepTermsAcceptance() {
  const [read, setRead] = useState(false);
  const [agreed, setAgreed] = useState(false);

  return (
    <form action={acceptRepTerms} className="terms-card">
      <input type="hidden" name="version" value={REP_TERMS_VERSION} />
      <div className="terms-title">
        <span><FileCheck2 aria-hidden /></span>
        <div>
          <p>قبل ما تبدي</p>
          <h1>اتفاق العمل للمندوب</h1>
          <small>اقرأ البنود للنهاية ثم أكد موافقتك.</small>
        </div>
      </div>

      <div
        className="terms-scroll"
        tabIndex={0}
        onScroll={(event) => {
          const node = event.currentTarget;
          if (node.scrollHeight - node.scrollTop - node.clientHeight < 24) setRead(true);
        }}
      >
        <div className="terms-intro">
          هذه البنود توضح طريقة العمل، احتساب العمولة، والتعامل الصحيح مع الزبائن.
        </div>
        {REP_TERMS.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            <ul>
              {section.items.map((item) => (
                <li key={item}><Check aria-hidden /> <span>{item}</span></li>
              ))}
            </ul>
          </section>
        ))}
        <p className="terms-end">وصلت للنهاية. راجع البنود المهمة قبل الموافقة.</p>
      </div>

      {!read && (
        <p className="terms-read-hint"><ChevronDown aria-hidden /> اسحب واقرأ البنود للنهاية</p>
      )}
      <label className={`terms-agree ${!read ? "terms-agree-disabled" : ""}`}>
        <input
          type="checkbox"
          name="accepted"
          checked={agreed}
          disabled={!read}
          onChange={(event) => setAgreed(event.target.checked)}
        />
        <span>قرأت الشروط وأوافق على الالتزام بها</span>
      </label>
      <button type="submit" className="terms-submit" disabled={!read || !agreed}>
        أوافق وأدخل لوحة المندوب
      </button>
    </form>
  );
}
