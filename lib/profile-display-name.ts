/** Private display fallback only. Never persist or publish a guessed legal name. */
export function suggestProfileName(email?: string | null): string | null {
  const address = email?.trim() ?? ""
  const at = address.lastIndexOf("@")
  if (at < 1 || address.indexOf("@") !== at || !address.slice(at + 1).includes(".")) return null
  const words = address.slice(0, at).split("+", 1)[0].normalize("NFKC")
    .match(/\p{L}[\p{L}\p{M}]*/gu)
    ?.filter(word => word.length > 1)
    .slice(0, 4)
  if (!words?.length) return null
  return words.map(word => word[0].toLocaleUpperCase("en") + word.slice(1).toLocaleLowerCase("en")).join(" ").slice(0, 64)
}
