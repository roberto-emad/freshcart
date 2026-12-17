import { useLocale } from "./Preferences";
import { useState, useRef } from "react";
import {
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  ArrowLeft,
  Check,
  MapPin,
  CreditCard,
  Banknote,
  Package,
  ChevronRight,
} from "lucide-react";
import {
  url,
  type Address,
  type Cart,
  type Run,
  type Line,
  type Shipping,
} from "./models";
import { api } from "./api";

type Props = {
  checkout: boolean;
  cart: Cart | null;
  addresses: Address[];
  busy: boolean;
  run: Run;
  change: (id: string, n: number) => void;
  clear: () => void;
};
export function BasketItem({
  line,
  busy,
  change,
}: {
  line: Line;
  busy: boolean;
  change: Props["change"];
}) {
  const { tr, ar, formatPrice } = useLocale();
  const { product: p, count, price } = line;
  return (
    <div className="basketItem">
      <a href={url("product", p)}>
        <img src={p.imageCover} alt="" />
      </a>
      <div>
        <a href={url("product", p)}>{p.title}</a>
        <small>
          {formatPrice(price)} {tr("each")}
        </small>
        <div className="quantity">
          <button
            disabled={busy || count <= 1}
            aria-label={tr("Decrease quantity")}
            onClick={() => change(p._id, count - 1)}
          >
            <Minus size={15} />
          </button>
          <output>{count}</output>
          <button
            disabled={busy}
            aria-label={tr("Increase quantity")}
            onClick={() => change(p._id, count + 1)}
          >
            <Plus size={15} />
          </button>
        </div>
      </div>
      <div>
        <b>{formatPrice(price * count)}</b>
        <button
          className="textAction"
          disabled={busy}
          aria-label={tr("Remove item")}
          onClick={() => change(p._id, 0)}
        >
          <Trash2 size={16} />
          {tr("Remove")}{" "}
        </button>
      </div>
    </div>
  );
}
function Summary({
  cart,
  checkout,
  children,
}: {
  cart: Cart;
  checkout: boolean;
  children: React.ReactNode;
}) {
  const { tr, ar, formatPrice } = useLocale();
  const subtotal = cart.totalCartPrice;
  const total = cart.totalPriceAfterDiscount ?? subtotal;
  const count = cart.products.reduce((n, l) => n + l.count, 0);
  return (
    <section className="bill">
      <h2>{tr("Order summary")}</h2>
      {checkout &&
        cart.products.map(({ product: p, count, price }) => (
          <div key={p._id} className="mini">
            <img src={p.imageCover} alt="" />
            <div>
              {p.title}
              <small>
                {tr("Qty")} {count}
              </small>
            </div>
            <b>{formatPrice(price * count)}</b>
          </div>
        ))}
      <div className="sumRow">
        <span>
          {tr("Subtotal (")}
          {count} {count === 1 ? tr("item") : tr("items")})
        </span>
        {formatPrice(subtotal)}
      </div>
      {total < subtotal && (
        <div className="sumRow">
          {tr("Discount")} <span>−{formatPrice(subtotal - total)}</span>
        </div>
      )}
      <div className="sumRow total" aria-live="polite">
        {tr("Cart total")} <strong>{formatPrice(total)}</strong>
      </div>
      {children}
    </section>
  );
}
const emptyAddress = { city: "", phone: "", details: "" };
export default function Checkout({
  checkout,
  cart,
  addresses,
  busy,
  run,
  change,
  clear,
}: Props) {
  const { tr, ar, formatPrice } = useLocale();
  const [review, setReview] = useState(false),
    [online, pay] = useState(false),
    [selected, choose] = useState(""),
    [shipping, set] = useState<Shipping>(emptyAddress),
    [leaving, lock] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const step = checkout ? (review ? 2 : 1) : 0;
  function next(value: boolean) {
    setReview(value);
    window.scrollTo(0, 0);
  }
  if (!cart?.products.length)
    return (
      <section className="vacant">
        <ShoppingBag size={46} />
        <h1>{tr("Your cart is empty")}</h1>
        <p>{tr("Browse the collection to find your first item.")}</p>
        <a className="btn" href={site("/products/")}>
          {tr("Explore products")} <ArrowRight size={18} />
        </a>
      </section>
    );
  const cartId = cart._id;
  async function place() {
    const endpoint = online
      ? "orders/checkout-session/" +
        cartId +
        "?url=" +
        encodeURIComponent(location.origin + site(""))
      : "orders/" + cartId;
    const result = await api<{
      session?: { url: string };
      data?: { _id: string };
    }>(endpoint, "POST", { shippingAddress: shipping });
    if (online) {
      const destination = new URL(result.session?.url || "about:blank");
      if (
        destination.protocol !== "https:" ||
        destination.hostname !== "checkout.stripe.com"
      )
        throw Error(tr("The payment link is unavailable. Please try again."));
      lock(true);
      location.assign(destination.href);
    } else {
      if (!result.data?._id)
        throw Error(
          tr(
            "We could not confirm the order. Check My orders before trying again.",
          ),
        );
      lock(true);
      location.assign(
        site("/orders/?placed=") + encodeURIComponent(result.data._id),
      );
    }
  }
  return (
    <div className="purchase">
      <div className="steps">
        {[tr("Cart"), tr("Delivery & payment"), tr("Review")].map((name, i) => (
          <div
            key={tr(name)}
            className={i <= step ? "done" : ""}
            aria-current={i === step ? "step" : undefined}
          >
            <span>{i < step ? <Check size={15} /> : i + 1}</span>
            {name}
            {i < 2 && <ChevronRight size={15} />}
          </div>
        ))}
      </div>
      <h1>
        {[tr("Shopping cart"), tr("Checkout"), tr("Review your order")][step]}
      </h1>
      <div className="purchaseGrid">
        <div>
          {!checkout ? (
            <>
              <div className="basketTop">
                <b>
                  {cart.products.length}{" "}
                  {cart.products.length === 1
                    ? tr("product")
                    : ar
                      ? "منتج"
                      : "products"}
                </b>
                <button
                  className="textAction"
                  disabled={busy}
                  onClick={() => modal.current?.showModal()}
                >
                  {tr("Clear cart")}{" "}
                </button>
              </div>
              {cart.products.map((line) => (
                <BasketItem
                  key={line.product._id}
                  {...{ line, busy, change }}
                />
              ))}
              <a className="back" href={site("/products/")}>
                <ArrowLeft size={16} /> {tr("Continue shopping")}{" "}
              </a>
              <dialog ref={modal} className="confirm">
                <h2>{tr("Clear your cart?")}</h2>
                <p>{tr("This removes all products from your cart.")}</p>
                <div className="row">
                  <button
                    className="plain"
                    onClick={() => modal.current?.close()}
                  >
                    {tr("Cancel")}{" "}
                  </button>
                  <button
                    onClick={() => {
                      modal.current?.close();
                      run(async () => {
                        if (cart._id !== "guest") await api("cart", "DELETE");
                        clear();
                      });
                    }}
                  >
                    {tr("Remove all")}{" "}
                  </button>
                </div>
              </dialog>
            </>
          ) : review ? (
            <section className="delivery">
              <h2>
                <Package /> {tr("Delivery details")}{" "}
              </h2>
              <p>
                {shipping.details}
                <br />
                {shipping.city}
                <br />
                {shipping.phone}
              </p>
              <h2>
                {online ? <CreditCard /> : <Banknote />}
                {online ? tr("Pay online") : tr("Cash on delivery")}
              </h2>
              <button
                disabled={busy || leaving}
                className="textAction"
                onClick={() => next(false)}
              >
                {tr("Edit delivery or payment")}{" "}
              </button>
            </section>
          ) : (
            <form
              id="delivery"
              className="delivery"
              onSubmit={(e) => {
                e.preventDefault();
                next(true);
              }}
            >
              <h2>
                <MapPin size={22} /> {tr("Shipping address")}{" "}
              </h2>
              {addresses.length > 0 && (
                <label>
                  {tr("Saved address")}{" "}
                  <select
                    value={selected}
                    onChange={(e) => {
                      const id = e.target.value;
                      choose(id);
                      const a = addresses.find((v) => v._id === id);
                      set(
                        a
                          ? { city: a.city, phone: a.phone, details: a.details }
                          : emptyAddress,
                      );
                    }}
                  >
                    <option value="">{tr("New address")}</option>
                    {addresses.map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.name} · {a.city}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="addressFields">
                {(["city", "phone", "details"] as const).map((k) => (
                  <label key={k}>
                    {k === "details"
                      ? tr("Street, building and apartment")
                      : k === "phone"
                        ? tr("Phone number")
                        : tr("City")}
                    <input
                      name={k}
                      value={shipping[k]}
                      required
                      type={k === "phone" ? "tel" : "text"}
                      autoComplete={
                        k === "phone"
                          ? "tel"
                          : k === "city"
                            ? "address-level2"
                            : "street-address"
                      }
                      pattern={k === "phone" ? "[+0-9 ]{7,18}" : ".*\\S.*"}
                      placeholder={
                        k === "city"
                          ? tr("Cairo")
                          : k === "phone"
                            ? "01XXXXXXXXX"
                            : tr("Street name, building number, floor")
                      }
                      onChange={(e) =>
                        set({ ...shipping, [k]: e.target.value })
                      }
                    />
                  </label>
                ))}
              </div>
              <h2>{tr("Payment method")}</h2>
              {[false, true].map((v) => (
                <label className="method" key={String(v)}>
                  <input
                    type="radio"
                    name="payment"
                    checked={online === v}
                    onChange={() => pay(v)}
                  />
                  {v ? <CreditCard /> : <Banknote />}
                  <span>
                    {v ? tr("Pay online") : tr("Cash on delivery")}
                    <small>
                      {v
                        ? tr("Continue to Stripe after review")
                        : tr("Pay when you receive your order")}
                    </small>
                  </span>
                </label>
              ))}
              <a className="back" href={site("/cart/")}>
                <ArrowLeft size={16} /> {tr("Back to cart")}{" "}
              </a>
            </form>
          )}
        </div>
        <Summary cart={cart} checkout={checkout}>
          {!checkout ? (
            <a
              className="btn"
              href={site("/checkout/")}
              aria-disabled={busy}
              onClick={(e) => {
                if (busy) e.preventDefault();
              }}
            >
              {tr(cart._id === "guest" ? "Sign in to checkout" : "Checkout")}{" "}
              <ArrowRight size={18} />
            </a>
          ) : review ? (
            <button disabled={busy || leaving} onClick={() => run(place, true)}>
              {busy || leaving
                ? tr("Processing…")
                : online
                  ? tr("Continue to Stripe")
                  : tr("Place cash order")}
              <ArrowRight size={18} />
            </button>
          ) : (
            <button form="delivery" type="submit">
              {tr("Review order")} <ArrowRight size={18} />
            </button>
          )}
        </Summary>
      </div>
    </div>
  );
}

import { site } from "./site";
