import fs from "node:fs/promises";
import path from "node:path";

const logDirectory = path.join(process.cwd(), "logs");
const logFile = path.join(logDirectory, "requests.log");

function logger(req, res) {
    const startedAt = Date.now();

    res.once("finish", async () => {
        const timestamp = new Date().toISOString();
        const duration = Date.now() - startedAt;
        const url = req.originalUrl ?? req.url;

        const line = `[${timestamp}] [${req.requestId}] ${req.method} ${url} ${res.statusCode} ${duration}ms`;

        console.log(line);

        try {
            await fs.mkdir(logDirectory, { recursive: true });
            await fs.appendFile(logFile, line + "\n", "utf8");
        } catch (error) {
            console.error("Unable to write request log", error);
        }
    });
}

export default logger;