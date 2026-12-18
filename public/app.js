
const $ = id => document.getElementById(id);
const dialog = document.querySelector("dialog");
const form = $("editor");
const money = new Intl.NumberFormat("en-KZ", { maximumFractionDigits: 2 });
const products = "products";
let resource = products;
let categories = new Map();
let page = 1;

let requestId = 0;
let timer, toastTimer;

function element(tag, text, style) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (style) node.className = style;
    return node;
}

function button(label, action) {
    const node = element("button", label);
    node.type = "button";
    node.onclick = action;
    return node;
}

async function api(path, method = "GET", body) {
    const response = await fetch("/api/" + path, {
        method,
        headers: body ? { "Content-Type": "application/json" } : {},
        body: JSON.stringify(body)
    });
    if (response.status === 204) return;
    const result = await response.json();
    if (!response.ok) {
        if (response.status === 409) throw new Error("Move the products in this category before deleting it.");
        throw new Error(result.details?.map(d => d.message).join(". ") || result.message || result.error);
    }
    return result;
}

async function all(path) {
    const records = [];
    for (let n = 1; ; n++) {
        const {data, pagination} = await api(`${path}?limit=200&page=${n}`);
        records.push(...data);
        if (n >= pagination.totalPages) return records;
    }
}

function categoryOptions(select, placeholder) {
    select.replaceChildren(new Option(placeholder, ""));
    for (const c of categories.values()) select.add(new Option(c.name, c.id));
}

let pendingSummary;
async function summary() {
    const [items, groups] = await Promise.all([all(products), all("categories")]);
    categories = new Map(groups.map(c => [c.id, c]));
    const previous = $("filter").value;
    categoryOptions($("filter"), "All categories");
    if (previous && categories.has(Number(previous))) $("filter").value = previous;
    $("total").textContent = items.length;
    $("units").textContent = items.reduce((sum, item) => sum + item.stock, 0);
    $("low").textContent = items.filter(item => item.stock <= 5).length;
    $("count").textContent = groups.length;
}

function card(item) {
    const product = resource === products;
    const article = element("article", undefined, "product");
    const subtitle = product
        ? item.brand + " · " + (categories.get(item.category)?.name ?? "Uncategorized")
        : "Category · #" + item.id;
    const heading = element("h3");
    const name = button(item.name, () => openRecord(item, "view"));
    name.className = "name";
    heading.append(name);
    article.append(element("small", subtitle), heading);
    if (!item.isActive) heading.append(element("small", "Inactive", "inactive"));
    if (product) {
        const stock = element("span", item.stock ? item.stock + " in stock" : "Sold out",
            item.stock <= 5 ? "limited" : "available");
        const line = element("div", undefined, "numbers");
        line.append(element("b", money.format(item.price) + " ₸"), stock);
        article.append(line);
    } else {
        article.append(element("p", item.description), element("small", item.keywords.join(", ")));
    }

    const actions = element("div", undefined, "product-actions");
    for (const [label, mode, style] of [["Edit", "edit", "secondary"], ["Delete", "delete", "danger"]]) {
        const action = button(label, () => openRecord(item, mode));
        action.className = style;
        action.setAttribute("aria-label", label + " " + item.name);
        actions.append(action);
    }
    const details = button("Details", () => openRecord(item, "view"));
    details.className = "details";
    details.setAttribute("aria-label", "Details " + item.name);
    actions.append(details);
    article.append(actions);
    return article;
}

