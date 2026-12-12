const $ = id => document.getElementById(id);
const form = $("request-form");
const operation = $("operation");
const method = $("method");
const path = $("path");
const body = $("body");
const parameters = $("parameters");
const product = { name: "Studio Display", brand: "Apple", price: 799990, stock: 4, category: "Accessories" };
const category = { name: "Displays", description: "Desktop displays", isActive: true, keywords: ["monitor"] };

function operations(resource, example, changes) {
    const base = `/api/${resource}`;
    const item = base + "/:id";
    return [
        { label: "List all", method: "GET", path: base },
        { label: "Search", method: "GET", path: base, query: "search" },
        { label: "Get by ID", method: "GET", path: item },
        { label: "Create", method: "POST", path: base, body: example },
        { label: "Update by ID", method: "PUT", path: item, body: example },
        { label: "Update selected fields", method: "PATCH", path: item, body: changes },
        { label: "Delete by ID", method: "DELETE", path: item },
        { label: "Activate", method: "PATCH", path: item + "/activate" },
        { label: "Deactivate", method: "PATCH", path: item + "/deactivate" }
    ];
}

const groups = {
    Products: [
        ...operations("products", product, { stock: 10 }),
        { label: "Filter by category", method: "GET", path: "/api/products", query: "category" },
        { label: "List active", method: "GET", path: "/api/products/active" },
        { label: "List inactive", method: "GET", path: "/api/products/inactive" },
        { label: "Create in bulk", method: "POST", path: "/api/products/bulk", body: [product] },
        { label: "Add keyword", method: "POST", path: "/api/products/:id/keywords", body: { keyword: "display" } },
        { label: "Remove keyword", method: "DELETE", path: "/api/products/:id/keywords/remove", body: { keyword: "display" } },
        { label: "Clear keywords", method: "DELETE", path: "/api/products/:id/keywords" }
    ],
    Categories: operations("categories", category, { description: "External displays" })
};

const presets = new Map();
for (const [resource, entries] of Object.entries(groups)) {
    const group = document.createElement("optgroup");
    group.label = resource;
    for (const entry of entries) {
        const key = `${resource} · ${entry.label}`;
        presets.set(key, entry);
        group.append(new Option(key, key));
    }
    operation.append(group);
}
operation.add(new Option("Custom request", "custom"));

function buildPath() {
    const preset = presets.get(operation.value);
    let url = preset.path;
    const id = $("record-id");
    if (id?.value) url = url.replace(":id", encodeURIComponent(id.value));
    const query = $("query-value")?.value.trim();
    if (query) url += "?" + new URLSearchParams({ [preset.query]: query });
    path.value = url;
}

function addParameter(title, id, value) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    label.textContent = title;
    input.id = id;
    input.required = true;
    input.value = value;
    if (id === "record-id") {
        input.inputMode = "numeric";
        input.pattern = "[0-9]+";
        input.placeholder = "e.g. 0";
    }
    label.append(input);
    parameters.append(label);
    input.addEventListener("input", buildPath);
}

function updateBodyField() {
    const preset = presets.get(operation.value);
    $("body-field").hidden = preset ? preset.body === undefined : method.value === "GET";
}

function selectOperation(initialID) {
    const preset = presets.get(operation.value);
    parameters.replaceChildren();
    $("request-error").textContent = "";
    method.disabled = Boolean(preset);
    path.readOnly = Boolean(preset);
    $("customize").hidden = !preset;
    if (preset) {
        method.value = preset.method;
        body.value = preset.body === undefined ? "" : JSON.stringify(preset.body, null, 2);
        if (preset.path.includes(":id")) {
            addParameter("Record ID", "record-id", initialID ?? (preset.method === "GET" ? "0" : ""));
        }
        if (preset.query) {
            const byCategory = preset.query === "category";
            addParameter(byCategory ? "Category name or ID" : "Search text", "query-value", byCategory ? "Laptops" : "mac");
        }
        buildPath();
    }
    updateBodyField();
}

function showStatus(text, state = "") {
    $("status").textContent = text;
    $("status").dataset.state = state;
}

operation.addEventListener("change", () => selectOperation());
method.addEventListener("change", updateBodyField);
$("customize").addEventListener("click", () => {
    operation.value = "custom";
    selectOperation();
    path.focus();
});

form.addEventListener("submit", async event => {
    event.preventDefault();
    if ($("send").disabled) return;
    const requestMethod = method.value;
    const rawPath = path.value.trim();
    let url;
    try {
        url = new URL(rawPath, location.origin);
        if (url.origin !== location.origin || !rawPath.startsWith("/") ||
            !(url.pathname === "/api" || url.pathname.startsWith("/api/"))) {
            throw new Error();
        }
    } catch {
        $("request-error").textContent = "Enter a local API path starting with /api/.";
        return;
    }
    $("request-error").textContent = "";
    $("send").disabled = true;
    $("receipt").hidden = false;
    $("sent-path").textContent = requestMethod + " " + url.pathname + url.search;
    $("elapsed").textContent = "";
    $("headers").hidden = true;
    $("response").textContent = "";
    showStatus("Sending…");
    const options = { method: requestMethod };
    if (!$("body-field").hidden && body.value) {
        options.headers = { "Content-Type": "application/json" };
        options.body = body.value;
    }
    const start = performance.now();
    try {
        const response = await fetch(url, options);
        const raw = await response.text();
        let display = raw || "(empty body)";
        if (raw && response.headers.get("content-type")?.includes("application/json")) {
            try { display = JSON.stringify(JSON.parse(raw), null, 2); } catch { /* Show the raw response. */ }
        }
        $("response").textContent = display;
        $("header-values").textContent = Array.from(response.headers, ([key, value]) => key + ": " + value).join("\n");
        $("headers").hidden = false;
        showStatus(`${response.status} ${response.statusText}`.trim(), response.ok ? "ok" : "error");
    } catch (error) {
        showStatus("Network error", "error");
        $("response").textContent = error.message;
    } finally {
        $("elapsed").textContent = Math.round(performance.now() - start) + " ms";
        $("send").disabled = false;
    }
});

const productID = new URLSearchParams(location.search).get("product");
if (productID !== null && /^\d+$/.test(productID)) {
    operation.value = "Products · Get by ID";
    selectOperation(productID);
    form.requestSubmit();
} else {
    selectOperation();
}
