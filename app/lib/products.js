// The catalogue: the thirty blank styles in Kazi's lookbook (Sep 2026, issue 1, "Summer
// collection"), one entry per page of the PDF at public/lookbook/kazi-lookbook-sep-2026.pdf, in
// the order the lookbook lists them. The specs, fabric, sizes and size charts are transcribed
// from it; the descriptions are one line each, written from those specs. The lookbook prints no
// prices, so the catalogue carries none: every product is quoted, from MOQ pieces per style.
//
// A few size-chart cells are blank because the lookbook's own table is cut off there (the XXL
// column on several pages, and a shoulder figure or two). Fill them in when the lookbook is
// corrected; a blank cell shows as an empty cell, never a guessed figure.
//
// `range` is the lookbook's own grouping (Men's, Women's, Unisex); `category` is the garment
// type the Collection filters by. Where the same style name appears in two ranges (Slim Fit
// Tee, Polo Tee, Slim Fit Henley, Slim Fit Tank, Low Waist Flared Jeans) the name carries its
// range, so every name and every page title is unique.
//
// `garmentModel` names the product's garment in the Atelier (lib/garments.js), which has a
// 3D model and a 2D mockup for each, so the product page offers "Customize in the Atelier".
// It is set only where the Atelier's garment is the same shape (a plain crew tee, a plain
// long-sleeve, a pullover hoodie, wide sweatpants), so no page offers a customiser that would
// show the wrong garment.
//
// Every product has a front and a back photo, cut from its lookbook page into
// public/images/lookbook/<slug>-front.webp and -back.webp: 3:4 portraits on white, the garment
// centred with a 12% margin. The lookbook's own photos are small (about 300px a side), so each was
// upscaled 4x with Real-ESRGAN before cutting (1300px a side here); drop in the originals under the
// same names when they turn up.

export const CATEGORIES = ["T-shirts", "Long sleeves", "Tank tops", "Hoodies & jackets", "Bottoms"];

export const RANGES = ["Men's", "Women's", "Unisex"];

/** Minimum order per style. The lookbook sets no MOQ; this is the figure quoted across the site. */
export const MOQ = 100;

/** The same on every lookbook page. */
export const CARE = ["Machine wash cold", "Do not bleach", "Tumble dry low", "Iron low if needed", "Do not dry clean"];

export const LOOKBOOK_PDF = "/lookbook/kazi-lookbook-sep-2026.pdf";

const PHOTO_DIR = "/images/lookbook";

