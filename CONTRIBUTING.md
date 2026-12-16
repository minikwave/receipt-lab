# Contributing

Start with `node check.mjs`. Choose one small change, such as a bilingual follow-up, an unsupported case link or a failure that should clear a result. State what should be observable and what is still unknown. Add one positive and one negative test. Report the Node version, case ID and command.

Please do not include actual receipts, personal details, credentials, private URLs or generated archives. Keep the synthetic decision fixtures aligned with the pinned Verification Core version. Changes to recommendations must leave decisions unchanged. For protocol updates preserve the runtime license, exact file pins and an explanation of the reviewed upstream diff.

## Optional browser regression test

Use a disposable checkout with Node 22.14 or 24.22, a local Chromium installation and Playwright Core. The browser test uses ports 41779–41781 on 127.0.0.1 and a deterministic worker for the model protocol. It does not run live inference. The first command installs the test driver only, so skip it if the driver is already available.

```sh
npm install --prefix . --no-save --no-package-lock --ignore-scripts --no-audit --no-fund playwright-core@1.56.1
CHROME_PATH=/path/to/chromium node browser-check.mjs
```

On Windows, set `$env:CHROME_PATH` to your Chrome executable before running `node browser-check.mjs`. The test checks all local scenarios, both languages, mobile layout, model interruption, stale downloads, consent and recovery. Never replace the production worker with the test worker.

Avoid bundling third-party weights, recorded presentations or external network credentials. The optional peer serves data only. No write tool or payment action belongs in this demo.
