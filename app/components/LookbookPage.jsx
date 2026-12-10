import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { LOOKBOOK_PDF, lookbookSections, products } from "@/lib/products";
import { ProductCard } from "@/components/ProductCard";

const filledButton =
  "inline-flex h-11 items-center justify-center rounded-sm btn-solid px-6 font-body text-sm font-semibold tracking-wide text-bone";
const outlineButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-sm border border-pine px-6 font-body text-sm font-semibold tracking-wide text-pine transition-colors hover:bg-pine hover:text-bone";

// The lookbook page is the lookbook (lib/products.js): its sections in its order, every style
// a card that opens the product page, and the PDF itself to download.
export function LookbookPage() {
  const sections = lookbookSections();

  return (
    <div className="bg-paper">
      <section className="px-6 pb-10 pt-16 md:px-8 md:pb-12 md:pt-20">
        <div className="mx-auto max-w-[1440px]">
          <span className="mb-4 block font-body text-xs uppercase tracking-[0.18em] text-moss-deep">
            Lookbook &middot; Sep 2026 &middot; Issue 1
          </span>
          <h1 className="max-w-2xl font-display text-3xl text-pine md:text-4xl">
            Thirty blanks, crafted with purpose.
          </h1>
          <p className="mt-4 max-w-xl font-body leading-relaxed text-pine-soft">
            The summer collection: {products.length} wholesale blank styles across tees, long
            sleeves, tanks, hoodies, jackets and bottoms, each with its spec sheet and size chart.
            Every one is made to order in our Kathmandu atelier, from {products[0].moq} pieces per
            style.
          </p>
          <a href={LOOKBOOK_PDF} download className={`${outlineButton} mt-8`}>
            Download the lookbook (PDF) <ArrowDown size={14} strokeWidth={1.5} />
          </a>
        </div>
      </section>

      {sections.map((section) => (
        <section
          key={section.title}
          aria-labelledby={`lookbook-${section.title.replace(/[^a-z]+/gi, "-").toLowerCase()}`}
          className="border-t border-pine/15 px-6 py-12 md:px-8 md:py-16"
        >
          <div className="mx-auto max-w-[1440px]">
            <h2
              id={`lookbook-${section.title.replace(/[^a-z]+/gi, "-").toLowerCase()}`}
              className="mb-8 font-display text-2xl text-pine md:text-3xl"
            >
              {section.title}
            </h2>
            <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
              {section.products.map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>
          </div>
        </section>
      ))}

      <section className="border-t border-pine/15 py-20">
        <div className="mx-auto max-w-[1440px] px-6 text-center md:px-8">
          <h2 className="mb-3 font-display text-3xl text-pine md:text-4xl">
            Looking for bespoke manufacturing?
          </h2>
          <p className="mb-8 font-body text-pine-soft">
            Low-impact, non-toxic dyes. Zero-waste pattern cutting. Fair-wage workshop production.
            One Kathmandu atelier, start to finish.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/atelier" className={outlineButton}>
              Enter the Atelier
            </Link>
            <Link href="/quote" className={filledButton}>
              Get a Quote
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
