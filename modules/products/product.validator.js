const productFields = [
    "name",
    "brand",
    "price",
    "stock",
    "category",
    "isActive",
    "keywords"
];

const protectedFields = [
    "id",
    "createdAt",
    "lastEditAt"
];

function validateProductFields(product, { partial = false, input = false } = {}) {
    const errors = [];

    if (!product || typeof product !== "object" || Array.isArray(product)) {
        return [{
            field: "body",
            message: "Expected a product object"
        }];
    }

    if (partial && !Object.keys(product).length) {
        return [{
            field: "body",
            message: "Expected a non-empty object"
        }];
    }

    function shouldValidate(field) {
        return !partial || Object.hasOwn(product, field);
    }

    function addError(field, message) {
        errors.push({ field, message });
    }

    if (input) {
        for (const field of Object.keys(product)) {
            if (protectedFields.includes(field)) {
                addError(field, `${field} is a protected field`);
            } else if (!productFields.includes(field)) {
                addError(field, `Unknown field: ${field}`);
            }
        }
    }

    if (shouldValidate("name") &&
        (typeof product.name !== "string" || !product.name.trim())) {
        addError("name", "Name must be a non-empty string");
    }

    if (shouldValidate("brand") &&
        (typeof product.brand !== "string" || !product.brand.trim())) {
        addError("brand", "Brand must be a non-empty string");
    }

    if (shouldValidate("price") &&
        (!Number.isFinite(product.price) || product.price < 0)) {
        addError("price", "Price must be a non-negative number");
    }

    if (shouldValidate("stock") &&
        (!Number.isSafeInteger(product.stock) || product.stock < 0)) {
        addError("stock", "Stock must be a non-negative integer");
    }

    if (shouldValidate("category")) {
        const validId =
            Number.isSafeInteger(product.category) &&
            product.category >= 0;

        const validName =
            input &&
            typeof product.category === "string" &&
            product.category.trim().length > 0;

        if (!validId && !validName) {
            addError("category", input
                ? "Category must be a valid ID or name"
                : "Category must be a non-negative integer ID"
            );
        }
    }

    if (shouldValidate("isActive") &&
        !(input && product.isActive === undefined) &&
        typeof product.isActive !== "boolean") {
        addError("isActive", "isActive must be a boolean");
    }

    if (shouldValidate("keywords") &&
        !(input && product.keywords === undefined) &&
        (!Array.isArray(product.keywords) ||
            !product.keywords.every(k =>
                typeof k === "string" && k.trim().length > 0
            ))) {
        addError("keywords", "Keywords must be an array of non-empty strings");
    }

    return errors;
}

function productValidationError(product) {
    return validateProductFields(product)[0]?.message ?? null;
}

function isValidProduct(product) {
    return validateProductFields(product).length === 0;
}

export {
    productFields,
    protectedFields,
    validateProductFields,
    productValidationError,
    isValidProduct
};