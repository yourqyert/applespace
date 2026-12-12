function productValidationError(product) {
    if (!product || typeof product !== "object" || Array.isArray(product))
        return "Expected a product object";
    if (typeof product.name !== "string" || !product.name.trim())
        return "name must be a non-empty string";
    if (typeof product.brand !== "string" || !product.brand.trim())
        return "brand must be a non-empty string";
    if (!Number.isFinite(product.price) || product.price < 0)
        return "price must be a non-negative number";
    if (!Number.isSafeInteger(product.stock) || product.stock < 0)
        return "stock must be a non-negative integer";
    if (!Number.isSafeInteger(product.category) || product.category < 0)
        return "category must be a non-negative integer ID";
    if (typeof product.isActive !== "boolean")
        return "isActive must be a boolean";
    if (!Array.isArray(product.keywords) || !product.keywords.every(k => typeof k === "string"))
        return "keywords must be an array of strings";
    return null;
}

function isValidProduct(product) {
    return productValidationError(product) === null;
}

export { isValidProduct, productValidationError };
