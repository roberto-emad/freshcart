import { useState, useRef } from "react";
import {
  ArrowRight,
  ShoppingBag,
  Star,
  X,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Scale,
  Check,
} from "lucide-react";
import { BasketItem } from "./Checkout";
import { useLocale } from "./Preferences";
import { url, price, type Product, type Cart } from "./models";
import type { RefObject, ReactNode } from "react";

type Add = (product: Product, quantity?: number) => void;
export function Drawer({
  dialog,
  cart,
  busy,
  change,
  error,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  cart: Cart | null;
  busy: boolean;
  change: (id: string, n: number) => void;
  error: string;
}) {
  const { tr, formatPrice } = useLocale();
  return (
    <dialog
      className="drawer purchase"
      ref={dialog}
      aria-label={tr("Shopping cart")}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current?.close();
      }}
    >
      <div className="drawerBody">
        <div className="drawerHeading">
          <h2>{tr("Shopping cart")}</h2>
          <button
            className="close"
            aria-label={tr("Close")}
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        {error && <p aria-live="polite">{tr(error)}</p>}
        {cart?.products.length ? (
          <>
            <div className="drawerItems">
              {cart.products.map((line) => (
                <BasketItem
                  key={line.product._id}
                  line={line}
                  busy={busy}
                  change={change}
                />
              ))}
            </div>
            <div className="drawerActions">
              <div className="sumRow" aria-live="polite">
                {tr("Cart total")}
                <b>
                  {formatPrice(
                    cart.totalPriceAfterDiscount ?? cart.totalCartPrice,
                  )}
                </b>
              </div>
              <a
                href={site("/checkout/")}
                className="btn"
                aria-disabled={busy}
                onClick={(e) => {
                  if (busy) e.preventDefault();
                }}
              >
                {tr(cart._id === "guest" ? "Sign in to checkout" : "Checkout")}
                <ArrowRight size={17} />
              </a>
              <a href={site("/cart/")}>{tr("View cart")}</a>
            </div>
          </>
        ) : (
          <div className="vacant">
            <ShoppingBag size={42} />
            <h2>{tr("Your cart is empty")}</h2>
            <a className="btn" href={site("/products/")}>
              {tr("Continue shopping")}
            </a>
          </div>
        )}
      </div>
    </dialog>
  );
}
export function CompareButton({
  p,
  selected,
  toggle,
}: {
  p: Product;
  selected: Product[];
  toggle: (p: Product) => void;
}) {
  const { tr } = useLocale();
  const on = selected.some((v) => v._id === p._id);
  return (
    <button
      className="compareToggle"
      aria-pressed={on}
      onClick={() => toggle(p)}
    >
      {on ? <Check size={16} /> : <Scale size={16} />}
      {tr(on ? "Selected" : "Compare")}
    </button>
  );
}
export function Comparison({
  items,
  toggle,
  add,
  clear,
}: {
  items: Product[];
  toggle: (p: Product) => void;
  add: Add;
  clear: () => void;
}) {
  const { tr, formatPrice } = useLocale();
  const rows: [string, (p: Product) => ReactNode][] = [
    ["Price", (p) => formatPrice(price(p))],
    ["Brand", (p) => p.brand?.name],
    ["Category", (p) => tr(p.category.name)],
    ["Rating", (p) => "★ " + p.ratingsAverage + " (" + p.ratingsQuantity + ")"],
    ["Availability", (p) => tr(p.quantity ? "In stock" : "Sold out")],
    ["Description", (p) => p.description],
  ];
  return (
    <section>
      <div className="sectionhead">
        <h2>{tr("Compare products")}</h2>
        {items.length > 0 && (
          <button className="plain" onClick={clear}>
            {tr("Clear all")}
          </button>
        )}
      </div>
      {items.length < 2 && (
        <p>{tr("Select up to three products to compare.")}</p>
      )}
      {items.length > 0 && (
        <div className="compareScroll">
          <table className="comparison">
            <thead>
              <tr>
                <th>{tr("Product")}</th>
                {items.map((p) => (
                  <th key={p._id}>
                    <button
                      className="close"
                      aria-label={tr("Remove") + " " + p.title}
                      onClick={() => toggle(p)}
                    >
                      <X size={16} />
                    </button>
                    <a href={url("product", p)}>
                      <img src={p.imageCover} alt="" />
                      {p.title}
                    </a>
                    <button disabled={!p.quantity} onClick={() => add(p)}>
                      {tr("Add to cart")}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, value]) => (
                <tr key={label}>
                  <th scope="row">{tr(label)}</th>
                  {items.map((p) => (
                    <td key={p._id}>{value(p)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <a className="back" href={site("/products/")}>
        {tr("Browse products →")}
      </a>
    </section>
  );
}
export function ProductView({
  p,
  add,
  heart,
  compare,
  busy,
}: {
  p: Product;
  add: Add;
  heart: ReactNode;
  compare: ReactNode;
  busy: boolean;
}) {
  const { tr, formatPrice } = useLocale();
  const [index, select] = useState(0),
    [qty, set] = useState(1);
  const photos = [...new Set([p.imageCover, ...(p.images || [])])];
  const zoom = useRef<HTMLDialogElement>(null);
  const controls = photos.length > 1 && (
    <>
      <button
        aria-label={tr("Previous slide")}
        className="prevPic"
        onClick={() => select((index + photos.length - 1) % photos.length)}
      >
        <ChevronLeft />
      </button>
      <button
        aria-label={tr("Next slide")}
        className="nextPic"
        onClick={() => select((index + 1) % photos.length)}
      >
        <ChevronRight />
      </button>
    </>
  );
  return (
    <section className="productView">
      <div>
        <div className="gallery">
          <button
            className="openPic"
            onClick={() => zoom.current?.showModal()}
            aria-label={tr("Zoom image")}
          >
            <img src={photos[index]} alt={p.title} />
            <ZoomIn />
          </button>
          {controls}
        </div>
        <div className="thumbnails">
          {photos.map((img, i) => (
            <button
              key={img}
              aria-pressed={index === i}
              onClick={() => select(i)}
            >
              <img src={img} alt={tr("Product view") + " " + (i + 1)} />
            </button>
          ))}
        </div>
      </div>
      <dialog className="lightbox" aria-label={tr("Zoom image")} ref={zoom}>
        <button
          className="close"
          aria-label={tr("Close")}
          onClick={() => zoom.current?.close()}
        >
          <X />
        </button>
        <img src={photos[index]} alt={p.title} />
        {controls}
      </dialog>
      <div className="productInfo">
        <div className="crumb">
          <a href={site("/products/")}>{tr("Products")}</a> /{" "}
          <a href={url("category", p.category)}>{tr(p.category.name)}</a>
        </div>
        <a className="maker" href={url("brand", p.brand)}>
          {p.brand?.name}
        </a>
        <h1 dir="auto">{p.title}</h1>
        <div className="row">
          <a href="#reviews">
            <Star size={16} fill="#f4ab27" stroke="#f4ab27" />{" "}
            {p.ratingsAverage} ({p.ratingsQuantity} {tr("ratings)")}
          </a>
          <span className="stock">
            {tr(p.quantity ? "In stock" : "Sold out")}
          </span>
        </div>
        <h2>
          {formatPrice(price(p))}{" "}
          {p.priceAfterDiscount && <del>{formatPrice(p.price)}</del>}
        </h2>
        <div className="buy">
          <div className="quantity">
            <button
              disabled={qty <= 1}
              aria-label={tr("Decrease quantity")}
              onClick={() => set(qty - 1)}
            >
              <Minus size={15} />
            </button>
            <output>{qty}</output>
            <button
              disabled={qty >= p.quantity}
              aria-label={tr("Increase quantity")}
              onClick={() => set(qty + 1)}
            >
              <Plus size={15} />
            </button>
          </div>
          <button disabled={!p.quantity || busy} onClick={() => add(p, qty)}>
            <ShoppingBag size={18} />
            {tr("Add to cart")}
          </button>
          {heart}
        </div>
        {compare}
        <details open>
          <summary>{tr("Description")}</summary>
          <p dir="auto">{p.description}</p>
        </details>
      </div>
    </section>
  );
}

import { site } from "./site";
