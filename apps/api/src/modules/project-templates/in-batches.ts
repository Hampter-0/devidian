const BATCH = 500;

// The database takes a limited number of values at once.
export async function inBatches<Row>(rows: Row[], write: (batch: Row[]) => PromiseLike<unknown>) {
  for (let start = 0; start < rows.length; start += BATCH) {
    await write(rows.slice(start, start + BATCH));
  }
}
