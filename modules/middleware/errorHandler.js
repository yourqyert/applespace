import { STATUS_CODES } from "node:http";
import { ensureRequestId } from "./logger.js";

export default function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);

    const requestId = ensureRequestId(req, res);
    const status = err.statusCode ?? err.status;
    const clientError = Number.isInteger(status) && status >= 400 && status < 500;

    if (!clientError) {
        console.error(`[${requestId}]`, err);
        return res.status(500).json({
            error: "Internal Server Error",
            message: "An unexpected error occurred",
            requestId
        });
    }

    const message = err.type === "entity.parse.failed" ? "Invalid JSON" : err.message;
    const response = {
        error: STATUS_CODES[status] ?? "Request Error",
        message,
        requestId
    };
    if (err.details) {
        response.error = "Validation failed";
        response.details = err.details;
    }
    return res.status(status).json(response);
}
