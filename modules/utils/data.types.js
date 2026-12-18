const types = {
    string: value =>
        typeof value === "string",

    nonEmptyString: value =>
        typeof value === "string" && value.trim().length > 0,

    number: value =>
        Number.isFinite(value),

    nonNegativeNumber: value =>
        Number.isFinite(value) && value >= 0,

    nonNegativeInteger: value =>
        Number.isSafeInteger(value) && value >= 0,

    boolean: value =>
        typeof value === "boolean",

    stringArray: value =>
        Array.isArray(value) &&
        value.every(v => typeof v === "string"),

    object: value =>
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value)
};

export default types;