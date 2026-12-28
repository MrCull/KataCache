export const runLimited = (jobs) => Promise.all(jobs.map((job) => job()))
