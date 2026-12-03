"""The catalogue: real pieces from real shops, picked per style. scripts/build_catalog.py turns this into src/data/catalog.json.

Each piece: id, shop, search words, words its title must contain, slot, who it's cut for (m/w/u), cut, styles.
"""
DSM, CN, UN, BD, KI, NO, ALD, TS, DR, TH, PP, ED, ME, MO, WJ, SR = (
    "shop-us.doverstreetmarket.com", "cncpts.com", "unionlosangeles.com", "bdgastore.com", "kith.com", "notre-shop.com",
    "aimeleondore.com", "toddsnyder.com", "drakes.com", "shop.thrashermagazine.com", "us.princesspolly.com", "edikted.com",
    "meshki.us", "motelrocks.com", "withjean.com", "sportyandrich.com",
)

P = []  # (id, host, query, pick, slot, sex, cut, styles)
def p(id, host, q, pick, slot, sex, cut, styles):
    P.append(dict(id=id, host=host, q=q, pick=pick, slot=slot, sex=sex, cut=cut, styles=styles.split()))

# tops
p("stussy-crown-tee", CN, "stussy tee", "Box Crown Tee (Black)", "top", "u", "regular", "streetwear skater")
p("dt-flag-tee", DSM, "denim tears", "Flag Logo SS Tee - (White)", "top", "u", "regular", "streetwear casual")
p("ro-jumbo-tee", CN, "rick owens tee", "Jumbo Short Sleeve Tee (Black)", "top", "u", "oversized", "opium drip")
p("cdg-play-tee", CN, "comme des garcons play", "Mesh Red Emblem T-Shirt", "top", "u", "regular", "archive minimal casual")
p("arc-kragg-ls", CN, "arcteryx", "Kragg SL Cotton LS M (White", "top", "u", "regular", "gorpcore techwear")
p("cw-nike-tee", CN, "carhartt wip", "x Nike T-Shirt (Wip H Brown)", "top", "u", "regular", "workwear")
p("thrasher-mag-tee", TH, "skate mag t-shirt", "SKATE MAG - TSHIRT - BLACK", "top", "u", "regular", "skater grunge")
p("adidas-clot-jersey", CN, "adidas jersey", "Clot Knt Jersey", "top", "u", "relaxed", "blokecore")
p("jordan-fty-jersey", UN, "free the youth", "Jordan Football Jersey (White/Black)", "top", "u", "relaxed", "blokecore streetwear")
p("cdg-oxford", DSM, "oxford shirt", "Shirt - (White Oxford)", "top", "m", "regular", "old-money preppy archive")
p("dt-oxford-blue", DSM, "oxford shirt", "Denim Tears - Men's Oxford Shirt - (Blue)", "top", "m", "regular", "preppy casual")
p("ts-flannel", TS, "flannel shirt", "Portuguese Flannel Shirt", "top", "m", "regular", "grunge workwear")
p("stussy-polo", DSM, "polo", "Classic LS Pique Polo", "top", "u", "regular", "preppy old-money")
p("bal-shirt", DSM, "balenciaga shirt", "Regular Fit Shirt", "top", "m", "relaxed", "drip")
p("si-ls-polo", DSM, "stone island", "Long Sleeve Polo - (Black)", "top", "m", "regular", "drip techwear")
p("dt-thermal", DSM, "denim tears", "Wreath Thermal - (Black)", "top", "m", "regular", "grunge streetwear")
p("pp-art-babytee", PP, "baby tee", "Modern Art Graphic Baby Tee Red", "top", "w", "slim", "y2k streetwear")
p("pp-dot-babytee", PP, "baby tee", "Elacie Graphic Baby Tee", "top", "w", "slim", "y2k coquette")
p("vaquera-bra-tee", DSM, "baby tee", "Bra Baby Tee", "top", "w", "slim", "indie-sleaze drip")
p("bd-envelope-tee", DSM, "baby tee", "Ribbed Envelope Baby Tee", "top", "w", "slim", "clean casual minimal")
p("vw-knot-corset", DSM, "corset top", "Knot Corset", "top", "w", "slim", "opium drip")
p("pp-corset", PP, "corset top", "Scorsese Corset Top Champagne", "top", "w", "slim", "coquette y2k")
p("pp-lace-cami", PP, "lace cami", "Tovvah Lace Detail Cami Top White", "top", "w", "slim", "coquette clean")
p("pp-black-cami", PP, "lace cami", "Sienah Ribbed Lace Cami Top Black", "top", "w", "slim", "indie-sleaze grunge")
p("mj-bow-top", DSM, "bow top", "Blurred Floral Bow Top", "top", "w", "regular", "coquette")
p("miu-floral", DSM, "miu miu", "Floral Pullover", "top", "w", "regular", "coquette drip")

