export const flatten = (values) => values.flatMap((value) => (Array.isArray(value) ? flatten(value) : [value]))
