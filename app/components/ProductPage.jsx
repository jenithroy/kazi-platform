"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { ArrowLeft, ArrowRight, Box, ChevronDown, ChevronUp, Image as ImageIcon, ShoppingBag } from "lucide-react";
import QtyStepper from "@/components/Atelier/QtyStepper";
import { CARE, getProductBySlug, getRelatedProducts } from "@/lib/products";
import { stageBackground } from "@/lib/garments";
import { ProductCard } from "@/components/ProductCard";
import { useCart } from "@/lib/cart-context";

// The reference build's product page swaps in a real three.js viewer here (GarmentViewer,
// see the Atelier's own 3D configurator). That component isn't part of this port — this repo's
// Atelier instead standardized on GarmentMockup2D (the same recolourable flat-lay mockup the
// Atelier's 2D editor uses), so the "3D toggle" below reuses that existing component rather
// than pointing at a module that doesn't exist here.
const GarmentMockup2D = dynamic(
  () => import("@/components/Atelier/GarmentMockup2D").then((mod) => mod.GarmentMockup2D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center font-body text-xs text-pine-soft">
        Loading preview…
      </div>
    ),
  },
);

const filledButton =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm btn-gradient px-6 font-body text-sm font-semibold tracking-wide text-bone sm:w-auto";
const outlineButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-sm border border-pine px-6 font-body text-sm font-semibold tracking-wide text-pine transition-colors hover:bg-pine hover:text-bone";

const SIDES = [
  { id: "front", label: "Front" },
  { id: "back", label: "Back" },
];

function Accordion({ id, title, open, onToggle, children }) {
  return (
    <div className="border-b border-pine/15">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`product-${id}`}
        className="flex w-full items-center justify-between py-4 text-left font-body text-xs tracking-[0.12em] text-pine uppercase"
      >
        <span>{title}</span>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      {open && <div id={`product-${id}`} className="pb-4">{children}</div>}
    </div>
  );
}

