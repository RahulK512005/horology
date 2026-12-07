import { StoreForm } from "@/components/store/Forms";

export const metadata = { title: "Contact" };
export default function Contact() {
  return <section className="page-shell"><h1>Contact Horology</h1><p>Ask about a watch, delivery, or an existing order.</p><StoreForm mode="contact" /></section>;
}
