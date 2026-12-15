FROM node:22-bookworm-slim
WORKDIR /peer
COPY --chown=node:node *.json peer.mjs ./
USER node
CMD ["node","peer.mjs"]
