import { createError, validatePatch } from "../utils/http.js";
import * as repository from "./category.repository.js";
import * as productRepository from "../products/product.repository.js";
import { categoryValidationError } from "./category.validator.js";

// UTILS

function validateId(id) {
    if (!Number.isSafeInteger(id) || id < 0) {
        throw createError("Invalid category ID", 400);
    }
}

function validateCategory(category) {
    const error = categoryValidationError(category);
    if (error) throw createError(error, 400);
}

async function requireCategory(id) {
    const category = await getCategoryById(id);

    if (!category) {
        throw createError("Category not found", 404);
    }

    return category;
}

// GET
async function getAllCategories() {
    return repository.getAllCategories();
}

async function getCategoryById(id) {
    validateId(id);
    return repository.getCategoryById(id);
}

async function getFilteredCategories(filters = {}) {
    return repository.getFilteredCategories(filters);
}

// POST
async function addCategory(category) {
    validateCategory(category);
    return repository.addCategory(category);
}

// PUT
async function editCategoryById(id, newData) {
    await requireCategory(id);
    validateCategory(newData);

    return repository.editCategoryById(id, newData);
}

// PATCH
async function patchCategoryById(id, changes) {
    const previous = await requireCategory(id);
    validatePatch(changes, ["name", "description", "isActive", "keywords"]);
    validateCategory({ ...previous, ...changes });
    return repository.editCategoryById(id, changes);
}

// DELETE
async function deleteCategoryById(id) {
    await requireCategory(id);

    const products = await productRepository.getAllProducts();

    if (products.some(p => p.category === id)) {
        throw createError(
            "Category contains products",
            409
        );
    }

    return repository.deleteCategoryById(id);
}

// ACTIVATION
async function activateCategory(id) {
    await requireCategory(id);
    return repository.activateCategory(id);
}

async function deactivateCategory(id) {
    await requireCategory(id);
    return repository.deactivateCategory(id);
}

// VALIDATION
async function existsCategoryById(id) {
    validateId(id);
    return repository.existsCategoryById(id);
}

export {
    getAllCategories,
    getCategoryById,
    getFilteredCategories,
    addCategory,
    editCategoryById,
    patchCategoryById,
    deleteCategoryById,
    activateCategory,
    deactivateCategory,
    existsCategoryById
};
