import * as service from "./product.service.js";
import { runWrite } from "../utils/storage.js";
import { createError } from "../utils/http.js";

function parseFilters(query) {
    const filters = { ...query };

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

    for (const [field, value] of Object.entries(filters)) {
        if (typeof value !== "string") {
            throw createError(`Invalid ${field}`, 400);
        }
    }

    if (filters.category !== undefined && /^\d+$/.test(filters.category)) {
        const category = Number(filters.category);

        if (!Number.isSafeInteger(category)) {
            throw createError("Invalid category", 400);
        }

        filters.category = category;
    }

    for (const field of numberFields) {
        if (filters[field] !== undefined) {
            const value = Number(filters[field]);

            if (!filters[field].trim() || !Number.isFinite(value) || value < 0) {
                throw createError(`Invalid ${field}`, 400);
            }

            if (["minStock", "maxStock", "page", "limit"].includes(field)
                && !Number.isSafeInteger(value)) {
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

    for (const [min, max] of [
        ["minPrice", "maxPrice"],
        ["minStock", "maxStock"]
    ]) {
        if (filters[min] !== undefined
            && filters[max] !== undefined
            && filters[min] > filters[max]) {
            throw createError(`${min} cannot exceed ${max}`, 400);
        }
    }

    for (const field of ["order", "sortOrder"]) {
        if (filters[field] !== undefined
            && !["asc", "desc"].includes(filters[field])) {
            throw createError(`Invalid ${field}`, 400);
        }
    }

    return filters;
}

class ProductController {

    // GET
    static async getProducts(req, res) {
        const filters = parseFilters(req.query);
        const products = await service.getFilteredProducts(filters);

        return res.status(200).json(products);
    }

    static async getProductById(req, res) {
        const id = Number(req.params.id);
        const product = await service.getProductById(id);

        if (!product) {
            throw createError("Product not found", 404);
        }

        return res.status(200).json(product);
    }

    static async getActiveProducts(req, res) {
        const products = await service.getActiveProducts();

        return res.status(200).json(products);
    }

    static async getInactiveProducts(req, res) {
        const products = await service.getInactiveProducts();

        return res.status(200).json(products);
    }

    // POST
    static async addProduct(req, res) {
        const body = req.body;
        const product = await runWrite(() => service.addProduct(body));

        return res.status(201).json(product);
    }

    static async addProducts(req, res) {
        const body = req.body;

        await runWrite(() => service.addProducts(body));

        return res.status(201).json({
            message: "Products created successfully",
            count: body.length
        });
    }

    // PUT
    static async editProduct(req, res) {
        const id = Number(req.params.id);
        const body = req.body;

        const product = await runWrite(() => service.editProductById(id, body));

        return res.status(200).json(product);
    }

    // PATCH
    static async patchProduct(req, res) {
        const id = Number(req.params.id);
        const body = req.body;

        const updated = await runWrite(() => service.patchProductById(id, body));

        return res.status(200).json(updated);
    }

    // DELETE
    static async deleteProduct(req, res) {
        const id = Number(req.params.id);

        await runWrite(() => service.deleteProductById(id));

        return res.status(204).end();
    }

    // ACTIVATION
    static async activateProduct(req, res) {
        const id = Number(req.params.id);

        const product = await runWrite(() => service.activateProduct(id));

        return res.status(200).json(product);
    }

    static async deactivateProduct(req, res) {
        const id = Number(req.params.id);

        const product = await runWrite(() => service.deactivateProduct(id));

        return res.status(200).json(product);
    }

    // KEYWORDS
    static async addProductKeyword(req, res) {
        const id = Number(req.params.id);
        const body = req.body;

        const product = await runWrite(() =>
            service.addProductKeyword(id, body?.keyword)
        );

        return res.status(200).json(product);
    }

    static async removeProductKeyword(req, res) {
        const id = Number(req.params.id);
        const body = req.body;

        const product = await runWrite(() =>
            service.removeProductKeyword(id, body?.keyword)
        );

        return res.status(200).json(product);
    }

    static async clearProductKeywords(req, res) {
        const id = Number(req.params.id);

        const product = await runWrite(() => service.clearProductKeywords(id));

        return res.status(200).json(product);
    }
}

export default ProductController;