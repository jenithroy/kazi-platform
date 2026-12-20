import Link from "next/link";
import Image from "next/image";
import { moqLine } from "@/lib/products";

/** Shared card for /collections' grid, the lookbook's sections and a product page's "related" row. */
export function ProductCard({ product }) {
  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative aspect-[3/4] overflow-hidden rounded-sm bg-white ring-1 ring-inset ring-pine/10">
        <Image
          src={product.image}
          alt={`${product.name}, front`}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="object-cover transition-opacity duration-300 group-hover:opacity-0"
        />
        {/* The back of the garment shows on hover, as the lookbook prints both. */}
        <Image
          src={product.imageBack}
          alt=""
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      </div>
      <div className="mt-3">
        <p className="font-body text-xs tracking-[0.1em] text-pine uppercase">{product.name}</p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <span className="font-body text-xs text-pine-soft">{product.range}</span>
          <span className="font-body text-[10px] tracking-[0.06em] tabular-nums text-pine-soft">
            {moqLine(product)}
          </span>
        </div>
      </div>
    </Link>
  );
}