const CATALOGUE = [
  {
    slug: "mens-loose-fit-tee",
    name: "Loose Fit Tee",
    seoTitle: "Custom Loose Fit Tee (220 GSM)",
    range: "Men's",
    category: "T-shirts",
    garmentModel: "t-shirt",
    colour: { name: "Washed Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Jersey", weight: "220 GSM" },
    description:
      "Relaxed-fit crew neck tee in 220 GSM 100% cotton jersey, washed black.",
    specs: [
      "Fit: Relaxed Fit",
      "Style: Crew Neck Tee",
      "Neckline: Ribbed Crew Neck",
      "Sleeves: Short Sleeve",
      "Shoulder: Drop Shoulder",
      "Material: 100% Cotton",
      "Fabric Type: Jersey",
      "Fabric Weight: 220 GSM",
      "Seams: Double Needle Stitching",
      "Hem: Double Needle Hem",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["20", "21", "22", "23", "24"] },
        { label: "Length", values: ["27", "28", "29", "30", "31"] },
        { label: "Shoulder", values: ["19", "20", "21", "22", ""] },
        { label: "Sleeve length", values: ["8", "8.5", "9", "9.5", ""] },
        { label: "Hem width", values: ["20", "21", "22", "23", ""] },
      ],
    },
  },
  {
    slug: "mens-slim-fit-tee",
    name: "Men's Slim Fit Tee",
    seoTitle: "Custom Men's Slim Fit Tee (220 GSM)",
    range: "Men's",
    category: "T-shirts",
    garmentModel: "t-shirt",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Jersey", weight: "220 GSM" },
    description:
      "Relaxed-fit crew neck tee in 220 GSM 100% cotton jersey, black.",
    specs: [
      "Fit: Relaxed Fit",
      "Style: Crew Neck Tee",
      "Neckline: Ribbed Crew Neck",
      "Sleeves: Short Sleeve",
      "Shoulder: Set In Shoulder",
      "Material: 100% Cotton",
      "Fabric Type: Jersey",
      "Fabric Weight: 220 GSM",
      "Seams: Double Needle Stitching",
      "Hem: Double Needle Hem",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["20", "21", "22", "23", "24"] },
        { label: "Length", values: ["27", "28", "29", "30", "31"] },
        { label: "Shoulder", values: ["19", "20", "21", "22", ""] },
        { label: "Sleeve length", values: ["8", "8.5", "9", "9.5", ""] },
        { label: "Hem width", values: ["20", "21", "22", "23", ""] },
      ],
    },
  },
  {
    slug: "mens-crop-fit-tee",
    name: "Crop Fit Tee",
    seoTitle: "Custom Crop Fit Tee (220 GSM)",
    range: "Men's",
    category: "T-shirts",
    garmentModel: "t-shirt",
    colour: { name: "Washed Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Jersey", weight: "220 GSM" },
    description:
      "Relaxed-fit crew neck tee in 220 GSM 100% cotton jersey, washed black.",
    specs: [
      "Fit: Relaxed Fit",
      "Style: Crew Neck Tee",
      "Neckline: Ribbed Crew Neck",
      "Sleeves: Short Sleeve",
      "Shoulder: Drop Shoulder",
      "Material: 100% Cotton",
      "Fabric Type: Jersey",
      "Fabric Weight: 220 GSM",
      "Seams: Double Needle Stitching",
      "Hem: Double Needle Hem",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["20", "21", "22", "23", "24"] },
        { label: "Length", values: ["27", "28", "29", "30", "31"] },
        { label: "Shoulder", values: ["19", "20", "21", "22", ""] },
        { label: "Sleeve length", values: ["8", "8.5", "9", "9.5", ""] },
        { label: "Hem width", values: ["20", "21", "22", "23", ""] },
      ],
    },
  },
  {
    slug: "mens-polo-tee",
    name: "Men's Polo Tee",
    seoTitle: "Custom Men's Polo Tee (220 GSM)",
    range: "Men's",
    category: "T-shirts",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Piqué Knit", weight: "220 GSM" },
    description:
      "Regular-fit polo tee in 220 GSM 100% cotton piqué knit, black.",
    specs: [
      "Fit: Regular Fit",
      "Sleeve: Short Sleeve",
      "Collar: Ribbed Polo Collar",
      "Placket: 3 Button Placket",
      "Material: 100% Cotton",
      "Fabric Type: Piqué Knit",
      "Fabric Weight: 220 GSM",
      "Stitch: Tone on Tone",
      "Hem: Double Needle Stitch",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["38", "40", "42", "44", "46"] },
        { label: "Length", values: ["27", "28", "29", "30", "31"] },
        { label: "Shoulder", values: ["17", "17.5", "18", "18.5", ""] },
        { label: "Sleeve length", values: ["8", "8.5", "9", "9.5", ""] },
      ],
    },
  },
  {
    slug: "mens-sleeveless-tee",
    name: "Sleeveless Tee",
    seoTitle: "Custom Sleeveless Tee (180 GSM)",
    range: "Men's",
    category: "T-shirts",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Jersey", weight: "180 GSM" },
    description:
      "Relaxed-fit sleeveless tank top in 180 GSM 100% cotton jersey, black.",
    specs: [
      "Fit: Relaxed Fit",
      "Style: Sleeveless Tank Top",
      "Neckline: Round Neck",
      "Sleeves: Sleeveless",
      "Shoulder: Wide Shoulder",
      "Material: 100% Cotton",
      "Fabric Type: Jersey",
      "Fabric Weight: 180 GSM",
      "Seams: Double Needle Stitching",
      "Hem: Double Needle Hem",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["20", "21", "22", "23", "24"] },
        { label: "Length", values: ["27", "28", "29", "30", "31"] },
        { label: "Shoulder", values: ["", "19", "", "21", ""] },
        { label: "Armhole", values: ["", "10.5", "", "11.5", ""] },
        { label: "Hem width", values: ["", "21", "", "23", ""] },
      ],
    },
  },
  {
    slug: "womens-slim-fit-tee",
    name: "Women's Slim Fit Tee",
    seoTitle: "Custom Women's Slim Fit Tee (160 GSM)",
    range: "Women's",
    category: "T-shirts",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Jersey", weight: "160 GSM" },
    description:
      "Fitted classic crew neck tee in 160 GSM 100% cotton jersey, black.",
    specs: [
      "Fit: Fitted",
      "Style: Classic Crew Neck Tee",
      "Neckline: Crew Neck",
      "Sleeves: Short Sleeve",
      "Shoulder: Set In Shoulder",
      "Material: 100% Cotton",
      "Fabric Type: Jersey",
      "Fabric Weight: 160 GSM",
      "Seams: Double Needle Stitching",
      "Hem: Double Needle Hem",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["17", "18", "19", "20", "21"] },
        { label: "Length", values: ["24", "25", "26", "27", "28"] },
        { label: "Shoulder", values: ["14", "14.5", "15", "15.5", "16"] },
        { label: "Sleeve length", values: ["6", "6.5", "7", "7.5", "8"] },
        { label: "Hem width", values: ["18", "19", "20", "21", "22"] },
      ],
    },
  },
  {
    slug: "womens-slim-fit-v-neck-tee",
    name: "Slim Fit V-Neck Tee",
    seoTitle: "Custom Slim Fit V-Neck Tee (160 GSM)",
    range: "Women's",
    category: "T-shirts",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Jersey", weight: "160 GSM" },
    description:
      "Fitted women's V-neck tee in 160 GSM 100% cotton jersey, black.",
    specs: [
      "Fit: Fitted",
      "Style: Women's V-Neck Tee",
      "Neckline: V-Neck",
      "Sleeves: Short Sleeve",
      "Shoulder: Set In Shoulder",
      "Material: 100% Cotton",
      "Fabric Type: Jersey",
      "Fabric Weight: 160 GSM",
      "Seams: Double Needle Stitching",
      "Hem: Double Needle Hem",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["15.5", "16.5", "17.5", "18.5", "19.5"] },
        { label: "Length", values: ["22", "22.5", "23", "23.5", "24"] },
        { label: "Shoulder", values: ["13", "13.5", "14", "14.5", "15"] },
        { label: "Sleeve length", values: ["5.5", "5.75", "6", "6.25", "6.5"] },
        { label: "Hem width", values: ["15.5", "16.5", "17.5", "18.5", "19.5"] },
        { label: "Waist", values: ["13", "14", "15", "16", "17"] },
      ],
    },
  },
  {
    slug: "womens-polo-tee",
    name: "Women's Polo Tee",
    seoTitle: "Custom Women's Polo Tee (180 GSM)",
    range: "Women's",
    category: "T-shirts",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Jersey", weight: "180 GSM" },
    description:
      "Slim-fit polo tee in 180 GSM 100% cotton jersey, black.",
    specs: [
      "Fit: Slim Fit",
      "Sleeve: Cap Sleeve",
      "Collar: Open Placket Collar",
      "Detail: Side Ruched",
      "Hem: Curved Hem",
      "Material: 100% Cotton",
      "Fabric Type: Jersey",
      "Fabric Weight: 180 GSM",
      "Stitch: Tone on Tone",
    ],
    sizeChart: {
      sizes: ["XS", "S", "M", "L", "XL"],
      rows: [
        { label: "Chest", values: ["32", "34", "36", "38", "40"] },
        { label: "Waist", values: ["26", "28", "30", "32", "34"] },
        { label: "Length", values: ["", "20.5", "", "21.5", ""] },
        { label: "Shoulder", values: ["", "14.5", "", "15.5", ""] },
      ],
    },
  },
  {
    slug: "mens-slim-fit-longsleeve",
    name: "Slim Fit Longsleeve",
    seoTitle: "Custom Slim Fit Longsleeve (240 GSM)",
    range: "Men's",
    category: "Long sleeves",
    garmentModel: "long-sleeve",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Single Jersey", weight: "240 GSM" },
    description:
      "Relaxed-fit long sleeve T-shirt in 240 GSM 100% cotton single jersey, black.",
    specs: [
      "Fit: Relaxed Fit",
      "Style: Long Sleeve T-Shirt",
      "Neck: Crew Neck",
      "Shoulder: Drop Shoulder",
      "Sleeve: Long Sleeve",
      "Cuff: Clean Hem",
      "Hem: Straight Hem",
      "Material: 100% Cotton",
      "Fabric Type: Single Jersey",
      "Fabric Weight: 240 GSM",
      "Wash: Pre-shrunk",
      "Seams: Double Needle Stitching",
      "Stretch: Slight Stretch",
    ],
    sizeChart: {
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["20", "21", "22", "23", "24", "25"] },
        { label: "Length (front)", values: ["24", "25", "26", "27", "28", "29"] },
        { label: "Length (back)", values: ["24.5", "25.5", "26.5", "27.5", "28.5", "29.5"] },
        { label: "Shoulder", values: ["21", "22", "23", "24", "25", "26"] },
        { label: "Sleeve length", values: ["21", "21.5", "22", "22.5", "23", "23.5"] },
        { label: "Chest width", values: ["20", "21", "22", "23", "24", "25"] },
        { label: "Hem width", values: ["20", "21", "22", "23", "24", "25"] },
      ],
    },
  },
  {
    slug: "mens-slim-fit-henley",
    name: "Men's Slim Fit Henley",
    seoTitle: "Custom Men's Slim Fit Henley (200 GSM)",
    range: "Men's",
    category: "Long sleeves",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Jersey", weight: "200 GSM" },
    description:
      "Regular-fit henley long sleeve tee in 200 GSM 100% cotton jersey, black.",
    specs: [
      "Fit: Regular Fit",
      "Style: Henley Long Sleeve Tee",
      "Neckline: Henley Neck",
      "Placket: 2 Button Placket",
      "Sleeves: Long Sleeve",
      "Shoulder: Set In Shoulder",
      "Material: 100% Cotton",
      "Fabric Type: Jersey",
      "Fabric Weight: 200 GSM",
      "Seams: Double Needle Stitching",
      "Hem: Double Needle Hem",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["20", "21", "22", "23", "24"] },
        { label: "Length", values: ["27", "28", "29", "30", "31"] },
        { label: "Shoulder", values: ["18", "19", "20", "21", "22"] },
        { label: "Sleeve length", values: ["24.5", "25.5", "26.5", "27.5", "28.5"] },
        { label: "Hem width", values: ["20", "21", "22", "23", "24"] },
      ],
    },
  },
  {
    slug: "mens-loose-fit-henley",
    name: "Loose Fit Henley",
    seoTitle: "Custom Loose Fit Henley (200 GSM)",
    range: "Men's",
    category: "Long sleeves",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Jersey", weight: "200 GSM" },
    description:
      "Relaxed-fit long sleeve henley tee in 200 GSM 100% cotton jersey, black.",
    specs: [
      "Fit: Relaxed Fit",
      "Style: Long Sleeve Henley Tee",
      "Neckline: Henley Neck",
      "Placket: 3 Button Placket",
      "Sleeves: Long Sleeve",
      "Shoulder: Set In Shoulder",
      "Material: 100% Cotton",
      "Fabric Type: Jersey",
      "Fabric Weight: 200 GSM",
      "Seams: Double Needle Stitching",
      "Hem: Double Needle Hem",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["20", "21", "22", "23", "24"] },
        { label: "Length", values: ["27", "28", "29", "30", "31"] },
        { label: "Shoulder", values: ["18", "19", "20", "21", "22"] },
        { label: "Sleeve length", values: ["24.5", "25.5", "26.5", "27.5", "28.5"] },
        { label: "Hem width", values: ["20", "21", "22", "23", "24"] },
      ],
    },
  },
  {
    slug: "womens-slim-fit-henley",
    name: "Women's Slim Fit Henley",
    seoTitle: "Custom Women's Slim Fit Henley (200 GSM)",
    range: "Women's",
    category: "Long sleeves",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Rib", weight: "200 GSM" },
    description:
      "Slim-fit long sleeve henley tee in 200 GSM 100% cotton rib, black.",
    specs: [
      "Fit: Slim Fit",
      "Style: Long Sleeve Henley Tee",
      "Neckline: Henley Neck",
      "Placket: Button Placket",
      "Sleeves: Long Sleeve",
      "Shoulder: Set In Shoulder",
      "Material: 100% Cotton",
      "Fabric Type: Rib",
      "Fabric Weight: 200 GSM",
      "Seams: Double Needle Stitching",
      "Hem: Double Needle Hem",
      "Details: Vintage Wash Look",
    ],
    sizeChart: {
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["14", "15", "16", "17", "18", "19"] },
        { label: "Length", values: ["22", "22.5", "23", "23.5", "24", "24.5"] },
        { label: "Shoulder", values: ["12.5", "13", "13.5", "14", "14.5", "15"] },
        { label: "Sleeve length", values: ["24", "24.5", "25", "25.5", "26", "26.5"] },
        { label: "Hem width", values: ["15", "16", "17", "18", "19", "20"] },
        { label: "Cuff width", values: ["3.5", "3.5", "3.75", "3.75", "4", "4"] },
      ],
    },
  },
  {
    slug: "womens-wideneck-longsleeve",
    name: "Wideneck Longsleeve",
    seoTitle: "Custom Wideneck Longsleeve (220 GSM)",
    range: "Women's",
    category: "Long sleeves",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Rib Knit", weight: "220 GSM" },
    description:
      "Slim-fit off shoulder long sleeve top in 220 GSM 100% cotton rib knit, black.",
    specs: [
      "Fit: Slim Fit",
      "Style: Off Shoulder Long Sleeve Top",
      "Neckline: Off Shoulder",
      "Sleeves: Long Sleeve",
      "Shoulder: Set In Shoulder",
      "Material: 100% Cotton",
      "Fabric Type: Rib Knit",
      "Fabric Weight: 220 GSM",
      "Seams: Double Needle Stitching",
      "Hem: Double Needle Hem",
      "Stretch: High Stretch",
      "Details: Soft & Breathable",
    ],
    sizeChart: {
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["13", "14", "15", "16", "17", "18"] },
        { label: "Length", values: ["18", "18.5", "19", "19.5", "20", "20.5"] },
        { label: "Waist", values: ["11", "12", "13", "14", "15", "16"] },
        { label: "Sleeve length", values: ["22.5", "23", "23.5", "24", "24.5", "25"] },
        { label: "Hem width", values: ["12", "13", "14", "15", "16", "17"] },
      ],
    },
  },
  {
    slug: "mens-slim-fit-tank",
    name: "Men's Slim Fit Tank",
    seoTitle: "Custom Men's Slim Fit Tank (180 GSM)",
    range: "Men's",
    category: "Tank tops",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Jersey", weight: "180 GSM" },
    description:
      "Regular-fit tank top in 180 GSM 100% cotton jersey, black.",
    specs: [
      "Fit: Regular Fit",
      "Style: Tank Top",
      "Neckline: Round Neck",
      "Sleeves: Sleeveless",
      "Shoulder: Wide Strap",
      "Material: 100% Cotton",
      "Fabric Type: Jersey",
      "Fabric Weight: 180 GSM",
      "Seams: Double Needle Stitching",
      "Hem: Double Needle Hem",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["18", "20", "22", "24", "26"] },
        { label: "Length", values: ["26", "27", "28", "29", "30"] },
        { label: "Shoulder", values: ["12", "13", "", "15", ""] },
        { label: "Armhole", values: ["9", "9.5", "", "10.5", ""] },
        { label: "Hem width", values: ["18", "20", "", "24", ""] },
      ],
    },
  },
  {
    slug: "womens-slim-fit-tank",
    name: "Women's Slim Fit Tank",
    seoTitle: "Custom Women's Slim Fit Tank (220 GSM)",
    range: "Women's",
    category: "Tank tops",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Rib Knit", weight: "220 GSM" },
    description:
      "Slim-fit spaghetti strap cami tank in 220 GSM 100% cotton rib knit, black.",
    specs: [
      "Fit: Slim Fit",
      "Style: Spaghetti Strap Cami Tank",
      "Neckline: Scoop Neck",
      "Straps: Spaghetti Straps",
      "Armhole: Clean Finish",
      "Material: 100% Cotton",
      "Fabric Type: Rib Knit",
      "Fabric Weight: 220 GSM",
      "Seams: Double Needle Stitching",
      "Hem: Double Needle Hem",
      "Stretch: High Stretch",
      "Details: Soft & Breathable",
    ],
    sizeChart: {
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["12.5", "13.5", "14.5", "15.5", "16.5", "17.5"] },
        { label: "Length", values: ["16", "16.5", "17", "17.5", "18", "18.5"] },
        { label: "Hem width", values: ["12.5", "13.5", "14.5", "15.5", "16.5", "17.5"] },
        { label: "Strap length", values: ["10", "10.25", "10.5", "10.75", "11", "11.25"] },
      ],
    },
  },
  {
    slug: "unisex-regular-fit-hoodie",
    name: "Regular Fit Hoodie",
    seoTitle: "Custom Regular Fit Hoodie (420 GSM)",
    range: "Unisex",
    category: "Hoodies & jackets",
    garmentModel: "hoodie",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Fleece", weight: "420 GSM" },
    description:
      "Relaxed-fit pullover hoodie in 420 GSM 100% cotton fleece, black.",
    specs: [
      "Fit: Relaxed Fit",
      "Style: Pullover Hoodie",
      "Hood: Double Layer Hood",
      "Details: Metal Eyelets",
      "Pocket: Kangaroo Pocket",
      "Sleeves: Long Sleeve",
      "Shoulder: Drop Shoulder",
      "Material: 100% Cotton",
      "Fabric Type: Fleece",
      "Fabric Weight: 420 GSM",
      "Seams: Double Needle Stitching",
      "Hem & Cuffs: Ribbed",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["22", "23", "24", "25", "26"] },
        { label: "Length", values: ["27", "28", "29", "30", "31"] },
        { label: "Shoulder", values: ["22", "23", "24", "25", "26"] },
        { label: "Sleeve length", values: ["22.5", "23", "23.5", "24", "24.5"] },
        { label: "Hem width", values: ["18", "19", "20", "21", "22"] },
        { label: "Cuff width", values: ["3.5", "3.5", "4", "4", "4"] },
      ],
    },
  },
  {
    slug: "unisex-zip-up-hoodie",
    name: "Zip Up Hoodie",
    seoTitle: "Custom Zip Up Hoodie (420 GSM)",
    range: "Unisex",
    category: "Hoodies & jackets",
    colour: { name: "Washed Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Fleeceback", weight: "420 GSM" },
    description:
      "Relaxed, oversized zip-up hoodie in 420 GSM 100% cotton fleeceback, washed black.",
    specs: [
      "Fit: Relaxed / Oversized Fit",
      "Style: Zip-Up Hoodie",
      "Hood: Double Layer Hood",
      "Closure: Full Front Zipper",
      "Pockets: 2 Kangaroo Pockets",
      "Material: 100% Cotton",
      "Fabric Type: Fleeceback",
      "Fabric Weight: 420 GSM",
      "Cuffs: Ribbed",
      "Hem: Ribbed",
      "Seams: Drop Shoulder",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["23", "24", "25", "26", "27"] },
        { label: "Length", values: ["26", "27", "28", "29", "30"] },
        { label: "Sleeve length", values: ["", "22.5", "", "23.5", ""] },
        { label: "Shoulder", values: ["", "24.5", "", "25.5", ""] },
      ],
    },
  },
  {
    slug: "unisex-windcheater-jacket",
    name: "Windcheater Jacket",
    seoTitle: "Custom Windcheater Jacket (100 GSM)",
    range: "Unisex",
    category: "Hoodies & jackets",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Nylon", type: "Woven", weight: "100 GSM" },
    description:
      "Relaxed-fit windbreaker jacket in 100 GSM woven nylon, black.",
    specs: [
      "Fit: Relaxed Fit",
      "Style: Windbreaker Jacket",
      "Collar: Stand Collar",
      "Closure: Full Front Zipper",
      "Pockets: 2 Side Pockets",
      "Material: 100% Nylon",
      "Lining: Mesh Lining",
      "Fabric Type: Woven",
      "Fabric Weight: 100 GSM",
      "Water Resistant: Yes",
      "Cuff: Elastic Cuffs",
      "Hem: Elastic Hem with Drawcord",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["44", "46", "48", "50", "52"] },
        { label: "Length", values: ["26.5", "27.5", "28.5", "29.5", "30.5"] },
        { label: "Sleeve length", values: ["31", "32", "33", "34", "35"] },
        { label: "Hem (relaxed)", values: ["36", "38", "40", "42", "44"] },
      ],
    },
  },
  {
    slug: "unisex-quarter-sweatpants",
    name: "Quarter Sweatpants",
    seoTitle: "Custom Quarter Sweatpants (420 GSM)",
    range: "Unisex",
    category: "Bottoms",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Fleece", weight: "420 GSM" },
    description:
      "Relaxed-fit long sweat shorts in 420 GSM 100% cotton fleece, black.",
    specs: [
      "Fit: Relaxed Fit",
      "Style: Long Sweat Shorts",
      "Waist: Elastic Waistband",
      "Drawcord: Adjustable",
      "Pockets: Side Pockets, Back Pocket",
      "Material: 100% Cotton",
      "Fabric Type: Fleece",
      "Fabric Weight: 420 GSM",
      "Seams: Double Needle Stitching",
      "Hem: Double Needle Hem",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Waist (relaxed)", values: ["28", "30", "32", "34", "36"] },
        { label: "Waist (stretched)", values: ["36", "38", "40", "42", "44"] },
        { label: "Length", values: ["24", "25", "26", "27", "28"] },
        { label: "Hip", values: ["", "46", "", "50", ""] },
        { label: "Thigh width", values: ["", "14", "", "16", ""] },
        { label: "Leg opening", values: ["", "12.5", "", "13.5", ""] },
      ],
    },
  },
  {
    slug: "unisex-jeans-quarter-shorts",
    name: "Jeans Quarter Shorts",
    seoTitle: "Custom Jeans Quarter Shorts (12.5 oz)",
    range: "Unisex",
    category: "Bottoms",
    colour: { name: "Black Denim", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton Denim", weight: "12.5 oz" },
    description:
      "Wide-leg denim shorts in 12.5 oz 100% cotton denim, black.",
    specs: [
      "Fit: Wide Leg",
      "Length: Knee Length",
      "Rise: High Rise",
      "Closure: Button & Zip Fly",
      "Pockets: 5 Pockets",
      "Stitch: Contrast White Stitch",
      "Belt Loops: Yes",
      "Material: 100% Cotton Denim",
      "Denim Weight: 12.5 oz",
      "Detail: Brown Leather Patch",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Waist (relaxed)", values: ["28", "30", "32", "34", "36"] },
        { label: "Waist (stretched)", values: ["36", "38", "40", "42", "44"] },
        { label: "Length", values: ["22", "25", "26", "27", "28"] },
        { label: "Hip", values: ["", "46", "", "50", ""] },
        { label: "Thigh width", values: ["", "14", "", "16", ""] },
        { label: "Leg opening", values: ["", "12.5", "", "13.5", ""] },
      ],
    },
  },
  {
    slug: "unisex-loose-fit-sweatpants",
    name: "Loose Fit Sweatpants",
    seoTitle: "Custom Loose Fit Sweatpants (420 GSM)",
    range: "Unisex",
    category: "Bottoms",
    garmentModel: "sweatpants",
    colour: { name: "Washed Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Fleeceback", weight: "420 GSM" },
    description:
      "Relaxed-fit wide leg sweatpants in 420 GSM 100% cotton fleeceback, washed black.",
    specs: [
      "Fit: Relaxed Fit",
      "Style: Wide Leg Sweatpants",
      "Waistband: Elastic",
      "Pockets: 2 Side Pockets",
      "Material: 100% Cotton",
      "Fabric Type: Fleeceback",
      "Fabric Weight: 420 GSM",
      "Hem: Wide Leg Opening",
      "Seams: Durable Stitching",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Waist", values: ["28-30", "30-32", "32-34", "34-36", "36-38"] },
        { label: "Hip", values: ["42", "44", "46", "48", "50"] },
        { label: "Length", values: ["40", "41", "42", "43", "44"] },
        { label: "Thigh", values: ["13", "13.5", "14", "14.5", "15"] },
        { label: "Leg opening", values: ["11", "11.5", "12", "12.5", "13"] },
      ],
    },
  },
  {
    slug: "unisex-windcheater-sweatpants",
    name: "Windcheater Sweatpants",
    seoTitle: "Custom Windcheater Sweatpants (100 GSM)",
    range: "Unisex",
    category: "Bottoms",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Nylon", type: "Woven", weight: "100 GSM" },
    description:
      "Relaxed-fit windbreaker pants in 100 GSM woven nylon, black.",
    specs: [
      "Fit: Relaxed Fit",
      "Style: Windbreaker Pants",
      "Waist: Elastic Waistband",
      "Pockets: 2 Side Pockets",
      "Material: 100% Nylon",
      "Lining: Mesh Lining",
      "Fabric Type: Woven",
      "Fabric Weight: 100 GSM",
      "Water Resistant: Yes",
      "Hem: Straight Hem",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Waist (relaxed)", values: ["28", "30", "32", "34", "36"] },
        { label: "Waist (stretched)", values: ["40", "42", "44", "46", "48"] },
        { label: "Hip", values: ["44", "", "48", "", "52"] },
        { label: "Length", values: ["40", "", "42", "", "44"] },
        { label: "Leg opening", values: ["10.5", "", "11.5", "", "12.5"] },
      ],
    },
  },
  {
    slug: "unisex-straight-fit-jeans",
    name: "Straight Fit Jeans",
    seoTitle: "Custom Straight Fit Jeans (12.5 oz)",
    range: "Unisex",
    category: "Bottoms",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Denim", weight: "12.5 oz" },
    description:
      "Relaxed-fit wide leg jeans in 12.5 oz 100% cotton denim, black.",
    specs: [
      "Fit: Relaxed Fit",
      "Style: Wide Leg Jeans",
      "Rise: Mid Rise",
      "Leg: Wide Leg",
      "Closure: Button & Zip Fly",
      "Pockets: 5 Pocket Style",
      "Material: 100% Cotton",
      "Fabric Type: Denim",
      "Fabric Weight: 12.5 oz",
      "Wash: Washed Black",
      "Detail: Faded & Distressed Finish",
      "Seams: Contrast Stitching",
      "Hardware: Silver Tone",
      "Stretch: Non-Stretch",
    ],
    sizeChart: {
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Waist", values: ["24", "26", "28", "30", "32", "34"] },
        { label: "Hip", values: ["36", "38", "40", "42", "44", "46"] },
        { label: "Thigh", values: ["23", "24", "25", "26", "27", "28"] },
        { label: "Front rise", values: ["11", "11.5", "12", "12.5", "13", "13.5"] },
        { label: "Back rise", values: ["15", "15.5", "16", "16.5", "17", "17.5"] },
        { label: "Inseam length", values: ["30", "30.5", "31", "31.5", "32", "32.5"] },
        { label: "Leg opening", values: ["10.5", "11", "11.5", "12", "12.5", "13"] },
      ],
    },
  },
  {
    slug: "unisex-baggy-fit-jeans",
    name: "Baggy Fit Jeans",
    seoTitle: "Custom Baggy Fit Jeans (12.5 oz)",
    range: "Unisex",
    category: "Bottoms",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Denim", weight: "12.5 oz" },
    description:
      "Relaxed-fit wide leg jeans in 12.5 oz 100% cotton denim, black.",
    specs: [
      "Fit: Relaxed Fit",
      "Style: Wide Leg Jeans",
      "Rise: Mid Rise",
      "Leg: Wide Leg",
      "Closure: Button & Zip Fly",
      "Pockets: 5 Pocket Style",
      "Material: 100% Cotton",
      "Fabric Type: Denim",
      "Fabric Weight: 12.5 oz",
      "Wash: Raw / One Wash",
      "Seams: Contrast Stitching",
      "Hardware: Silver Tone",
      "Stretch: Non-Stretch",
    ],
    sizeChart: {
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Waist", values: ["24", "26", "28", "30", "32", "34"] },
        { label: "Hip", values: ["36", "38", "40", "42", "44", "46"] },
        { label: "Thigh", values: ["24", "25", "26", "27", "28", "29"] },
        { label: "Front rise", values: ["11.5", "12", "12.5", "13", "13.5", "14"] },
        { label: "Back rise", values: ["15.5", "16", "16.5", "17", "17.5", "18"] },
        { label: "Inseam length", values: ["30", "30.5", "31", "31.5", "32", "32.5"] },
        { label: "Leg opening", values: ["24.5", "25", "25.5", "26", "26.5", "27"] },
      ],
    },
  },
  {
    slug: "womens-cropped-hoodie",
    name: "Cropped Hoodie",
    seoTitle: "Custom Cropped Hoodie (320 GSM)",
    range: "Women's",
    category: "Hoodies & jackets",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "80% Cotton 20% Polyester", type: "Fleece", weight: "320 GSM" },
    description:
      "Oversized cropped hoodie in 320 GSM 80% cotton, 20% polyester fleece, black.",
    specs: [
      "Fit: Oversized Fit",
      "Style: Cropped Hoodie",
      "Hood: Adjustable Drawstring Hood",
      "Design: Ultra Crop Cut",
      "Sleeves: Long Sleeve",
      "Shoulder: Drop Shoulder",
      "Material: 80% Cotton 20% Polyester",
      "Fabric Type: Fleece",
      "Fabric Weight: 320 GSM",
      "Seams: Double Needle Stitching",
      "Hem: Ribbed Hem",
      "Cuffs: Ribbed Cuffs",
      "Stretch: Slight Stretch",
      "Details: Soft & Comfortable",
    ],
    sizeChart: {
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Chest", values: ["46", "48", "50", "52", "54", "56"] },
        { label: "Length (front)", values: ["11", "11.5", "12", "12.5", "13", "13.5"] },
        { label: "Length (back)", values: ["13", "13.5", "14", "14.5", "15", "15.5"] },
        { label: "Shoulder", values: ["24", "25", "26", "27", "28", "29"] },
        { label: "Sleeve length", values: ["21", "21.5", "22", "22.5", "23", "23.5"] },
        { label: "Cuff width", values: ["3", "3", "3.25", "3.25", "3.5", "3.5"] },
        { label: "Hem width", values: ["38", "40", "42", "44", "46", "48"] },
      ],
    },
  },
  {
    slug: "mens-low-waist-flared-jeans",
    name: "Men's Low Waist Flared Jeans",
    seoTitle: "Custom Men's Low Waist Flared Jeans (12.5 oz)",
    range: "Men's",
    category: "Bottoms",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Denim", weight: "12.5 oz" },
    description:
      "Low-rise bootcut jeans in 12.5 oz 100% cotton denim, black.",
    specs: [
      "Fit: Low Rise Fit",
      "Style: Bootcut Jeans",
      "Rise: Low Rise",
      "Leg: Bootcut / Flare",
      "Closure: Button & Zip Fly",
      "Pockets: 5 Pocket Style",
      "Material: 100% Cotton",
      "Fabric Type: Denim",
      "Fabric Weight: 12.5 oz",
      "Wash: Vintage Washed",
      "Seams: Contrast Stitching",
      "Hardware: Silver Tone",
      "Stretch: Non-Stretch",
      "Details: Classic 5-Pocket, Bootcut Silhouette",
    ],
    sizeChart: {
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Waist", values: ["24", "26", "28", "30", "32", "34"] },
        { label: "Hip", values: ["34", "36", "38", "40", "42", "44"] },
        { label: "Thigh", values: ["20", "21", "22", "23", "24", "25"] },
        { label: "Front rise", values: ["7.5", "8", "8.5", "9", "9.5", "10"] },
        { label: "Back rise", values: ["12", "12.5", "13", "13.5", "14", "14.5"] },
        { label: "Inseam length", values: ["32", "32", "33", "33", "34", "34"] },
        { label: "Leg opening", values: ["22", "22.5", "23", "23.5", "24", "24.5"] },
      ],
    },
  },
  {
    slug: "mens-regular-fit-shorts",
    name: "Regular Fit Shorts",
    seoTitle: "Custom Regular Fit Shorts (240 GSM)",
    range: "Men's",
    category: "Bottoms",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", weight: "240 GSM" },
    description:
      "Relaxed-fit shorts in 240 GSM 100% cotton, black.",
    specs: [
      "Fit: Relaxed Fit",
      "Length: Above Knee",
      "Waist: Elasticated",
      "Pockets: 2 Side Pockets",
      "Material: 100% Cotton",
      "Fabric Weight: 240 GSM",
      "Stitch: Tone on Tone",
      "Hem: Double Needle Stitch",
    ],
    sizeChart: {
      sizes: ["S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Waist (relaxed)", values: ["28-30", "30-32", "32-34", "34-36", "36-38"] },
        { label: "Waist (stretched)", values: ["36", "38", "40", "42", "44"] },
        { label: "Length", values: ["17", "17.5", "18", "18.5", "19"] },
        { label: "Leg opening", values: ["12", "12.5", "13", "13.5", "14"] },
      ],
    },
  },
  {
    slug: "womens-low-waist-flared-jeans",
    name: "Women's Low Waist Flared Jeans",
    seoTitle: "Custom Women's Low Waist Flared Jeans (12.5 oz)",
    range: "Women's",
    category: "Bottoms",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Denim", weight: "12.5 oz" },
    description:
      "Low-rise flare jeans in 12.5 oz 100% cotton denim, black.",
    specs: [
      "Fit: Low Rise Fit",
      "Style: Flare Jeans",
      "Rise: Low Rise",
      "Leg: Flared",
      "Closure: Button & Zip Fly",
      "Pockets: 5 Pocket Style",
      "Material: 100% Cotton",
      "Fabric Type: Denim",
      "Fabric Weight: 12.5 oz",
      "Wash: Vintage Washed",
      "Seams: Contrast Stitching",
      "Hardware: Brass Tone",
      "Stretch: Non-Stretch",
      "Details: Classic 5-Pocket, Flare Silhouette",
    ],
    sizeChart: {
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Waist", values: ["24", "26", "28", "30", "32", "34"] },
        { label: "Hip", values: ["34", "36", "38", "40", "42", "44"] },
        { label: "Thigh", values: ["20.5", "21.5", "22.5", "23.5", "24.5", "25.5"] },
        { label: "Front rise", values: ["7.5", "8", "8.5", "9", "9.5", "10"] },
        { label: "Back rise", values: ["12", "12.5", "13", "13.5", "14", "14.5"] },
        { label: "Inseam length", values: ["32", "32", "33", "33", "34", "34"] },
        { label: "Leg opening", values: ["26", "26.5", "27", "27.5", "28", "28.5"] },
      ],
    },
  },
  {
    slug: "womens-relaxed-flared-sweatpants",
    name: "Relaxed Flared Sweatpants",
    seoTitle: "Custom Relaxed Flared Sweatpants (240 GSM)",
    range: "Women's",
    category: "Bottoms",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Slub Jersey", weight: "240 GSM" },
    description:
      "Relaxed-fit wide leg lounge pants in 240 GSM 100% cotton slub jersey, black.",
    specs: [
      "Fit: Relaxed Fit",
      "Style: Wide Leg Lounge Pants",
      "Waist: Elasticated Waistband with Drawcord",
      "Pockets: Side Pockets",
      "Material: 100% Cotton",
      "Fabric Type: Slub Jersey",
      "Fabric Weight: 240 GSM",
      "Seams: Double Needle Stitching",
      "Hem: Double Needle Hem",
      "Stretch: Low Stretch",
      "Details: Soft & Breathable",
    ],
    sizeChart: {
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      rows: [
        { label: "Waist (relaxed)", values: ["24", "26", "28", "30", "32", "34"] },
        { label: "Waist (stretched)", values: ["34", "36", "38", "40", "42", "44"] },
        { label: "Hip", values: ["38", "40", "42", "44", "46", "48"] },
        { label: "Thigh", values: ["24", "25", "26", "27", "28", "29"] },
        { label: "Front rise", values: ["11", "11.5", "12", "12.5", "13", "13.5"] },
        { label: "Inseam length", values: ["30", "30.5", "31", "31.5", "32", "32.5"] },
        { label: "Leg opening", values: ["14.5", "15", "15.5", "16", "16.5", "17"] },
      ],
    },
  },
  {
    slug: "womens-shorts",
    name: "Shorts",
    seoTitle: "Custom Shorts (160 GSM)",
    range: "Women's",
    category: "Bottoms",
    colour: { name: "Black", hex: "#1A1A1A" },
    fabric: { material: "100% Cotton", type: "Jersey", weight: "160 GSM" },
    description:
      "Relaxed-fit dolphin shorts in 160 GSM 100% cotton jersey, black.",
    specs: [
      "Fit: Relaxed Fit",
      "Style: Dolphin Shorts",
      "Waist: Elasticated",
      "Pockets: 2 Side Pockets",
      "Material: 100% Cotton",
      "Fabric Type: Jersey",
      "Fabric Weight: 160 GSM",
      "Stitch: Tone on Tone",
      "Hem: Curved Side Hem",
    ],
    sizeChart: {
      sizes: ["XS", "S", "M", "L", "XL"],
      rows: [
        { label: "Waist (relaxed)", values: ["24-26", "26-28", "28-30", "30-32", "32-34"] },
        { label: "Waist (stretched)", values: ["34", "36", "38", "40", "42"] },
        { label: "Hip", values: ["36", "38", "40", "42", "44"] },
        { label: "Length (side)", values: ["10", "10.5", "11", "11.5", "12"] },
        { label: "Inseam", values: ["2.5", "2.5", "2.75", "2.75", "3"] },
        { label: "Leg opening", values: ["12.5", "13", "13.5", "14", "14.5"] },
      ],
    },
  },
];

export const products = CATALOGUE.map((product) => ({
  ...product,
  moq: MOQ,
  image: `${PHOTO_DIR}/${product.slug}-front.webp`,
  imageBack: `${PHOTO_DIR}/${product.slug}-back.webp`,
}));

/** The short line under a card title: the minimum order. */
export function moqLine(product) {
  return `From ${product.moq} pieces`;
}

export function getProductBySlug(slug) {
  return products.find((p) => p.slug === slug);
}

/** Same-category products first, then the rest of the range, so every product page has a row. */
export function getRelatedProducts(product, limit = 4) {
  const others = products.filter((p) => p.slug !== product.slug);
  const sameCategory = others.filter((p) => p.category === product.category);
  const rest = others.filter((p) => p.category !== product.category);
  return [...sameCategory, ...rest].slice(0, limit);
}

/** The lookbook's own sections (Men's T-shirts, Unisex Bottoms, ...), in its order, each with its products. */
export function lookbookSections() {
  const sections = [];
  for (const product of products) {
    const title = `${product.range} ${product.category}`;
    let section = sections.find((s) => s.title === title);
    if (!section) {
      section = { title, products: [] };
      sections.push(section);
    }
    section.products.push(product);
  }
  return sections;
}
