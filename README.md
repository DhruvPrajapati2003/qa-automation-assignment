# QA Automation Assignment – Playwright + TypeScript

UI automation for **[SauceDemo](https://www.saucedemo.com)** and API automation for
**[Restful-Booker](https://restful-booker.herokuapp.com)**, plus fixed legacy tests and exploratory bug reports.

| Task | Where | Result |
|---|---|---|
| 1 – UI automation (POM) | `src/pages`, `src/fixtures`, `tests/ui` | 29 UI tests + 1 auth setup |
| 2 – API automation | `src/api`, `tests/api` | 21 API tests (CRUD, negative, observations) |
| 3 – Unreliable legacy tests | `tests/legacy` | original: 20 failed / 20 passed (false passes) → fixed: **40 / 40 passed** |
| 4 – Exploratory testing | `tests/exploratory`, `docs/BUG_REPORTS.md` | 2 confirmed bugs, automated with `test.fail()` |
| Bonus | `.github/workflows/playwright.yml`, `eslint.config.mjs`, `docs/API_OBSERVATIONS.md` | CI, lint, API observations |

Full run locally: **59 passed** in ~35 s (`npx playwright test`).

---

## 1. Setup

Requirements: **Node.js 18+** (CI uses Node 20) and Git.

```bash
git clone https://github.com/DhruvPrajapati2003/qa-automation-assignment.git
cd qa-automation-assignment
npm ci
npx playwright install chromium
```

No secrets are needed – the demo credentials are defaults in `src/config/env.ts` and can be overridden with
environment variables (`UI_BASE_URL`, `API_BASE_URL`, `SAUCE_PASSWORD`, `BOOKER_USERNAME`, `BOOKER_PASSWORD`).

## 2. Running the tests

| Command | What it runs |
|---|---|
| `npx playwright test` | everything |
| `npm run test:smoke` → `playwright test --grep @smoke` | smoke subset (14 tests) |
| `npm run test:regression` → `--grep @regression` | regression subset |
| `npm run test:ui` / `test:api` / `test:legacy` / `test:exploratory` | one project |
| `npm run test:legacy:repeat` | `npx playwright test tests/legacy --repeat-each=10 --workers=4` |
| `npx playwright test --grep-invert @known-bug` | everything except the known-defect tests |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript checks |
| `npm run report` | open the last HTML report |

Tags used: `@smoke`, `@regression`, `@known-bug` (expected failures for confirmed defects), `@observation` (pinned API behaviour).

## 3. Project structure

```
├── playwright.config.ts        # projects: setup, ui, exploratory, legacy, api
├── src
│   ├── config/env.ts           # URLs + credentials (env-overridable)
│   ├── data/                   # users, products, sort options, checkout data
│   ├── pages/                  # Page Objects (+ components/Header)
│   ├── api/                    # BookingClient, booking factory, response assertions, types
│   ├── fixtures/               # ui.fixtures.ts (page objects, loginAs), api.fixtures.ts (client, token, cleanup)
│   └── utils/money.ts          # price parsing + total/tax calculation in cents
├── tests
│   ├── auth.setup.ts           # logs in once, saves storageState
│   ├── ui/                     # login, sorting, cart, cart-persistence, checkout, checkout-validation
│   ├── api/                    # booking-crud, booking-negative, booking-observations
│   ├── legacy/                 # legacy.spec.ts (fixed) + original/legacy.original.ts (as given)
│   └── exploratory/            # known defects found with problem_user / performance_glitch_user
├── docs
│   ├── BUG_REPORTS.md          # Task 4 bug reports
│   ├── API_OBSERVATIONS.md     # Task 2 bonus
│   └── evidence/               # screenshots + video
└── .github/workflows/playwright.yml
```

## 4. Design decisions

**Framework**
* **Playwright projects** separate concerns: `setup` → `ui` (depends on setup), `api` (no browser), `legacy`, `exploratory`.
  Each has its own `baseURL`, so tests use relative URLs only.
* **Page Object Model** – one class per page plus a shared `Header` component. Page objects expose locators and
  intention-revealing actions (`addToCart`, `sortBy`) and `expectXxx()` helpers that contain *web-first* assertions.
  Tests read like the scenario; selectors live in one place.
* **Fixtures** (`test.extend`) inject page objects and a `loginAs(user)` helper, so tests never `new` page objects
  or repeat login code.
* **Authentication with `storageState`** – `auth.setup.ts` logs in once and saves the session; UI tests start directly
  on `/inventory.html`. Login tests opt out with an empty storageState. Each test still gets a *fresh browser context*
  created from that file, so the cart (kept in `localStorage`) is empty at the start of every test → tests are independent
  and can run in parallel and in any order.

**Locators and assertions**
* Locators use the app's `data-test` attributes (`testIdAttribute: 'data-test'`) and roles
  (`getByRole('button', { name: 'Add to cart' })`). Products are found **by their visible name**, never by position,
  so re-ordering (e.g. sorting) can't make a test click the wrong item.
* Only web-first assertions (`toHaveText`, `toHaveCount`, `toHaveURL`, `toHaveValue`) – they retry until the timeout,
  so there are **no fixed waits** anywhere in the suite. This is why the same tests work for `performance_glitch_user`.
* Array form of `toHaveText([...])` checks every element **in order** → used for sorting and cart contents.

**Test design**
* **Sorting**: the expected order is computed from the prices/names on the page, then compared with what the UI shows.
  A guard first asserts the list is *not already* in the expected order, so the test can't pass by accident.
* **Checkout totals**: item total, tax (8%) and total are calculated independently from product data, in integer cents
  (no floating-point rounding issues), and compared with the UI.
* **Data-driven** tests for invalid logins and checkout validation (one table, one test body).

**API**
* `BookingClient` is a thin layer over Playwright's `APIRequestContext`. It returns the raw `APIResponse`, so the same
  client serves positive and negative tests; tests decide what to assert.
* Supports both auth styles the API offers (token cookie, HTTP Basic) and "no auth" for negative tests.
* **Validation**: status, `content-type`, structure (`expectBookingShape` – field types, date format) and exact field values.
  After PUT/PATCH the booking is read back with GET to prove it was persisted, not just echoed.
* **Isolation & cleanup**: `buildBooking()` creates unique data (`Auto-<uuid>`). Every created booking is registered with
  `trackForCleanup` and deleted in fixture teardown – this runs **even when the test fails**. The auth token is a
  *worker-scoped* fixture (one `/auth` call per worker).
* Unusual behaviour is asserted as it is today and documented in `docs/API_OBSERVATIONS.md`, instead of guessing whether
  it is a bug.

**Quality gates**
* ESLint with `typescript-eslint` + `eslint-plugin-playwright`. Rules turned on specifically to prevent the legacy-test
  problems: `no-floating-promises` + `missing-playwright-await` (missing `await`), `no-wait-for-timeout` (fixed sleeps),
  `prefer-web-first-assertions`, `expect-expect`.
* `tsc --noEmit` with `strict`.
* GitHub Actions: lint + typecheck job, then the test job; HTML report uploaded as an artifact. CI uses 1 retry so a
  network blip on a public demo doesn't fail the build, but the report still shows it as *flaky*.

---

## 5. Task 3 – Debugging the legacy tests

The original tests are kept unchanged in [`tests/legacy/original/legacy.original.ts`](tests/legacy/original/legacy.original.ts)
(not picked up by the runner); the fixed ones are in [`tests/legacy/legacy.spec.ts`](tests/legacy/legacy.spec.ts).
Git history shows the exact diff (commit *"fix(legacy): …"*).

| Test | What was wrong | What I changed |
|---|---|---|
| **login works** | The two `page.fill()` calls were **not awaited**, so the click could happen before the fields were filled; a **fixed 3 s wait** hid this on fast connections, and `isVisible()` is a one-time check that never retries. | Awaited every action, removed `waitForTimeout`, replaced with `await expect(page).toHaveURL(/inventory/)` and `toHaveText('Products')` (auto-retrying). |
| **add item to cart** | Expected value came from the module-level `cartCount`, which another test also changes → result depends on order and on which worker runs what. The positional XPath `div[1]/div[3]/button` is brittle (it no longer matches the DOM at all – each card has only 2 child divs) and `textContent()` reads the badge once without waiting. | Removed shared state (expected value is local: `'1'`), located the product by name and the button by role, used `toHaveText('1')`. |
| **cart has two items** | `toBeGreaterThanOrEqual(0)` **can never fail**, and it counted `.cart_item` on the products page where there are none. | Open the cart and assert `toHaveCount(2)` plus the exact product names; also check the badge. Kept `performance_glitch_user` – web-first assertions handle the delay. |
| **sort by price low to high** | Only checked `prices.length > 0` → passes even if sorting does nothing. | Compute the expected ascending order from the page, assert the default order is different (guard), then assert the exact order after sorting. |

General changes: no shared variables, `baseURL` instead of hard-coded URLs, `data-test`/role locators instead of CSS classes and XPath.

### Results – `npx playwright test tests/legacy --repeat-each=10 --workers=4`

| Version | Passed | Failed | Notes |
|---|---|---|---|
| Original | 20 | 20 | `login works` and `add item to cart` failed **10/10** in my environment (fills raced with the click; XPath matches nothing). `cart has two items` and `sort by price` passed 10/10 – but those are **false passes**. |
| Fixed | **40** | **0** | 0 flaky, ~43 s. |

To prove the fixed tests are no longer "always green", I ran them against broken behaviour: the sort test with
`problem_user` (sorting broken) and the cart test without adding any items. **Both now fail** (`Expected "Price (low to high)", Received "Name (A to Z)"` and
`Expected 2, Received 0`), while the originals would have passed.

### Two practices to avoid these issues in future
1. **Enforce it with tooling, not memory** – lint rules `@typescript-eslint/no-floating-promises`,
   `playwright/missing-playwright-await`, `playwright/no-wait-for-timeout` and `playwright/prefer-web-first-assertions`
   (all enabled in this repo) catch missing `await`, sleeps and non-retrying assertions in code review/CI.
2. **Make every test independent and prove it can fail** – no module-level mutable state (each test gets its own
   context/data via fixtures), and before merging a test, check it fails when the feature is broken (e.g. run it against a
   buggy user or break the assertion) and run new tests with `--repeat-each` and multiple workers to expose order/timing problems.

---

## 6. Task 4 – Exploratory testing (summary)

Full reports with steps, expected/actual, severity and evidence: **[docs/BUG_REPORTS.md](docs/BUG_REPORTS.md)**.

| ID | Finding | Severity | Automated |
|---|---|---|---|
| BUG-01 | `problem_user`: typing in **Last Name** overwrites **First Name**; Last Name stays empty → "Error: Last Name is required" → checkout can never be completed. | Critical | ✅ `test.fail()` |
| BUG-02 | `performance_glitch_user`: login, every sort and "Continue Shopping" freeze the page for **~5 s** (vs ~0.1 s for standard_user); main thread is blocked. | Major | ✅ `test.fail()` with a 2 s budget |

Additional `problem_user` observations (same images for all products, 3 products can't be added to the cart, Remove
doesn't work, sorting doesn't work, wrong product detail page) are listed in the report.

**Why `test.fail()`**: while the bug exists the test is reported as *expected to fail* (suite stays green). When the bug
is fixed the test passes, which Playwright reports as a failure – a reminder to remove `test.fail()` and keep the test
as a normal regression test.

---

## 7. Assumptions

* **Tax rate is 8 %** – not documented on the site; derived from observation ($29.99 → $2.40) and confirmed by the single- and multi-item checkout tests.
* SauceDemo's product catalogue (6 products, names, prices) is stable; it lives in `src/data/products.ts` only.
* `standard_user` behaviour is the "expected" behaviour when judging the other users.
* Restful-Booker is a deliberately imperfect public API without a formal error contract. Where its behaviour is unusual
  (e.g. `201` on delete, `200` on bad credentials, `405` for missing ids) the tests assert the current behaviour and the
  reasoning is in `docs/API_OBSERVATIONS.md`, rather than labelling every odd response a defect.
* Tests run on Chromium only to keep runs fast and light on the public demos.

## 8. Known gaps / what I would add next

* **Single browser** – Firefox/WebKit projects could be added to `playwright.config.ts` in a few lines.
* **No JSON-schema library** – response structure is checked with `expect.objectContaining` + type matchers. With a
  real OpenAPI spec I would use a schema validator (e.g. `ajv`/`zod`).
* **Timing test (BUG-02)** depends on the machine/network; the 2 s budget is far from both normal (~0.1 s) and bad
  (~5 s) values to keep it stable, and it lives in the `exploratory` project, not in `@smoke`.
* **Shared public demos** – Restful-Booker resets periodically and is used by others; a reset during a run could delete
  a booking mid-test. SauceDemo's session cookie expires after 10 minutes; the setup project re-creates it on every run.
* The `problem_user` observations O-3 to O-5 are documented but not automated.
* Accessibility and visual tests are out of scope.

## 9. AI assistance

I used an AI coding assistant (Claude) while working on this assignment – to speed up scaffolding, draft page
objects/tests and documentation, and to run the exploratory scripts that collected timings and screenshots. I reviewed,
ran and adjusted all of the code, and I can explain every design decision above. All results in this README
(test counts, timings, failure messages) come from real runs.
