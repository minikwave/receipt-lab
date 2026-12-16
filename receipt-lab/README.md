# Receipt Lab deployment

[Project overview, offline checks and licensing](../README.md)

## Run your own instance

From receipt-lab, use a Python 3.12 or 3.13 environment. The public model files occupy about 139 MB. The model files stay outside the source folder. Only public, revision-pinned data files are downloaded.

```sh
python -m pip install -r requirements.txt
python fetch_model.py ../model
```

To check the training and evaluation split or re-fit a separate candidate, run the following from receipt-lab. Pinning a candidate requires a new review of the digest and version header. Numerical results may vary by platform.

```sh
python check_model.py
python train.py ../model ../candidate.npz
python rank.py --model ../model --results ../local-results.json
```

The local evaluation loads the bundled topics.npz (SHA-256 `18463ee77febdd2a1d2110cb905f5e0cea61566308ef4b15d82c38c54d7c7fba`). It does not load the candidate. The observation function compares the supplied fields before inference. A frozen int8 SmolLM2 produces logits from each of two prompts. The ridge classifier uses 2,048 coordinates selected on 48 purpose-built synthetic records in both topic orders. Each run scores all eight topics without the case ID, expected output or a policy verdict as model input. A separate check admits only a stable suggestion supported by at least one policy check. See the root README for the scope of the tests.

Set LAB_PYTHON to the Python executable and LAB_MODEL_DIR to the absolute path of the downloaded model directory. With PORT and LAB_ROLE unset, run `node server.mjs`. Open http://127.0.0.1:41765/. The second loopback origin listens on 41766. Without model files the local site opens a browser-only rule comparison with no inference, reference check, peer request or verified export. A deployed main service still requires the model.

On Railway, deploy receipt-lab/ as the main service and peer/ as a separate public JSON origin. Set LAB_PRIMARY and LAB_PEER on both services to the literal HTTPS origins without trailing slashes. Use LAB_ROLE=main and LAB_ROLE=peer respectively. Use one replica for the main service because the one-review sessions live in memory. Both health checks use /health. No database, provider key or visitor credential is required. Hosting and CPU time count toward Railway usage.

## Contract and boundaries

The [start-of-event specification](https://github.com/cognizant-ai-labs/agentic-web/blob/e4a8727d5c6807233b8976f28494bbdac7bc1c6e/docs/worldwide_agentic_web_mvp_spec.md) permits a default router. Our engine uses a one-review session for the selected synthetic ID. It expires in 65 seconds and accepts only four ordered protocol turns. Two turns run the frozen language model and an eight-topic classifier. The remaining turns finish tool responses. Model inputs contain fixed public evidence and English topic choices. The server never forwards visitor text to a model provider.

The graph and model input are pinned separately. The graph hash is over JSON.stringify of the parsed definition. If the graph changes, review it, update its digest and test both deployments together. The model data digest covers the exact file bytes, so keep LF line endings. This application supports only the named review graph and a single allowlisted peer. It instantiates the peer definition with the caller's action catalog, inference route and limits. It never evaluates third-party code. The secondary site receives only two public GETs after one-time consent. The first site receives the public case ID, tool descriptions and synthetic results. Hosting providers may retain network metadata.

The local worker serializes CPU use. Up to four distinct jobs may be pending. Simultaneous requests for the same case and order can share work in progress. Completed rankings are never cached. A timeout, invalid ranking or missing graph stops the review. The browser uses no external MCP service or payment endpoint. No broad compatibility certification, end-to-end payment assurance or independent adoption is claimed.

See LICENSE, NOTICE.txt, runtime/LICENSE.txt and [the pinned ONNX conversion](https://huggingface.co/onnx-community/SmolLM2-135M-Instruct-ONNX/tree/b8a5c0f183b78c55955a5364f610c36668b5e681). The small classifier is included. The base weights and Python dependencies are separate build inputs.
