/**
 * Chat moderation for the student <-> lister conversation.
 *
 * The whole point of Tobix is that money stays IN the platform (escrow until
 * inspection). A dishonest lister might try to pull a student off-platform
 * ("just send the money to my GTBank account"). This module scans outgoing
 * messages and blocks anything that looks like an attempt to take the deal
 * (or payment) outside Tobix.
 *
 * It is intentionally conservative: it blocks the message and shows the sender
 * a clear reason, rather than silently shadow-dropping it.
 */

export type ModerationResult =
  | { ok: true }
  | { ok: false; reason: string; category: "off_platform_payment" | "contact_share" | "bank_details" }

// Nigerian banks / fintechs commonly named when someone asks for a transfer.
const BANK_TERMS = [
  "gtbank", "gtb", "guaranty trust", "access bank", "zenith", "uba", "first bank",
  "firstbank", "fidelity", "fcmb", "sterling", "wema", "union bank", "polaris",
  "stanbic", "ecobank", "keystone", "unity bank", "heritage", "jaiz",
  "opay", "palmpay", "moniepoint", "kuda", "monie", "carbon", "fairmoney",
  "paga", "vfd", "providus", "globus", "premium trust", "moneypoint",
]

// Phrases that signal "pay me directly / leave the platform".
const OFF_PLATFORM_PHRASES = [
  "pay to my account", "pay into my account", "send to my account",
  "send the money to", "send money to my", "transfer to my account",
  "transfer to this account", "pay me directly", "pay directly to",
  "my account number", "account number is", "acct number", "acct no",
  "send it to my", "pay outside", "don't use the platform", "dont use the platform",
  "outside the platform", "outside tobix", "without tobix", "skip the platform",
  "pay me cash", "cash payment to me", "use my account", "my opay", "my palmpay",
  "my moniepoint", "my kuda", "chat me on whatsapp", "message me on whatsapp",
  "call my number", "add me on whatsapp", "let's talk outside", "lets talk outside",
]

const CONTACT_PHRASES = [
  "my number is", "my whatsapp is", "whatsapp me on", "call me on", "reach me on",
]

// 10-digit NUBAN account numbers (allow optional spaces between groups).
const ACCOUNT_NUMBER_REGEX = /\b(\d[\s-]?){10,}\b/

function normalise(text: string): string {
  return text
    .toLowerCase()
    // collapse leet/spacing tricks: "a c c o u n t" -> "account"
    .replace(/[.\-_*]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export function moderateMessage(raw: string): ModerationResult {
  const text = normalise(raw)

  // 1. Bank / fintech name + an account-number-like digit run = almost certainly
  //    an off-platform payment request.
  const mentionsBank = BANK_TERMS.some((b) => text.includes(b))
  const looksLikeAccountNo = ACCOUNT_NUMBER_REGEX.test(text.replace(/\s/g, ""))

  if (mentionsBank && looksLikeAccountNo) {
    return {
      ok: false,
      category: "bank_details",
      reason:
        "This message was blocked because it looks like bank details. All payments must go through Tobix escrow so you stay protected.",
    }
  }

  // 2. Explicit off-platform payment phrases.
  if (OFF_PLATFORM_PHRASES.some((p) => text.includes(p))) {
    return {
      ok: false,
      category: "off_platform_payment",
      reason:
        "This message was blocked. Keep all payments on Tobix — paying outside the platform removes your escrow protection and is against our rules.",
    }
  }

  // 3. A bare 10+ digit account number with no context is still risky.
  if (looksLikeAccountNo && mentionsBank) {
    return {
      ok: false,
      category: "bank_details",
      reason: "This message was blocked because it appears to contain account details.",
    }
  }

  // 4. Sharing direct contact to move off-platform.
  if (CONTACT_PHRASES.some((p) => text.includes(p))) {
    return {
      ok: false,
      category: "contact_share",
      reason:
        "Sharing direct contact details is discouraged. Please keep the conversation and payment on Tobix until inspection is complete.",
    }
  }

  return { ok: true }
}
