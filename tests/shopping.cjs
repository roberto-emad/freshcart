const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 850 } }),
      root = "http://127.0.0.1:3000";
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const products = [1, 2, 3, 4].map((i) => ({
      _id: String(i).repeat(24),
      title: "Test product " + i,
      brand: { name: "Example" },
      category: { name: "Electronics" },
      quantity: 20,
      price: 100 * i,
      imageCover: "/bags.svg",
      images: ["/campaign.webp"],
      description: "Test",
      ratingsAverage: 4,
      ratingsQuantity: 20,
    }));
    let count = 2,
      updates = 0;
    await p.route("**/*", (r) => {
      const req = r.request(),
        u = new URL(req.url()),
        path = u.pathname.split("/v1/")[1];
      if (u.origin === root) return r.continue();
      let json = { data: [] };
      if (path === "products") json = { data: products };
      else if (path?.startsWith("products/") && !path.endsWith("/reviews"))
        json = { data: products.find((x) => path.endsWith(x._id)) };
      else if (path === "auth/signin") json = { token: "demo" };
      else if (path === "auth/verifyToken") json = { decoded: { id: "demo" } };
      else if (path === "cart" && req.method() === "GET")
        json = {
          data: {
            _id: "cart",
            products: [{ product: products[0], count, price: 100 }],
            totalCartPrice: 100 * count,
          },
        };
      else if (path?.startsWith("cart/") && req.method() === "PUT") {
        count = req.postDataJSON().count;
        updates++;
        if (updates === 1) return r.abort();
      } else if (path === "cart")
        throw Error("Unexpected POST for existing cart item");
      return r.fulfill({ json });
    });
    await p.goto(root + "/products/");
    await p.locator("article .row button").first().click();
    await p.locator(".drawer[open] .quantity button").last().click();
    assert.equal(await p.locator(".drawer output").innerText(), "2");
    await p.keyboard.press("Escape");
    await p.reload();
    await p.waitForSelector("article");
    assert.equal(await p.locator("header sup").innerText(), "2");
    for (let i = 0; i < 3; i++)
      await p.locator("article .compareToggle").nth(i).click();
    await p.locator(".compareLink").click();
    await p.waitForSelector(".comparison");
    assert.equal(await p.locator(".comparison thead a").count(), 3);
    await p.locator(".comparison thead a").first().click();
    await p.click(".openPic");
    await p.click(".lightbox .nextPic");
    await p.keyboard.press("Escape");
    await p.click(".buy .quantity button:last-child");
    await p.click(".buy >button:nth-child(2)");
    assert.equal(await p.locator(".drawer[open] output").innerText(), "4");
    await p.goto(root + "/products/");
    await p.getByText("Recently viewed", { exact: true }).waitFor();
    await p.click('header a[href="/cart/"]');
    await p.click('.drawer[open] a[href="/checkout/"]');
    await p.waitForSelector(".loginArea");
    await p.fill("[name=email]", "demo@example.com");
    await p.fill("[name=password]", "demo");
    await p.click(".panel>button");
    await p.getByText("Retry", { exact: true }).click();
    await p.waitForSelector(".delivery");
    assert.equal(count, 6);
    assert.equal(updates, 1);
    assert.equal(
      await p.evaluate(() => localStorage.getItem("freshcart.basket")),
      null,
    );
    await p.reload();
    await p.waitForSelector(".delivery");
    assert.equal(await p.locator("header sup").innerText(), "6");
    assert.deepEqual(errors, []);
    console.log(
      "PASS guest cart, compare, zoom, history, login, interrupted merge and reload",
    );
  } finally {
    await b.close();
  }
})();
