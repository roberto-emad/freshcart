import { api } from "./api";
import { price, type Cart, type Line, type Product } from "./models";

const guestKey = "freshcart.basket";
type LocalLine = Line & {
  stock: number;
  target?: { user: string; count: number };
};
export function stored<T>(key: string): T[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}
function save(lines: LocalLine[]): Cart | null {
  if (!lines.length) {
    localStorage.removeItem(guestKey);
    return null;
  }
  localStorage.setItem(guestKey, JSON.stringify(lines));
  return {
    _id: "guest",
    products: lines,
    totalCartPrice: lines.reduce((total, l) => total + l.count * l.price, 0),
  };
}
export function guestCart() {
  return save(stored<LocalLine>(guestKey));
}
export function editGuest(id: string, count: number, product?: Product) {
  const lines = stored<LocalLine>(guestKey);
  let line = lines.find((l) => l.product._id === id);
  if (product && !line) {
    line = {
      _id: id,
      product: {
        _id: id,
        title: product.title,
        imageCover: product.imageCover,
      },
      price: price(product),
      count: 0,
      stock: product.quantity,
    };
    lines.push(line);
  }
  if (!line) return save(lines);
  const next = product ? line.count + count : count;
  if (next > line.stock) throw Error("Not enough stock");
  line.count = next;
  delete line.target;
  return save(lines.filter((l) => l.count > 0));
}
export function clearGuest() {
  save([]);
}
export async function remoteCart() {
  try {
    return (await api<{ data: Cart }>("cart")).data;
  } catch (e) {
    if (
      e instanceof Error &&
      /no cart|not found|does not exist/i.test(e.message)
    )
      return null;
    throw e;
  }
}
async function merge(user: string) {
  const lines = stored<LocalLine>(guestKey);
  let cart = await remoteCart();
  while (lines.length) {
    const line = lines[0],
      id = line.product._id;
    const current =
      cart?.products.find((l) => l.product._id === id)?.count ?? 0;
    // Keep an absolute target so retries after a lost response do not add units twice.
    if (line.target?.user !== user) {
      line.target = { user, count: current + line.count };
      save(lines);
    }
    const target = line.target.count;
    if (!current) await api("cart", "POST", { productId: id });
    if ((current || 1) < target)
      await api("cart/" + id, "PUT", { count: target });
    cart = await remoteCart();
    if ((cart?.products.find((l) => l.product._id === id)?.count ?? 0) < target)
      throw Error("Could not sync cart");
    lines.shift();
    save(lines);
  }
  return cart;
}
export async function signedCart(user: string): Promise<Cart | null> {
  if (!localStorage.getItem(guestKey)) return remoteCart();
  return navigator.locks
    ? await navigator.locks.request("freshcart.merge", () => merge(user))
    : merge(user);
}
