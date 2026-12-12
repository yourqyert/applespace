import { readArray, writeArray } from "../utils/storage.js";
import { createError } from "../utils/http.js";
import path from "node:path";

const databaseFile = path.join(
    process.cwd(),
    "resources",
    "database",
    "categories.json"
);

// UTILS
async function saveCategories(categories) {
    await writeArray(databaseFile, categories);
}

function getLastID(categories) {
    return Math.max(-1, ...categories.map(c => c.id));
}

// GET
async function getAllCategories() {
    return readArray(databaseFile);
}

async function getCategoryById(id) {
    const categories = await getAllCategories();
    return categories.find(c => c.id === id) || null;
}

async function getFilteredCategories(filters = {}) {
    let categories = await getAllCategories();

    if (filters.name !== undefined) {
        categories = categories.filter(c =>
            c.name.toLowerCase().includes(filters.name.toLowerCase())
        );
    }

    if (filters.isActive !== undefined) {
        categories = categories.filter(c =>
            c.isActive === filters.isActive
        );
    }

    if (filters.search !== undefined) {
        const search = filters.search.toLowerCase();

        categories = categories.filter(c =>
            c.name.toLowerCase().includes(search) ||
            c.description.toLowerCase().includes(search) ||
            c.keywords.some(k => k.toLowerCase().includes(search))
        );
    }

    return categories;
}

// POST
async function addCategory(category) {
    const categories = await getAllCategories();
    const now = new Date().toISOString();

    const data = {
        ...category,
        id: getLastID(categories) + 1,
        createdAt: now,
        lastEditAt: now
    };

    categories.push(data);
    await saveCategories(categories);

    return data;
}

// PUT
async function editCategoryById(id, newData) {
    const categories = await getAllCategories();
    const index = categories.findIndex(c => c.id === id);

    if (index === -1) {
        throw createError("Category not found", 404);
    }

    categories[index] = {
        ...categories[index],
        ...newData,
        id,
        createdAt: categories[index].createdAt,
        lastEditAt: new Date().toISOString()
    };

    await saveCategories(categories);

    return categories[index];
}

// DELETE
async function deleteCategoryById(id) {
    const categories = await getAllCategories();
    const index = categories.findIndex(c => c.id === id);

    if (index === -1) {
        throw createError("Category not found", 404);
    }

    categories.splice(index, 1);
    await saveCategories(categories);
}

// ACTIVATION
async function activateCategory(id) {
    return editCategoryById(id, { isActive: true });
}

async function deactivateCategory(id) {
    return editCategoryById(id, { isActive: false });
}

// VALIDATION
async function existsCategoryById(id) {
    return !!(await getCategoryById(id));
}

export {
    getAllCategories,
    getCategoryById,
    getFilteredCategories,
    addCategory,
    editCategoryById,
    deleteCategoryById,
    activateCategory,
    deactivateCategory,
    existsCategoryById
};
