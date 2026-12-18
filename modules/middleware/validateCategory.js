import { commonRules, validateFields, validationError } from "./validateBody.js";

const rules = {
    ...commonRules,
    description: value => typeof value === "string"
        ? null
        : "Description must be a string"
};

export default function validateCategory(req, res, next) {
    const details = validateFields(req.body, rules, {
        partial: req.method === "PATCH"
    });

    if (details.length) {
        return next(validationError(details));
    }

    next();
}