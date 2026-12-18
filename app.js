import express from "express";
import path from "node:path";
import router from "./router.js";

import {
    logger,
    notFound,
    errorHandler
} from "./modules/middleware/index.js";

const app = express();

// MIDDLEWARE
app.use(logger);
app.use(express.json({ limit: "1mb" }));

// API
app.use("/api", router);

// STATIC FILES
app.use(express.static(path.join(import.meta.dirname, "public")));

app.get("/explorer", (req, res) => {
    res.sendFile(path.join(import.meta.dirname, "public", "explorer.html"));
});

// ERROR HANDLING
app.use(notFound);
app.use(errorHandler);

export default app;