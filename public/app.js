const filter = document.querySelector("#filter");
const productSearch = document.querySelector("#product-search");
const catalog = document.querySelector("#products");
const catalogError = document.querySelector("#catalog-error");
const form = document.querySelector("#product-form");
const productFields = document.querySelector("#product-fields");
form.prepend(productFields.content.cloneNode(true));
const categorySelect = form.elements.category;
categorySelect.id = "category";
const productStatus = document.querySelector("#product-status");
const message = document.querySelector("#form-message");
const categoryForm = document.querySelector("#category-form");
const categoryFields = document.querySelector("#category-fields");
categoryForm.prepend(categoryFields.content.cloneNode(true));
const categoryList = document.querySelector("#category-list");
const categoryListStatus = document.querySelector("#category-list-status");
const categoryMessage = document.querySelector("#category-message");
const categories = new Map();
let requestNumber = 0;
let searchTimer;

async function request(url, options) {
    const response = await fetch(url, options);
    if (response.status === 204) return;
    const data = await response.json();
    if (!response.ok) {
        const error = new Error(data.error || "Request failed");
        error.status = response.status;
        throw error;
    }
    return data;
}

function categorySelects() {
    return [filter, categorySelect, ...catalog.querySelectorAll("select[name=category]")];
}

function showCategory(category) {
    categories.set(category.id, category);
    for (const select of categorySelects()) {
        const option = select.querySelector(`option[value="${category.id}"]`);
        if (option) option.textContent = category.name;
        else select.add(new Option(category.name, category.id));
    }
    for (const label of catalog.querySelectorAll(`[data-category-id="${category.id}"]`)) {
        label.textContent = category.name;
    }
    const row = categoryList.querySelector(`[data-id="${category.id}"]`);
    const updated = categoryRow(category);
    if (row) row.replaceWith(updated);
    else categoryList.append(updated);
    return updated;
}

function parseKeywords(value) {
    return value.split(",").map(keyword => keyword.trim()).filter(Boolean);
}

function productValues(productForm) {
    const fields = productForm.elements;
    return {
        name: fields.name.value,
        brand: fields.brand.value,
        price: fields.price.valueAsNumber,
        stock: fields.stock.valueAsNumber,
        category: Number(fields.category.value),
        isActive: fields.isActive.checked,
        keywords: parseKeywords(fields.keywords.value)
    };
}

function actionButton(label, className) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    return button;
}

function editProduct(card, product, actions) {
    const editor = document.createElement("form");
    editor.className = "product-editor";
    editor.setAttribute("aria-label", `Edit ${product.name}`);
    editor.append(productFields.content.cloneNode(true));
    const fields = editor.elements;
    for (const category of categories.values()) {
        fields.category.add(new Option(category.name, category.id));
    }
    for (const key of ["name", "brand", "price", "stock", "category"]) {
        fields[key].value = product[key];
    }
    fields.price.step = "any";
    fields.isActive.checked = product.isActive;
    fields.keywords.value = product.keywords.join(", ");
    attachEditor(card, actions, editor, productValues, `/api/products/${product.id}`, async updated => {
        productStatus.textContent = `${updated.name} updated.`;
        await loadProducts();
    });
}

function attachEditor(card, actions, editor, readValues, path, onSaved) {
    const initial = readValues(editor);
    const save = actionButton("Save changes", "save");
    save.type = "submit";
    const cancel = actionButton("Cancel", "secondary");
    const buttons = document.createElement("div");
    buttons.className = "product-actions";
    buttons.append(save, cancel);
    const error = document.createElement("small");
    error.className = "error";
    error.setAttribute("role", "alert");
    editor.append(buttons, error);
    actions.hidden = true;
    card.append(editor);
    editor.elements.name.focus();

    function closeEditor() {
        editor.remove();
        actions.hidden = false;
        actions.firstElementChild.focus();
    }
    cancel.addEventListener("click", closeEditor);
    editor.addEventListener("submit", async event => {
        event.preventDefault();
        if (save.disabled) return;
        const changes = {};
        for (const [key, value] of Object.entries(readValues(editor))) {
            if (JSON.stringify(value) !== JSON.stringify(initial[key])) changes[key] = value;
        }
        if (!Object.keys(changes).length) return closeEditor();
        save.disabled = cancel.disabled = true;
        error.textContent = "";
        try {
            const updated = await request(path, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(changes)
            });
            editor.remove();
            actions.hidden = false;
            await onSaved(updated);
        } catch (err) {
            error.textContent = err.message;
        } finally {
            save.disabled = cancel.disabled = false;
        }
    });
}