function BulletList({ items }) {
  return (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2 font-body text-sm text-pine-soft">
          <span className="mt-1 text-moss-deep">•</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function SizeChart({ chart, name }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse font-body text-sm tabular-nums">
        <caption className="sr-only">{name} measurements in inches</caption>
        <thead>
          <tr className="border-b border-pine/15 text-left text-[11px] tracking-[0.1em] text-pine-soft uppercase">
            <th scope="col" className="py-2 pr-3 font-medium">
              Inches
            </th>
            {chart.sizes.map((size) => (
              <th key={size} scope="col" className="px-2 py-2 text-center font-medium">
                {size}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {chart.rows.map((row) => (
            <tr key={row.label} className="border-b border-pine/10 last:border-b-0">
              <th scope="row" className="py-2 pr-3 text-left font-normal text-pine">
                {row.label}
              </th>
              {row.values.map((value, index) => (
                <td key={chart.sizes[index]} className="px-2 py-2 text-center text-pine-soft">
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 font-body text-xs text-pine-soft">Measurements may vary by ±0.5 inches.</p>
    </div>
  );
}

export function ProductPage({ slug }) {
  const product = getProductBySlug(slug);
  const { addItem } = useCart();

  const [size, setSize] = useState(product?.sizeChart.sizes[0] ?? null);
  const [qty, setQty] = useState(product?.moq ?? 100);
  const [side, setSide] = useState("front");
  const [viewMode, setViewMode] = useState("image");
  const [openAccordion, setOpenAccordion] = useState("specs");

  if (!product) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-paper px-6 py-24 md:px-8">
        <div className="max-w-md text-center">
          <h1 className="mb-3 font-display text-3xl text-pine">Product not found</h1>
          <p className="mb-8 font-body text-pine-soft">
            That style may have moved or isn&rsquo;t part of the catalogue anymore.
          </p>
          <Link href="/collections" className={outlineButton}>
            <ArrowLeft size={14} strokeWidth={1.5} /> Back to Collections
          </Link>
        </div>
      </div>
    );
  }

  const relatedProducts = getRelatedProducts(product);
  const showMockup = viewMode === "3d" && product.garmentModel;

  const quoteHref = `/quote?details=${encodeURIComponent(
    `Inquiry for ${product.name} (${product.range}, ${product.colour.name})${size ? `, Size ${size}` : ""}, qty ${qty}`,
  )}`;
  const atelierHref = product.garmentModel
    ? `/atelier?garment=${product.garmentModel}&colour=${encodeURIComponent(product.colour.hex)}`
    : null;

  const fabricLine = [product.fabric.weight, product.fabric.material, product.fabric.type]
    .filter(Boolean)
    .join(" · ");

  function handleAddToBag() {
    addItem(
      {
        id: `${product.slug}-${size ?? ""}`,
        slug: product.slug,
        name: product.name,
        image: product.image,
        color: product.colour.name,
        size: size ?? undefined,
      },
      qty,
    );
  }

  const toggle = (id) => setOpenAccordion(openAccordion === id ? null : id);

  return (
    <div className="bg-paper">
      <section className="px-6 pt-8 pb-4 md:px-8">
        <div className="mx-auto flex max-w-[1200px] items-center gap-2 font-body text-[11px] tracking-[0.1em] text-pine-soft uppercase">
          <Link href="/" className="transition-colors hover:text-pine">
            Home
          </Link>
          <span>/</span>
          <Link
            href={`/collections?category=${encodeURIComponent(product.category)}`}
            className="transition-colors hover:text-pine"
          >
            {product.category}
          </Link>
          <span>/</span>
          <span className="text-pine">{product.name}</span>
        </div>
      </section>

      <section className="px-6 pb-20 md:px-8">
        <div className="mx-auto grid max-w-[1200px] gap-10 lg:grid-cols-2 lg:gap-16">
          {/* Media: the lookbook's front and back photos, or the Atelier's recolourable mockup. */}
          {/* Behind the garment mockup the card deepens for a pale colour, so it keeps its edge instead
              of disappearing into the card. The photos sit on white, like the lookbook page. */}
          <div
            className="relative aspect-[4/5] overflow-hidden rounded-sm bg-white ring-1 ring-inset ring-pine/10 transition-colors duration-300"
            style={showMockup ? { backgroundColor: stageBackground(product.colour.hex, [234, 237, 228]) } : undefined}
          >
            {product.garmentModel && (
              <button
                type="button"
                onClick={() => setViewMode(viewMode === "image" ? "3d" : "image")}
                aria-label={viewMode === "image" ? "Switch to the mockup" : "Switch to the photo"}
                className="absolute top-3 right-3 z-10 flex h-10 w-10 items-center justify-center rounded-sm bg-pine text-bone transition-colors hover:bg-moss-deep"
              >
                {viewMode === "image" ? <Box size={16} strokeWidth={1.5} /> : <ImageIcon size={16} strokeWidth={1.5} />}
              </button>
            )}

            {showMockup ? (
              <GarmentMockup2D garment={product.garmentModel} side={side} colour={product.colour.hex} />
            ) : (
              <Image
                key={side}
                src={side === "front" ? product.image : product.imageBack}
                alt={`${product.name}, ${side}`}
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            )}

            <div
              role="group"
              aria-label="Side"
              className="absolute bottom-3 left-3 z-10 flex rounded-sm bg-white/90 p-0.5 ring-1 ring-pine/15 backdrop-blur"
            >
              {SIDES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSide(option.id)}
                  aria-pressed={side === option.id}
                  className={`h-8 rounded-sm px-3 font-body text-xs font-semibold tracking-wide transition-colors ${
                    side === option.id ? "bg-pine text-bone" : "text-pine hover:bg-pine/10"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Info */}
          <div className="flex flex-col">
            <span className="mb-2 font-body text-xs tracking-[0.18em] text-moss-deep uppercase">
              {product.range} &middot; {product.category}
            </span>
            <h1 className="mb-2 font-display text-3xl text-pine md:text-4xl">{product.name}</h1>
            <p className="mb-4 font-body text-sm text-pine-soft">{fabricLine}</p>
            <p className="mb-6 max-w-md font-body text-sm leading-relaxed text-pine-soft">
              {product.description}
            </p>

            <div className="mb-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-body text-xs tracking-[0.12em] text-pine-soft uppercase">Colour</span>
                <span className="font-body text-xs text-pine">{product.colour.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="h-8 w-8 rounded-full border-2 border-pine/15"
                  style={{ backgroundColor: product.colour.hex }}
                />
                <p className="m-0 font-body text-xs text-pine-soft">
                  Shown in {product.colour.name.toLowerCase()}. Any colour to order, from {product.moq} pieces.
                </p>
              </div>
            </div>

            <div className="mb-5">
              <span className="mb-2 block font-body text-xs tracking-[0.12em] text-pine-soft uppercase">Size</span>
              <div className="flex flex-wrap gap-2">
                {product.sizeChart.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    aria-pressed={size === s}
                    className={`h-11 min-w-11 rounded-sm border px-2 font-body text-sm transition-colors duration-150 ${
                      size === s ? "border-pine bg-pine text-bone" : "border-pine/15 text-pine hover:border-pine/40"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-6">
              <span className="mb-2 block font-body text-xs tracking-[0.12em] text-pine-soft uppercase">
                Quantity <span className="text-pine-soft normal-case">(MOQ {product.moq})</span>
              </span>
              <QtyStepper value={qty} onChange={setQty} min={product.moq} max={10000} step={10} />
            </div>

            <button type="button" onClick={handleAddToBag} data-artsn-buy data-shopping className={`${filledButton} mb-3`}>
              <ShoppingBag size={15} strokeWidth={1.5} /> Add to Bag
            </button>

            <div className="mb-8 flex flex-col gap-3 sm:flex-row">
              {atelierHref && (
                <Link href={atelierHref} className={outlineButton}>
                  Customize in the Atelier <ArrowRight size={14} strokeWidth={1.5} />
                </Link>
              )}
              <Link href={quoteHref} className={outlineButton}>
                Request Sample / Quote
              </Link>
            </div>

            <div className="border-t border-pine/15">
              <Accordion id="specs" title="Specification & Fit" open={openAccordion === "specs"} onToggle={() => toggle("specs")}>
                <BulletList items={product.specs} />
              </Accordion>
              <Accordion id="sizes" title="Size chart" open={openAccordion === "sizes"} onToggle={() => toggle("sizes")}>
                <SizeChart chart={product.sizeChart} name={product.name} />
              </Accordion>
              <Accordion id="care" title="Care" open={openAccordion === "care"} onToggle={() => toggle("care")}>
                <BulletList items={CARE} />
              </Accordion>
            </div>
          </div>
        </div>
      </section>

      {relatedProducts.length > 0 && (
        <section className="border-t border-pine/15 px-6 pt-16 pb-20 md:px-8">
          <div className="mx-auto max-w-[1200px]">
            <h2 className="mb-6 font-display text-2xl text-pine">You might also like</h2>
            <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
              {relatedProducts.map((related) => (
                <ProductCard key={related.slug} product={related} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
