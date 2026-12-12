import controller from "./category.controller.js";
import { notFound, methodNotAllowed } from "../utils/http.js";

async function categoryRoutes(req, res, url) {
    const method = req.method;
    const parts = url.pathname.split("/").slice(3);

    // /api/categories
    if (parts.length === 0) {
        switch (method) {
            case "GET":
                return controller.getCategories(req, res, url);

            case "POST":
                return controller.addCategory(req, res);

            default:
                return methodNotAllowed(res, "GET, POST");
        }
    }

    const id = Number(parts[0]);

    if (!/^\d+$/.test(parts[0]) || !Number.isSafeInteger(id)) {
        return notFound(res);
    }

    // /api/categories/:id
    if (parts.length === 1) {
        switch (method) {
            case "GET":
                return controller.getCategoryById(req, res, id);

            case "PUT":
                return controller.editCategory(req, res, id);

            case "PATCH":
                return controller.patchCategory(req, res, id);

            case "DELETE":
                return controller.deleteCategory(req, res, id);

            default:
                return methodNotAllowed(res, "GET, PUT, PATCH, DELETE");
        }
    }

    // /api/categories/:id/...
    if (parts.length === 2) {
        switch (parts[1]) {
            case "activate":
                if (method === "PATCH") {
                    return controller.activateCategory(req, res, id);
                }
                return methodNotAllowed(res, "PATCH");

            case "deactivate":
                if (method === "PATCH") {
                    return controller.deactivateCategory(req, res, id);
                }
                return methodNotAllowed(res, "PATCH");
        }
    }

    return notFound(res);
}

export default categoryRoutes;
