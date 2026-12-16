# Receipt Lab

**Which evidence lets an agent continue after a paid tool call?**

[Try a missing amount](https://receipt-lab-production.up.railway.app/#case=bound-fallback) · [한국어](README.ko.md) · [Contributing](CONTRIBUTING.md) · [Licensing](NOTICE.txt)

Compare two policies on the same 52 synthetic scenarios. A missing amount is different from a missing receipt. A second record can supply the former when it matches the transaction and currency. A retry should reuse the first result. A new order cannot reuse that payment.

The model recommends a topic to inspect. The policy checks are deterministic. The example has no wallet, charge endpoint, or permission to release funds. Use synthetic questions only.

## Try the rules on your own machine

From this checkout, run `node receipt-lab/server.mjs` with Node.js 22.14 or 24.22 and no deployment environment variables. Open [the loopback site](http://127.0.0.1:41765/). Use English or 한국어, choose any of the 52 public examples and compare every attempt side by side. Try **Retry** and **Reuse** to see why retrieving a result differs from starting another operation.

Without model files the page starts in **Compare rules on this device**. The browser recomputes both policies with the bundled rules. The preview makes no model, MCP or peer requests, and does not enable the live export. Static files still need a local web server. The examples without transaction or currency fields assume the caller has already verified their binding. Only use synthetic examples.

On a model-enabled instance, a failed review or declined peer connection clears prior results and downloads. Retry the selected example on the primary site or explicitly select local comparison. This starts a separate preview. Returning to live mode starts a new primary review. The language button changes presentation without another review.

## Fast local test

Use Node.js 22.14 or 24.22. No npm install, API key, or model weights are needed for the offline checks.

```sh
node check.mjs
```

The checks verify the pinned runtime files, 104 policy results, the public case file format, a separate 22-decision walkthrough, input selection and interruption handling. Protocol tests inject a local inference worker. The live model review and verified download need the real model.

## Check a downloaded case independently

In a separate [Verification Core checkout](https://github.com/minikwave/verification-core/tree/7c84651a01fdfc1cd5c2fbc4ca2958797a3ab1ab), run `node scripts/check-case.mjs /path/to/receipt-case.json`. This recomputes both policies and every attempt. The file contains a synthetic scenario ID, an input digest and deterministic decisions. It excludes the question and model recommendation. It does not prove that anyone paid or ran a particular server.

## Prepare the primary service

From a clean checkout, run `node prepare-deploy.mjs ../receipt-lab-primary`. Choose a new directory outside the checkout under an existing parent. The utility reads only committed primary service blobs, preserving pinned bytes even on Windows. A dirty checkout, non-regular tree entry or existing output stops preparation. Use only a successful output. It contains the primary Dockerfile at the top level and excludes the peer. No upload or deployment occurs.

Run `node check-deploy.mjs` for a local regression check in a temporary clone. Run separately from `node check.mjs` because both tests use ports 41767 and 41768.

## Run the interactive site

Use Python 3.12 or 3.13 in a fresh virtual environment. Run these commands in a POSIX shell with that environment activated. On Windows use `$env:LAB_MODEL_DIR` and `$env:LAB_PYTHON` for the same environment variables.

```sh
cd receipt-lab
python -m pip install -r requirements.txt
python fetch_model.py ../model
python check_model.py
LAB_PYTHON="$(command -v python)" LAB_MODEL_DIR="$(cd ../model && pwd)" node server.mjs
```

Open http://127.0.0.1:41765/ using the numeric address. Port 41766 is the optional network peer. Downloading the pinned model requires internet access and about 139 MB of model files. The model and Python packages are external inputs, separate from the small included classifier.

## Understand the boundary

1. The browser maps an English or Korean question to a public case. The graph issues a read-only tool request. The site uses the case ID and public inputs for inference.
2. Two calls score the same topics in different orders. Unstable or unsupported suggestions do not replace the deterministic checks. Typed follow-up questions are processed in the browser.
3. After a successful comparison the browser can export a case. A denied peer request or failed review clears the previous export.
4. Consent to use the peer applies to one review. The peer provides public JSON. The primary site keeps its own inference and tool permissions. See [deployment details](receipt-lab/README.md).

### Components

| Location | Role |
| --- | --- |
| receipt-lab/site-actions.mjs and decide.mjs | Rule checks and registered action |
| receipt-lab/runtime/ | Pinned upstream engine with its original license |
| receipt-lab/model.mjs and advice.mjs | Case selection and operator follow-up |
| receipt-lab/rank.py and topics.npz | Classifier and model scoring |
| peer/ | Read-only second origin |
| receipt-lab/work.html | Saved synthetic paid-work examples |

The core corpus comes from [Verification Core](https://github.com/minikwave/verification-core). This lab does not certify x402 compatibility, real settlement or external adoption. Original app code is MIT. The upstream engine retains its Apache-2.0 license. See [NOTICE](NOTICE.txt) and [security guidance](SECURITY.md).

## Check all 52 exports with Verification Core

To test the [v0.2.0 release](https://github.com/minikwave/verification-core/releases/tag/v0.2.0) without cloning the verifier, follow its offline installation instructions in a new sibling directory named `core-consumer`. From this checkout run the following command.

```sh
node verify-with-core.mjs --trusted-core ../core-consumer/node_modules/@minikwave/verification-core
```

Both approaches import executable JavaScript. The second approach uses a source checkout. Use only a reviewed local copy. Start in this repository with a sibling checkout of [Verification Core at 321efbe](https://github.com/minikwave/verification-core/tree/321efbe4efc9e1aec346ef8bd6315804514f7ce4). Neither a package install nor a live service is needed.

```sh
node verify-with-core.mjs --trusted-core ../verification-core
```

The checker compares 104 policy results from 52 public cases and changes each of the 150 attempts individually, including retries. All 150 changes must be rejected. Both the installation and source checkout use the released case API. A checkout containing the additional exchange exporter also checks that its output matches byte for byte.

To take the results to [Compare results](https://receipt-lab-production.up.railway.app/compare.html), choose an unused output path. The first command stops if the file already exists. The second tests an installation without the source exporter and checks that an existing file survives a second run.

```sh
node verify-with-core.mjs --trusted-core ../core-consumer/node_modules/@minikwave/verification-core --matrix decisions.json
node check-installed-core.mjs --trusted-core ../core-consumer/node_modules/@minikwave/verification-core
```

Share the summary, package version and lab revision for reproduction. Keep payment records and credentials private. A successful synthetic test does not establish a real integration.

## Practice with controlled inputs

Open [Practice](https://receipt-lab-production.up.railway.app/practice.html) and change the five selectors. The page computes two policies on the device with no model or payment call. Each change resets the ledger. The optional second attempt reuses it. These 144 combinations are exercises, separate from the 52 published cases. Do not put real receipts in this tool.

Run `node check-practice.mjs practice.json` on the original exercise download to reproduce it offline. A match never allows payment. To compare every exercise against a trusted source checkout or installed package, run `node check-practice.mjs --trusted-core ../core-consumer/node_modules/@minikwave/verification-core`. Expect 288 policy evaluations covering 504 attempts.


### Replay a practice file locally

Open `/practice.html`, pin the current example or choose the unmodified JSON downloaded by the exercise. The browser recreates the decisions under both policies and compares every byte before using the settings. Change a field to compare the attempts, reasons and next steps. A changed or unreadable file clears the baseline. Reset clears the comparison. The import is limited to 16 KiB and makes no network requests. Only use the fictional exercise files. A match does not authenticate a sender, authorize execution or establish adoption.

연습 화면에서 기준 조건을 고정하거나 저장한 JSON을 다시 여세요. 영수증 금액과 거래 ID 등을 바꾸면 정책별로 어떤 시도의 판단이 달라졌는지 확인할 수 있습니다. 실제 영수증·개인정보를 넣지 마세요.

### Explore one variable at a time

Open `/practice.html` and expand **What if one field were different?** See both policies under six alternative settings. Each row varies one of the receipt amount, payment record, receipt transaction ID or receipt currency. The operation, clock and attempt order stay fixed. Each exercise gets a fresh ledger. These hypothetical outcomes do not recommend changing real receipts or repeating a payment. They do not add cases to the public score.

Run `node check-practice.mjs --trusted-core /absolute/path/to/verification-core` with your trusted installation to compare all 144 settings and 1,728 single-field policy comparisons offline.

## Inspect an adapter decision matrix

Open [Compare results](https://receipt-lab-production.up.railway.app/compare.html) or use the local server at /compare.html. Follow the [export guide](https://github.com/minikwave/verification-core/blob/main/exchange/ADAPTER.md#open-the-104-decisions-in-receipt-lab). The page checks the full v1 envelope, replays 104 policy outcomes across 150 attempts, and links differences to the original public scenarios. Its file check is local and calls no model. A digest can be recalculated by anyone. Check the original exchange separately for evidence of who ran the tool. Run `node check.mjs` and `node verify-with-core.mjs --trusted-core ../verification-core` for the local and cross-project checks.
