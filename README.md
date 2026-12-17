# FreshCart

Next.js App Router storefront using Route's public API. English interface and EGP prices.

Use Node.js 22 or 24. Run `npm ci` and `npm run dev` and open http://localhost:3000. For production run `npm run build` then `npm start`. Production uses the Next.js Node server for dynamic routes. For GitHub Pages, use npm run build:pages and publish .pages/out (including .nojekyll) to the gh-pages branch. The project base path is /freshcart. Catalog IDs are read at build time and product data is requested live from Route.

The browser connects directly to https://ecommerce.routemisr.com/api/v1. Internet access is required. Detail pages use /products/[id]/, /brands/[id]/ and /categories/[id]/. Old singular URLs with ?id= redirect permanently to the corresponding page. The payment provider returns to /allorders on the current origin. Online payments require the upstream checkout service to accept that origin.

Guests can browse and search. Use a dedicated test account for account actions. Authentication tokens are stored in localStorage. Before production use, move session management to secure HTTP-only cookies with a server backend. Cash checkout submits a real order to the API.

Manual checks
- Register, sign out, sign in, request an email code, reset and change the password.
- Open a category and brand, select a product, check its gallery and reviews.
- Toggle wishlist, add to cart, change quantity, remove an item and clear the cart.
- Save an address in Account. Test cash and online checkout separately with authorized test data. Verify payment status in My orders.

API reference [Route Postman collection](https://documenter.getpostman.com/view/5709532/2s93JqTRWN). Uses v1 cart and checkout. Global user and order directories and v2 coupon operations are excluded.

## TypeScript and checkout tests

Run npm run typecheck to check the typed Next.js components and API models. Run npm run build and npm start, then npm test in a second terminal. The test uses installed Microsoft Edge and a local server at http://127.0.0.1:3000. It intercepts external requests with fixtures and does not submit live orders. The online flow expects an HTTPS checkout.stripe.com session from Route.

Checkout and order summary live in app/Checkout.tsx. Shared data types are in app/models.ts and network requests in app/api.ts.

## Account and preferences

The top bar switches English/Arabic and light/dark mode. Preferences persist in localStorage. The interface uses RTL for Arabic. Route supplies product titles, descriptions, customer reviews and some API errors in their original language. Arabic search keywords are in app/Preferences.tsx. Account and authentication components are in app/Account.tsx. The npm test command includes a second Edge suite covering preferences, a mock login and the account dashboard.

## Guest shopping and comparisons

Guest cart contents, up to three comparison items and the eight most recently viewed products are saved in localStorage on this browser. History and comparison can be cleared from the storefront. These lists are device-specific and can be visible to other users of a shared browser. Prices and stock in saved product snapshots may change. The signed-in cart from Route is authoritative for checkout.

Checkout requires authentication. After sign-in the app merges guest counts with existing quantities, remembers a per-user target for retry, and removes each guest line after verifying the server count. An interrupted sync can be retried. Removing pending items discards local entries and does not roll back server changes.

The shopping test uses mocked requests for guest quantities, comparison, product images, recent views and retry after an interrupted cart update. Run npm test with the production build running on port 3000.
Run npm run test:routing against the local production server for direct navigation, reloads, protected routes, login return and 404 checks using mocked API responses.

