class Category {
    constructor({
                    id,
                    name,
                    description,
                    isActive = true,
                    keywords = [],
                    createdAt = new Date().toISOString(),
                    lastEditAt = createdAt
                }) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.isActive = isActive;
        this.keywords = keywords;
        this.createdAt = createdAt;
        this.lastEditAt = lastEditAt;
    }
}

export default Category;