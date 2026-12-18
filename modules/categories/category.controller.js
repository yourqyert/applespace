import * as service from "./category.service.js";
import { runWrite } from "../utils/storage.js";
import { createError } from "../utils/http.js";

class CategoryController {

    // GET
    static async getCategories(req, res) {
        const filters = { ...req.query };

        for (const [key, value] of Object.entries(filters)) {
            if (typeof value !== "string") {
                throw createError(`Invalid ${key}`, 400);
            }
        }

        if (filters.isActive !== undefined) {
            if (!["true", "false"].includes(filters.isActive)) {
                throw createError("Invalid isActive", 400);
            }

            filters.isActive = filters.isActive === "true";
        }

        const categories = await service.getFilteredCategories(filters);

        return res.status(200).json(categories);
    }

    static async getCategoryById(req, res) {
        const id = Number(req.params.id);
        const category = await service.getCategoryById(id);

        if (!category) {
            throw createError("Category not found", 404);
        }

        return res.status(200).json(category);
    }

    // POST
    static async addCategory(req, res) {
        const body = req.body;
        const category = await runWrite(() =>
            service.addCategory(body)
        );

        return res.status(201).json(category);
    }

    // PUT
    static async editCategory(req, res) {
        const id = Number(req.params.id);
        const body = req.body;

        const category = await runWrite(() =>
            service.editCategoryById(id, body)
        );

        return res.status(200).json(category);
    }

    // PATCH
    static async patchCategory(req, res) {
        const id = Number(req.params.id);
        const body = req.body;

        const updated = await runWrite(() =>
            service.patchCategoryById(id, body)
        );

        return res.status(200).json(updated);
    }

    // DELETE
    static async deleteCategory(req, res) {
        const id = Number(req.params.id);

        await runWrite(() =>
            service.deleteCategoryById(id)
        );

        return res.status(204).end();
    }

    // ACTIVATION
    static async activateCategory(req, res) {
        const id = Number(req.params.id);

        const category = await runWrite(() =>
            service.activateCategory(id)
        );

        return res.status(200).json(category);
    }

    static async deactivateCategory(req, res) {
        const id = Number(req.params.id);

        const category = await runWrite(() =>
            service.deactivateCategory(id)
        );

        return res.status(200).json(category);
    }
}

export default CategoryController;