# knits and layers
p("stussy-hoodie", CN, "stussy hoodie", "Block Sport Garment Dyed Hoodie", "mid", "u", "oversized", "streetwear skater")
p("dt-wreath-hoodie", DSM, "denim tears", "Cotton Wreath Hoodie - (Grey)", "mid", "u", "relaxed", "streetwear")
p("si-hoodie", CN, "stone island", "Hooded Sweatshirt (Black)", "mid", "m", "regular", "drip")
p("thrasher-flame-hoodie", TH, "flame hoodie", "FLAME - HOODIE - BLACK", "mid", "u", "relaxed", "skater grunge")
p("mm-eagle-crew", DSM, "maison margiela", "Eagle Crewneck Sweater", "mid", "m", "regular", "archive")
p("moncler-teddy-cardigan", KI, "moncler", "Teddy Cardigan - White", "mid", "w", "relaxed", "drip")
p("pp-cream-cardigan", PP, "cardigan", "Edern Cardigan Cream", "mid", "w", "relaxed", "coquette clean old-money")
p("pp-beige-cardigan", PP, "cardigan", "Trevonn Button Up Knit Cardigan Beige", "mid", "w", "regular", "old-money casual")
p("stussy-cardigan", CN, "cardigan", "Stussy Textured Cardigan (Black)", "mid", "u", "relaxed", "indie-sleaze grunge")
p("play-heart-cardigan", DSM, "cardigan", "Small Pink Heart Round Neck Cardigan", "mid", "u", "regular", "preppy archive")
p("sr-ny-quarterzip", SR, "eloi", "Eloi Signature NY Quarter Zip", "mid", "u", "relaxed", "preppy old-money clean")
p("sr-butter-cardigan", SR, "cardigan", "Essia Signature Logo Fleece Cardigan - Butter", "mid", "w", "relaxed", "clean preppy")
p("drakes-halfzip", DR, "half-zip", "Navy Cotton Half-Zip Collared Sweatshirt", "mid", "m", "regular", "old-money preppy")
p("drakes-grey-sweat", DR, "sweatshirt", "Grey Melange Cotton Sweatshirt", "mid", "m", "regular", "casual minimal preppy")
p("stussy-cashmere", DSM, "cashmere", "Waffle Cashmere Sweater - (Ivory)", "mid", "m", "regular", "old-money minimal")
p("prada-vneck", DSM, "cashmere", "Prada - Men's Cashmere V-Neck Sweater", "mid", "m", "regular", "old-money drip")
p("ol-fullzip", DSM, "our legacy", "Shrunken Fullzip - (Obsidian", "mid", "m", "slim", "minimal archive")
p("moncler-turtleneck", KI, "moncler", "Turtleneck Sweater - Tan", "mid", "m", "regular", "old-money")

