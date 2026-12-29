import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { getProductBySlug, moqLine, products } from "@/lib/products";

// The blank picker at the foot of the hero. MOQs come from the catalogue (lib/products.js) so
// they can't drift from /collections; the two blank garments deep-link into the Atelier on the
// lookbook's black (?garment=&colour=, see AtelierPage).

// The lookbook's blanks are black, so the deep link opens the Atelier on black, matching the photo.
const ATELIER_COLOUR = "#1A1A1A";

const tee = getProductBySlug("mens-loose-fit-tee");
const hoodie = getProductBySlug("unisex-regular-fit-hoodie");

// Each shows its product's lookbook photo from /collections, cropped like the picture cards below.
//
// Every photo is a 3:4 portrait with the garment centred and a 12% margin (lib/products.js), shown
// here as a 4:3 crop, so the middle ~56% of its height is visible: the chest of a top, the hips and
// thighs of a pair of trousers. `position` picks that band; `zoom` and `origin` are there for a
// photo that needs sliding. Re-measure these if a photo is replaced.
const GARMENT_CARDS = [
  { garment: "t-shirt", title: "Tees", product: tee, position: "50% 50%" },
  { garment: "hoodie", title: "Hoodies", product: hoodie, position: "50% 50%" },
];

// The tee and hoodie have their own cards above, so the two picture cards are Sweatpants and
// Jeans; "See every blank" covers the rest of the range. Each shows its product's own lookbook
// photo (lib/products.js), framed the same way as the cards above.
const PHOTO_CARDS = [
  { title: "Sweatpants", product: getProductBySlug("unisex-loose-fit-sweatpants"), position: "50% 40%" },
  { title: "Jeans", product: getProductBySlug("unisex-straight-fit-jeans"), position: "50% 40%" },
];

// The title link is stretched over the whole card, so a keyboard-focused card gets the ring
// (the link's own outline would only wrap the title text). A white ring with a pine one outside
// it, so it shows against both the dark sky and the bright snow that can sit behind the cards.
const focusRing = "has-[a:focus-visible]:shadow-[0_0_0_3px_#fff,0_0_0_6px_#1b3a2b]";

const cardShell = `group relative flex flex-col overflow-hidden rounded-[1.25rem] bg-bone shadow-[0_22px_44px_-16px_rgba(2,24,90,0.6)] ring-1 ring-white/50 transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_28px_52px_-16px_rgba(2,24,90,0.7)] motion-safe:animate-rise ${focusRing}`;

// Below xl the cards are a swipeable rail at a fixed width (five across would be ~130px each
// on a tablet and the titles collide with the arrows); from xl they share the row as a grid.
const mobileSlot = "w-[64vw] max-w-[15.5rem] shrink-0 snap-start xl:w-auto xl:max-w-none max-md:motion-safe:mr-3";

// On phones the rail drifts by itself, so it holds the cards twice and slides by half its width (the spacing is each
// card's own margin there, so both halves are the same length). The second set is a copy: hidden from screen readers and
// the keyboard, and not shown at all from md up or with reduced motion, where the rail is swiped as before.
const cloneClass = "md:hidden motion-reduce:hidden";

function ArrowChip() {
  return (
    <span
      aria-hidden="true"
      className="grid size-9 shrink-0 place-items-center rounded-full bg-pine text-bone transition-colors duration-200 group-hover:bg-moss-deep"
    >
      <ArrowUpRight size={16} weight="bold" />
    </span>
  );
}

function CardText({ title, href, meta, srSuffix, clone }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="m-0 font-display text-xl leading-none text-pine">
          <Link href={href} tabIndex={clone ? -1 : undefined} className="after:absolute after:inset-0 after:content-['']">
            {title}
            <span className="sr-only"> — {srSuffix}</span>
          </Link>
        </h3>
        <p className="m-0 mt-1.5 font-body text-[0.8125rem] leading-tight text-pine-soft">{meta}</p>
      </div>
      <ArrowChip />
    </div>
  );
}

// The card's picture. The static zoom sits on a wrapper, so the hover zoom on the image itself
// still scales about the picture's own centre.
function CardPhoto({ card }) {
  const { zoom = 1, origin = "50% 50%" } = card;
  return (
    <div className="relative aspect-[4/3] overflow-hidden">
      <div className="absolute inset-0" style={{ transform: `scale(${zoom})`, transformOrigin: origin }}>
        <Image
          src={card.product.image}
          alt=""
          fill
          sizes="(min-width: 1280px) 20vw, 250px"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          style={{ objectPosition: card.position }}
        />
      </div>
    </div>
  );
}

