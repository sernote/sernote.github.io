import Image from "next/image";
import Link from "next/link";

export function SiteBrand({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" onClick={onClick} aria-label="notevskii.tech — на главную" className="site-brand">
      <Image alt="" src="/mark.svg" width={35} height={32} loading="eager" />
      <span>notevskii<span className="brand-suffix">.tech</span></span>
    </Link>
  );
}

export function TelegramIcon() {
  return (
    <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
      <path d="M21.7 3.16c-.42-.16-.94-.07-1.48.13L2.66 10.2c-1.71.67-1.67 1.59-.35 2.03l4.58 1.48 10.71-6.8c.51-.34.99-.14.6.2l-8.66 7.83-.34 4.68c.49 0 .71-.22 1-.49l2.3-2.24 4.79 3.53c.9.49 1.54.24 1.79-.83l3.18-14.97c.15-.78-.05-1.28-.56-1.46Z" />
    </svg>
  );
}