# jackets and coats
p("kith-alonzo-denim", KI, "denim jacket", "Alonzo Denim Jacket", "outer", "u", "regular", "casual workwear")
p("dt-ma1", DSM, "denim tears", "MA-1 Bomber Jacket - (Black)", "outer", "m", "relaxed", "streetwear")
p("stussy-puffer", DSM, "puffer", "Midweight Puffer - (Black)", "outer", "u", "relaxed", "streetwear gorpcore")
p("arc-beta", CN, "arcteryx beta", "Beta Jacket M (Black)", "outer", "m", "regular", "gorpcore techwear")
p("arc-alpha-sv", NO, "arcteryx", "Alpha SV Jacket in Sea Salt", "outer", "u", "regular", "gorpcore")
p("tnf-nuptse", CN, "the north face", "1996 Nuptse", "outer", "u", "relaxed", "gorpcore streetwear")
p("moncler-coligny", KI, "moncler", "Coligny Jacket - Brown", "outer", "u", "relaxed", "drip old-money")
p("si-parka", CN, "stone island", "Short Parka (Military Green)", "outer", "m", "relaxed", "drip techwear")
p("ro-hollywood", DSM, "rick owens", "Hollywood Flight", "outer", "m", "relaxed", "opium")
p("stussy-garage", DSM, "leather jacket", "Garage Jacket Cracked Leather", "outer", "m", "regular", "indie-sleaze grunge")
p("pp-napoleon-leather", PP, "leather jacket", "Napoleon Faux Leather Jacket Black", "outer", "w", "regular", "indie-sleaze opium y2k")
p("cdg-trench", DSM, "trench coat", "Black Comme des Garçons - Trench Coat", "outer", "u", "relaxed", "archive minimal")
p("pp-westwind-trench", PP, "trench coat", "Westwind Trench Coat Natural", "outer", "w", "regular", "old-money clean")
p("ganni-blazer", CN, "blazer", "Bonded Crepe Cropped Blazer (Black)", "outer", "w", "slim", "clean indie-sleaze")
p("vaquera-blazer", DSM, "blazer", "Slouchy Blazer - (Black)", "outer", "w", "oversized", "archive minimal")
p("ol-halt-blazer", DSM, "our legacy", "Halt Blazer", "outer", "m", "regular", "minimal old-money")
p("cdg-blazer", UN, "comme des garcons", "Homme Plus Blazer", "outer", "m", "regular", "archive")
p("drakes-tweed", DR, "tweed", "Brown Herringbone Tweed", "outer", "m", "regular", "old-money preppy")
p("drakes-chore", DR, "chore jacket", "Indigo Dyed Chore Jacket", "outer", "m", "regular", "workwear minimal")
p("drakes-waxed", DR, "coverall", "Green Waxed Coverall", "outer", "m", "regular", "workwear old-money")
p("needles-track-jacket", KI, "needles", "Tricot Sateen Track Jacket - Black", "outer", "u", "regular", "blokecore streetwear y2k")
p("jordan-fty-track", UN, "jordan track jacket", "Free The Youth x Jordan Track Jacket (Black)", "outer", "u", "regular", "blokecore")
p("thrasher-coach", TH, "coach jacket", "Pentagram Coach Jacket", "outer", "u", "relaxed", "skater")
p("sacai-sherpa", DSM, "sacai", "Men's Levi's Sherpa Jacket - (Rigid Indigo)", "outer", "m", "relaxed", "workwear archive")
p("meshki-suede-bomber", ME, "jacket", "Rudy Suede Bomber Jacket - Sand", "outer", "w", "relaxed", "clean old-money")
p("motel-suede", MO, "jacket", "Mandy Jacket in Faux Suede", "outer", "w", "regular", "indie-sleaze y2k")
p("edikted-leather", ED, "jacket", "Mori Oversized Faux Leather", "outer", "w", "oversized", "y2k opium")
p("sr-polar-fleece", SR, "polar fleece", "Ezia Serif Logo Zipped Polar Fleece - Dark Navy", "outer", "u", "relaxed", "gorpcore preppy")

