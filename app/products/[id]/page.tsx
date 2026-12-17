import Shop from "../../Shop";
import { notFound } from "next/navigation";
export const metadata = { title: "Product details | FreshCart" };
export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();
  return <Shop key={id} route="product" detailId={id} />;
}
