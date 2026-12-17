import { matchesProduct, useLocale } from "./Preferences";
import type { Product } from "./models";
import { useState, useRef } from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Search,
  ShoppingBag,
  MapPin,
  Package,
  Eye,
  X,
} from "lucide-react";
import { url as link } from "./models";

export function SearchBox({
  query,
  products,
  load,
}: {
  query: string;
  products: Product[];
  load: () => Promise<Product[]>;
}) {
  const { tr, ar, formatPrice } = useLocale();
  const [q, set] = useState(query),
    [results, save] = useState(products),
    [open, show] = useState(false);
  const matches = (products.length ? products : results)
    .filter((p) => matchesProduct(p, q))
    .slice(0, 4);
  return (
    <form
      action={site("/products/")}
      className="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) show(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") show(false);
      }}
    >
      <Search size={18} />
      <input
        name="q"
        value={q}
        autoComplete="off"
        onChange={(e) => {
          set(e.target.value);
          show(true);
        }}
        onFocus={() => {
          show(true);
          if (!products.length && !results.length)
            load()
              .then(save)
              .catch(() => {});
        }}
        placeholder={tr("Search products")}
        aria-label={tr("Search products")}
      />
      {open && q.trim() && (
        <div className="suggest">
          {matches.map((p) => (
            <a href={link("product", p)} key={p._id}>
              <img src={p.imageCover} alt="" />
              <span>
                {p.title}
                <b>{formatPrice(p.priceAfterDiscount ?? p.price)}</b>
              </span>
            </a>
          ))}
          <button>
            {tr("Search for “")}
            {q}” <ArrowRight size={16} />
          </button>
        </div>
      )}
    </form>
  );
}
export function Quick({ p, add }: { p: Product; add: (p: Product) => void }) {
  const { tr, ar, formatPrice } = useLocale();
  const modal = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="peek"
        onClick={() => modal.current?.showModal()}
        aria-label={tr("Quick view") + " " + p.title}
      >
        <Eye size={17} />
        {tr("Quick view")}{" "}
      </button>
      <dialog
        ref={modal}
        aria-label={p.title}
        onClick={(e) => {
          if (e.target === modal.current) modal.current?.close();
        }}
      >
        {/* Load the full photo only when opened via CSS visibility. */}
        <div className="preview">
          <button
            className="close"
            aria-label={tr("Close")}
            onClick={() => modal.current?.close()}
          >
            <X size={20} />
          </button>
          <img loading="lazy" src={p.imageCover} alt={p.title} />
          <div>
            <small>
              {p.brand?.name} · ★ {p.ratingsAverage}
            </small>
            <h2>{p.title}</h2>
            <b>{formatPrice(p.priceAfterDiscount ?? p.price)}</b>
            <p>{p.description}</p>
            <button
              disabled={!p.quantity}
              onClick={() => {
                modal.current?.close();
                add(p);
              }}
            >
              {p.quantity ? tr("Add to cart") : tr("Sold out")}
            </button>
            <a href={link("product", p)}>{tr("View product details →")}</a>
          </div>
        </div>
      </dialog>
    </>
  );
}
export function Front({
  items,
  featured,
  grid,
}: {
  items: Product[];
  featured: Product[];
  grid: (p: Product[]) => React.ReactNode;
}) {
  const { tr, ar, formatPrice } = useLocale();
  const [index, go] = useState(0),
    [tab, select] = useState<string>("Featured");
  const find = (re: RegExp) => items.find((p) => re.test(p.title));
  const slides = [
    {
      label: tr("The everyday edit"),
      title: (
        <>
          {tr("Style meets")} <br />
          {tr("sound.")}{" "}
        </>
      ),
      action: tr("Shop collection"),
      href: "/products/",
      src: site("/campaign.webp"),
    },
    {
      label: tr("The audio edit"),
      title: (
        <>
          {tr("Turn it")} <br />
          {tr("up.")}{" "}
        </>
      ),
      action: tr("Shop headphones"),
      href: "/products/?q=headphone",
      src: find(/WH-CH510/i)?.imageCover,
    },
    {
      label: tr("The sneaker edit"),
      title: (
        <>
          {tr("Pick up")} <br />
          {tr("the pace.")}{" "}
        </>
      ),
      action: tr("Shop shoes"),
      href: "/products/?q=shoes",
      src: find(/Galaxy 6 Running/i)?.imageCover,
    },
  ].filter((s) => s.src);
  const slide = slides[index] || slides[0];
  const groups: [string, Product | undefined, string?][] = [
    [tr("Women"), find(/Woman Standart/i)],
    [tr("Men"), find(/Club Graphic/i)],
    [tr("Shoes"), find(/Hoops 3/i), "shoes"],
    [tr("Audio"), find(/WH-CH510/i), "headphone"],
    [tr("Laptops"), find(/Victus/i), "laptop"],
    [tr("Cameras"), find(/EOS M50/i), "camera"],
  ];
  const brands = Array.from(
    new Map(
      items.filter((p) => p.brand?.image).map((p) => [p.brand._id, p.brand]),
    ).values(),
  ).slice(0, 6);
  const sets: Record<string, Product[]> = {
    Featured: featured.length ? featured : items.slice(0, 8),
    "Best sellers": [...items].sort((a, b) => b.sold - a.sold).slice(0, 8),
    "New arrivals": [...items]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, 8),
    "On sale": items
      .filter(
        (p) =>
          p.priceAfterDiscount != null &&
          p.priceAfterDiscount > 0 &&
          p.priceAfterDiscount < p.price,
      )
      .sort(
        (a, b) =>
          a.priceAfterDiscount! / a.price - b.priceAfterDiscount! / b.price,
      )
      .slice(0, 8),
  };
  return (
    <>
      <section
        aria-label={tr("Featured collections")}
        className={"campaign campaign" + index}
      >
        <img key={slide.src} fetchPriority="high" src={slide.src} alt="" />
        <div className="copy" aria-live="polite">
          <small>{slide.label}</small>
          <h1>{slide.title}</h1>
          <a className="btn" href={site(slide.href)}>
            {slide.action}
            <ArrowRight size={18} />
          </a>
        </div>
        {slides.length > 1 && (
          <div className="pager">
            <button
              aria-label={tr("Previous slide")}
              onClick={() => go((index + slides.length - 1) % slides.length)}
            >
              <ArrowLeft size={17} />
            </button>
            <span>
              0{index + 1} / 0{slides.length}
            </span>
            <button
              aria-label={tr("Next slide")}
              onClick={() => go((index + 1) % slides.length)}
            >
              <ArrowRight size={17} />
            </button>
          </div>
        )}
      </section>
      <div className="sectionhead">
        <h2>{tr("Shop by category")}</h2>
        <a href={site("/categories/")}>
          {tr("All categories")} <ArrowRight size={17} />
        </a>
      </div>
      <div className="departments">
        {groups.map(
          ([label, p, q]) =>
            p && (
              <a
                key={label}
                href={
                  q ? site("/products/?q=") + q : link("category", p.category)
                }
              >
                <img loading="lazy" src={p.imageCover} alt="" />
                <span>
                  {label}
                  <ArrowUpRight size={16} />
                </span>
              </a>
            ),
        )}
      </div>
      <div className="sectionhead">
        <h2>{tr("Explore products")}</h2>
        <a href={site("/products/")}>
          {tr("View all")} <ArrowRight size={17} />
        </a>
      </div>
      <div className="tabs highlights">
        {Object.keys(sets)
          .filter((t) => sets[t].length)
          .map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => select(t)}>
              {tr(t)}
            </button>
          ))}
      </div>
      {grid(sets[tab])}
      <div className="sectionhead">
        <h2>{tr("Featured brands")}</h2>
        <a href={site("/brands/")}>
          {tr("All brands")} <ArrowRight size={17} />
        </a>
      </div>
      <div className="brandstrip">
        {brands.map((b) => (
          <a href={link("brand", b)} key={b._id}>
            <img loading="lazy" src={b.image} alt={b.name} />
          </a>
        ))}
      </div>
    </>
  );
}
export function Footer() {
  const { tr, ar, formatPrice } = useLocale();
  return (
    <footer>
      <div className="wrap">
        <div>
          <a className="logo" href={site("/")}>
            <span>
              <ShoppingBag />
            </span>
            FreshCart
          </a>
          <p>
            <MapPin size={16} /> {tr("Egypt · EGP")}{" "}
          </p>
        </div>
        <div>
          <b>{tr("Shop")}</b>
          <a href={site("/products/")}>{tr("All products")}</a>
          <a href={site("/categories/")}>{tr("Categories")}</a>
          <a href={site("/brands/")}>{tr("Brands")}</a>
        </div>
        <div>
          <b>{tr("My account")}</b>
          <a href={site("/account/")}>{tr("Profile & addresses")}</a>
          <a href={site("/wishlist/")}>{tr("Wishlist")}</a>
          <a href={site("/cart/")}>{tr("Shopping cart")}</a>
        </div>
        <div>
          <b>{tr("Orders")}</b>
          <a href={site("/orders/")}>
            <Package size={16} /> {tr("My orders")}{" "}
          </a>
          <p>{tr("Pay online or on delivery")}</p>
        </div>
      </div>
    </footer>
  );
}

import { site } from "./site";