# bottoms
p("nsb-ishod-cargo", CN, "cargo pants", "Ishod Cargo Pants (Black)", "bottom", "m", "relaxed", "streetwear skater")
p("kith-bristol-cargo", KI, "cargo pant", "Bristol Cargo Pant - Black", "bottom", "u", "relaxed", "techwear streetwear")
p("pp-hudsen-cargo", PP, "cargo pants", "Hudsen Cargo Pants Khaki", "bottom", "w", "relaxed", "streetwear y2k gorpcore")
p("ro-geth", DSM, "rick owens jeans", "Men's Geth Jeans - (Black)", "bottom", "m", "slim", "opium drip")
p("ro-geth-w", DSM, "rick owens jeans", "Women's Geth Jeans - (Black)", "bottom", "w", "slim", "opium")
p("bal-dring-cargo", DSM, "balenciaga", "D-ring Cargo Pants", "bottom", "m", "relaxed", "drip")
p("bal-barrel", DSM, "balenciaga", "Barrel Pants - (Brown)", "bottom", "m", "relaxed", "drip archive")
p("cw-double-knee", CN, "carhartt double knee", "Double Knee Pant", "bottom", "u", "relaxed", "workwear skater")
p("dickies-874", DSM, "dickies 874", "Dickies 874 Work Pants", "bottom", "m", "regular", "workwear skater")
p("gramicci-pant", KI, "gramicci", "Gramicci Pant - Double Navy", "bottom", "u", "relaxed", "gorpcore")
p("gramicci-wr-cargo", KI, "gramicci", "WR Cargo Pant - Black", "bottom", "u", "relaxed", "gorpcore techwear")
p("y3-pant", CN, "y-3", "Y-3 M Sft Pant", "bottom", "m", "relaxed", "techwear")
p("needles-track-pant", KI, "needles", "Tricot Sateen Track Pant - Black", "bottom", "u", "relaxed", "blokecore streetwear y2k")
p("ald-denim", ALD, "denim", "Relaxed Fit Denim", "bottom", "m", "relaxed", "casual preppy")
p("levis-straight", DSM, "levi's", "Sky High Farm Goods Straight Jeans", "bottom", "m", "regular", "casual indie-sleaze grunge")
p("levis-loose", DSM, "levi's", "Sky High Farm Goods Loose Jeans", "bottom", "m", "relaxed", "skater y2k")
p("ol-carlson", DSM, "our legacy", "Carlson Cut", "bottom", "m", "regular", "minimal")
p("sacai-wide", DSM, "sacai", "Belted Wide Pants - (Washed Indigo)", "bottom", "u", "relaxed", "archive")
p("cdg-backpile", UN, "comme des garcons", "Backpile Gloss Finish Pants", "bottom", "m", "regular", "archive")
p("moncler-trousers", KI, "moncler", "Moncler Trousers - White", "bottom", "u", "regular", "old-money")
p("pp-super-baggy", PP, "low rise jeans", "Charlotta Low Rise Super Baggy Jeans Mid Blue", "bottom", "w", "relaxed", "y2k streetwear skater")
p("pp-top-model", PP, "low rise jeans", "Top Model Low Rise Straight Leg Jeans", "bottom", "w", "regular", "casual indie-sleaze")
p("pp-naylor-wide", PP, "wide leg jeans", "Naylor Mid Rise Wide Leg Jeans Mid Blue Wash", "bottom", "w", "relaxed", "casual clean")
p("pp-pinstripe-flare", PP, "flare pants", "Kinkirk Flared Pants Grey Pinstripe", "bottom", "w", "regular", "old-money clean y2k")
p("pp-denim-mini", PP, "mini skirt", "Warna Low Rise Denim Mini Skirt Dark Wash", "bottom", "w", "slim", "y2k indie-sleaze")
p("pp-white-mini", PP, "mini skirt", "Selby Mini Skirt White", "bottom", "w", "slim", "coquette")
p("shushu-pleated", DSM, "pleated skirt", "Pleated Mini Skirt - (Navy)", "bottom", "w", "slim", "preppy coquette")
p("kei-pleated", DSM, "pleated skirt", "Kei Ninomiya - Pleated Skirt", "bottom", "w", "regular", "archive opium")
p("miu-plaid", DSM, "miu miu", "Plaid Skirt", "bottom", "w", "regular", "drip preppy")
p("pp-lace-maxi", PP, "maxi skirt", "Odiana Lace Tiered Maxi Skirt Cream", "bottom", "w", "regular", "coquette clean")
p("pp-suede-midi", PP, "maxi skirt", "Sorevi Faux Suede Midi Skirt Beige", "bottom", "w", "regular", "old-money")
p("bal-godet", DSM, "maxi skirt", "Godet Maxi Skirt", "bottom", "w", "regular", "drip archive")
p("gg-pleated", CN, "pleated skirt", "Wool Pleated Mini Skirt", "bottom", "w", "slim", "old-money preppy")
p("ganni-draped", CN, "mini skirt", "Printed Draped Mini Skirt", "bottom", "w", "slim", "indie-sleaze")
p("pp-pleated-denim", PP, "pleated skirt", "Debera Pleated Mini Skirt", "bottom", "w", "slim", "grunge y2k")

