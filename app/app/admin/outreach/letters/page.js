import { Suspense } from "react";
import { Caveat } from "next/font/google";
import { LettersBoard } from "@/components/admin/outreach/LettersBoard";

export const metadata = { title: "Letters" };

// A stand-in for the pen-plotter's hand, so a letter is reviewed roughly as it will be read.
const handwriting = Caveat({ subsets: ["latin"], weight: ["400", "500"], display: "swap" });

// The selected letter travels as ?id=: a static export can't pre-generate a page per letter.
export default function LettersRoute() {
  return (
    <Suspense fallback={null}>
      <LettersBoard handwritingClass={handwriting.className} />
    </Suspense>
  );
}
