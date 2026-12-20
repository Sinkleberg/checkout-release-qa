# Checkout release QA

![Fictional checkout audit showing 32 passing release checks and an invalid email field receiving keyboard focus.](evidence/cover.png)

[Open the offline release matrix](matrix.html) · [View the 2880×1800 screenshot](evidence/release-matrix.png) · [Inspect the measured test results](evidence/result.json)

This Playwright demo tests a fictional wholesale checkout and dispatch queue. The same checks ran on the seeded baseline and fixed candidate at desktop 1440×900 and mobile-emulated 390×844, in light and dark. Chromium reproduced **14 of 32 baseline check failures**. The fixed candidate passed **32 of 32 checks** across the four setups.

## Observed changes

| Check | Seeded baseline | Fixed candidate |
| --- | --- | --- |
| First invalid field | Submit button retained focus. | Focus moved to Sample email, then the keyboard continued to the corrected submission. |
| Programmatic error guidance | Error was visible. The input had no invalid state or reference to the message. | The input had `aria-invalid` and an associated description. Both cleared after correction. |
| Delivery total | The fee changed but the displayed total stayed $61.00. | The displayed total updated to $68.50, matching the recorded order. |
| Mobile layout | Document width expanded to 745 px on the 390 px test profile. | The document and purchase action fit the 390 px viewport. |

Other controls also passed on the baseline. The independently inspected fixture store verified no reservation on invalid submit, one order and three units reserved on valid submit, no additional writes on replay or role denials, and one permitted dispatch transition. Shopper ownership, staff queue access, and staff checkout rejection use the same server-side guards in both versions.

## Five-minute review

1. Open the matrix to compare the baseline and candidate cells. Find the delivery, keyboard and mobile changes in **What changed**.
2. To inspect the checkout firsthand, run `node server.cjs fixed` and open the printed loopback address. Choose **Local delivery** and verify the total becomes **$68.50**.
3. Enter a fictional recipient and depot. Leave **Sample email** empty. Press Tab to reach **Place sample order** and press Enter. Verify focus returns to the email input. Enter an `example.test` address, Tab back to the button, and press Enter to place the fictional order.
4. Switch to **Dispatch staff** to see the order and mark it ready. Stop the temporary server with Ctrl+C. The test receipt records the independent order, inventory and event checks.

## Reproduce

Use Node.js 24 and an existing local Playwright installation with Chromium. From the project folder:

```text
node --test test-checkout.cjs
node qa-run.cjs
node matrix-smoke.cjs
```

The test runner starts a new loopback-only site and fresh data store for each journey, checks the exact expected baseline failures, and closes each site before moving on. It aborts browser requests outside the current fixture origin. The screenshot runner uses only local files. Both launch Chromium headless with GPU acceleration disabled. The installed Codex runtime is the default on Windows. Set `CHECKOUT_NODE_MODULES` and `CHECKOUT_CHROMIUM` to the corresponding existing local paths when needed.

Add `--trace-dir` with a private writable directory to collect replayable Playwright traces for the eight journeys. Use `--output` with a scratch directory to save refreshed evidence away from these packaged files. To reproduce defects manually, run `node server.cjs before`. The optional interactive server only listens on loopback and keeps all orders in memory.

## Scope

The store, role picker and sessions are local test fixtures. The review covers the scripted checkout and dispatch path, DOM semantics, keyboard focus and recovery, and two contrast samples per setup. Physical devices, screen readers, other browser engines, WCAG conformance, production authorization, payment integration, and real transactions remain outside the demo.

## Three buyer-ready sentences

- I can build a Playwright release gate that checks checkout behavior on desktop and mobile in light and dark themes.
- In a fictional checkout, I reproduced stale totals, mobile overflow, and keyboard error-recovery failures, then verified 32 passing candidate checks.
- For a staging pilot, I can verify the visible customer flow and independently reconcile order, stock, and dispatch effects.