async function load(refresh = false) {
    clearTimeout(timer);
    const current = ++requestId;
    const lowOnly = $("low-toggle").getAttribute("aria-pressed") === "true";
    const count = [$("filter").value, $("status").value, $("sort").value !== "id", $("direction").value !== "asc", lowOnly].filter(Boolean).length;
    $("toggle").textContent = count ? "Filters (" + count + ")" : "Filters";
    $("reset").disabled = !count && !$("search").value;
    $("feedback").textContent = "Loading…";
    $("prev").disabled = $("next").disabled = true;
    $("records").setAttribute("aria-busy", "true");
    $("range").textContent = $("page").textContent = "";
    try {
        if (refresh || !pendingSummary) pendingSummary = summary();
        await pendingSummary;
        if (current !== requestId) return;
        const query = new URLSearchParams({ sort: $("sort").value, order: $("direction").value, page, limit: $("limit").value });
        if ($("search").value.trim()) query.set("search", $("search").value.trim());
        if ($("status").value) query.set("isActive", $("status").value);
        if (resource === products && $("filter").value) query.set("category", $("filter").value);
        if (lowOnly) query.set("maxStock", "5");
        const {data, pagination} = await api(resource + "?" + query);
        if (current !== requestId) return;
        const {limit, totalItems, totalPages} = pagination;
        if (page > Math.max(1, totalPages)) {
            page = Math.max(1, totalPages);
            return load();
        }
        $("feedback").textContent = "";
        if (!data.length) {
            $("feedback").append("No matching " + resource + ". ", button("Reset filters", () => switchTab(resource)));
        }
        $("records").replaceChildren(...data.map(card));
        const start = (page - 1) * limit;
        $("range").textContent = totalItems ? `${start + 1}–${start + data.length} of ${totalItems} ${resource}` : "0 " + resource;
        $("page").textContent = page + " / " + Math.max(1, totalPages);
        $("prev").disabled = page === 1;
        $("next").disabled = page >= totalPages;
    } catch (err) {
        if (current !== requestId) return;
        $("records").replaceChildren();
        $("feedback").replaceChildren(err.message + " ", button("Retry", () => load(true)));
    } finally {
        if (current === requestId) $("records").removeAttribute("aria-busy");
    }
}

function switchTab(tab) {
    resource = tab;
    const isProduct = tab === products;
    for (const id of [products, "categories"]) $(id).setAttribute("aria-pressed", id === tab);
    $("add").textContent = isProduct ? "Add product" : "Add category";
    $("search").placeholder = "Search " + tab + "…";
    $("search").value = $("filter").value = $("status").value = "";
    $("category-filter").hidden = $("low-toggle").hidden = !isProduct;
    $("low-toggle").setAttribute("aria-pressed", "false");
    const sorts = {id: "ID", name: "Name", ...(isProduct && {price: "Price", stock: "Stock", brand: "Brand"}), createdAt: "Date added"};
    $("sort").replaceChildren(...Object.entries(sorts).map(([key, title]) => new Option(title, key)));
    $("direction").value = "asc";
    page = 1;
    load(true);
}

function editFields(item) {
    for (const id of ["common", resource === products ? "product" : "category", "extra"]) {
        $("fields").append($(id).content.cloneNode(true));
    }
    if (resource === products) categoryOptions(form.elements.category, "Select category");
    if (!item) return;
    for (const input of $("fields").querySelectorAll("[name]")) {
        const value = item[input.name];
        if (input.type === "checkbox") input.checked = value;
        else input.value = Array.isArray(value) ? value.join(", ") : value;
    }
}

function values() {
    const fields = form.elements;
    const data = {
        name: fields.name.value.trim(),
        keywords: fields.keywords.value.split(",").map(word => word.trim()).filter(Boolean),
        isActive: fields.isActive.checked
    };
    if (resource === products) {
        data.brand = fields.brand.value.trim();
        data.category = Number(fields.category.value);
        data.price = fields.price.valueAsNumber;
        data.stock = fields.stock.valueAsNumber;
    } else data.description = fields.description.value.trim();
    return data;
}

function details(item) {
    const list = element("dl", undefined, "wide");
    for (let [key, value] of Object.entries(item)) {
        if (key === "category") value = categories.get(value)?.name ?? value;
        if (key === "price") value = money.format(value) + " ₸";
        if (key === "isActive") value = value ? "Active" : "Inactive";
        if (key.endsWith("At")) value = new Date(value).toLocaleString();
        if (Array.isArray(value)) value = value.join(", ");
        list.append(element("dt", key.replace(/([A-Z])/g, " $1")), element("dd", value === "" ? "—" : value));
    }
    $("fields").append(list);
}

