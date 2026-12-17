import Shop from "../../Shop";
import { notFound } from "next/navigation";
export const metadata = { title: "Category details | FreshCart" };
export default async function CategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();
  return <Shop key={id} route="category" detailId={id} />;
}
