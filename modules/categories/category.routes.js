import { Router } from "express";
import controller from "./category.controller.js";
import { createError } from "../utils/http.js";
import {
    validateCategory,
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
    .get(controller.getCategories)
    .post(validateCategory, controller.addCategory)
    .all(methodNotAllowed("GET", "HEAD", "POST"));

// CRUD
router.route("/:id")
    .get(controller.getCategoryById)
    .put(validateCategory, controller.editCategory)
    .patch(validateCategory, controller.patchCategory)
    .delete(controller.deleteCategory)
    .all(methodNotAllowed("GET", "HEAD", "PUT", "PATCH", "DELETE"));

// ACTIVATION
router.route("/:id/activate")
    .patch(controller.activateCategory)
    .all(methodNotAllowed("PATCH"));

router.route("/:id/deactivate")
    .patch(controller.deactivateCategory)
    .all(methodNotAllowed("PATCH"));

export default router;