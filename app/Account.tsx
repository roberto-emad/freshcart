import { useState } from "react";
import {
  UserRound,
  MapPin,
  Package,
  Heart,
  KeyRound,
  LogOut,
  Plus,
  Eye,
  EyeOff,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useLocale } from "./Preferences";
import { api } from "./api";
import { type Order, type Address, type Customer, type Run } from "./models";
const labels: Record<string, string> = {
  name: "Name",
  email: "Email",
  phone: "Phone number",
  password: "Password",
  rePassword: "Confirm password",
  currentPassword: "Current password",
  newPassword: "New password",
  resetCode: "Email verification code",
  city: "City",
  details: "Street and building",
  address: "Address name",
};
export function Fields({
  names,
  values = {},
  address = false,
}: {
  names: string;
  values?: Record<string, string | undefined>;
  address?: boolean;
}) {
  const { tr } = useLocale();
  const [shown, show] = useState<Record<string, boolean>>({});
  return (
    <>
      {names.split(" ").map((n) => {
        const pass = /password/i.test(n);
        return (
          <label key={n}>
            {tr(labels[address && n === "name" ? "address" : n])}
            <span className="inputBox">
              <input
                required
                name={n}
                defaultValue={values[n]}
                dir={
                  pass || ["phone", "email", "resetCode"].includes(n)
                    ? "ltr"
                    : "auto"
                }
                autoComplete={
                  pass
                    ? names === "email password" || n === "currentPassword"
                      ? "current-password"
                      : "new-password"
                    : n === "resetCode"
                      ? "one-time-code"
                      : n === "phone"
                        ? "tel"
                        : n
                }
                type={
                  pass && !shown[n]
                    ? "password"
                    : n === "email"
                      ? "email"
                      : n === "phone"
                        ? "tel"
                        : "text"
                }
              />
              {pass && (
                <button
                  type="button"
                  aria-label={tr(shown[n] ? "Hide password" : "Show password")}
                  onClick={() => show({ ...shown, [n]: !shown[n] })}
                >
                  {shown[n] ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              )}
            </span>
          </label>
        );
      })}
    </>
  );
}
export function Account({
  user,
  addresses,
  orders,
  busy,
  run,
  wish,
  quantity,
}: {
  user: Customer;
  addresses: Address[];
  orders: Order[] | null;
  busy: boolean;
  run: Run;
  wish: number;
  quantity: number;
}) {
  const { tr, ar, formatPrice } = useLocale();
  const [section, open] = useState(() =>
      new URLSearchParams(location.search).get("tab") === "addresses"
        ? "Addresses"
        : "Overview",
    ),
    [adding, add] = useState(false);
  const menus = [
    ["Overview", UserRound],
    ["Edit profile", KeyRound],
    ["Addresses", MapPin],
  ] as const;
  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => {
      if (section === "Addresses") {
        await api("addresses", "POST", d);
        location.assign(site("/account/?tab=addresses"));
      } else {
        await api("users/updateMe", "PUT", d);
        localStorage.removeItem("token");
        location.assign(site("/login/"));
      }
    });
  }
  return (
    <div className="dashboard">
      <div className="accountMenu">
        <div className="avatar">
          {user.name?.slice(0, 1).toUpperCase() || <UserRound />}
        </div>
        <h2>{user.name}</h2>
        <p>{user.email}</p>
        {menus.map(([name, Icon]) => (
          <button
            key={name}
            aria-pressed={section === name}
            onClick={() => open(name)}
          >
            <Icon size={18} />
            {tr(name)}
          </button>
        ))}
        <a href={site("/orders/")}>
          <Package size={18} />
          {tr("My orders")}
        </a>
        <a href={site("/change-password/")}>
          <KeyRound size={18} />
          {tr("Change password")}
        </a>
        <button
          onClick={() => {
            localStorage.removeItem("token");
            location.assign(site("/"));
          }}
        >
          <LogOut size={18} />
          {tr("Sign out")}
        </button>
      </div>
      <div className="accountBody">
        <h1>{tr(section === "Overview" ? "My account" : section)}</h1>
        {section === "Overview" && (
          <>
            <div className="stats">
              {(
                [
                  ["Cart", "/cart/", ShoppingBag, quantity],
                  ["Wishlist", "/wishlist/", Heart, wish],
                  ["Orders", "/orders/", Package, orders?.length ?? "—"],
                ] as const
              ).map(([text, href, Icon, n]) => (
                <a href={site(href)} key={text}>
                  <Icon size={22} />
                  <b>{n}</b>
                  {tr(text)}
                </a>
              ))}
            </div>
            <h2>{tr("Recent orders")}</h2>
            {orders?.length === 0 && <p>{tr("No orders yet.")}</p>}
            {orders
              ?.slice()
              .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
              .slice(0, 3)
              .map((o) => (
                <a className="recent" key={o._id} href={site("/orders/")}>
                  <b>#{o.id}</b>
                  <span>
                    {new Date(o.createdAt).toLocaleDateString(
                      ar ? "ar-EG" : "en-GB",
                    )}
                  </span>
                  <span>{tr(o.isDelivered ? "Delivered" : "Processing")}</span>
                  <b>{formatPrice(o.totalOrderPrice)}</b>
                </a>
              ))}
            <a className="back" href={site("/orders/")}>
              {tr("View all orders")}
            </a>
          </>
        )}
        {section === "Edit profile" && (
          <form className="accountForm" onSubmit={save}>
            <Fields names="name email phone" values={user} />
            <button disabled={busy}>{tr("Update and sign in again")}</button>
          </form>
        )}
        {section === "Addresses" && (
          <>
            {addresses.length === 0 && <p>{tr("No saved addresses yet.")}</p>}
            {addresses.map((a) => (
              <div className="recent" key={a._id}>
                <MapPin />
                <b>{a.name}</b>
                <span>
                  {a.details}, {a.city}
                  <br />
                  {a.phone}
                </span>
                <button
                  disabled={busy}
                  aria-label={tr("Remove")}
                  onClick={() =>
                    confirm(tr("Remove this address?")) &&
                    run(async () => {
                      await api("addresses/" + a._id, "DELETE");
                      location.assign(site("/account/?tab=addresses"));
                    })
                  }
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
            <button className="plain" onClick={() => add(!adding)}>
              <Plus size={17} />
              {tr(adding ? "Cancel" : "Add address")}
            </button>
            {adding && (
              <form className="accountForm" onSubmit={save}>
                <Fields address names="name city details phone" />
                <button disabled={busy}>{tr("Save address")}</button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}

import { site } from "./site";
