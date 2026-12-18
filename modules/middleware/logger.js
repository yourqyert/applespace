import { randomUUID } from "node:crypto";
import logRequest from "../logger.js";

export function ensureRequestId(req, res) {
    req.requestId ??= randomUUID();
    res.setHeader("X-Request-Id", req.requestId);
    return req.requestId;
}

export default function logger(req, res, next) {
    ensureRequestId(req, res);
    logRequest(req, res);
    next();
}
