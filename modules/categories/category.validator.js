const categoryFields = [
    "name",
    "description",
    "isActive",
    "keywords"
];

const protectedFields = [
    "id",
    "createdAt",
    "lastEditAt"
];

function validateCategoryFields(category, { partial = false, input = false } = {}) {
    const errors = [];

    if (!category || typeof category !== "object" || Array.isArray(category)) {
        return [{
            field: "body",
            message: "Expected a category object"
        }];
    }

    if (partial && !Object.keys(category).length) {
        return [{
            field: "body",
            message: "Expected a non-empty object"
        }];
    }

    function shouldValidate(field) {
        return !partial || Object.hasOwn(category, field);
    }

    function addError(field, message) {
        errors.push({ field, message });
    }

    if (input) {
        for (const field of Object.keys(category)) {
            if (protectedFields.includes(field)) {
                addError(field, `${field} is a protected field`);
            } else if (!categoryFields.includes(field)) {
                addError(field, `Unknown field: ${field}`);
            }
        }
    }

    if (shouldValidate("name") &&
        (typeof category.name !== "string" || !category.name.trim())) {
        addError("name", "Name must be a non-empty string");
    }

    if (shouldValidate("description") &&
        typeof category.description !== "string") {
        addError("description", "Description must be a string");
    }

    if (shouldValidate("isActive") &&
        typeof category.isActive !== "boolean") {
        addError("isActive", "isActive must be a boolean");
    }

    if (shouldValidate("keywords") &&
        (!Array.isArray(category.keywords) ||
            !category.keywords.every(k =>
                typeof k === "string" && k.trim().length > 0
            ))) {
        addError("keywords", "Keywords must be an array of non-empty strings");
    }

    return errors;
}

function categoryValidationError(category) {
    return validateCategoryFields(category)[0]?.message ?? null;
}

function isValidCategory(category) {
    return validateCategoryFields(category).length === 0;
}

export {
    categoryFields,
    protectedFields,
    validateCategoryFields,
    categoryValidationError,
    isValidCategory
};