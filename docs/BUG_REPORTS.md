# Exploratory testing – bug reports

**Application:** https://www.saucedemo.com
**Explored with:** `problem_user`, `performance_glitch_user` (compared against `standard_user` as the baseline)
**Environment:** Windows 11, Chromium (Playwright 1.60), desktop viewport, explored on 2026-12-05
**Method:** manual exploration driven by small Playwright scripts so every step and timing could be repeated.

Both findings were reproduced on every attempt (3+ runs each).

---

## BUG-01 – problem_user: typing in "Last Name" overwrites "First Name", so checkout cannot be completed

| | |
|---|---|
| **User** | `problem_user` |
| **Page** | Checkout: Your Information (`/checkout-step-one.html`) |
| **Severity** | **Critical** |
| **Reproducible** | Always |
| **Automated** | `tests/exploratory/problem-user.spec.ts` → `BUG-01 …` (marked `test.fail()`) |

### Steps to reproduce
1. Log in as `problem_user` / `secret_sauce`.
2. Add any product (e.g. *Sauce Labs Backpack*) to the cart.
3. Open the cart and click **Checkout**.
4. Type `John` in **First Name**.
5. Type `Doe` in **Last Name**.
6. Type `12345` in **Zip/Postal Code** and click **Continue**.

### Expected
* First Name = `John`, Last Name = `Doe`.
* Clicking Continue opens *Checkout: Overview*.

### Actual
* While typing into Last Name, the text goes into **First Name** (First Name becomes `Doe`) and **Last Name stays empty**.
  When typing key by key (`S`,`m`,`i`,`t`,`h`), First Name ends up as just `h` – every keystroke replaces First Name with that single character.
* Continue shows **"Error: Last Name is required"** and the user stays on step one.
* There is no workaround in the UI, so the purchase can never be completed.

### Severity justification
**Critical**: it completely blocks the main business flow (placing an order) for this user, with no workaround, and it
also silently corrupts data that the user already entered (First Name).

### Evidence
| After typing First Name | After typing Last Name | After clicking Continue |
|---|---|---|
| ![](evidence/F1-1-first-name-typed.png) | ![](evidence/F1-2-last-name-typed.png) | ![](evidence/F1-3-error-after-continue.png) |

Script output:
```
after typing last name -> first: Doe last: ""
error: Error: Last Name is required url: https://www.saucedemo.com/checkout-step-one.html
keyboard typing into last name -> first: h last: ""
```

---

## BUG-02 – performance_glitch_user: page freezes for ~5 seconds on login, every sort and when returning to the product list

| | |
|---|---|
| **User** | `performance_glitch_user` |
| **Pages** | Login → Products, Products sort dropdown, Cart → *Continue Shopping* |
| **Severity** | **Major** (High) |
| **Reproducible** | Always |
| **Automated** | `tests/exploratory/performance-glitch-user.spec.ts` → `BUG-02 …` (marked `test.fail()`, 2s budget) |

### Steps to reproduce
1. Log in as `performance_glitch_user` / `secret_sauce` and click **Login**.
2. On *Products*, change the sort dropdown to **Price (low to high)**.
3. Add an item, open the cart, click **Continue Shopping**.
4. Repeat with `standard_user` for comparison.

### Expected
Each action responds in well under a second, like it does for `standard_user` (~0.1 s).

### Actual
Each of these actions takes **~5 seconds**, consistently. During that time the page is not just "loading" – it is
**frozen**: right after clicking Login, even a trivial script on the page (`page.evaluate(() => 1)`) took **5030 ms** to
run, which means the browser's main thread is blocked and the user cannot scroll, click or see progress.
The final result is still correct (sorting order, cart contents and totals are right).

Measured timings (ms, 3 runs each, same machine and network):

| User | Run | Login → inventory | Sort low→high | Cart → Continue shopping |
|---|---|---|---|---|
| standard_user | 1 | 93 | 21 | 99 |
| standard_user | 2 | 99 | 21 | 98 |
| standard_user | 3 | 97 | 17 | 96 |
| performance_glitch_user | 1 | 5097 | 5020 | 5148 |
| performance_glitch_user | 2 | 5097 | 5021 | 5144 |
| performance_glitch_user | 3 | 5095 | 5019 | 5152 |

The delay is almost exactly 5 s every time, which points to an artificial/sync delay in the front-end code rather than
network or server load. Adding to cart, opening the cart and checkout steps were *not* slow.

### Severity justification
**Major, not Critical**: the user *can* still finish every flow and the data is correct, so it is not a functional
blocker. But a 5-second frozen page on login and on every sort is a serious usability problem – real users would
think the site has hung, click again or leave – so it would harm conversion and should be fixed before release.

### Evidence
* Video: [`evidence/F2-performance-glitch-user.webm`](evidence/F2-performance-glitch-user.webm) – login click followed by the frozen page, then a sort.
* Timing table above, and the `timing` annotation of the automated test in the HTML report (e.g. `login 5284 ms, sort 5048 ms`).

---

## Other observations (problem_user) – not submitted as the two main findings

These were also reproducible. They are recorded so they are not lost, but BUG-01 was chosen as the most important
problem_user issue because it blocks checkout completely.

| # | Observation | Notes |
|---|---|---|
| O-1 | All 6 product images show the same placeholder image (`sl-404…jpg`). | ![](evidence/O-problem-user-inventory-images.png) |
| O-2 | "Add to cart" does nothing for *Bolt T-Shirt*, *Fleece Jacket* and *T-Shirt (Red)*. | Automated as a second `test.fail()` test. |
| O-3 | "Remove" on the products page does not work: after adding the 3 products that *can* be added and clicking each "Remove", the badge still showed 3. | Seen while adding/removing all items. |
| O-4 | Sorting has no effect – the list stays in the default order for every option. | Same input in `sorting.spec.ts` would fail for this user. |
| O-5 | Clicking *Sauce Labs Backpack* (id 4) opens the details page of a different product (`?id=5`). | Wrong product details. |

`locked_out_user` is covered by the login tests (correct error message is shown), so it is expected behaviour, not a defect.