function categoryValues(form) {
    const fields = form.elements;
    return {
        name: fields.name.value.trim(),
        description: fields.description.value.trim(),
        keywords: parseKeywords(fields.keywords.value),
        isActive: fields.isActive.checked
    };
}

function categoryRow(category) {
    const row = document.createElement("li");
    row.dataset.id = category.id;
    const title = document.createElement("h3");
    title.textContent = category.name;
    const description = document.createElement("p");
    description.textContent = category.description;
    const meta = document.createElement("small");
    meta.textContent = [category.isActive ? "Active" : "Inactive", ...category.keywords].join(" · ");
    const actions = document.createElement("div");
    actions.className = "product-actions";
    const edit = actionButton("Edit", "secondary");
    const remove = actionButton("Delete", "danger");
    actions.append(edit, remove);
    const error = document.createElement("p");
    error.className = "error";
    error.setAttribute("role", "alert");
    row.append(title, description, meta, actions, error);
    const path = `/api/categories/${category.id}`;
    edit.addEventListener("click", () => {
        error.textContent = "";
        const editor = document.createElement("form");
        editor.className = "category-editor";
        editor.setAttribute("aria-label", `Edit ${category.name}`);
        editor.append(categoryFields.content.cloneNode(true));
        const fields = editor.elements;
        fields.name.value = category.name;
        fields.description.value = category.description;
        fields.keywords.value = category.keywords.join(", ");
        fields.isActive.checked = category.isActive;
        attachEditor(row, actions, editor, categoryValues, path, updated => {
            showCategory(updated).querySelector("button").focus();
            categoryListStatus.textContent = `${updated.name} updated.`;
        });
    });
    remove.addEventListener("click", async () => {
        if (!window.confirm(`Delete category “${category.name}”?`)) return;
        edit.disabled = remove.disabled = true;
        error.textContent = "";
        try {
            await request(path, { method: "DELETE" });
            const resetFilter = filter.value === String(category.id);
            categories.delete(category.id);
            for (const select of categorySelects()) {
                const selected = select.value === String(category.id);
                select.querySelector(`option[value="${category.id}"]`)?.remove();
                if (selected) select.value = "";
            }
            row.remove();
            categoryListStatus.textContent = categories.size ? `${category.name} deleted.` : "No categories yet.";
            if (resetFilter) await loadProducts();
        } catch (err) {
            error.textContent = err.status === 409
                ? "This category contains products. Move them to another category before deleting it."
                : err.message;
        } finally {
            edit.disabled = remove.disabled = false;
        }
    });
    return row;
}

