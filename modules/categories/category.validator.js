function categoryValidationError(category) {
    if (!category || typeof category !== "object" || Array.isArray(category))
        return "Expected a category object";
    if (typeof category.name !== "string" || !category.name.trim())
        return "name must be a non-empty string";
    if (typeof category.description !== "string")
        return "description must be a string";
    if (typeof category.isActive !== "boolean")
        return "isActive must be a boolean";
    if (!Array.isArray(category.keywords) || !category.keywords.every(k => typeof k === "string"))
        return "keywords must be an array of strings";
    return null;
}

function isValidCategory(category) {
    return categoryValidationError(category) === null;
}

export { isValidCategory, categoryValidationError };