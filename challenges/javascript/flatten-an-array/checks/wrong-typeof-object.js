export const flatten = (values) => values.flatMap((value) => (typeof value === 'object' ? flatten(value) : [value]))
