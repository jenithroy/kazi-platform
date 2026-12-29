import { Reveal } from "@/components/Reveal";

// `scale` corrects for how much of each SVG's own canvas its mark actually fills — bold
// wordmarks (Wise, Aramex, Pond's, Samsung) read big even inside a modest box, while fine-lined
// or heavily-padded marks (Nude, Signature, Sunsilk) need a boost to carry equal visual weight
// in the row. Tuned by eye against the rendered strip, not derived from the SVGs' viewBoxes.
const BRANDS = [
  { name: "Wise", file: "wise.svg", scale: 0.85 },
  { name: "Dove", file: "dove.svg", scale: 1 },
  { name: "Nude", file: "nude.svg", scale: 1.4 },
  { name: "Aramex", file: "aramex.svg", scale: 0.85 },
  { name: "Happydent", file: "happydent.svg", scale: 0.9 },
  { name: "Pond's", file: "ponds.svg", scale: 0.8 },
  { name: "Signature", file: "signature.svg", scale: 1.5 },
  { name: "PUBG Mobile", file: "pubg-mobile.svg", scale: 1.05 },
  { name: "Sunsilk", file: "sunsilk.svg", scale: 1.3 },
  { name: "Samsung", file: "samsung.svg", scale: 0.85 },
];

function BrandLogo({ name, file, scale }) {
  return (
    <div
      role="img"
      aria-label={name}
      className="h-7 w-24 shrink-0 bg-pine opacity-55 transition-opacity duration-200 hover:opacity-100 md:h-9 md:w-28"
      style={{
        maskImage: `url(/logos/${file})`,
        WebkitMaskImage: `url(/logos/${file})`,
        maskSize: "contain",
        WebkitMaskSize: "contain",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskPosition: "center",
        transform: `scale(${scale})`,
      }}
    />
  );
}

// A drifting strip of the logos, on the same paper as the video panel below it. The track holds the list four times
// and slides by half its width, so the loop restarts invisibly; it stops under the pointer. With reduced motion it is
// a still, wrapped set of the logos instead.
export function BrandsSection() {
  return (
    <section id="brands" className="bg-paper pt-10 md:pt-12">
      <Reveal
        as="h2"
        className="m-0 text-balance px-6 text-center font-body text-sm font-semibold uppercase tracking-[0.14em] text-pine md:text-base"
      >
        Brands We Have Worked With
      </Reveal>

      <div className="mt-5 overflow-hidden motion-safe:[mask-image:linear-gradient(to_right,transparent,#000_10%,#000_90%,transparent)] md:mt-6">
        <ul className="m-0 flex w-max list-none items-center p-0 py-2 motion-safe:animate-marquee motion-safe:hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-6">
          {[0, 1, 2, 3].map((copy) =>
            BRANDS.map((brand) => (
              <li
                key={`${copy}-${brand.file}`}
                aria-hidden={copy > 0 || undefined}
                className={`shrink-0 px-5 md:px-8 ${copy > 0 ? "motion-reduce:hidden" : ""}`}
              >
                <BrandLogo {...brand} />
              </li>
            )),
          )}
        </ul>
      </div>
    </section>
  );
}
