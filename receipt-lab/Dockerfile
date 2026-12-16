FROM node:22-bookworm-slim AS node
FROM python:3.12-slim-bookworm
COPY --from=node /usr/local/bin/node /usr/local/bin/node
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 libstdc++6 && rm -rf /var/lib/apt/lists/*
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 TOKENIZERS_PARALLELISM=false
WORKDIR /app
COPY requirements.txt ./
RUN python -m pip install --disable-pip-version-check --no-cache-dir -r requirements.txt
COPY fetch_model.py ./
RUN python fetch_model.py /opt/model
COPY *.mjs *.json *.css *.html *.py topics.npz LICENSE NOTICE.txt ./
COPY runtime ./runtime
USER 10001
ENV LAB_MODEL_DIR=/opt/model LAB_PYTHON=/usr/local/bin/python
RUN node check-work.mjs && node check-export.mjs && node check-matrix.mjs && node test.mjs && python check_model.py && python -c "from rank import Ranker,public_cases;import json;from pathlib import Path; m=Ranker(Path('/opt/model'),'probe');print('ONNX_BUILD_OK',m.inspect(json.loads(public_cases())[0]['input']))"
CMD ["node","server.mjs"]
