const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  try {
    const p = await b.newPage(),
      root = "http://127.0.0.1:3000";
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(5000);
    await p.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.origin === root) return r.continue();
      const path = u.pathname.split("/v1/")[1];
      const mocks = {
        "auth/signin": { token: "demo" },
        "auth/verifyToken": {
          decoded: { id: "test", name: "ندى أحمد", email: "test@example.com" },
        },
        "orders/user/test": [
          {
            id: 104,
            _id: "o",
            createdAt: "2026-11-10",
            totalOrderPrice: 1599,
            cartItems: [],
            paymentMethodType: "cash",
          },
        ],
        addresses: {
          data: [
            {
              name: "المنزل",
              _id: "1",
              city: "القاهرة",
              details: "شارع النيل",
              phone: "01000000000",
            },
          ],
        },
        cart: {
          data: {
            products: [
              {
                product: {
                  title: "Sneakers",
                  imageCover: "/bags.svg",
                  _id: "p",
                },
                count: 2,
                price: 800,
              },
            ],
            totalCartPrice: 1600,
          },
        },
        wishlist: { data: [] },
      };
      return path in mocks ? r.fulfill({ json: mocks[path] }) : r.abort();
    });
    const button = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    async function capture(name) {
      await p.evaluate(() => document.fonts.ready);
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        p.viewportSize().width,
      );
      if (process.env.CAPTURE_DIR)
        await p.screenshot({
          path: process.env.CAPTURE_DIR + "/" + name + ".png",
          fullPage: true,
        });
    }
    await p.goto(root + "/login/");
    await p.waitForSelector(".loginArea");
    await button("العربية");
    await button("الوضع الداكن");
    await p.waitForSelector("html[dir=rtl][data-theme=dark]");
    await capture("login-ar");
    await p.fill("input[name=email]", "test@example.com");
    await p.fill("input[name=password]", "testpass");
    await button("إظهار كلمة المرور");
    assert.equal(await p.getAttribute("[name=password]", "type"), "text");
    await button("تسجيل الدخول");
    await p.waitForSelector(".recent");
    await capture("account-ar");
    await button("العناوين");
    await button("إضافة عنوان");
    await p.waitForSelector("[name=city]");
    await button("تعديل بياناتي");
    await p.waitForSelector("[name=email]");
    await p.setViewportSize({ width: 390, height: 850 });
    await button("نظرة عامة");
    await capture("account-mobile");
    for (const [route, sel] of [
      ["checkout", ".delivery"],
      ["cart", "main .basketItem"],
      ["register", ".loginArea"],
      ["forgot-password", ".loginArea"],
      ["change-password", ".loginArea"],
    ]) {
      await p.goto(root + "/" + route + "/");
      await p.waitForSelector(sel);
      await capture(route + "-ar");
      console.log(route, (await p.innerText("main")).slice(0, 160));
    }
    await button("English");
    await button("Light mode");
    await p.reload();
    await p.waitForSelector("html[lang=en][data-theme=light]");
    assert.deepEqual(errors, []);
    console.log(
      "PASS language, theme, mock login, dashboard, address and profile forms, mobile checkout",
    );
  } finally {
    await b.close();
  }
})();

