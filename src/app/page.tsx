import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  MessageCircleMore,
  PackageCheck,
  ShoppingBag,
  Sparkles,
  Store,
} from "lucide-react";

const features = [
  "متجر جاهز للموبايل",
  "طلبات مباشرة على واتساب",
  "إدارة سهلة للمنتجات",
  "رابط واحد لكل شيء",
];

export default function Home() {
  return (
    <main className="landing-page min-h-[100dvh] overflow-hidden">
      <header className="landing-nav shell">
        <Link href="/" className="landing-logo" aria-label="طلب لنك، الصفحة الرئيسية">
          <span className="landing-logo-mark"><Store aria-hidden /></span>
          <span>طلب لنك</span>
        </Link>
        <nav className="landing-nav-links" aria-label="التنقل الرئيسي">
          <Link href="#how">شلون يشتغل؟</Link>
          <Link href="/rep/login">دخول المندوب</Link>
          <Link href="/seller/login" className="landing-nav-cta">
            دخول البائع
          </Link>
        </nav>
      </header>

      <section className="landing-hero shell">
        <div className="landing-hero-copy">
          <p className="landing-eyebrow"><Sparkles aria-hidden /> متجرك صار أسهل</p>
          <h1>
            كل منتجاتك.
            <span>برابط واحد.</span>
          </h1>
          <p className="landing-hero-lead">
            زبائنك يتصفحون، يختارون، ويرسلون الطلب كامل على واتساب.
          </p>
          <div className="landing-actions">
            <Link href="/s/um-ali-kitchen" className="landing-primary-button">
              جرّب المتجر <ArrowLeft aria-hidden />
            </Link>
            <Link href="#how" className="landing-text-link">
              شوف شلون يشتغل
            </Link>
          </div>
        </div>
        <div className="landing-hero-art">
          <div className="landing-image-frame">
            <Image
              src="/landing/hero-products.png"
              alt="تشكيلة منتجات عصرية معروضة بأسلوب متجر إلكتروني"
              fill
              priority
              sizes="(max-width: 900px) 100vw, 58vw"
            />
          </div>
          <div className="landing-float-card landing-float-order">
            <span><ShoppingBag aria-hidden /></span>
            <div><strong>الطلب جاهز</strong><small>ينرسل على واتساب</small></div>
            <Check aria-hidden />
          </div>
          <div className="landing-float-card landing-float-products">
            <strong>+12</strong><small>منتج مرتب</small>
          </div>
        </div>
      </section>

      <div className="landing-marquee" aria-label={features.join("، ")}>
        <div>
          {[...features, ...features].map((feature, index) => (
            <span key={`${feature}-${index}`}>{feature}<Sparkles aria-hidden /></span>
          ))}
        </div>
      </div>

      <section className="landing-showcase shell" id="store">
        <div className="landing-showcase-image landing-reveal">
          <Image
            src="/landing/collection.png"
            alt="مجموعة من منتجات متجر عصري تشمل سماعات وكاميرا وعطر"
            fill
            sizes="(max-width: 767px) 100vw, 55vw"
          />
        </div>
        <div className="landing-showcase-copy landing-reveal">
          <h2>مو مجرد قائمة.<br />هذا متجرك الحقيقي.</h2>
          <p>
            صور، أسعار، عروض وأقسام مرتبة. كل شيء واضح للزبون من أول نظرة.
          </p>
          <Link href="/s/um-ali-kitchen" className="landing-primary-button">
            افتح المتجر التجريبي <ArrowLeft aria-hidden />
          </Link>
        </div>
      </section>

      <section className="landing-flow shell" id="how">
        <div className="landing-flow-heading landing-reveal">
          <h2>من الرابط للطلب<br />بثلاث حركات.</h2>
        </div>
        <div className="landing-flow-steps">
          <article className="landing-reveal">
            <span><Store aria-hidden /></span>
            <h3>اعرض منتجاتك</h3>
            <p>نزّل الصور والسعر وخلي كل منتج بمكانه.</p>
          </article>
          <article className="landing-reveal">
            <span><ShoppingBag aria-hidden /></span>
            <h3>الزبون يختار</h3>
            <p>يضيف المنتجات للسلة بدون تحميل أي تطبيق.</p>
          </article>
          <article className="landing-reveal">
            <span><MessageCircleMore aria-hidden /></span>
            <h3>استلم الطلب</h3>
            <p>يوصلك الطلب مرتب وكامل على واتساب.</p>
          </article>
        </div>
      </section>

      <section className="landing-benefit shell">
        <div className="landing-benefit-panel landing-reveal">
          <PackageCheck aria-hidden />
          <p>أقل رسائل ذهاب ورجوع.<br /><strong>طلبات أوضح، وبيع أسرع.</strong></p>
        </div>
        <div className="landing-price landing-reveal">
          <p>متجرك لمدة 6 أشهر</p>
          <strong>35,000 <small>د.ع</small></strong>
          <Link href="/seller/login">ادخل لمتجرك <ArrowLeft aria-hidden /></Link>
        </div>
      </section>

      <footer className="landing-footer shell">
        <div className="landing-logo"><span className="landing-logo-mark"><Store aria-hidden /></span><span>طلب لنك</span></div>
        <p>متجر بسيط للمشاريع العراقية.</p>
        <div>
          <Link href="/rep/login">دخول المندوب</Link>
          <Link href="/admin/login">الإدارة</Link>
        </div>
      </footer>
    </main>
  );
}