async function openRecord(record, mode) {
    const token = ++dialogVersion;
    const noun = resource === products ? "product" : "category";
    const path = record ? resource + "/" + record.id : resource;
    const deleting = mode === "delete";
    const viewing = mode === "view";
    $("title").textContent = viewing ? record.name : ({create:"Add", edit:"Edit", delete:"Delete"})[mode] + " " + noun;
    $("fields").replaceChildren();
    $("controls").replaceChildren();
    $("error").textContent = "";
    form.onsubmit = e => e.preventDefault();
    if (!dialog.open) dialog.showModal();
    if (mode === "create" && resource === products && !categories.size) {
        $("error").textContent = "Create a category first.";
        $("controls").append(button("Add category", () => {
            dialog.close();
            switchTab("categories");
            openRecord(null, "create");
        }));
        return;
    }
    let item = record;
    if (record && !deleting) {
        $("fields").textContent = "Loading…";
        try {
            item = await api(path);
            if (token !== dialogVersion || !dialog.open) return;
        } catch (err) {
            if (token === dialogVersion) $("error").textContent = err.message;
            return;
        } finally {
            if (token === dialogVersion) $("fields").replaceChildren();
        }
    }
    if (viewing) {
        details(item);
        if (resource === products) {
            const link = element("a", "View in API Explorer", "wide");
            link.href = "/explorer?product=" + encodeURIComponent(item.id);
            $("fields").append(link);
        }
        const edit = button("Edit " + noun, () => openRecord(item, "edit"));
        edit.className = "primary";
        $("controls").append(button(item.isActive ? "Deactivate" : "Activate",
            () => save(path, "PATCH", {isActive: !item.isActive}, item.name + " updated")), edit);
        return;
    }
    if (deleting) {
        $("fields").append(element("p", `Delete “${item.name}”? This cannot be undone.`, "wide"));
    } else {
        editFields(item);
        form.elements.name.focus();
    }
    const initial = deleting ? null : values();
    const submit = element("button", deleting ? "Delete" : item ? "Save changes" : "Add " + noun,
        deleting ? "danger" : "primary");
    submit.type = "submit";
    $("controls").append(button("Cancel", () => dialog.close()), submit);
    form.onsubmit = event => {
        event.preventDefault();
        if (deleting) return save(path, "DELETE", undefined, item.name + " deleted");
        const body = values();
        const message = body.name + (item ? " updated" : " added");
        if (item) {
            for (const key of Object.keys(body)) {
                if (JSON.stringify(body[key]) === JSON.stringify(initial[key])) delete body[key];
            }
            if (!Object.keys(body).length) return dialog.close();
        }
        save(path, item ? "PATCH" : "POST", body, message);
    };
}

async function save(path, method, body, message) {
    const buttons = dialog.querySelectorAll("button");
    buttons.forEach(b => b.disabled = true);
    $("error").textContent = "";
    try {
        await api(path, method, body);
        dialog.close();
        clearTimeout(toastTimer);
        $("toast").textContent = message;
        toastTimer = setTimeout(() => $("toast").textContent = "", 3200);
        if (method === "POST") {
            $("search").value = $("status").value = $("filter").value = "";
            $("low-toggle").setAttribute("aria-pressed", "false");
            $("sort").value = "id";
            $("direction").value = "desc";
            page = 1;
        }
        load(true);
    } catch (err) {
        $("error").textContent = err.message;
    } finally {
        buttons.forEach(b => b.disabled = false);
    }
}

let dialogVersion = 0;
dialog.oncancel = e => { if ($("close").disabled) e.preventDefault(); };
$("close").onclick = () => dialog.close();
$("add").onclick = () => openRecord(null, "create");
for (const tab of [products, "categories"]) $(tab).onclick = () => switchTab(tab);
function firstPage() {
    page = 1;
    load();
}
for (const key of ["filter", "status", "sort", "direction", "limit"]) $(key).onchange = firstPage;
$("search").oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(firstPage, 220);
};

$("toggle").onclick = () => {
    const expanded = $("toggle").getAttribute("aria-expanded") === "true";
    $("toggle").setAttribute("aria-expanded", String(!expanded));
};
$("low-toggle").onclick = () => {
    const active = $("low-toggle").getAttribute("aria-pressed") === "true";
    $("low-toggle").setAttribute("aria-pressed", String(!active));
    firstPage();
};
$("reset").onclick = () => switchTab(resource);
function changePage(delta) {
    page += delta;
    load();
    const filters = document.querySelector(".catalog-filters");
    if (filters.getBoundingClientRect().top < 0) filters.scrollIntoView();
}
$("prev").onclick = () => changePage(-1);
$("next").onclick = () => changePage(1);
switchTab(products);
