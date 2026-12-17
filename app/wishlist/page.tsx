import Shop from "../Shop";
export const metadata = {
  title: "Wishlist | FreshCart",
  robots: { index: false, follow: false },
};
export default function WishlistPage() {
  return <Shop route="wishlist" />;
}
