export function parseListingPrice(input: string): number | null {
  const value = input.trim()
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value)) return null

  const price = Number(value.replace(/,/g, ""))
  return Number.isSafeInteger(price) && price >= 1 && price <= 1_000_000 ? price : null
}
