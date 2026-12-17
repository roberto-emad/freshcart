import { permanentRedirect, notFound } from "next/navigation";
export default async function LegacyProduct({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[] }>;
}) {
  const { id } = await searchParams;
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) notFound();
  permanentRedirect("/products/" + id + "/");
}
