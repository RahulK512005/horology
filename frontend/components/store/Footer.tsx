import Link from "next/link";
import { Wordmark } from "./Header";
import { StoreForm } from "./Forms";

export default function Footer() {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  return <footer className="site-footer">
    <div className="footer-inner">
      <section className="footer-letter"><div><p className="eyebrow">The Horology Letter</p><h2>From the atelier.</h2><p>New editions, watchmaking notes and collection previews.</p></div><StoreForm mode="newsletter" /></section>
      <div className="footer-columns">
        <div><Wordmark /><p>Considered watches for the moments you keep.</p></div>
        <nav aria-label="Footer collections"><h3>Collections</h3><Link href="/shop">All watches</Link><Link href="/collections/automatic">Automatic</Link><Link href="/collections/minimalist">Minimalist</Link><Link href="/collections/luxury">Signature</Link></nav>
        <nav aria-label="Client care"><h3>Client care</h3><Link href="/contact">Contact us</Link><Link href="/policies/shipping">Shipping & returns</Link><Link href="/account/orders">Track an order</Link><Link href="/account">Your account</Link></nav>
        <nav aria-label="Maison"><h3>The maison</h3><Link href="/about">Our craft</Link><Link href="/policies/privacy">Privacy</Link><Link href="/policies/terms">Terms</Link>{site && <a href={'https://www.pinterest.com/pin/create/button/?url=' + encodeURIComponent(site)} target="_blank" rel="noreferrer">Share on Pinterest</a>}</nav>
      </div>
      <div className="footer-end"><span>© {new Date().getFullYear()} HOROLOGY</span><span>India · INR ₹</span><span>Demonstration boutique · Test payments only</span></div>
    </div>
  </footer>;
}
