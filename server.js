import http from "node:http";
import router from "./router.js";
import logger from "./modules/logger.js";

const PORT = Number(process.env.PORT || 3000);
const server = http.createServer((req, res) => {
    logger(req, res);
    return router(req, res);
});

server.listen(PORT, process.env.HOST, () => {
    console.log(`Server running at http://localhost:${server.address().port}`);
});
