import Image from "next/image";

export default function CinemasPage() {
  return (
    <main className="mx-auto w-full min-w-0 max-w-7xl flex-1 px-4 pb-12 pt-8 font-[var(--font-dm-sans)] text-[var(--color-text-primary)] sm:px-6 sm:pt-10 lg:px-8">
      <header className="mb-8">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-primary)]">
          Our cinema
        </p>

        <h1 className="font-[family-name:var(--font-Lora)] text-3xl font-semibold sm:text-4xl">
          CineBook Central
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--color-text-secondary)] sm:text-base">
          A welcoming place to settle in and enjoy your next movie.
        </p>
      </header>

      <section className="grid min-w-0 overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] md:grid-cols-[1.1fr_0.9fr]">
        <div className="relative aspect-[4/3] min-w-0 overflow-hidden bg-[var(--color-surface-muted)] md:aspect-auto md:min-h-[26rem]">
          <Image
            src="/images/cinema/cinebook-central.png"
            alt="CineBook Central cinema"
            fill
            sizes="(max-width: 768px) 100vw, 55vw"
            className="object-cover object-center"
            priority
          />
        </div>

        <div className="flex min-w-0 flex-col justify-center p-6 sm:p-8 lg:p-10">
          <h2 className="font-[family-name:var(--font-Lora)] text-2xl font-semibold sm:text-3xl">
            Visit us
          </h2>

          <p className="mt-3 text-sm leading-6 text-[var(--color-text-secondary)]">
            Find CineBook Central at Central Park Mall in West Jakarta.
          </p>

          <dl className="mt-7 divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
            <div className="grid grid-cols-[6rem_1fr] gap-4 py-4">
              <dt className="text-sm text-[var(--color-text-secondary)]">
                Cinema
              </dt>
              <dd className="text-sm font-semibold text-[var(--color-text-primary)]">
                CineBook Central
              </dd>
            </div>

            <div className="grid grid-cols-[6rem_1fr] gap-4 py-4">
              <dt className="text-sm text-[var(--color-text-secondary)]">
                Location
              </dt>
              <dd className="text-sm font-semibold text-[var(--color-text-primary)]">
                Central Park Mall, West Jakarta
              </dd>
            </div>

            <div className="grid grid-cols-[6rem_1fr] gap-4 py-4">
              <dt className="text-sm text-[var(--color-text-secondary)]">
                Visit
              </dt>
              <dd className="text-sm leading-6 text-[var(--color-text-primary)]">
                Check your movie schedule before heading to the cinema.
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </main>
  );
}