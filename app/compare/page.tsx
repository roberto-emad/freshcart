import Shop from "../Shop";
export const metadata = {
  title: "Compare | FreshCart",
  robots: { index: false, follow: false },
};
export default function ComparePage() {
  return <Shop route="compare" />;
}
