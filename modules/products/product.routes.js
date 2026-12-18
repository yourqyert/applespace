import { Router } from "express";
import controller from "./product.controller.js";
import { createError } from "../utils/http.js";

import {
    validateProduct,
    validateBulkProducts,
    validateKeyword,
    methodNotAllowed
} from "../middleware/index.js";

const router = Router();

// ID VALIDATION
router.param("id", (req, res, next, value) => {
    const id = Number(value);

    if (!/^\d+$/.test(value) || !Number.isSafeInteger(id)) {
        return next(createError("Route not found", 404));
    }

    next();
});

// MAIN ROUTES
router.route("/")
    .get(controller.getProducts)
    .post(validateProduct, controller.addProduct)
    .all(methodNotAllowed("GET", "HEAD", "POST"));

// STATIC ROUTES
router.route("/active")
    .get(controller.getActiveProducts)
    .all(methodNotAllowed("GET", "HEAD"));

router.route("/inactive")
    .get(controller.getInactiveProducts)
    .all(methodNotAllowed("GET", "HEAD"));

router.route("/bulk")
    .post(validateBulkProducts, controller.addProducts)
    .all(methodNotAllowed("POST"));

// CRUD
router.route("/:id")
    .get(controller.getProductById)
    .put(validateProduct, controller.editProduct)
    .patch(validateProduct, controller.patchProduct)
    .delete(controller.deleteProduct)
    .all(methodNotAllowed("GET", "HEAD", "PUT", "PATCH", "DELETE"));

// ACTIVATION
router.route("/:id/activate")
    .patch(controller.activateProduct)
    .all(methodNotAllowed("PATCH"));

router.route("/:id/deactivate")
    .patch(controller.deactivateProduct)
    .all(methodNotAllowed("PATCH"));

// KEYWORDS
router.route("/:id/keywords")
    .post(validateKeyword, controller.addProductKeyword)
    .delete(controller.clearProductKeywords)
    .all(methodNotAllowed("POST", "DELETE"));

router.route("/:id/keywords/remove")
    .delete(validateKeyword, controller.removeProductKeyword)
    .all(methodNotAllowed("DELETE"));

export default router;