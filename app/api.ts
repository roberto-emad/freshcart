export async function api<T = unknown>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const token = localStorage.token;
  const res = await fetch("https://ecommerce.routemisr.com/api/v1/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { token } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) {
      localStorage.removeItem("token");
      location.replace(site("/login/"));
    }
    throw Error(
      data.errors?.msg || data.message || "Request failed " + res.status,
    );
  }
  return data;
}
type Page<T> = { data: T[]; metadata?: { numberOfPages: number } };
export async function list<T>(path: string) {
  const first = await api<Page<T>>(path + "?limit=50");
  let all = first.data;
  for (let i = 2; i <= (first.metadata?.numberOfPages ?? 1); i++)
    all = all.concat((await api<Page<T>>(path + "?limit=50&page=" + i)).data);
  return all;
}

import { site } from "./site";
