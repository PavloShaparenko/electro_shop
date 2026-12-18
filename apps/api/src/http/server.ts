import { createServer } from "node:http";

import { handleRequest } from "./pipeline";

export function createHttpServer() {
    const server = createServer((req, res) => {
        void handleRequest(req, res);
    });

    server.keepAliveTimeout = 5_000;
    server.headersTimeout = 10_000;
    server.requestTimeout = 30_000;

    return server;
}
