import { URL } from "node:url";
import fs from "node:fs/promises";
import path from "node:path";
import productRoutes from "./modules/products/product.routes.js";
import categoryRoutes from "./modules/categories/category.routes.js";
import { sendJson, notFound, methodNotAllowed } from "./modules/utils/http.js";

const routes = {
    products: productRoutes,
    categories: categoryRoutes
};

const staticFiles = {
    "/": ["index.html", "text/html; charset=utf-8"],
    "/explorer": ["explorer.html", "text/html; charset=utf-8"],
    "/explorer.js": ["explorer.js", "text/javascript; charset=utf-8"],
    "/explorer.css": ["explorer.css", "text/css; charset=utf-8"],
    "/style.css": ["style.css", "text/css; charset=utf-8"],
    "/app.js": ["app.js", "text/javascript; charset=utf-8"]
};

async function router(req, res) {
    try {
        const url = new URL(req.url, "http://localhost");
        if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
            const module = url.pathname.split("/")[2];
            const handler = Object.hasOwn(routes, module) ? routes[module] : null;
            if (handler) return await handler(req, res, url);
            return notFound(res);
        }

        if (Object.hasOwn(staticFiles, url.pathname)) {
            if (req.method !== "GET") return methodNotAllowed(res, "GET");
            const [file, type] = staticFiles[url.pathname];
            const content = await fs.readFile(path.join(process.cwd(), "public", file));
            res.writeHead(200, { "Content-Type": type });
            return res.end(content);
        }

        res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
        return res.end("<!doctype html><html><title>Not Found</title><h1>404 Not Found</h1></html>");
    } catch (error) {
        const status = Number.isInteger(error.statusCode) && error.statusCode >= 400 && error.statusCode < 500
            ? error.statusCode : 500;
        if (status === 500) console.error(error);
        if (res.headersSent) return res.end();
        return sendJson(res, status, { error: status === 500 ? "Internal Server Error" : error.message });
    }
}

export default router;
