import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const root = process.cwd();
const base = "/freshcart";
const dir = path.join(root, ".pages");
const groups = { products: "product", brands: "brand", categories: "category" };
const ids = process.argv[2]
  ? JSON.parse(fs.readFileSync(process.argv[2], "utf8").replace(/^\uFEFF/, ""))
  : {};
for (const group of Object.keys(groups)) {
  if (!ids[group]) {
    ids[group] = [];
    let page = 1,
      pages = 1;
    do {
      const response = await fetch(
        "https://ecommerce.routemisr.com/api/v1/" +
          group +
          "?limit=50&page=" +
          page,
      );
      if (!response.ok) throw Error("Catalog unavailable: " + group);
      const result = await response.json();
      ids[group].push(...result.data.map((x) => x._id));
      pages = result.metadata?.numberOfPages ?? 1;
    } while (++page <= pages);
  }
  if (
    !ids[group].length ||
    !ids[group].every((id) => /^[a-f0-9]{24}$/i.test(id))
  )
    throw Error("Invalid catalog IDs");
}
fs.mkdirSync(dir, { recursive: true });
for (const name of ["app", "public", "tsconfig.json"])
  fs.cpSync(name, path.join(dir, name), { recursive: true });
const write = (file, data) => fs.writeFileSync(path.join(dir, file), data);
write(
  "next.config.mjs",
  "export default " +
    JSON.stringify({
      basePath: base,
      trailingSlash: true,
      output: "export",
      turbopack: { root },
    }),
);
for (const [group, type] of Object.entries(groups)) {
  const detail = "app/" + group + "/[id]/page.tsx";
  fs.appendFileSync(
    path.join(dir, detail),
    "\nexport function generateStaticParams(){return " +
      JSON.stringify(ids[group]) +
      ".map(id=>({id}))}\n",
  );
  write(
    "app/" + type + "/page.tsx",
    `"use client"
import {useEffect,useState} from "react"
import Shop from "../Shop"
export default function Page(){
const [id,set]=useState("")
useEffect(()=>{const value=new URLSearchParams(location.search).get("id")
if(value&&/^[a-f0-9]{24}$/i.test(value))set(value)
else location.replace("${base}/${group}/")},[])
return id?<Shop route="${type}" detailId={id}/>:null
}`,
  );
}
write(
  "app/preferences.css",
  fs
    .readFileSync("app/preferences.css", "utf8")
    .replace("url(/campaign.webp)", "url(" + base + "/campaign.webp)"),
);
execFileSync(
  process.execPath,
  ["node_modules/next/dist/bin/next", "build", dir],
  { stdio: "inherit", env: { ...process.env, NEXT_PUBLIC_BASE_PATH: base } },
);
write("out/.nojekyll", "");
const fallback = path.join(dir, "out", "404.html");
fs.writeFileSync(
  fallback,
  fs
    .readFileSync(fallback, "utf8")
    .replace(
      "<head>",
      `<head><script>const parts=location.pathname.split('/');const type=({products:'product',brands:'brand',categories:'category'})[parts[2]];if(type&&/^[a-f0-9]{24}$/i.test(parts[3]))location.replace('${base}/'+type+'/?id='+parts[3])</script>`,
    ),
);
