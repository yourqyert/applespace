function createError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function validatePatch(changes, fields) {
    if (!changes || typeof changes !== "object" || Array.isArray(changes) || !Object.keys(changes).length) {
        throw createError("Expected a non-empty object of fields to update", 400);
    }

    for (const key of Object.keys(changes)) {
        if (!fields.includes(key))
            throw createError(`Cannot update field: ${key}`, 400);
    }
}


export { createError, validatePatch };

