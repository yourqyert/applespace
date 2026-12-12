import { readArray, writeArray } from "../utils/storage.js";
import { createError } from "../utils/http.js";
import path from "node:path";

// STATIC
const databaseFile = path.join(
    process.cwd(),
    "resources",
    "database",
    "products.json"
);

// UTILS
async function saveProducts(products) {
    await writeArray(databaseFile, products);
}

function getLastID(products) {
    return Math.max(-1, ...products.map(p => p.id));
}

// DELETE
async function deleteProductById(id) {
    const products = await getAllProducts();

    const index = products.findIndex(p => p.id === id);

    if (index === -1) {
        throw createError("Product not found", 404);
    }

    products.splice(index, 1);

    await saveProducts(products);
}

// PUT
async function editProductById(id, newData) {
    const products = await getAllProducts();
    const index = products.findIndex(p => p.id === id);

    if (index === -1) {
        throw createError("Product not found", 404);
    }

    products[index] = {
        ...products[index],
        ...newData,
        id: id,
        createdAt: products[index].createdAt,
        lastEditAt: new Date().toISOString()
    };

    await saveProducts(products);

    return products[index];
}

// POST
async function addProduct(product) {
    const products = await getAllProducts();
    const now = new Date().toISOString();

    const data = {
        ...product,
        id: getLastID(products) + 1,
        createdAt: now,
        lastEditAt: now
    };

    products.push(data);

    await saveProducts(products);

    return data;
}

async function addProducts(products) {
    const current = await getAllProducts();
    let id = getLastID(current);
    const now = new Date().toISOString();
    const added = products.map(product => ({ ...product, id: ++id, createdAt: now, lastEditAt: now }));
    await saveProducts([...current, ...added]);
    return added;
}

// GET
async function getAllProducts() {
    return readArray(databaseFile);
}

async function getProductById(id) {
    const products = await getAllProducts();
    return products.find(p => p.id === id) || null;
}

async function getActiveProducts() {
    const products = await getAllProducts();
    return products.filter(p => p.isActive === true);
}

async function getInactiveProducts() {
    const products = await getAllProducts();
    return products.filter(p => p.isActive === false);
}

async function getFilteredProducts(filters = {}) {
    let products = await getAllProducts();

    if (filters.name !== undefined) {
        products = products.filter(p =>
            p.name.toLowerCase().includes(filters.name.toLowerCase())
        );
    }

    if (filters.brand !== undefined) {
        products = products.filter(p =>
            p.brand.toLowerCase() === filters.brand.toLowerCase()
        );
    }

    if (filters.category !== undefined) {
        const ids = new Set(Array.isArray(filters.category) ? filters.category : [Number(filters.category)]);
        products = products.filter(product => ids.has(product.category));
    }

    if (filters.minPrice !== undefined) {
        products = products.filter(p =>
            p.price >= Number(filters.minPrice)
        );
    }

    if (filters.maxPrice !== undefined) {
        products = products.filter(p =>
            p.price <= Number(filters.maxPrice)
        );
    }

    if (filters.minStock !== undefined) {
        products = products.filter(p =>
            p.stock >= Number(filters.minStock)
        );
    }

    if (filters.maxStock !== undefined) {
        products = products.filter(p =>
            p.stock <= Number(filters.maxStock)
        );
    }

    if (filters.isActive !== undefined) {
        const isActive = String(filters.isActive) === "true";

        products = products.filter(p =>
            p.isActive === isActive
        );
    }

    if (filters.inStock !== undefined) {
        const inStock = String(filters.inStock) === "true";

        products = products.filter(p =>
            inStock ? p.stock > 0 : p.stock === 0
        );
    }

    if (filters.search !== undefined) {
        const search = filters.search.toLowerCase();

        products = products.filter(p =>
            p.name.toLowerCase().includes(search) ||
            p.brand.toLowerCase().includes(search) ||
            p.keywords.some(k => k.toLowerCase().includes(search))
        );
    }

    const allowedSortFields = [
        "id",
        "name",
        "brand",
        "price",
        "stock",
        "createdAt",
        "lastEditAt"
    ];

    if (allowedSortFields.includes(filters.sortBy)) {
        const field = filters.sortBy;
        const order = filters.sortOrder === "desc" ? -1 : 1;

        products.sort((a, b) => {
            if (typeof a[field] === "string") {
                return a[field].localeCompare(b[field]) * order;
            }

            return (a[field] - b[field]) * order;
        });
    }

    if (filters.page !== undefined || filters.limit !== undefined) {
        const page = Number(filters.page ?? 1);
        const limit = Number(filters.limit ?? 20);

        if (!Number.isInteger(page) || page < 1 ||
            !Number.isInteger(limit) || limit < 1) {
            throw createError("Invalid pagination", 400);
        }

        const start = (page - 1) * limit;

        products = products.slice(start, start + limit);
    }

    return products;
}

// VALIDATION
async function existsProductById(id) {
    return !!(await getProductById(id));
}

//ACTIVATION
async function activateProduct(id) {
    return await editProductById(id, { isActive: true });
}

async function deactivateProduct(id) {
    return await editProductById(id, { isActive: false });
}

//KEYWORDS
function keywordKey(keyword) {
    return keyword.trim().toLowerCase();
}

async function addProductKeyword(id, keyword) {
    const product = await getProductById(id);

    if (!product) {
        throw createError("Product not found", 404);
    }

    keyword = keywordKey(keyword);

    if (!keyword) {
        throw createError("Keyword cannot be empty", 400);
    }

    if (product.keywords.some(existing => keywordKey(existing) === keyword)) {
        return product;
    }

    return await editProductById(id, {
        keywords: [...product.keywords, keyword]
    });
}

async function removeProductKeyword(id, keyword) {
    const product = await getProductById(id);

    if (!product) {
        throw createError("Product not found", 404);
    }

    keyword = keywordKey(keyword);

    return await editProductById(id, {
        keywords: product.keywords.filter(existing => keywordKey(existing) !== keyword)
    });
}

async function clearProductKeywords(id) {
    return await editProductById(id, {
        keywords: []
    });
}

// EXPORT
export {
    deleteProductById,
    editProductById,
    addProduct,
    addProducts,
    getAllProducts,
    getProductById,
    getFilteredProducts,
    existsProductById,

    activateProduct,
    deactivateProduct,
    getActiveProducts,
    getInactiveProducts,

    addProductKeyword,
    removeProductKeyword,
    clearProductKeywords
};
