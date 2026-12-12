import controller from "./product.controller.js";
import { notFound, methodNotAllowed } from "../utils/http.js";

async function productRoutes(req, res, url) {
    const method = req.method;
    const parts = url.pathname.split("/").slice(3);

    // /api/products
    if (parts.length === 0) {
        switch (method) {
            case "GET":
                return controller.getProducts(req, res, url);

            case "POST":
                return controller.addProduct(req, res);

            default:
                return methodNotAllowed(res, "GET, POST");
        }
    }

    // STATIC ROUTES
    if (parts.length === 1) {
        switch (parts[0]) {
            case "active":
                if (method === "GET") {
                    return controller.getActiveProducts(req, res);
                }
                return methodNotAllowed(res, "GET");

            case "inactive":
                if (method === "GET") {
                    return controller.getInactiveProducts(req, res);
                }
                return methodNotAllowed(res, "GET");

            case "bulk":
                if (method === "POST") {
                    return controller.addProducts(req, res);
                }
                return methodNotAllowed(res, "POST");
        }
    }

    // ID VALIDATION
    const id = Number(parts[0]);

    if (!/^\d+$/.test(parts[0]) || !Number.isSafeInteger(id)) {
        return notFound(res);
    }

    // /api/products/:id
    if (parts.length === 1) {
        switch (method) {
            case "GET":
                return controller.getProductById(req, res, id);

            case "PUT":
                return controller.editProduct(req, res, id);

            case "PATCH":
                return controller.patchProduct(req, res, id);

            case "DELETE":
                return controller.deleteProduct(req, res, id);

            default:
                return methodNotAllowed(res, "GET, PUT, PATCH, DELETE");
        }
    }

    // /api/products/:id/...
    if (parts.length === 2) {
        switch (parts[1]) {

            // ACTIVATION
            case "activate":
                if (method === "PATCH") {
                    return controller.activateProduct(req, res, id);
                }
                return methodNotAllowed(res, "PATCH");

            case "deactivate":
                if (method === "PATCH") {
                    return controller.deactivateProduct(req, res, id);
                }
                return methodNotAllowed(res, "PATCH");

            // KEYWORDS
            case "keywords":
                switch (method) {
                    case "POST":
                        return controller.addProductKeyword(req, res, id);

                    case "DELETE":
                        return controller.clearProductKeywords(req, res, id);

                    default:
                        return methodNotAllowed(res, "POST, DELETE");
                }
        }
    }

    // /api/products/:id/keywords/remove
    if (
        parts.length === 3 &&
        parts[1] === "keywords" &&
        parts[2] === "remove"
    ) {
        if (method === "DELETE") {
            return controller.removeProductKeyword(req, res, id);
        }

        return methodNotAllowed(res, "DELETE");
    }

    return notFound(res);
}

export default productRoutes;