# shoes
p("nsb-dunk", CN, "nike dunk", "SB Dunk Low Pro", "shoes", "u", "regular", "streetwear skater")
p("aj1-royal", KI, "air jordan 1 high", "Air Jordan 1 High OG - Royal / Black", "shoes", "u", "regular", "streetwear")
p("samba-black", KI, "samba", "Samba OG - Core Black", "shoes", "u", "regular", "blokecore casual indie-sleaze")
p("samba-white", NO, "samba", "Samba OG Sneaker in White/Green", "shoes", "u", "regular", "blokecore casual clean")
p("nb-990-grey", CN, "new balance 990", "990v4 (Grey/White)", "shoes", "u", "regular", "casual gorpcore minimal")
p("asics-kayano", CN, "asics gel", "Gel-Kayano 14 (White/Light Sage)", "shoes", "u", "regular", "y2k gorpcore")
p("salomon-xt6", DSM, "salomon xt-6", "XT-6 GTX", "shoes", "u", "regular", "gorpcore techwear")
p("salomon-xt4", CN, "salomon xt-6", "XT-4 OG Recon", "shoes", "u", "regular", "gorpcore techwear")
p("cp-achilles", KI, "common projects", "Original Achilles Low - White", "shoes", "u", "regular", "minimal clean old-money")
p("mm-replica", DSM, "maison margiela", "Replica Sneakers - (Off White)", "shoes", "u", "regular", "archive minimal")
p("tabi-ballerina", KI, "margiela tabi", "Tabi Ballerina - Black", "shoes", "w", "regular", "archive coquette")
p("bal-runner", KI, "balenciaga", "Runner - Grey / Navy", "shoes", "u", "regular", "drip")
p("bal-triple-s", KI, "balenciaga", "Triple S.2 - Black", "shoes", "u", "regular", "drip y2k")
p("ro-geobasket", KI, "rick owens geobasket", "Geobaskets - Black / Milk", "shoes", "u", "regular", "opium drip")
p("ro-low-sneaks", KI, "rick owens", "Low Sneaks - Dark Dust", "shoes", "u", "regular", "opium archive")
p("chuck-70", KI, "converse chuck 70", "Chuck Taylor '70 High - Black / Egret", "shoes", "u", "regular", "indie-sleaze grunge skater")
p("vans-old-skool", KI, "vans old skool", "Old Skool 36 - Pearlized Black", "shoes", "u", "regular", "skater")
p("docs-1461", NO, "dr martens", "1461 MT Derby in Black", "shoes", "u", "regular", "grunge indie-sleaze")
p("churchs-loafer", DSM, "loafers", "Church's - Men's Leather Loafers", "shoes", "m", "regular", "old-money preppy")
p("alden-loafer", TS, "loafer", "986 Cordovan Leisure Handsewn Loafer", "shoes", "m", "regular", "old-money")
p("ts-wallabee", KI, "todd snyder", "Wallabee Boot", "shoes", "m", "regular", "preppy casual")
p("ol-camion", KI, "our legacy", "Camion Boot - Black", "shoes", "u", "regular", "workwear minimal archive")
p("prada-derby", DSM, "prada", "Men's Leather Shoes - (Black)", "shoes", "m", "regular", "old-money drip")
p("therapy-flats", PP, "ballet flats", "Therapy Harley Ballet Flats Black Satin", "shoes", "w", "regular", "coquette clean")
p("miu-ballerina", DSM, "miu miu", "Ballerina Shoe - (White)", "shoes", "w", "regular", "coquette drip")
p("bd-mary-jane", DSM, "mary jane", "Coach Leather Wooden Mary Jane", "shoes", "w", "regular", "indie-sleaze coquette")
p("pp-knee-boots", PP, "knee high boots", "Sawyer Knee High Boots Black", "shoes", "w", "regular", "indie-sleaze y2k opium")
p("vw-treasure", DSM, "vivienne westwood", "Treasure Boot", "shoes", "w", "regular", "opium")
p("sr-combat", CN, "platform", "Platform Buckle Combat Boot", "shoes", "w", "regular", "opium grunge")
p("spezial-green", KI, "sporty & rich", "Handball Spezial - Dark Green", "shoes", "u", "regular", "blokecore preppy")
p("ald-nb-991", ALD, "ald", "Made in UK    991", "shoes", "u", "regular", "preppy casual")

