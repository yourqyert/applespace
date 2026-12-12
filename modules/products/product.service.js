import { createError, validatePatch } from "../utils/http.js";
import * as repository from "./product.repository.js";
import { isValidProduct, productValidationError } from "./product.validator.js";

import * as categoryRepository from "../categories/category.repository.js";

// UTILS

function validateId(id) {
    if (!Number.isSafeInteger(id) || id < 0) {
        throw createError("Invalid product ID", 400);
    }
}

function validateProduct(product) {
    if (!isValidProduct(product)) {
        throw createError(productValidationError(product), 400);
    }
}

function normalizeProduct(product) {
    if (!product || typeof product !== "object" || Array.isArray(product)) return product;
    return { isActive: true, keywords: [], ...product };
}

async function requireProduct(id) {
    const product = await getProductById(id);

    if (!product) {
        throw createError("Product not found", 404);
    }

    return product;
}

async function validatedProduct(product) {
    if (typeof product?.category === "string") {
        const categories = await categoryRepository.getAllCategories();
        const name = product.category.trim().toLowerCase();
        const matches = categories.filter(category => category.name.toLowerCase() === name);
        if (matches.length !== 1) throw createError("Use an existing category name or its numeric ID", 400);
        product = { ...product, category: matches[0].id };
    }
    validateProduct(product);
    if (!await categoryRepository.existsCategoryById(product.category)) {
        throw createError("Category not found", 400);
    }
    return product;
}

// DELETE
async function deleteProductById(id) {
    await requireProduct(id);
    return repository.deleteProductById(id);
}

// PUT
async function editProductById(id, newData) {
    const previous = await requireProduct(id);
    if (newData && typeof newData === "object" && !Array.isArray(newData)) {
        newData = { isActive: previous.isActive, keywords: previous.keywords, ...newData };
    }
    return repository.editProductById(id, await validatedProduct(newData));
}

async function patchProductById(id, changes) {
    const previous = await requireProduct(id);
    validatePatch(changes, ["name", "brand", "price", "stock", "category", "isActive", "keywords"]);
    return repository.editProductById(id, await validatedProduct({ ...previous, ...changes }));
}

// POST
async function addProduct(product) {
    return repository.addProduct(await validatedProduct(normalizeProduct(product)));
}

async function addProducts(products) {
    if (!Array.isArray(products)) {
        throw createError("Expected an array of products", 400);
    }

    const validated = [];
    for (const product of products) {
        validated.push(await validatedProduct(normalizeProduct(product)));
    }

    return repository.addProducts(validated);
}

// GET
async function getAllProducts() {
    return repository.getAllProducts();
}

async function getProductById(id) {
    validateId(id);

    return repository.getProductById(id);
}

async function getFilteredProducts(filters = {}) {
    if (typeof filters.category === "string") {
        const categories = await categoryRepository.getAllCategories();
        const name = filters.category.toLowerCase();
        const ids = categories.filter(category => category.name.toLowerCase() === name)
            .map(category => category.id);
        if (!ids.length) return [];
        filters = { ...filters, category: ids };
    }
    return repository.getFilteredProducts(filters);
}

// ACTIVATION
async function activateProduct(id) {
    await requireProduct(id);

    return repository.activateProduct(id);
}

async function deactivateProduct(id) {
    await requireProduct(id);

    return repository.deactivateProduct(id);
}

async function getActiveProducts() {
    return repository.getActiveProducts();
}

async function getInactiveProducts() {
    return repository.getInactiveProducts();
}

// KEYWORDS
async function addProductKeyword(id, keyword) {
    await requireProduct(id);

    if (typeof keyword !== "string" || !keyword.trim()) {
        throw createError("Invalid keyword", 400);
    }

    return repository.addProductKeyword(id, keyword);
}

async function removeProductKeyword(id, keyword) {
    await requireProduct(id);

    if (typeof keyword !== "string" || !keyword.trim()) {
        throw createError("Invalid keyword", 400);
    }

    return repository.removeProductKeyword(id, keyword);
}

async function clearProductKeywords(id) {
    await requireProduct(id);

    return repository.clearProductKeywords(id);
}

// VALIDATION
async function existsProductById(id) {
    validateId(id);

    return repository.existsProductById(id);
}

// EXPORT
export {
    deleteProductById,
    editProductById,
    patchProductById,
    addProduct,
    addProducts,

    getAllProducts,
    getProductById,
    getFilteredProducts,

    activateProduct,
    deactivateProduct,
    getActiveProducts,
    getInactiveProducts,

    addProductKeyword,
    removeProductKeyword,
    clearProductKeywords,

    existsProductById
};
