import { createError } from "../utils/http.js";

export function isText(value) {
    return typeof value === "string" && value.trim().length > 0;
}

export const commonRules = {
    name: value => isText(value) ? null : "Name must be a non-empty string",
    isActive: value => typeof value === "boolean" ? null : "isActive must be a boolean",
    keywords: value => Array.isArray(value) && value.every(isText)
        ? null : "Keywords must be an array of non-empty strings"
};

export function validateFields(body, rules, { partial = false, optional = [] } = {}) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return [{ field: "body", message: "Expected a JSON object" }];
    }
    if (partial && Object.keys(body).length === 0) {
        return [{ field: "body", message: "Provide at least one field to update" }];
    }

    const details = [];
    for (const field of Object.keys(body)) {
        if (["id", "createdAt", "lastEditAt"].includes(field)) {
            details.push({ field, message: `${field} is managed by the server` });
        } else if (!Object.hasOwn(rules, field)) {
            details.push({ field, message: "Unknown field" });
        }
    }
    for (const [field, check] of Object.entries(rules)) {
        if (!Object.hasOwn(body, field)) {
            if (!partial && !optional.includes(field)) {
                details.push({ field, message: `${field} is required` });
            }
            continue;
        }
        const message = check(body[field]);
        if (message) details.push({ field, message });
    }
    return details;
}

export function validationError(details) {
    const error = createError("Validation failed", 400);
    error.details = details;
    return error;
}
