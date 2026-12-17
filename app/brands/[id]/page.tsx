import Shop from "../../Shop";
import { notFound } from "next/navigation";
export const metadata = { title: "Brand details | FreshCart" };
export default async function BrandPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();
  return <Shop key={id} route="brand" detailId={id} />;
}
