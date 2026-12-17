import Shop from "../Shop";
export const metadata = {
  title: "Cart | FreshCart",
  robots: { index: false, follow: false },
};
export default function CartPage() {
  return <Shop route="cart" />;
}
