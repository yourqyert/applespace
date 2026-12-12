import * as service from "./category.service.js";
import { runWrite } from "../utils/storage.js";

import { sendJson, sendNoContent, createError, readBody } from "../utils/http.js";

class CategoryController {

    // GET
    static async getCategories(req, res, url) {
        const filters = Object.fromEntries(url.searchParams);

        if (filters.isActive !== undefined) {
            if (!["true", "false"].includes(filters.isActive)) {
                throw createError("Invalid isActive", 400);
            }

            filters.isActive = filters.isActive === "true";
        }

        const categories = await service.getFilteredCategories(filters);

        return sendJson(res, 200, categories);
    }

    static async getCategoryById(req, res, id) {
        const category = await service.getCategoryById(Number(id));

        if (!category) {
            throw createError("Category not found", 404);
        }

        return sendJson(res, 200, category);
    }

    // POST
    static async addCategory(req, res) {
        const body = await readBody(req);
        const category = await runWrite(() => service.addCategory(body));

        return sendJson(res, 201, category);
    }

    // PUT
    static async editCategory(req, res, id) {
        const body = await readBody(req);
        const category = await runWrite(() => service.editCategoryById(Number(id), body));

        return sendJson(res, 200, category);
    }

    // PATCH
    static async patchCategory(req, res, id) {
        const body = await readBody(req);
        const updated = await runWrite(() => service.patchCategoryById(id, body));
        return sendJson(res, 200, updated);
    }

    // DELETE
    static async deleteCategory(req, res, id) {
        await runWrite(() => service.deleteCategoryById(Number(id)));

        return sendNoContent(res);
    }

    // ACTIVATION
    static async activateCategory(req, res, id) {
        const category = await runWrite(() => service.activateCategory(Number(id)));

        return sendJson(res, 200, category);
    }

    static async deactivateCategory(req, res, id) {
        const category = await runWrite(() => service.deactivateCategory(Number(id)));

        return sendJson(res, 200, category);
    }
}

export default CategoryController;
