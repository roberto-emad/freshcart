"use client";
import { useRef } from "react";
import { Scale } from "lucide-react";
import { Drawer, Comparison, CompareButton, ProductView } from "./Shopping";
import {
  guestCart,
  clearGuest,
  editGuest,
  remoteCart,
  signedCart,
  stored,
} from "./basket";

import { matchesProduct, useLocale, Switches } from "./Preferences";
import { Front, Footer, Quick, SearchBox } from "./Storefront";
import { useState, useEffect } from "react";
import {
  ShoppingBag,
  SlidersHorizontal,
  ArrowDownUp,
  ChevronRight,
  Check,
  X,
  ShoppingCart,
  Heart,
  UserRound,
  Search,
  ArrowRight,
  Plus,
  Trash2,
  Star,
} from "lucide-react";
import {
  key,
  url,
  price,
  type Product,
  type Order,
  type Entry,
  type Review,
  type Address,
  type Customer,
  type Cart,
} from "./models";
import { api, list } from "./api";
import Checkout from "./Checkout";
const auth: Record<string, string[]> = {
  login: ["Sign in", "auth/signin", "email password"],
  register: [
    "Create account",
    "auth/signup",
    "name email phone password rePassword",
  ],
  "forgot-password": ["Reset password", "auth/forgotPasswords", "email"],
  verify: ["Verify email", "auth/verifyResetCode", "resetCode"],
  reset: ["Choose a new password", "auth/resetPassword", "newPassword"],
  "change-password": [
    "Change password",
    "users/changeMyPassword",
    "currentPassword password rePassword",
  ],
};
import { Account, Fields } from "./Account";
export default function Shop({
  route: r,
  detailId,
}:
  | {
      route:
        | "home"
        | "products"
        | "brands"
        | "categories"
        | "cart"
        | "wishlist"
        | "login"
        | "register"
        | "forgot-password"
        | "change-password"
        | "account"
        | "checkout"
        | "orders"
        | "allorders"
        | "compare";
      detailId?: never;
    }
  | { route: "product" | "brand" | "category"; detailId: string }) {
  const { tr, ar, formatPrice } = useLocale();
  const [dashboardOrders, loadOrders] = useState<Order[] | null>(null),
    [placed, setPlaced] = useState(""),
    [brand, setBrand] = useState(""),
    [limit, setLimit] = useState(""),
    [rated, setRated] = useState(false),
    [open, setOpen] = useState(false),
    [stage, step] = useState<string>(r),
    [email, setEmail] = useState(""),
    [user, U] = useState<Customer | null>(null),
    [cart, C] = useState<Cart | null>(null),
    [wish, W] = useState<Product[]>([]),
    [items, I] = useState<Product[]>([]),
    [detail, D] = useState<Product | null>(null),
    [subs, S] = useState<Entry[]>([]),
    [reviews, R] = useState<Review[]>([]),
    [addresses, A] = useState<Address[]>([]),
    [entries, setEntries] = useState<Entry[]>([]),
    [group, setGroup] = useState<Entry | null>(null),
    [history, setHistory] = useState<Order[]>([]),
    [busy, H] = useState(false),
    [loaded, L] = useState(false),
    [error, E] = useState(""),
    [note, N] = useState(""),
    [query, Q] = useState(""),
    [filter, F] = useState(""),
    [sort, T] = useState(""),
    [recent, setRecent] = useState<Product[]>([]),
    [selected, setSelected] = useState<Product[]>([]),
    [syncError, setSyncError] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  function remember(data: Product[]) {
    localStorage.setItem("freshcart.history", JSON.stringify(data));
    setRecent(data);
  }
  function compare(data: Product[]) {
    localStorage.setItem("freshcart.compare", JSON.stringify(data));
    setSelected(data);
  }
  function toggle(p: Product) {
    const next = selected.filter((y) => y._id !== p._id);
    if (next.length < selected.length) compare(next);
    else if (selected.length === 3)
      E(tr("Select up to three products to compare."));
    else compare([...selected, p]);
  }
  function comparison(p: Product) {
    return <CompareButton p={p} selected={selected} toggle={toggle} />;
  }

  const home = r === "home",
    directory = ["brands", "categories"].includes(r),
    orders = ["orders", "allorders"].includes(r);
  const login = () => {
    sessionStorage.back = location.pathname + location.search;
    location.assign(site("/login/"));
  };
  async function run(fn: () => Promise<void>, secure = false) {
    if (secure && !localStorage.token) return login();
    if (busy) return;
    H(true);
    E("");
    N("");
    try {
      await fn();
    } catch (e) {
      if (!(e instanceof Error)) throw e;
      E(e.message);
    } finally {
      H(false);
    }
  }
  async function getCart() {
    C(await remoteCart());
  }
  async function getWish() {
    W((await api<{ data: Product[] }>("wishlist")).data);
  }
  useEffect(() => {
    const q = new URLSearchParams(location.search),
      id = detailId;
    setPlaced(q.get("placed") || "");
    Q(q.get("q") || "");
    async function init() {
      setSelected(stored<Product>("freshcart.compare"));
      const seen = stored<Product>("freshcart.history");
      setRecent(seen.filter((p) => r !== "product" || p._id !== id));
      const logged = !!localStorage.token;
      if (!logged) C(guestCart());
      if (
        !logged &&
        [
          "wishlist",
          "account",
          "orders",
          "allorders",
          "checkout",
          "change-password",
        ].includes(r)
      )
        return login();
      if (logged) {
        const u = (await api<{ decoded: Customer }>("auth/verifyToken"))
          .decoded;
        U(u);
        if (r === "account")
          api<Order[]>("orders/user/" + u.id)
            .then(loadOrders)
            .catch(() => loadOrders(null));
        if (orders) setHistory(await api<Order[]>("orders/user/" + u.id));
        if (["checkout", "account"].includes(r))
          A((await api<{ data: Address[] }>("addresses")).data);
        await Promise.all([
          signedCart(u.id)
            .then(C)
            .catch((e) => {
              if (localStorage.getItem("freshcart.basket")) {
                setSyncError(true);
                E(e.message);
                return;
              }
              if (["cart", "checkout"].includes(r)) throw e;
            }),
          getWish().catch((e) => {
            if (r === "wishlist") throw e;
          }),
        ]);
      }
      if (directory) setEntries(await list<Entry>(r));
      if (home || r === "products") I(await list<Product>("products"));
      if (["product", "brand", "category"].includes(r)) {
        if (!/^[a-f0-9]{24}$/i.test(id ?? ""))
          throw Error(tr("Invalid item link"));
        const path = r === "category" ? "categories" : r + "s";
        const endpoint = path + "/" + id;
        if (r === "product") {
          const x = (await api<{ data: Product }>(endpoint)).data;
          D(x);
          localStorage.setItem(
            "freshcart.history",
            JSON.stringify(
              [x, ...seen.filter((p) => p._id !== x._id)].slice(0, 8),
            ),
          );
          R((await api<{ data: Review[] }>(endpoint + "/reviews")).data);
          I(
            (await list<Product>("products")).filter(
              (y) => key(y.category) === key(x.category) && key(y) !== id,
            ),
          );
        } else {
          setGroup((await api<{ data: Entry }>(endpoint)).data);
          if (r === "category")
            S((await api<{ data: Entry[] }>(endpoint + "/subcategories")).data);
          I(
            (await list<Product>("products")).filter(
              (y) => key(r === "category" ? y.category : y.brand) === id,
            ),
          );
        }
      }
    }
    init()
      .catch((e) => E(e.message))
      .finally(() => L(true));
  }, [r, detailId]);
  useEffect(() => {
    if (note) {
      const t = setTimeout(() => N(""), 4000);
      return () => clearTimeout(t);
    }
  }, [note]);
  function add(p: Product, qty = 1) {
    run(async () => {
      if (syncError) throw Error(tr("Could not sync cart"));
      if (!localStorage.token) C(editGuest(p._id, qty, p));
      else {
        const old =
          cart?.products.find((l) => l.product._id === p._id)?.count || 0;
        if (old + qty > p.quantity) throw Error(tr("Not enough stock"));
        if (!old) await api("cart", "POST", { productId: p._id });
        if (old || qty > 1)
          await api("cart/" + p._id, "PUT", { count: old + qty });
        await getCart();
      }
      drawer.current?.showModal();
    });
  }
  function heart(x: Product) {
    const id = key(x),
      on = wish.some((y) => key(y) === id);
    return (
      <button
        className="heart"
        aria-pressed={on}
        aria-label={on ? tr("Remove from wishlist") : tr("Save to wishlist")}
        onClick={() =>
          run(async () => {
            await api(
              on ? "wishlist/" + id : "wishlist",
              on ? "DELETE" : "POST",
              on ? undefined : { productId: id },
            );
            await getWish();
          }, true)
        }
      >
        <Heart size={19} fill={on ? "#ef5363" : "none"} />
      </button>
    );
  }
  function grid(data: Product[]) {
    return data.length ? (
      <div className="grid">
        {data.map((x) => (
          <article key={key(x)}>
            <a href={url("product", x)}>
              <div className="photo">
                <img loading="lazy" src={x.imageCover} alt={x.title} />
                {x.priceAfterDiscount != null &&
                  x.priceAfterDiscount > 0 &&
                  price(x) < x.price && (
                    <span className="discount">
                      −{Math.round(100 * (1 - price(x) / x.price))}%
                    </span>
                  )}
              </div>
              <div className="meta">
                <span>{x.brand?.name}</span>
                <span>
                  <Star size={14} fill="#f9ab28" stroke="#f9ab28" />
                  {x.ratingsAverage} <em>({x.ratingsQuantity})</em>
                </span>
              </div>
              <h3>{x.title}</h3>
            </a>
            {heart(x)}
            <Quick p={x} add={add} />
            <div className="row">
              <b>{formatPrice(price(x))}</b>
              {x.priceAfterDiscount && <del>{formatPrice(x.price)}</del>}
              <button
                aria-label={tr("Add to cart")}
                disabled={!x.quantity}
                onClick={() => add(x)}
              >
                <Plus size={19} />
              </button>
            </div>
            {comparison(x)}
          </article>
        ))}
      </div>
    ) : (
      <p>
        {tr("No products here yet.")}{" "}
        <a href={site("/products/")}>{tr("Browse products →")}</a>
      </p>
    );
  }
  const x = detail,
    form = auth[stage],
    lines = cart?.products || [];

  const picks = [
    "6428de2adc1175abc65ca05b",
    "6408de536406cd15828e8f10",
    "6428d132dc1175abc65ca04f",
    "6408e43a6406cd15828e8f22",
    "6428c6a9dc1175abc65ca01f",
    "6428e5e6dc1175abc65ca084",
    "6408e05d6406cd15828e8f16",
    "6428def9dc1175abc65ca061",
  ];
  const featured = picks
    .map((id) => items.find((p) => key(p) === id))
    .filter((p): p is Product => !!p);
  const matches = entries.filter((y) =>
    (y.name + " " + tr(y.name)).toLowerCase().includes(query.toLowerCase()),
  );
  const catalog = r === "products";
  const count = Number(!!brand) + Number(!!limit) + Number(rated);
  const clear = () => {
    setBrand("");
    setLimit("");
    setRated(false);
  };
  const visible = (
    catalog
      ? [...featured, ...items.filter((p) => !featured.includes(p))]
      : items
  ).filter(
    (y) =>
      (!brand || y.brand?.name === brand) &&
      (!limit || price(y) <= Number(limit)) &&
      (!rated || y.ratingsAverage >= 4) &&
      matchesProduct(y, query) &&
      (!filter ||
        y.category?.name === filter ||
        y.subcategory?.some((s) => key(s) === filter)),
  );
  if (sort)
    visible.sort((a, b) =>
      sort === "rating"
        ? b.ratingsAverage - a.ratingsAverage
        : (price(a) - price(b)) * (sort === "low" ? 1 : -1),
    );
  function submit(fn: (d: Record<string, string>) => Promise<void>) {
    return (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.currentTarget));
      run(() => fn(data as Record<string, string>));
    };
  }
  function change(id: string, count: number) {
    run(async () => {
      if (!localStorage.token) {
        C(editGuest(id, count));
        return;
      }
      await api(
        "cart/" + id,
        count ? "PUT" : "DELETE",
        count ? { count } : undefined,
      );
      await getCart();
    });
  }
  return (
    <>
      <div className="notice">
        <Switches />
        {tr("Pay online or on delivery")}{" "}
        <a href={site("/products/")}>
          {tr("Shop now")} <ArrowRight size={14} />
        </a>
      </div>
      <header>
        <div className="wrap row">
          <a className="logo" href={site("/")}>
            <span>
              <ShoppingBag size={22} />
            </span>
            FreshCart
          </a>
          <nav>
            {["home", "products", "categories", "brands"].map((n) => (
              <a
                key={n}
                className={r === n ? "active" : ""}
                href={site(n === "home" ? "/" : "/" + n + "/")}
              >
                {ar ? tr(n[0].toUpperCase() + n.slice(1)) : n}
              </a>
            ))}
            {selected.length > 0 && (
              <a
                className="compareLink"
                href={site("/compare/")}
                aria-label={tr("Compare") + " " + selected.length}
              >
                <Scale size={18} />
                <span>{tr("Compare")}</span>
                {selected.length}
              </a>
            )}
          </nav>
          <SearchBox
            key={query}
            query={query}
            products={home || catalog ? items : []}
            load={() => list<Product>("products")}
          />
          <a href={site("/wishlist/")} aria-label={tr("Wishlist")}>
            <Heart />
            {wish.length > 0 && <sup>{wish.length}</sup>}
          </a>
          <a
            href={site("/cart/")}
            aria-label={tr("Cart")}
            onClick={(e) => {
              if (loaded && !syncError) {
                e.preventDefault();
                drawer.current?.showModal();
              }
            }}
          >
            <ShoppingCart />
            {lines.length > 0 && (
              <sup>{lines.reduce((sum, l) => sum + l.count, 0)}</sup>
            )}
          </a>
          <a
            href={site(user ? "/account/" : "/login/")}
            aria-label={tr("Account")}
          >
            <UserRound />
          </a>
        </div>
      </header>
      <Drawer
        dialog={drawer}
        cart={cart}
        busy={busy}
        change={change}
        error={error}
      />
      <main className="wrap">
        {syncError && (
          <div className="row">
            <p>{tr("Could not sync cart")}</p>
            <button onClick={() => location.reload()}>{tr("Retry")}</button>
            <button
              className="plain"
              onClick={() => {
                if (confirm(tr("Remove pending items?"))) {
                  clearGuest();
                  location.reload();
                }
              }}
            >
              {tr("Remove pending items")}
            </button>
          </div>
        )}
        {r === "compare" && loaded && (
          <Comparison
            items={selected}
            toggle={toggle}
            clear={() => compare([])}
            add={add}
          />
        )}
        {error && (
          <div role="alert">
            {tr(error)} <button onClick={() => E("")}>{tr("Dismiss")}</button>
          </div>
        )}
        {note && (
          <aside onClick={() => N("")}>
            {tr(note)} · <a href={site("/cart/")}>{tr("View cart")}</a> ×
          </aside>
        )}
        {!loaded ? (
          <div aria-label={tr("Loading")} className="skeleton">
            <div />
            {[1, 2, 3, 4].map((n) => (
              <div key={n} />
            ))}
          </div>
        ) : (
          <>
            {home && items.length > 0 && (
              <Front items={items} featured={featured} grid={grid} />
            )}
            {directory && (
              <>
                <h1>{ar ? tr(r === "brands" ? "Brands" : "Categories") : r}</h1>
                <input
                  placeholder={
                    tr("Search") +
                    " " +
                    (ar ? tr(r === "brands" ? "Brands" : "Categories") : r)
                  }
                  value={query}
                  onChange={(e) => Q(e.target.value)}
                />
                <div className="grid">
                  {matches.map((y) => (
                    <a
                      className="tile"
                      href={url(r === "brands" ? "brand" : "category", y)}
                      key={key(y)}
                    >
                      <img src={y.image} alt="" />
                      {tr(y.name)}
                    </a>
                  ))}
                </div>
                {!matches.length && <p>{tr("No matches")}</p>}
              </>
            )}
            {catalog && (
              <>
                <section className="collection">
                  <div>
                    <div className="crumb">
                      <a href={site("/")}>{tr("Home")}</a>
                      <ChevronRight size={14} />
                      {tr("Products")}{" "}
                    </div>
                    <h1>
                      {query
                        ? tr("Results for “") + query + (ar ? "»" : "”")
                        : tr("All products")}
                    </h1>
                    <p aria-live="polite">
                      {visible.length}{" "}
                      {visible.length === 1
                        ? tr("product")
                        : ar
                          ? "منتج"
                          : "products"}
                      {filter
                        ? (ar ? " في " : " in ") + tr(filter)
                        : ar
                          ? " متاح"
                          : " available"}
                    </p>
                  </div>
                  <img alt="" src={site("/bags.svg")} />
                </section>
                <div className="tools">
                  <div className="tabs">
                    {["", ...new Set(items.map((y) => y.category.name))].map(
                      (n) => (
                        <button
                          key={n}
                          aria-pressed={filter === n}
                          onClick={() => F(n)}
                        >
                          {ar ? (
                            tr(n || "All")
                          ) : n.includes(" Fashion") ? (
                            <>
                              {n.split("'")[0]}
                              <span className="longLabel">
                                {n.slice(n.indexOf("'"))}
                              </span>
                            </>
                          ) : (
                            n || tr("All")
                          )}
                        </button>
                      ),
                    )}
                  </div>
                  <button
                    className="toggle"
                    aria-expanded={open}
                    onClick={() => setOpen(!open)}
                  >
                    <SlidersHorizontal size={17} />
                    {tr("Filters")} {count || ""}
                  </button>
                  <div className="sort">
                    <ArrowDownUp size={16} />
                    <select
                      value={sort}
                      aria-label={tr("Sort products")}
                      onChange={(e) => T(e.target.value)}
                    >
                      <option value="">{tr("Featured")}</option>
                      <option value="low">{tr("Price: low to high")}</option>
                      <option value="high">{tr("Price: high to low")}</option>
                      <option value="rating">{tr("Top rated")}</option>
                    </select>
                  </div>
                </div>
                {open && (
                  <section className="filters row">
                    <label>
                      {tr("Brand")}{" "}
                      <select
                        value={brand}
                        onChange={(e) => setBrand(e.target.value)}
                      >
                        <option value="">{tr("All brands")}</option>
                        {[
                          ...new Set(
                            items.map((y) => y.brand?.name).filter(Boolean),
                          ),
                        ]
                          .sort()
                          .map((n) => (
                            <option key={n}>{n}</option>
                          ))}
                      </select>
                    </label>
                    <label>
                      {tr("Max price (EGP)")}{" "}
                      <input
                        placeholder={tr("No limit")}
                        type="number"
                        min="0"
                        value={limit}
                        onChange={(e) => setLimit(e.target.value)}
                      />
                    </label>
                    <label className="rating">
                      <input
                        type="checkbox"
                        checked={rated}
                        onChange={(e) => setRated(e.target.checked)}
                      />
                      {tr("4 stars & up")}{" "}
                    </label>
                    <button className="plain" onClick={clear}>
                      {tr("Reset")}{" "}
                    </button>
                    <button onClick={() => setOpen(false)}>
                      <Check size={16} />
                      {tr("Show")} {visible.length}
                    </button>
                  </section>
                )}
                {!open && count > 0 && (
                  <button className="reset" onClick={clear}>
                    {tr("Clear filters")} <X size={14} />
                  </button>
                )}
                {visible.length ? (
                  grid(visible)
                ) : (
                  <div className="empty">
                    <Search />
                    <h2>{tr("No matching products")}</h2>
                    <a href={site("/products/")}>
                      {tr("Clear search and filters")}
                    </a>
                  </div>
                )}
              </>
            )}
            {["category", "brand"].includes(r) && (
              <>
                {group && (
                  <div className="row">
                    <img className="thumb" src={group.image} alt="" />
                    <h1>{tr(group.name)}</h1>
                  </div>
                )}
                <div className="row title">
                  <h2>{tr("Products")}</h2>
                  {(subs.length > 0 || r === "products") && (
                    <select
                      aria-label={tr("Category")}
                      onChange={(e) => F(e.target.value)}
                    >
                      <option value="">{tr("All categories")}</option>
                      {subs.length
                        ? subs.map((s) => (
                            <option key={key(s)} value={key(s)}>
                              {s.name}
                            </option>
                          ))
                        : [...new Set(items.map((y) => y.category.name))].map(
                            (n) => <option key={n}>{n}</option>,
                          )}
                    </select>
                  )}
                  <select
                    aria-label={tr("Sort")}
                    onChange={(e) => T(e.target.value)}
                  >
                    <option value="">{tr("Sort by")}</option>
                    <option value="low">{tr("Price ↑")}</option>
                    <option value="high">{tr("Price ↓")}</option>
                    <option value="rating">{tr("Top rated")}</option>
                  </select>
                </div>
                {grid(visible)}
              </>
            )}
            {r === "wishlist" && (
              <>
                <h1>{tr("Wishlist")}</h1>
                {grid(wish)}
              </>
            )}

            {r === "product" && x && (
              <>
                <ProductView
                  p={x}
                  add={add}
                  busy={busy}
                  heart={heart(x)}
                  compare={comparison(x)}
                />
                <h2 id="reviews">{tr("Reviews")}</h2>
                {reviews.map((v) => (
                  <p key={key(v)}>
                    {v.user?.name} · ★ {v.rating} — {v.review}{" "}
                    {user && key(v.user) === user.id && (
                      <button
                        onClick={() =>
                          run(async () => {
                            await api("reviews/" + key(v), "DELETE");
                            location.reload();
                          })
                        }
                      >
                        {tr("Delete")}{" "}
                      </button>
                    )}
                  </p>
                ))}
                {user ? (
                  <form
                    className="row"
                    onSubmit={submit(async (d) => {
                      const own = reviews.find((v) => key(v.user) === user.id);
                      await api(
                        own
                          ? "reviews/" + key(own)
                          : "products/" + key(x) + "/reviews",
                        own ? "PUT" : "POST",
                        { ...d, rating: Number(d.rating) },
                      );
                      location.reload();
                    })}
                  >
                    <input
                      required
                      placeholder={tr("Write a review")}
                      name="review"
                    />
                    <select name="rating">
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                    <button>{tr("Save review")}</button>
                  </form>
                ) : (
                  <a href={site("/login/")}>{tr("Sign in to review")}</a>
                )}
                <h2>{tr("Related products")}</h2>
                {grid(items.slice(0, 4))}
              </>
            )}
            {form && (
              <section className="loginArea">
                <div className="loginPhoto" aria-hidden="true"></div>
                <form
                  className="panel"
                  key={stage}
                  onSubmit={submit(async (d) => {
                    if (d.rePassword && d.password !== d.rePassword)
                      throw Error(tr("Passwords do not match"));
                    const result = await api<{ token?: string }>(
                      form[1],
                      ["reset", "change-password"].includes(stage)
                        ? "PUT"
                        : "POST",
                      stage === "reset" ? { ...d, email } : d,
                    );
                    if (stage === "forgot-password") {
                      setEmail(d.email);
                      return step("verify");
                    }
                    if (stage === "verify") return step("reset");
                    if (result.token) localStorage.token = result.token;
                    else localStorage.removeItem("token");
                    const back = sessionStorage.back;
                    sessionStorage.removeItem("back");
                    location.assign(
                      result.token
                        ? back || site("/account/")
                        : site("/login/"),
                    );
                  })}
                >
                  <h2>{tr(stage === "login" ? "Welcome back" : form[0])}</h2>
                  {stage === "verify" && (
                    <p>
                      {tr("Enter the code sent to")} {email}
                    </p>
                  )}
                  <Fields names={form[2]} />
                  <button disabled={busy}>{tr(form[0])}</button>
                  {r === "login" ? (
                    <>
                      <a href={site("/forgot-password/")}>
                        {tr("Forgot password?")}
                      </a>
                      <a href={site("/register/")}>{tr("Create account")}</a>
                    </>
                  ) : (
                    <a href={site("/login/")}>{tr("Back to sign in")}</a>
                  )}
                </form>
              </section>
            )}
            {r === "account" && user && (
              <Account
                user={user}
                addresses={addresses}
                orders={dashboardOrders}
                busy={busy}
                run={run}
                wish={wish.length}
                quantity={lines.reduce((n, l) => n + l.count, 0)}
              />
            )}
            {!syncError && ["cart", "checkout"].includes(r) && (
              <Checkout
                checkout={r === "checkout"}
                cart={cart}
                addresses={addresses}
                busy={busy}
                run={run}
                change={change}
                clear={() => {
                  if (!localStorage.token) clearGuest();
                  C(null);
                }}
              />
            )}
            {orders && (
              <>
                <h1>{tr("My orders")}</h1>
                {history.some(
                  (order) =>
                    order._id === placed && order.paymentMethodType === "cash",
                ) && (
                  <div className="success" role="status">
                    {tr("Order confirmed. Pay on delivery.")}{" "}
                  </div>
                )}
                {!history.length && <p>{tr("No orders yet.")}</p>}
                {history
                  .slice()
                  .reverse()
                  .map((o) => (
                    <section className="order" key={key(o)}>
                      <h3>
                        {tr("Order #")}
                        {o.id} · {formatPrice(o.totalOrderPrice)}
                      </h3>
                      {new Date(o.createdAt).toLocaleDateString(
                        ar ? "ar-EG" : "en-GB",
                      )}{" "}
                      · {tr(o.paymentMethodType)} ·{" "}
                      {o.isPaid ? tr("Paid") : tr("Unpaid")} ·{" "}
                      {o.isDelivered ? tr("Delivered") : tr("Processing")}
                      <p>
                        {o.shippingAddress?.details}, {o.shippingAddress?.city}
                      </p>
                      {o.cartItems.map((i) => (
                        <div className="line" key={i._id}>
                          <img
                            className="thumb"
                            src={i.product?.imageCover}
                            alt=""
                          />
                          {i.product?.title} × {i.count} ·{" "}
                          {formatPrice(i.price * i.count)}
                        </div>
                      ))}
                    </section>
                  ))}
              </>
            )}
          </>
        )}
        {loaded &&
          recent.length > 0 &&
          ["home", "product", "products"].includes(r) && (
            <section>
              <div className="sectionhead">
                <h2>{tr("Recently viewed")}</h2>
                <button className="plain" onClick={() => remember([])}>
                  {tr("Clear all")}
                </button>
              </div>
              {grid(recent)}
            </section>
          )}
      </main>
      <Footer />
    </>
  );
}

import { site } from "./site";