# accessories
p("ch-dog-tag", KI, "chrome hearts", "Fleur De Lis Dog Tag Necklace", "extra", "u", "regular", "drip opium")
p("ch-cross-bracelet", KI, "chrome hearts", "Fancy Link Cuban Cross Clip Bracelet", "extra", "u", "regular", "drip")
p("prada-sunglasses", KI, "prada", "Symbole PR 17WS Rectangular Sunglasses - Black", "extra", "u", "regular", "drip clean")
p("miu-sunglasses", KI, "miu miu", "0MU11WS Sunglasses - Black", "extra", "w", "regular", "drip coquette y2k")
p("ro-gemini", DSM, "rick owens geobasket", "Gemini Bag", "extra", "u", "regular", "opium")
p("vw-pearls", DSM, "vivienne westwood", "Pearl Drop Earrings", "extra", "w", "regular", "coquette indie-sleaze")
p("vw-holdall", DSM, "vivienne westwood", "Shirley Small Holdall", "extra", "w", "regular", "old-money")
p("cdg-big-bow", CN, "comme des garcons", "Big Bow (Red)", "extra", "w", "regular", "coquette")
p("arc-toque", CN, "arcteryx", "Word Head Toque", "extra", "u", "regular", "gorpcore")
p("uc-beanie", DSM, "undercover", "Ribbed Beanie - (Black)", "extra", "u", "regular", "grunge skater archive")
p("uc-cap", DSM, "undercover", "Curved Hat - (Charcoal)", "extra", "u", "regular", "streetwear casual")
p("bk-chrome-cap", NO, "chrome hearts", "Chrome Logo Hat in Vintage Black", "extra", "u", "regular", "streetwear skater")
p("drakes-tie", TS, "drake's", "Turbo Stripe Silk Tie", "extra", "m", "regular", "old-money preppy")
p("timex-marlin", TS, "todd snyder", "Marlin Mesh Watch", "extra", "u", "regular", "old-money preppy minimal")
p("miu-sunglasses-gold", KI, "miu miu", "Aube Sunglasses - Gold / Dark Grey", "extra", "w", "regular", "old-money clean")
p("ch-snake-ring", KI, "chrome hearts", "Snake Ring - Sterling Silver", "extra", "u", "regular", "opium drip grunge")

