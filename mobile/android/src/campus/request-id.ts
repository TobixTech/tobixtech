// Scoped by the server to the signed-in account. This is a retry reference, not a credential.
export function newRequestId() {
  return globalThis.crypto?.randomUUID?.() ?? "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, character => {
    const value = Math.floor(Math.random() * 16)
    return (character === "x" ? value : (value & 3) | 8).toString(16)
  })
}
