import Image from "next/image";

/** Local catalog assets use Next's image optimizer. Admin-uploaded images use the CDN's URL. */
export function Photo({ src, alt, sizes, priority = false }: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
}) {
  const local = src.startsWith("/") && !src.startsWith("//");
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} unoptimized={!local} />;
}
