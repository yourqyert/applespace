class Product {
    constructor({
                    id,
                    name,
                    brand,
                    price,
                    stock,
                    category,
                    isActive = true,
                    keywords = [],
                    createdAt = new Date().toISOString(),
                    lastEditAt = createdAt
                }) {
        this.id = id;
        this.name = name;
        this.brand = brand;
        this.price = price;
        this.stock = stock;
        this.category = category;
        this.isActive = isActive;
        this.keywords = keywords;
        this.createdAt = createdAt;
        this.lastEditAt = lastEditAt;
    }
}

export default Product;