function renderProducts(products) {
    const editing = new Map();
    for (const editor of catalog.querySelectorAll(".product-editor")) {
        const card = editor.closest(".product");
        editing.set(card.dataset.id, card);
    }
    catalog.replaceChildren();
    if (!products.length) {
        catalog.textContent = "No products found.";
        return;
    }
    for (const product of products) {
        const existing = editing.get(String(product.id));
        if (existing) {
            catalog.append(existing);
            continue;
        }
        const card = document.createElement("article");
        card.className = "product";
        card.dataset.id = product.id;
        const brand = document.createElement("small");
        const categoryLabel = document.createElement("span");
        categoryLabel.dataset.categoryId = product.category;
        categoryLabel.textContent = categories.get(product.category)?.name ?? "Uncategorized";
        brand.append(product.brand + " · ", categoryLabel);
        const name = document.createElement("h3");
        name.textContent = product.name;
        const price = document.createElement("p");
        price.className = "price";
        price.textContent = new Intl.NumberFormat("en-KZ", { style: "currency", currency: "KZT", maximumFractionDigits: 2 }).format(product.price);
        const stock = document.createElement("small");
        stock.textContent = `${product.stock} in stock${product.isActive ? "" : " · Inactive"}`;
        const details = document.createElement("a");
        details.href = `/explorer?product=${encodeURIComponent(product.id)}`;
        details.textContent = `View API · #${product.id}`;
        const actions = document.createElement("div");
        actions.className = "product-actions";
        const edit = actionButton("Edit", "secondary");
        const remove = actionButton("Delete", "danger");
        edit.addEventListener("click", () => editProduct(card, product, actions));
        remove.addEventListener("click", async () => {
            if (!window.confirm(`Delete “${product.name}” from the catalog?`)) return;
            edit.disabled = remove.disabled = true;
            try {
                await request(`/api/products/${product.id}`, { method: "DELETE" });
                card.remove();
                productStatus.textContent = `${product.name} deleted.`;
                await loadProducts();
            } catch (error) {
                catalogError.textContent = error.message;
            } finally {
                edit.disabled = remove.disabled = false;
            }
        });
        actions.append(edit, remove);
        card.append(brand, name, price, stock, details, actions);
        catalog.append(card);
    }
}

async function loadProducts() {
    clearTimeout(searchTimer);
    const current = ++requestNumber;
    catalogError.textContent = "";
    try {
        const query = new URLSearchParams();
        const name = productSearch.value.trim();
        if (name) query.set("name", name);
        if (filter.value) query.set("category", filter.value);
        const products = await request(query.size ? `/api/products?${query}` : "/api/products");
        if (current === requestNumber) renderProducts(products);
    } catch (error) {
        if (current === requestNumber) catalogError.textContent = error.message;
    }
}

filter.addEventListener("change", loadProducts);
productSearch.addEventListener("input", () => {
    ++requestNumber;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadProducts, 150);
});
categoryForm.addEventListener("submit", async event => {
    event.preventDefault();
    const saveCategory = categoryForm.querySelector("[type=submit]");
    if (saveCategory.disabled) return;
    saveCategory.disabled = true;
    categoryMessage.textContent = "";
    try {
        const category = await request("/api/categories", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(categoryValues(categoryForm))
        });
        showCategory(category);
        categoryListStatus.textContent = "";
        categorySelect.value = String(category.id);
        categoryForm.reset();
        categoryMessage.className = "success";
        categoryMessage.textContent = `Category “${category.name}” added.`;
    } catch (error) {
        categoryMessage.className = "error";
        categoryMessage.textContent = error.message;
    } finally {
        saveCategory.disabled = false;
    }
});

form.addEventListener("submit", async event => {
    event.preventDefault();
    const submit = form.querySelector("button");
    submit.disabled = true;
    message.textContent = "";
    try {
        const product = await request("/api/products", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(productValues(form))
        });
        message.className = "success";
        message.textContent = `${product.name} added successfully.`;
        form.reset();
        filter.value = String(product.category);
        if (!product.name.toLowerCase().includes(productSearch.value.trim().toLowerCase())) {
            productSearch.value = "";
        }
        await loadProducts();
    } catch (error) {
        message.className = "error";
        message.textContent = error.message;
    } finally {
        submit.disabled = false;
    }
});

async function init() {
    try {
        const records = await request("/api/categories");
        records.forEach(showCategory);
        if (!categories.size) categoryListStatus.textContent = "No categories yet.";
    } catch (error) {
        categoryListStatus.textContent = error.message;
        message.className = "error";
        message.textContent = error.message;
    }
    await loadProducts();
}

init();
