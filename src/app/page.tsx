import Image from "next/image";
import Link from "next/link";
import "./shop.css";

const menu = "/s/um-ali-kitchen";

export default function Home() {
  return (
    <main className="tl">
      <header>
        <Link className="wordmark" href="/">رابط طلب</Link>
        <nav aria-label="التنقل الرئيسي">
          <a href="#how">شلون يشتغل؟</a>
          <Link href="/rep/login">دخول المندوب</Link>
          <Link href="/seller/login">دخول البائع</Link>
        </nav>
      </header>
      <section id="store" className="shop-intro">
        <div>
          <p className="kicker">كتالوگ للمحلات والمطاعم العراقية</p>
          <h1>خلّي طلباتك توصل مرتّبة على واتساب.</h1>
          <p>شارك رابط متجرك. الزبون يشوف الصور والأسعار ويختار الكمية، ويوصلك الطلب كامل برسالة وحدة.</p>
          <div className="shop-actions">
            <Link className="solid" href={menu}>جرّب متجر أم علي ←</Link>
            <Link href="/seller/login">ادخل لمتجرك</Link>
          </div>
        </div>
        <figure>
          <Link href={menu}>
            <Image src="/themes/restaurant-hero.png" alt="دجاج مشوي بالزعفران مع الرز والسلطة" width={850} height={640} priority sizes="(max-width: 760px) 92vw, 540px"/>
          </Link>
          <figcaption><span>من منيو أم علي · دجاج بالزعفران</span><b>١٨٬٠٠٠ د.ع</b></figcaption>
        </figure>
      </section>
      <section id="how" className="steps">
        <h2>شلون يشتغل؟</h2>
        <ol>
          <li><h3>نزّل منتجاتك</h3>أضف صورة وسعر لكل منتج ورتّب المنتجات حسب الصنف.</li>
          <li><h3>شارك الرابط</h3>حطّه بصفحتك أو ارسله للزبون حتى يختار بدون ما ينزّل تطبيق.</li>
          <li><h3>راجع الطلب</h3>توصلك الأصناف والكميات على واتساب وتتفق ويا الزبون على التوصيل.</li>
        </ol>
      </section>
      <section id="themes">
        <h2>اختار عرض يناسب شغلك</h2>
        <div className="catalogs">
          <figure><Image src="/themes/fashion-editorial.png" alt="ملابس" width={420} height={300}/><figcaption>الأزياء</figcaption></figure>
          <figure><Image src="/themes/restaurant-hero.png" alt="وجبة مطعم" width={420} height={300}/><figcaption><Link href={menu}>منيو المطعم ←</Link></figcaption></figure>
          <figure><Image src="/landing/collection.png" alt="تشكيلة منتجات" width={420} height={300}/><figcaption>المنتجات المتنوعة</figcaption></figure>
        </div>
      </section>
      <section className="price">
        <h2>٦ أشهر بـ ٣٥٬٠٠٠ د.ع</h2>
        <Link href="/seller/login" className="solid">دخول البائع ←</Link>
      </section>
      <footer><strong>رابط طلب</strong><a href="https://repsapply-tl.vercel.app/">قدّم كمندوب</a><Link href="/rep/login">دخول المندوب</Link><Link href="/admin/login">الإدارة</Link></footer>
    </main>
  );
}
