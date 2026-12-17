import Shop from "../Shop";
export const metadata = {
  title: "Orders | FreshCart",
  robots: { index: false, follow: false },
};
export default function OrdersPage() {
  return <Shop route="allorders" />;
}
