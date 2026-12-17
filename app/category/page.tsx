import { permanentRedirect, notFound } from "next/navigation";
export default async function LegacyCategory({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[] }>;
}) {
  const { id } = await searchParams;
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) notFound();
  permanentRedirect("/categories/" + id + "/");
}
