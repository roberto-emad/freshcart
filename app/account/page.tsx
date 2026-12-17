import Shop from "../Shop";
export const metadata = {
  title: "Account | FreshCart",
  robots: { index: false, follow: false },
};
export default function AccountPage() {
  return <Shop route="account" />;
}
