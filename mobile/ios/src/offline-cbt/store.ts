import * as SecureStore from "expo-secure-store"
import type { SQLiteDatabase } from "expo-sqlite"
import { Platform } from "react-native"
import { readValue, removeValue, writeValue } from "../local"
import { decodePracticeCache, normalizePracticeAccount, updatePractice, withDownloadedPack,
  type PracticeChange, type PracticePack, type SavedPractice } from "./model"

const keyFor = (email: string) => "unibix:fuoye:offline-cbt:v1:" + email
const supportsOfflineAccount = Platform.OS === "android" || Platform.OS === "ios"
const markerKey = "unibix.fuoye.offline.cbt.account.v1"
const markerOptions = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }
let markerQueue: Promise<unknown> = Promise.resolve()
const writes = new Map<string, Promise<unknown>>()
const epochs = new Map<string, number>()

function enqueue<T>(key: string, task: () => Promise<T>): Promise<T> {
  const result = (writes.get(key) ?? Promise.resolve()).then(task)
  const tail = result.catch(() => {})
  writes.set(key, tail)
  void tail.then(() => { if (writes.get(key) === tail) writes.delete(key) })
  return result
}

function markerTask<T>(task: () => Promise<T>): Promise<T> {
  const result = markerQueue.then(task)
  markerQueue = result.catch(() => {})
  return result
}

/** Call only with the already verified campus profile, never a typed email. */
export function rememberOfflineCbtAccount(accountKey: string): Promise<void> {
  const email = normalizePracticeAccount(accountKey)
  if (!supportsOfflineAccount || !email) return Promise.resolve()
  return markerTask(() => SecureStore.setItemAsync(markerKey, email, markerOptions))
}

/** Used only for reading existing downloads on this device; not a login credential. */
export function readOfflineCbtAccount(): Promise<string | null> {
  if (!supportsOfflineAccount) return Promise.resolve(null)
  return markerTask(async () => normalizePracticeAccount(await SecureStore.getItemAsync(markerKey, markerOptions)))
}

export function clearOfflineCbtAccount(accountKey?: string): Promise<void> {
  if (!supportsOfflineAccount) return Promise.resolve()
  const email = accountKey === undefined ? undefined : normalizePracticeAccount(accountKey)
  if (email === null) return Promise.resolve()
  return markerTask(async () => {
    if (email === undefined || normalizePracticeAccount(await SecureStore.getItemAsync(markerKey, markerOptions)) === email) {
      await SecureStore.deleteItemAsync(markerKey, markerOptions)
    }
  })
}

export function openOfflineCbtStorage(db: SQLiteDatabase, accountKey: string) {
  const email = normalizePracticeAccount(accountKey)
  if (!email) throw new Error("Offline practice needs a campus profile")
  const key = keyFor(email)
  const epoch = epochs.get(key) ?? 0
  const stillCurrent = () => epoch === (epochs.get(key) ?? 0)
  const read = async () => decodePracticeCache(await readValue(db, key))
  const change = (fn: (current: SavedPractice[]) => SavedPractice[]) => enqueue(key, async () => {
    if (!stillCurrent()) throw new Error("Offline practice account changed")
    const all = await read()
    const next = fn(all)
    if (!stillCurrent()) throw new Error("Offline practice account changed")
    if (next !== all) await writeValue(db, key, JSON.stringify(next))
    return next
  })
  return {
    read: () => enqueue(key, async () => {
      if (!stillCurrent()) return []
      const data = await read()
      return stillCurrent() ? data : []
    }),
    acceptDownload: (pack: PracticePack) => change(all => withDownloadedPack(all, pack)),
    remove: (id: string) => change(all => all.filter(saved => saved.pack.id !== id)),
    update: (id: string, version: number, requested: PracticeChange) => change(all => {
      const current = all.find(saved => saved.pack.id === id && saved.pack.version === version)
      if (!current) throw new Error("Saved practice changed")
      const refreshed = updatePractice(current, requested)
      return current === refreshed ? all : all.map(saved => saved === current ? refreshed : saved)
    }),
  }
}

export async function hasOfflineCbt(db: SQLiteDatabase, accountKey: string): Promise<boolean> {
  const email = normalizePracticeAccount(accountKey)
  return email ? (await openOfflineCbtStorage(db, email).read()).length > 0 : false
}

export async function clearOfflineCbt(db: SQLiteDatabase, accountKey: string): Promise<void> {
  const email = normalizePracticeAccount(accountKey)
  if (!email) return
  const key = keyFor(email)
  // Prevent queued writes from a just-signed-out screen re-creating deleted records.
  epochs.set(key, (epochs.get(key) ?? 0) + 1)
  await Promise.all([clearOfflineCbtAccount(email), enqueue(key, () => removeValue(db, key))])
}
