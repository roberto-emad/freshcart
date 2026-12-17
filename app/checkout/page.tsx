import Shop from "../Shop";
export const metadata = {
  title: "Checkout | FreshCart",
  robots: { index: false, follow: false },
};
export default function CheckoutPage() {
  return <Shop route="checkout" />;
}
