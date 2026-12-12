import fs from "node:fs/promises";
import path from "node:path";

let lastWrite = Promise.resolve();
function runWrite(action) {
    const result = lastWrite.then(action);
    lastWrite = result.catch(() => {});
    return result;
}

async function writeArray(file, records) {
    const temporary = `${file}.${process.pid}.tmp`;
    try {
        await fs.writeFile(temporary, JSON.stringify(records, null, 4), "utf8");
        await fs.rename(temporary, file);
    } finally {
        await fs.rm(temporary, { force: true });
    }
}

async function readArray(file) {
    let data;
    try {
        data = await fs.readFile(file, "utf8");
    } catch (error) {
        if (error.code !== "ENOENT") throw error;
        await fs.mkdir(path.dirname(file), { recursive: true });
        try {
            await fs.writeFile(file, "[]", { encoding: "utf8", flag: "wx" });
            return [];
        } catch (creationError) {
            if (creationError.code !== "EEXIST") throw creationError;
            data = await fs.readFile(file, "utf8");
        }
    }
    const records = JSON.parse(data);
    if (!Array.isArray(records)) throw new Error("Database file must contain an array");
    return records;
}

export { readArray, writeArray, runWrite };