# lead: which look the Styles page shows first (default man); the preview then alternates
STYLES = [
    dict(id="streetwear", name="Streetwear", blurb="Skate and hip-hop staples: boxy tees, heavy hoodies, roomy cargos, a hyped sneaker.",
         rules=["Size up on tops, keep the hem at the hip.", "One loud piece, the rest plain.", "Sneakers carry the outfit."],
         looks=dict(man=["stussy-crown-tee", "stussy-hoodie", "nsb-ishod-cargo", "aj1-royal", "uc-cap"], woman=["pp-art-babytee", "stussy-puffer", "pp-hudsen-cargo", "nsb-dunk"])),
    dict(id="drip", name="Drip", blurb="Designer streetwear turned up: Balenciaga, Rick Owens, Chrome Hearts, worn all at once.",
         rules=["Silver jewellery, stacked.", "Black base, one statement shoe.", "Logos are allowed, but on one piece at a time."],
         looks=dict(man=["si-hoodie", "bal-dring-cargo", "bal-runner", "ch-dog-tag", "prada-sunglasses"], woman=["vw-knot-corset", "moncler-teddy-cardigan", "miu-plaid", "miu-ballerina", "miu-sunglasses"])),
    dict(id="opium", name="Opium", blurb="All black, long and stacked: leather, flared denim and chunky high-tops, after the label and its rappers.",
         rules=["Black on black, textures do the work.", "Jeans long enough to stack over the shoes.", "Silver hardware and rings."],
         looks=dict(man=["ro-jumbo-tee", "ro-hollywood", "ro-geth", "ro-geobasket", "ch-snake-ring"], woman=["vw-knot-corset", "pp-napoleon-leather", "ro-geth-w", "pp-knee-boots", "ch-dog-tag"])),
    dict(id="archive", name="Archive", blurb="Japanese and Belgian designer pieces: Comme des Garçons, Margiela, Sacai. Cut matters more than colour.",
         rules=["Odd proportions on purpose.", "Black, navy, washed indigo.", "A Tabi or a Replica on the feet."],
         looks=dict(man=["cdg-oxford", "cdg-blazer", "cdg-backpile", "mm-replica"], woman=["cdg-play-tee", "vaquera-blazer", "kei-pleated", "tabi-ballerina"])),
    dict(id="old-money", lead="woman", name="Old money", blurb="Quiet, expensive-looking basics: knitwear, tweed and good leather, nothing with a logo.",
         rules=["Navy, cream, camel and brown.", "Tuck the shirt in; let the knit sit at the belt.", "Leather on the feet, never sneakers."],
         looks=dict(man=["cdg-oxford", "stussy-cashmere", "drakes-tweed", "moncler-trousers", "churchs-loafer", "timex-marlin"], woman=["pp-cream-cardigan", "pp-westwind-trench", "pp-suede-midi", "cp-achilles", "vw-holdall"])),
    dict(id="minimal", name="Minimal", blurb="Few colours, clean lines, good fabric. Scandinavian and Japanese basics.",
         rules=["Three colours at most.", "Straight or wide trousers, no rips.", "White leather sneakers or plain boots."],
         looks=dict(man=["cdg-play-tee", "ol-halt-blazer", "ol-carlson", "cp-achilles"], woman=["bd-envelope-tee", "vaquera-blazer", "pp-naylor-wide", "mm-replica"])),
    dict(id="casual", name="Casual", blurb="Everyday clothes that fit well: a good tee, denim, sneakers you can walk in.",
         rules=["Blue denim goes with everything here.", "One layer over the tee.", "Grey or white sneakers."],
         looks=dict(man=["dt-flag-tee", "kith-alonzo-denim", "ald-denim", "nb-990-grey"], woman=["bd-envelope-tee", "pp-beige-cardigan", "pp-naylor-wide", "samba-white"])),
    dict(id="indie-sleaze", name="Indie sleaze", blurb="2008 party photos: skinny-ish denim, leather jacket, a vest top and scuffed shoes.",
         rules=["Black leather over something thin.", "Slim legs, worn-in shoes.", "Messy on purpose."],
         looks=dict(man=["thrasher-mag-tee", "stussy-garage", "levis-straight", "chuck-70"], woman=["vaquera-bra-tee", "pp-napoleon-leather", "pp-denim-mini", "bd-mary-jane", "vw-pearls"])),
    dict(id="y2k", lead="woman", name="Y2K", blurb="Early 2000s: low rise, baby tees, track jackets and chunky sneakers.",
         rules=["Short on top, low on the hips.", "Shiny sport fabrics.", "Tinted or tiny sunglasses."],
         looks=dict(man=["needles-track-jacket", "levis-loose", "bal-triple-s", "thrasher-mag-tee"], woman=["pp-dot-babytee", "needles-track-jacket", "pp-super-baggy", "asics-kayano", "miu-sunglasses"])),
    dict(id="gorpcore", name="Gorpcore", blurb="Mountain gear worn in town: Arc'teryx shells, Salomons, nylon pants.",
         rules=["Technical fabric, earthy or black.", "Trail shoes, not sneakers.", "A beanie, even indoors."],
         looks=dict(man=["arc-kragg-ls", "arc-beta", "gramicci-pant", "salomon-xt6", "arc-toque"], woman=["arc-kragg-ls", "arc-alpha-sv", "pp-hudsen-cargo", "salomon-xt4", "arc-toque"])),
    dict(id="workwear", name="Workwear", blurb="Carhartt, Dickies and chore jackets: tough cotton, double knees, boots.",
         rules=["Brown, navy, washed black.", "Work pants straight and a bit long.", "Boots or beaten sneakers."],
         looks=dict(man=["cw-nike-tee", "drakes-chore", "cw-double-knee", "ol-camion"], woman=["cw-nike-tee", "kith-alonzo-denim", "cw-double-knee", "ol-camion"])),
    dict(id="skater", name="Skater", blurb="Thrasher, Vans and Dickies: loose, hard-wearing, a bit beaten up.",
         rules=["Wide pants, cuffed or frayed.", "Vans or SB Dunks.", "A beanie or a cap."],
         looks=dict(man=["thrasher-flame-hoodie", "dickies-874", "vans-old-skool", "uc-beanie"], woman=["thrasher-mag-tee", "thrasher-coach", "pp-super-baggy", "nsb-dunk", "bk-chrome-cap"])),
    dict(id="blokecore", name="Blokecore", blurb="Football terraces: retro jerseys, track jackets, jeans and Sambas.",
         rules=["A football shirt, untucked.", "Straight blue jeans or track pants.", "Sambas or Spezials."],
         looks=dict(man=["adidas-clot-jersey", "jordan-fty-track", "levis-straight", "samba-black"], woman=["jordan-fty-jersey", "needles-track-jacket", "pp-top-model", "spezial-green"])),
    dict(id="techwear", name="Techwear", blurb="Black technical clothing: shells, cargo pockets, trail shoes. Function first.",
         rules=["Black and charcoal only.", "Tapered cargo pants.", "Waterproof outer layer."],
         looks=dict(man=["si-ls-polo", "si-parka", "y3-pant", "salomon-xt6"], woman=["arc-kragg-ls", "arc-alpha-sv", "gramicci-wr-cargo", "salomon-xt6"])),
    dict(id="grunge", lead="woman", name="Grunge", blurb="Seattle, 1993: flannel, faded black, ripped knees, Docs.",
         rules=["Flannel open over a tee.", "Faded black and washed denim.", "Dr. Martens or Chucks."],
         looks=dict(man=["thrasher-mag-tee", "ts-flannel", "levis-straight", "docs-1461", "uc-beanie"], woman=["pp-black-cami", "stussy-cardigan", "pp-pleated-denim", "sr-combat", "ch-snake-ring"])),
    dict(id="preppy", lead="woman", name="Preppy", blurb="Ivy League: rugby shirts, quarter-zips, chinos and loafers, a little sporty.",
         rules=["Collars on everything.", "Navy, green, cream.", "Loafers, Wallabees or clean sneakers."],
         looks=dict(man=["dt-oxford-blue", "drakes-halfzip", "ald-denim", "ts-wallabee"], woman=["stussy-polo", "sr-ny-quarterzip", "shushu-pleated", "spezial-green"])),
    dict(id="clean", lead="woman", name="Clean fit", blurb="Simple, neat and expensive-looking: crisp basics, nothing distressed, hair slicked back energy.",
         rules=["Neutral colours, sharp edges.", "Everything pressed and fitted.", "White sneakers or flats."],
         looks=dict(man=["drakes-grey-sweat", "ol-carlson", "cp-achilles", "prada-sunglasses"], woman=["pp-lace-cami", "ganni-blazer", "pp-pinstripe-flare", "therapy-flats", "prada-sunglasses"])),
    dict(id="coquette", lead="woman", name="Coquette", blurb="Bows, lace and ballet flats: soft pink and cream, very feminine.",
         rules=["Bows wherever they fit.", "Lace, satin, pleats.", "Ballet flats or Mary Janes."],
         looks=dict(woman=["mj-bow-top", "pp-cream-cardigan", "pp-white-mini", "miu-ballerina", "cdg-big-bow"])),
]
