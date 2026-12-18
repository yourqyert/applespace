import { getAllCategories } from "../categories/category.service.js";
import { commonRules, isText, validateFields, validationError } from "./validateBody.js";

const rules = {
    ...commonRules,

    brand: value => isText(value)
        ? null : "Brand must be a non-empty string",

    price: value => Number.isFinite(value) && value >= 0
        ? null : "Price must be a non-negative number",

    stock: value => Number.isSafeInteger(value) && value >= 0
        ? null : "Stock must be a non-negative integer",

    category: value => (Number.isSafeInteger(value) && value >= 0) || isText(value)
        ? null : "Category must be a non-negative ID or a non-empty name"
};

function matchesCategory(value, categories) {
    if (typeof value === "number") {
        return categories.some(category => category.id === value);
    }

    const name = value.trim().toLowerCase();

    return categories.filter(category =>
        category.name.toLowerCase() === name
    ).length === 1;
}

async function checkProducts(products, { partial = false, bulk = false } = {}) {
    const details = [];
    const fieldPath = (index, field) => bulk ? `[${index}].${field}` : field;

    for (const [index, product] of products.entries()) {
        const errors = validateFields(product, rules, {
            partial,
            optional: ["isActive", "keywords"]
        });

        for (const { field, message } of errors) {
            details.push({
                field: fieldPath(index, field),
                message
            });
        }
    }

    if (details.length || !products.some(product => Object.hasOwn(product, "category"))) {
        return details;
    }

    const categories = await getAllCategories();

    for (const [index, product] of products.entries()) {
        if (!Object.hasOwn(product, "category")) continue;

        if (!matchesCategory(product.category, categories)) {
            details.push({
                field: fieldPath(index, "category"),
                message: "Use an existing category ID or a unique category name"
            });
        }
    }

    return details;
}

export default async function validateProduct(req, res, next) {
    const details = await checkProducts([req.body], {
        partial: req.method === "PATCH"
    });

    if (details.length) {
        return next(validationError(details));
    }

    next();
}

export async function validateBulkProducts(req, res, next) {
    if (!Array.isArray(req.body) || req.body.length === 0) {
        return next(validationError([{
            field: "body",
            message: "Expected a non-empty array of products"
        }]));
    }

    const details = await checkProducts(req.body, {
        bulk: true
    });

    if (details.length) {
        return next(validationError(details));
    }

    next();
}

export function validateKeyword(req, res, next) {
    const details = validateFields(req.body, {
        keyword: value => isText(value)
            ? null : "Keyword must be a non-empty string"
    });

    if (details.length) {
        return next(validationError(details));
    }

    next();
}