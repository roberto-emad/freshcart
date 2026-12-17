const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  try {
    const p = await b.newPage(),
      root = "http://127.0.0.1:3000";
    p.setDefaultTimeout(5000);
    const errors = [],
      orders = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => (localStorage.token = "mock"));
    let lines = [
      {
        _id: "i",
        count: 1,
        price: 2999,
        product: {
          _id: "item",
          title: "Softride Enzo NXT running shoes",
          imageCover: "/bags.svg",
        },
      },
    ];
    await p.route("**/*", async (r) => {
      const req = r.request(),
        u = new URL(req.url()),
        path = u.pathname.split("/v1/")[1],
        m = req.method();
      if (u.origin === root) return r.continue();
      if (u.hostname === "checkout.stripe.com")
        return r.fulfill({ body: "Test checkout" });
      let json = {};
      if (path === "auth/verifyToken")
        json = { decoded: { id: "user", name: "Test" } };
      else if (path === "addresses")
        json = {
          data: [
            {
              _id: "addr",
              name: "Home",
              city: "Cairo",
              phone: "01000000000",
              details: "Test Street",
            },
          ],
        };
      else if (path === "wishlist") json = { data: [] };
      else if (path?.startsWith("cart")) {
        if (m === "PUT") lines[0].count = req.postDataJSON().count;
        if (m === "DELETE") lines = [];
        json = {
          data: {
            _id: "cartid",
            products: lines,
            totalCartPrice: lines.reduce((n, l) => n + l.count * l.price, 0),
          },
        };
      } else if (path === "orders/user/user")
        json = [
          {
            _id: "order",
            id: 1,
            createdAt: new Date(),
            cartItems: lines,
            totalOrderPrice: 5998,
            paymentMethodType: "cash",
          },
        ];
      else if (path?.startsWith("orders/")) {
        orders.push({
          path,
          body: req.postDataJSON(),
          origin: u.searchParams.get("url"),
        });
        json = {
          data: { _id: "order" },
          session: { url: "https://checkout.stripe.com/test" },
        };
      } else return r.abort();
      await r.fulfill({ json });
    });
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await p.goto(root + "/cart/");
    await click("Increase quantity");
    await p.locator("main .basketItem").getByText("EGP 5,998").waitFor();
    await p.locator(".total strong").getByText("EGP 5,998").waitFor();
    assert.equal(await p.locator("header sup").innerText(), "2");
    await p.getByRole("link", { name: "Checkout", exact: true }).click();
    await click("Review order");
    assert.equal(orders.length, 0);
    await p.selectOption(".delivery select", "addr");
    for (const width of [1360, 390]) {
      await p.setViewportSize({ width, height: 890 });
      assert.equal(await p.evaluate(() => document.body.scrollWidth), width);
      if (process.env.CAPTURE_DIR)
        await p.screenshot({
          path: process.env.CAPTURE_DIR + "/payment" + width + ".png",
          fullPage: true,
        });
    }
    await click("Review order");
    await click("Edit delivery or payment");
    await click("Review order");
    await click("Place cash order");
    await p.locator(".success").waitFor();
    assert.equal(orders[0].path, "orders/cartid");
    assert.deepEqual(orders[0].body.shippingAddress, {
      city: "Cairo",
      phone: "01000000000",
      details: "Test Street",
    });
    await p.goto(root + "/checkout/");
    await p.selectOption(".delivery select", "addr");
    await p.locator(".method").last().click();
    await click("Review order");
    await click("Continue to Stripe");
    await p.waitForURL("https://checkout.stripe.com/test");
    assert.equal(orders[1].origin, root);
    assert.equal(orders[1].path, "orders/checkout-session/cartid");
    await p.goto(root + "/cart/");
    await click("Decrease quantity");
    await p.locator("main output").getByText("1").waitFor();
    await click("Remove item");
    await p.locator("main .vacant").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS totals, addresses, review, cash, online, removal, mobile and desktop",
    );
  } finally {
    await b.close();
  }
})();

