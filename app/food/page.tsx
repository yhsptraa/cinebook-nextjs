import Image from "next/image";

const foodItems = [
  {
    name: "Classic Popcorn",
    description: "A movie-night favorite, ready for the opening scene.",
    image: "/images/foods/popcorn.png",
    imageAlt: "Popcorn in a red and white cinema box",
    imageClass: "object-cover",
    imageBackground: "bg-[#241b19]",
  },
  {
    name: "Cold Refreshment",
    description: "A refreshing drink to enjoy throughout the show.",
    image: "/images/foods/soda.png",
    imageAlt: "A cold drink in a red cup",
    imageClass: "object-contain p-5",
    imageBackground: "bg-[#f1efeb]",
  },
];

export default function FoodPage() {
  return (
    <main className="mx-auto w-full min-w-0 max-w-7xl flex-1 px-4 pb-12 pt-8 font-[var(--font-dm-sans)] text-[var(--color-text-primary)] sm:px-6 sm:pt-10 lg:px-8">
      <header className="mb-8">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-primary)]">
          Food &amp; beverage
        </p>

        <h1 className="font-[family-name:var(--font-Lora)] text-3xl font-semibold sm:text-4xl">
          Snacks for the show
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--color-text-secondary)] sm:text-base">
          Pick up a movie-night favorite to enjoy while you watch.
        </p>
      </header>

      <section
        aria-label="Food and drinks"
        className="grid min-w-0 gap-5 sm:grid-cols-2 sm:gap-6"
      >
        {foodItems.map((item) => (
          <article
            key={item.name}
            className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]"
          >
            <div
              className={`relative aspect-[4/3] min-w-0 overflow-hidden ${item.imageBackground}`}
            >
              <Image
                src={item.image}
                alt={item.imageAlt}
                fill
                sizes="(max-width: 640px) 100vw, 50vw"
                className={item.imageClass}
              />
            </div>

            <div className="flex flex-1 flex-col p-5 sm:p-6">
              <h2 className="font-[family-name:var(--font-Lora)] text-xl font-semibold">
                {item.name}
              </h2>

              <p className="mt-2 text-sm leading-6 text-[var(--color-text-secondary)]">
                {item.description}
              </p>

              <button
                type="button"
                aria-label={`Buy ${item.name}`}
                className="mt-5 w-full rounded-full bg-[var(--color-primary)] px-5 py-3 text-sm font-semibold text-[var(--color-on-primary)] transition-colors hover:bg-[var(--color-primary-hover)]"
              >
                Buy
              </button>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}