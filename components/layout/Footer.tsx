import Link from "next/link";

const footerLinks = [
  { href: "#", label: "About us" },
  { href: "#", label: "FAQ" },
  { href: "#", label: "Privacy management" },
  { href: "#", label: "Contact us" },
];

export default function Footer() {
  return (
    <footer
      id="footer-container"
      className="mt-auto w-full bg-[var(--color-primary)] text-[var(--color-on-primary)]"
    >
      <div className="mx-auto grid w-full min-w-0 max-w-7xl gap-6 px-4 py-6 sm:px-6 sm:py-7 md:grid-cols-[1.2fr_1fr] md:items-start md:gap-8 lg:px-8">
        <div className="min-w-0">
          <Link
            href="/"
            aria-label="CineBook home"
            className="inline-block font-[family-name:var(--font-Lora)] text-2xl font-medium tracking-[-0.06em] text-[var(--color-on-primary)] no-underline"
          >
            Cine<span className="font-semibold text-[var(--color-accent)]">Book</span>
          </Link>

          <p className="mt-2 max-w-sm text-sm leading-6 text-white/75">
            Your next great movie night starts here.
          </p>

          <div
            id="social-media-container"
            className="mt-3 flex items-center gap-2"
            aria-label="Social media"
          >
            <button
              id="instagram-button"
              className="social-media-button inline-flex size-8 items-center justify-center rounded-full border border-white/15 text-[var(--color-accent)] transition-colors hover:border-white/40 hover:bg-white/10 hover:text-white"
              type="button"
              aria-label="Instagram"
            >
              <i className="fa-brands fa-instagram" aria-hidden="true" />
            </button>

            <button
              id="tiktok-button"
              className="social-media-button inline-flex size-8 items-center justify-center rounded-full border border-white/15 text-[var(--color-accent)] transition-colors hover:border-white/40 hover:bg-white/10 hover:text-white"
              type="button"
              aria-label="TikTok"
            >
              <i className="fa-brands fa-tiktok" aria-hidden="true" />
            </button>

            <button
              id="youtube-button"
              className="social-media-button inline-flex size-8 items-center justify-center rounded-full border border-white/15 text-[var(--color-accent)] transition-colors hover:border-white/40 hover:bg-white/10 hover:text-white"
              type="button"
              aria-label="YouTube"
            >
              <i className="fa-brands fa-youtube" aria-hidden="true" />
            </button>

            <button
              id="twitter-button"
              className="social-media-button inline-flex size-8 items-center justify-center rounded-full border border-white/15 text-[var(--color-accent)] transition-colors hover:border-white/40 hover:bg-white/10 hover:text-white"
              type="button"
              aria-label="X"
            >
              <i className="fa-brands fa-x-twitter" aria-hidden="true" />
            </button>

            <button
              id="facebook-button"
              className="social-media-button inline-flex size-8 items-center justify-center rounded-full border border-white/15 text-[var(--color-accent)] transition-colors hover:border-white/40 hover:bg-white/10 hover:text-white"
              type="button"
              aria-label="Facebook"
            >
              <i className="fa-brands fa-facebook" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="min-w-0 md:justify-self-end md:pt-1">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/60">
            Explore CineBook
          </h2>

          <nav
            aria-label="Footer navigation"
            className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-6"
          >
            {footerLinks.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="text-sm text-white/85 no-underline transition-colors hover:text-[var(--color-accent)]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="border-t border-white/15 pt-4 text-xs text-white/60 md:col-span-2">
          <p>&copy; 2026 CineBook. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}