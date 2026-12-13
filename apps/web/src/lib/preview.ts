// Only bundled images have a WebP derivative. Preserve partner URLs.
const bundled = new Set([
  "ala-archa-card.jpg",
  "ala-archa-hero.jpg",
  "ala-kol-card.jpg",
  "ala-kol-hero.jpg",
  "altyn-arashan-card.jpg",
  "altyn-arashan-hero.jpg",
  "arslanbob-card.jpg",
  "arslanbob-hero.jpg",
  "chunkurchak-card.jpg",
  "chunkurchak-hero.jpg",
  "issyk-kul-card.jpg",
  "issyk-kul-hero.jpg",
  "jeti-oguz-card.jpg",
  "jeti-oguz-hero.jpg",
  "kel-suu-card.jpg",
  "kel-suu-hero.jpg",
  "kol-tor-card.jpg",
  "kol-tor-hero.jpg",
  "skazka-card.jpg",
  "skazka-hero.jpg",
  "son-kul-card.jpg",
  "son-kul-hero.jpg",
  "tash-rabat-card.jpg",
  "tash-rabat-hero.jpg",
]);
export function preview(url: string) {
  const file = url.replace(/^\/images\/destinations\//, "");
  return bundled.has(file)
    ? "/images/preview/" + file.replace(/\.jpg$/, ".webp")
    : url;
}