function GarmentCard({ card, index, clone }) {
  const href = `/atelier?garment=${card.garment}&colour=${encodeURIComponent(ATELIER_COLOUR)}`;

  return (
    <li
      aria-hidden={clone || undefined}
      className={`${cardShell} ${mobileSlot} ${clone ? cloneClass : ""}`}
      style={{ animationDelay: `${index * 90 + 150}ms` }}
    >
      <CardPhoto card={card} />
      <div className="flex flex-1 flex-col px-4 pb-3.5 pt-3.5">
        <CardText
          title={card.title}
          href={href}
          meta={moqLine(card.product)}
          srSuffix="customise in the Atelier"
          clone={clone}
        />
      </div>
    </li>
  );
}

function PhotoCard({ card, index, clone }) {
  return (
    <li
      aria-hidden={clone || undefined}
      className={`${cardShell} ${mobileSlot} ${clone ? cloneClass : ""}`}
      style={{ animationDelay: `${index * 90 + 150}ms` }}
    >
      <CardPhoto card={card} />
      <div className="flex flex-1 flex-col px-4 pb-3.5 pt-3.5">
        <CardText
          title={card.title}
          href={`/products/${card.product.slug}`}
          meta={moqLine(card.product)}
          srSuffix="view the product"
          clone={clone}
        />
      </div>
    </li>
  );
}

function AllBlanksCard({ index, clone }) {
  return (
    <li
      aria-hidden={clone || undefined}
      className={`${mobileSlot} ${clone ? cloneClass : ""} btn-gradient group relative flex min-h-[12rem] flex-col justify-between overflow-hidden rounded-[1.25rem] p-5 text-bone shadow-[0_22px_44px_-16px_rgba(2,24,90,0.6)] hover:-translate-y-1 motion-safe:animate-rise ${focusRing}`}
      style={{ animationDelay: `${index * 90 + 150}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="m-0 font-body text-xs font-semibold uppercase tracking-[0.16em] text-bone">
          {products.length} blanks
        </p>
        {/* Top-right, because the floating WhatsApp button lives in the bottom-right corner. */}
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-bone text-moss-deep transition-transform duration-200 group-hover:translate-x-0.5"
        >
          <ArrowRight size={16} weight="bold" />
        </span>
      </div>
      <div>
        <h3 className="m-0 font-display text-[1.625rem] leading-[1.02]">
          <Link href="/collections" tabIndex={clone ? -1 : undefined} className="after:absolute after:inset-0 after:content-['']">
            See every blank
          </Link>
        </h3>
        <p className="m-0 mt-2 max-w-[19ch] font-body text-[0.8125rem] leading-snug text-bone">
          Tees, long sleeves, tanks, hoodies, jackets, jeans and sweatpants &mdash; all from 100 pieces.
        </p>
      </div>
    </li>
  );
}

export function BlankRail() {
  return (
    <div className="mx-auto w-full max-w-[1280px]">
      {/* Dark pills rather than bare text: behind this row the photo can be bright snow. */}
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 className="m-0 rounded-full bg-[#04102a]/60 px-3.5 py-1.5 font-body text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-sm">
          Start from a blank
        </h2>
        <p className="m-0 hidden rounded-full bg-[#04102a]/60 px-3.5 py-1.5 font-body text-[0.8125rem] text-white backdrop-blur-sm sm:block">
          Pick one, add your branding &mdash; we do the rest.
        </p>
      </div>

      {/* scroll-px keeps the snapped first card inset by the same padding the rail bleeds out of. */}
      <div className="max-md:motion-safe:-mx-5 max-md:motion-safe:overflow-x-clip">
        <ul className="-mx-5 m-0 flex snap-x snap-mandatory scroll-px-5 list-none gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] md:-mx-8 md:scroll-px-8 md:px-8 xl:mx-0 xl:grid xl:scroll-px-0 xl:grid-cols-5 xl:overflow-visible xl:px-0 xl:pb-0 [&::-webkit-scrollbar]:hidden max-md:motion-safe:mx-0 max-md:motion-safe:w-max max-md:motion-safe:animate-[marquee_32s_linear_infinite] max-md:motion-safe:gap-0 max-md:motion-safe:overflow-visible max-md:motion-safe:px-0 max-md:motion-safe:pt-1 max-md:has-[a:focus-visible]:[animation-play-state:paused] max-md:active:[animation-play-state:paused]">
          {[false, true].map((clone) => (
            <Fragment key={String(clone)}>
              {GARMENT_CARDS.map((card, i) => (
                <GarmentCard key={card.garment} card={card} index={i} clone={clone} />
              ))}
              {PHOTO_CARDS.map((card, i) => (
                <PhotoCard key={card.title} card={card} index={GARMENT_CARDS.length + i} clone={clone} />
              ))}
              <AllBlanksCard index={GARMENT_CARDS.length + PHOTO_CARDS.length} clone={clone} />
            </Fragment>
          ))}
        </ul>
      </div>
    </div>
  );
}
