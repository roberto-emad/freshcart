const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const root = "http://127.0.0.1:3000";
const id = "1234567890abcdef12345678";
const brand = { _id: id, name: "Example", image: "/bags.svg" },
  category = { ...brand, name: "Electronics" };
const product = {
  _id: id,
  title: "Headphones",
  price: 100,
  quantity: 3,
  imageCover: "/bags.svg",
  images: [],
  category,
  brand,
  ratingsAverage: 4,
  ratingsQuantity: 1,
};
const groups = { product: "products", brand: "brands", category: "categories" };
const urls = new Set(),
  errors = [];
const routes = {
  "": ".campaign",
  products: "article",
  product: ".productView",
  brands: ".tile",
  brand: "article",
  categories: ".tile",
  category: "article",
  cart: "main .vacant",
  compare: ".sectionhead",
  login: ".loginArea",
  register: "input[name=rePassword]",
  "forgot-password": "input[name=email]",
};
const secure = {
  account: ".dashboard",
  wishlist: "main h1",
  checkout: "main .vacant",
  orders: "main h1",
  allorders: "main h1",
  "change-password": "input[name=currentPassword]",
};
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  try {
    const ctx = await b.newContext();
    await ctx.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.origin === root) return r.continue();
      const k = u.pathname.split("/v1/")[1];
      const fixtures = {
        products: [product],
        brands: [brand],
        categories: [category],
        ["products/" + id]: product,
        ["brands/" + id]: brand,
        ["categories/" + id]: category,
        cart: null,
      };
      return r.fulfill({
        json:
          k === "auth/signin"
            ? { token: "fake" }
            : k === "auth/verifyToken"
              ? { decoded: { id: "test", name: "Test" } }
              : k === "orders/user/test"
                ? []
                : { data: k in fixtures ? fixtures[k] : [] },
      });
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(6000);
    p.on("pageerror", (e) => errors.push(e.message));
    async function check(name, selector) {
      const path = name ? "/" + name + "/" : "/";
      const target = groups[name]
        ? root + "/" + groups[name] + "/" + id + "/"
        : root + path;
      if (groups[name]) {
        for (const legacy of [path, path.slice(0, -1)]) {
          const res = await p.goto(root + legacy + "?id=" + id);
          assert.equal(res.status(), 200);
          assert.equal(p.url(), target);
        }
      }
      for (const reload of [false, true]) {
        const res = reload ? await p.reload() : await p.goto(target);
        assert.equal(res.status(), 200);
        await p.waitForSelector(selector);
        assert.equal(p.url(), target);
        assert.equal(await p.locator("main [role=alert]").count(), 0);
        for (const link of await p
          .locator("a[href]")
          .evaluateAll((a) => a.map((el) => el.href)))
          urls.add(link);
      }
      console.log("PASS", path);
    }
    for (const [name, selector] of Object.entries(routes))
      await check(name, selector);
    for (const name of Object.keys(secure)) {
      await p.goto(root + "/" + name + "/");
      await p.waitForURL(root + "/login/");
      await p.waitForSelector(".loginArea");
      assert.equal(
        await p.evaluate(() => sessionStorage.back),
        "/" + name + "/",
      );
    }
    await p.fill("[name=email]", "test@example.com");
    await p.fill("[name=password]", "test");
    await p.click(".panel>button");
    await p.waitForURL("**/change-password/");
    for (const [name, selector] of Object.entries(secure))
      await check(name, selector);
    for (const link of urls) {
      const u = new URL(link);
      assert.equal(u.origin, root);
      assert.ok(
        u.pathname === "/" ||
          u.pathname.split("/")[1] in { ...routes, ...secure },
        link,
      );
      assert.ok(!u.searchParams.has("id"), link);
      if (u.pathname.split("/")[2]) assert.equal(u.pathname.split("/")[2], id);
    }
    assert.equal((await p.goto(root + "/unknown-route/")).status(), 404);
    for (const group of Object.values(groups)) {
      assert.equal(
        (await p.goto(root + "/" + group + "/invalid/")).status(),
        404,
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS direct + reload, 6 protected redirects, return after login,",
      urls.size,
      "distinct links, 404",
    );
  } finally {
    await b.close();
  }
})();
