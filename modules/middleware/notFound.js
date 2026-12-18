import { createError } from "../utils/http.js";

export default function notFound(req, res, next) {
    next(createError(`Route ${req.method} ${req.path} does not exist`, 404));
}

export function methodNotAllowed(...methods) {
    return (req, res, next) => {
        res.set("Allow", methods.join(", "));
        next(createError(`${req.method} is not allowed on ${req.path}`, 405));
    };
}
