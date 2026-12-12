import * as service from "./product.service.js";
import { runWrite } from "../utils/storage.js";

import { sendJson, sendNoContent, createError, readBody } from "../utils/http.js";

function parseFilters(url) {
    const filters = Object.fromEntries(url.searchParams);

    const numberFields = [
        "minPrice",
        "maxPrice",
        "minStock",
        "maxStock",
        "page",
        "limit"
    ];

    const booleanFields = [
        "isActive",
        "inStock"
    ];

    if (filters.category !== undefined && /^\d+$/.test(filters.category)) {
        const category = Number(filters.category);
        if (!Number.isSafeInteger(category)) throw createError("Invalid category", 400);
        filters.category = category;
    }

    for (const field of numberFields) {
        if (filters[field] !== undefined) {
            const value = Number(filters[field]);

            if (!filters[field].trim() || !Number.isFinite(value) || value < 0) {
                throw createError(`Invalid ${field}`, 400);
            }

            if (["category", "minStock", "maxStock", "page", "limit"].includes(field)
                && !Number.isInteger(value)) {
                throw createError(`Invalid ${field}`, 400);
            }

            if (["page", "limit"].includes(field) && value < 1) {
                throw createError(`Invalid ${field}`, 400);
            }

            filters[field] = value;
        }
    }

    for (const field of booleanFields) {
        if (filters[field] !== undefined) {
            if (!["true", "false"].includes(filters[field])) {
                throw createError(`Invalid ${field}`, 400);
            }

            filters[field] = filters[field] === "true";
        }
    }

    for (const [min, max] of [["minPrice", "maxPrice"], ["minStock", "maxStock"]]) {
        if (filters[min] !== undefined && filters[max] !== undefined && filters[min] > filters[max]) {
            throw createError(`${min} cannot exceed ${max}`, 400);
        }
    }
    if (filters.sortOrder !== undefined && !["asc", "desc"].includes(filters.sortOrder)) {
        throw createError("Invalid sortOrder", 400);
    }
    return filters;
}

class ProductController {

    // GET
    static async getProducts(req, res, url) {
        const filters = parseFilters(url);

        const products = Object.keys(filters).length > 0
            ? await service.getFilteredProducts(filters)
            : await service.getAllProducts();

        return sendJson(res, 200, products);
    }

    static async getProductById(req, res, id) {
        const product = await service.getProductById(Number(id));

        if (!product) {
            throw createError("Product not found", 404);
        }

        return sendJson(res, 200, product);
    }

    static async getActiveProducts(req, res) {
        const products = await service.getActiveProducts();

        return sendJson(res, 200, products);
    }

    static async getInactiveProducts(req, res) {
        const products = await service.getInactiveProducts();

        return sendJson(res, 200, products);
    }

    // POST
    static async addProduct(req, res) {
        const body = await readBody(req);
        const product = await runWrite(() => service.addProduct(body));

        return sendJson(res, 201, product);
    }

    static async addProducts(req, res) {
        const body = await readBody(req);

        await runWrite(() => service.addProducts(body));

        return sendJson(res, 201, {
            message: "Products created successfully",
            count: body.length
        });
    }

    // PUT
    static async editProduct(req, res, id) {
        const body = await readBody(req);
        const product = await runWrite(() => service.editProductById(Number(id), body));

        return sendJson(res, 200, product);
    }

    // PATCH
    static async patchProduct(req, res, id) {
        const body = await readBody(req);
        const updated = await runWrite(() => service.patchProductById(id, body));
        return sendJson(res, 200, updated);
    }

    // DELETE
    static async deleteProduct(req, res, id) {
        await runWrite(() => service.deleteProductById(Number(id)));

        return sendNoContent(res);
    }

    // ACTIVATION
    static async activateProduct(req, res, id) {
        const product = await runWrite(() => service.activateProduct(Number(id)));

        return sendJson(res, 200, product);
    }

    static async deactivateProduct(req, res, id) {
        const product = await runWrite(() => service.deactivateProduct(Number(id)));

        return sendJson(res, 200, product);
    }

    // KEYWORDS
    static async addProductKeyword(req, res, id) {
        const body = await readBody(req);

        const product = await runWrite(() => service.addProductKeyword(Number(id), body?.keyword));

        return sendJson(res, 200, product);
    }

    static async removeProductKeyword(req, res, id) {
        const body = await readBody(req);

        const product = await runWrite(() => service.removeProductKeyword(Number(id), body?.keyword));

        return sendJson(res, 200, product);
    }

    static async clearProductKeywords(req, res, id) {
        const product = await runWrite(() => service.clearProductKeywords(Number(id)));

        return sendJson(res, 200, product);
    }
}

export default ProductController;
