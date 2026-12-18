import app from "./app.js";

const PORT = Number(process.env.PORT || 3000);

const server = app.listen(PORT, process.env.HOST, () => {
    console.log(`Server running at http://localhost:${server.address().port}`);
});

