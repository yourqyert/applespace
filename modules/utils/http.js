function createError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function sendJson(res, statusCode, data) {
    res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(data));
}

function sendNoContent(res) {
    res.statusCode = 204;
    res.end();
}

function validatePatch(changes, fields) {
    if (!changes || typeof changes !== "object" || Array.isArray(changes) || !Object.keys(changes).length) {
        throw createError("Expected a non-empty object of fields to update", 400);
    }
    for (const key of Object.keys(changes)) {
        if (!fields.includes(key)) throw createError(`Cannot update field: ${key}`, 400);
    }
}

async function readBody(req) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
        size += chunk.length;
        if (size > 1024 * 1024) {
            chunks.length = 0;
        } else {
            chunks.push(chunk);
        }
    }
    if (size > 1024 * 1024) throw createError("Request body too large", 413);
    try {
        return JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
        throw createError("Invalid JSON", 400);
    }
}

function notFound(res) {
    return sendJson(res, 404, { error: "Route not found" });
}

function methodNotAllowed(res, allowedMethods) {
    res.setHeader("Allow", allowedMethods);
    return sendJson(res, 405, { error: "Method not allowed" });
}

export { createError, sendJson, sendNoContent, readBody, notFound, methodNotAllowed, validatePatch };
