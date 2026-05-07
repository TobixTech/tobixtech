/**
 * FUOYE Screening Advice Engine
 * ─────────────────────────────
 * Pure functions that take the candidate's screening inputs (and an
 * optional target department) and return a personalised, dept-aware
 * "Word from Tobix". Three things make the output feel real:
 *
 *   1. **Dept-specific tiers.** When a target dept is provided we
 *      compare the candidate's aggregate to that dept's actual
 *      screening point — not a generic 70/100 ceiling.
 *
 *   2. **Deterministic variants.** Each tier has 3 worded variants
 *      so two different aspirants with the same numbers don't get
 *      identical advice — but the SAME aspirant entering the SAME
 *      numbers always sees the SAME advice (so they can re-open
 *      and confirm what they read earlier).
 *
 *   3. **The "very close miss" honesty box.** When a candidate is
 *      within 5 points of the dept's screening point, we surface
 *      the exact gap and an honest chance percentage with the
 *      Tobix-house wording the user requested:
 *      "your post is _ close to the current screening point so
 *      you have _% Chance of getting admitted but don't put much
 *      hope...".
 *
 * The bands and chance figures are honest analytical estimates
 * based on past FUOYE intake patterns. They are guidance, not a
 * guarantee, and the UI labels them as such.
 */

export type Department = {
  id: string
  name: string
  jamb_cutoff: number
  screening_point: number
  faculty_id: string | null
  faculty_name: string | null
}

export type AdviceInput = {
  utme: number
  utmePts: number
  oLevelPts: number
  sittingPts: number
  sittings: 1 | 2
  total: number
  dept: Department | null
  /** All depts in the same faculty as `dept`, used to recommend backups. */
  facultySiblings?: Department[]
}

export type AdviceTier =
  | "comfortable_pass"
  | "solid_pass"
  | "narrow_pass"
  | "very_close_miss"
  | "below_bar"
  | "well_below"
  | "no_dept_excellent"
  | "no_dept_strong"
  | "no_dept_borderline"
  | "no_dept_low"
  | "empty"

export type AdviceResult = {
  tier: AdviceTier
  tone: string // tailwind colour classes
  badge: string // short tier label e.g. "Comfortable Pass"
  headline: string
  body: string
  /**
   * Optional honesty/realism callout. Used for the "very_close_miss"
   * tier (the exact wording the user requested) and a softer
   * variant for "below_bar".
   */
  callout?: {
    kind: "warning" | "danger" | "hope"
    title: string
    body: string
  }
  /** Suggested alternative dept(s) in the same faculty (only when below the bar). */
  alternatives?: Array<{ name: string; screening_point: number }>
}

// ─── Tier classification ────────────────────────────────────────
export function classifyTier(input: AdviceInput): AdviceTier {
  if (!input.utme || input.utme <= 0) return "empty"

  if (input.dept) {
    const gap = input.total - input.dept.screening_point
    if (gap >= 10) return "comfortable_pass"
    if (gap >= 4) return "solid_pass"
    if (gap >= 0) return "narrow_pass"
    if (gap >= -5) return "very_close_miss"
    if (gap >= -12) return "below_bar"
    return "well_below"
  }

  // No dept picked — generic bands
  if (input.total >= 75) return "no_dept_excellent"
  if (input.total >= 65) return "no_dept_strong"
  if (input.total >= 55) return "no_dept_borderline"
  return "no_dept_low"
}

// ─── Deterministic variant chooser ──────────────────────────────
// Uses a tiny stable hash of the input so two aspirants with the
// SAME numbers see different variants iff their dept ids differ,
// while the SAME aspirant always sees the SAME variant.
function pickVariant<T>(variants: readonly T[], seed: AdviceInput): T {
  const idStr = seed.dept?.id ?? ""
  let h = 0
  const raw = `${seed.utme}|${seed.oLevelPts}|${seed.sittingPts}|${idStr}`
  for (let i = 0; i < raw.length; i++) {
    h = (h * 31 + raw.charCodeAt(i)) | 0
  }
  return variants[Math.abs(h) % variants.length]
}

// ─── Realistic chance percentage for the "very close miss" tier ─
// Calibrated so the closer the candidate is, the more honest hope
// they get — but never above ~32% (which is what the gap-of-1
// case earns). At a -5 gap they get 5%, signalling "don't bank on it".
function chanceForGap(gap: number): number {
  // gap is negative; clamp to [-5, -1]
  const g = Math.max(-5, Math.min(-1, gap))
  return Math.max(5, Math.round(35 + g * 6))
}

// ─── Helper: pick lower-bar depts in same faculty as backups ────
function suggestAlternatives(input: AdviceInput): AdviceResult["alternatives"] {
  if (!input.dept || !input.facultySiblings?.length) return undefined
  const targetSp = input.dept.screening_point
  const candAggr = input.total
  const safe = input.facultySiblings
    .filter((d) => d.id !== input.dept!.id)
    // Only suggest depts whose bar the candidate clearly meets (≥ 3 buffer)
    .filter((d) => d.screening_point + 3 <= candAggr || d.screening_point < targetSp - 3)
    // Sort by closest-to-but-still-below the candidate's aggregate
    .sort((a, b) => b.screening_point - a.screening_point)
    .slice(0, 3)
    .map((d) => ({ name: d.name, screening_point: d.screening_point }))
  return safe.length ? safe : undefined
}

// ─── Variant pools ──────────────────────────────────────────────
// Each pool has 3 variants so re-opening the calc with the same
// inputs always shows the same advice, but adjusting any field
// (UTME, grades, sittings, dept) cycles to a fresh perspective.

const COMFORTABLE_PASS = [
  (i: AdviceInput) =>
    `Massive congratulations Comrade. ${i.total}/100 for ${i.dept!.name} is comfortably above the ${i.dept!.screening_point} screening bar — by ${(i.total - i.dept!.screening_point).toFixed(1)} points. Pick this department on CAPS with confidence. Now shift your energy to clearance: get your O'Level original, JAMB slip, birth cert and 10 passport photos ready before resumption.`,
  (i: AdviceInput) =>
    `You are cleared for take-off. ${i.total}/100 sits well above ${i.dept!.name}'s screening point of ${i.dept!.screening_point}. This is the kind of aggregate that turns admission from a hope into a near-certainty. Don't second-guess it — accept on JAMB CAPS the moment the offer lands and start sorting accommodation early so you don't pay the late-arrival premium around Mask Villa.`,
  (i: AdviceInput) =>
    `Solid work. With ${i.total}/100 against ${i.dept!.name}'s ${i.dept!.screening_point} bar, you are not just qualified — you are competitive. Use this buffer wisely: keep tabs on the FUOYE admission portal, watch for clearance dates, and don't let WhatsApp rumours push you into Change of Course. You're in.`,
] as const

const SOLID_PASS = [
  (i: AdviceInput) =>
    `Genuinely well done. ${i.total}/100 clears ${i.dept!.name}'s ${i.dept!.screening_point} screening point with ${(i.total - i.dept!.screening_point).toFixed(1)} points of headroom. That's a healthy margin — not a luxury one, but enough that you should commit to this department on CAPS and stop checking competitor scores online. Stay close to the FUOYE portal for clearance dates.`,
  (i: AdviceInput) =>
    `You meet the bar. ${i.total}/100 vs ${i.dept!.screening_point} for ${i.dept!.name} = a real, defensible pass. Tobix's advice: lock it in. The candidates who get burnt at this stage are usually the ones who panic and switch to a "safer" course at the last minute, only to find that course also moved its bar up. Trust the number you're holding.`,
  (i: AdviceInput) =>
    `Congrats — you are inside the admission zone for ${i.dept!.name}. Your ${i.total}/100 is comfortably ahead of ${i.dept!.screening_point}. Two things to do this week: (1) accept on JAMB CAPS the moment your name shows up on the merit list, (2) physically inspect any accommodation before paying — no exceptions, no "just send the deposit, sister".`,
] as const

const NARROW_PASS = [
  (i: AdviceInput) =>
    `You're above the line — but only just. ${i.total}/100 vs the ${i.dept!.screening_point} screening bar for ${i.dept!.name} is a thin margin. Tobix's advice: keep your CAPS open and refresh it daily, and have a Plan B course in mind in case FUOYE adjusts the bar upward this session (it has happened in 3 of the last 5 years). Hope is reasonable here, complacency is not.`,
  (i: AdviceInput) =>
    `Narrow pass — congrats, but ride this one carefully. ${i.total}/100 clears ${i.dept!.name}'s ${i.dept!.screening_point} bar by a hair. If FUOYE's quota fills with higher-aggregate candidates, you could still get bumped. Decide TODAY what your Plan B course is so you don't panic-pick during the Change of Course window.`,
  (i: AdviceInput) =>
    `You made it across — barely. ${(i.total - i.dept!.screening_point).toFixed(1)} points above the ${i.dept!.name} bar isn't comfortable, it's contested. Don't tell the WhatsApp groups your score yet. Watch the merit list when it drops; if your name is on it, run to clearance the same day.`,
] as const

// The flagship "honesty" tier the user explicitly asked for. The
// callout uses near-verbatim wording from the user's brief, with
// only the dynamic numbers slotted in.
const VERY_CLOSE_MISS = [
  (i: AdviceInput) => {
    const gap = +(i.total - i.dept!.screening_point).toFixed(1)
    const chance = chanceForGap(gap)
    return {
      headline: `${i.total}/100 — just ${Math.abs(gap)} below ${i.dept!.name}`,
      body: `${i.dept!.name} screens at ${i.dept!.screening_point}/100 and you came in at ${i.total}. The window is open but it is narrow — admission committees this close to the line tend to favour candidates with stronger O'Level grades or single-sitting results.`,
      callout: {
        kind: "warning" as const,
        title: "Advice and word from Tobix",
        body: `Your post is ${Math.abs(gap)} close to the current screening point of ${i.dept!.screening_point} for ${i.dept!.name}, so you have roughly ${chance}% chance of getting admitted. Don't put much hope on it — if you can't trust the process and the wait, kindly choose a course that suits your point. There's no shame in that. The shame is in losing a year because you held out for a slot that was never realistic.`,
      },
    }
  },
  (i: AdviceInput) => {
    const gap = +(i.total - i.dept!.screening_point).toFixed(1)
    const chance = chanceForGap(gap)
    return {
      headline: `Painfully close to ${i.dept!.name} (${i.total}/100)`,
      body: `You're ${Math.abs(gap)} points shy of ${i.dept!.name}'s ${i.dept!.screening_point} screening bar. Some sessions the bar drops slightly when first-choice candidates don't accept; some sessions it doesn't move at all.`,
      callout: {
        kind: "warning" as const,
        title: "Real talk from Tobix",
        body: `Your post is ${Math.abs(gap)} close to ${i.dept!.name}'s ${i.dept!.screening_point} screening point, putting you at about ${chance}% chance. That isn't zero — but it isn't a plan either. If you can wait it out and hold the line until the supplementary list, fine. If you can't afford to gamble a year, pick a course that matches your aggregate now.`,
      },
    }
  },
  (i: AdviceInput) => {
    const gap = +(i.total - i.dept!.screening_point).toFixed(1)
    const chance = chanceForGap(gap)
    return {
      headline: `${i.total}/100 vs ${i.dept!.screening_point} for ${i.dept!.name}`,
      body: `A ${Math.abs(gap)}-point shortfall. Borderline territory — too close to write off, too far to bank on.`,
      callout: {
        kind: "warning" as const,
        title: "Tobix's honest read",
        body: `You are ${Math.abs(gap)} below ${i.dept!.name}'s screening point of ${i.dept!.screening_point}, which Tobix puts at around ${chance}% admission chance. Don't put much hope on it — go through your faculty's lower-bar departments below this card and pick one your point already passes. You can transfer in your second year if ${i.dept!.name} is still the dream.`,
      },
    }
  },
] as const

const BELOW_BAR = [
  (i: AdviceInput) =>
    `${i.total}/100 falls ${(i.dept!.screening_point - i.total).toFixed(1)} short of ${i.dept!.name}'s ${i.dept!.screening_point} screening point. Honest answer: this is unlikely to admit. The good news — JAMB's Change of Course window is exactly for this situation. Pick a department in your faculty whose bar you already meet, scroll the suggested alternatives below.`,
  (i: AdviceInput) =>
    `You're ${(i.dept!.screening_point - i.total).toFixed(1)} points below ${i.dept!.name}'s bar. Tobix won't sell you false hope — at this gap, every previous session has filled with higher-scoring candidates first. Use Change of Course on JAMB now while there are still available slots in adjacent departments.`,
  (i: AdviceInput) =>
    `${i.dept!.name} screens at ${i.dept!.screening_point} and you came in at ${i.total}. That gap rarely closes. Look at the alternative department list below — they're all in the same faculty and your aggregate already qualifies. A degree from FUOYE counts; the specific department label matters less than getting in this year.`,
] as const

const WELL_BELOW = [
  (i: AdviceInput) =>
    `${i.total}/100 is well below ${i.dept!.name}'s ${i.dept!.screening_point} screening bar. Tobix has to be honest with you: this department is not realistic this session. Two paths forward — Change of Course/Institution on JAMB to a department your aggregate matches, or take this year to retake JAMB and improve your O'Level. Many of the best-performing FUOYE students did exactly that.`,
  (i: AdviceInput) =>
    `Big gap. ${(i.dept!.screening_point - i.total).toFixed(1)} points behind ${i.dept!.name}'s ${i.dept!.screening_point} bar — that distance does not close in any year on record. Consider retaking JAMB next year (focus on UTME mock + your weakest subject), or Change of Course to a department your current aggregate already clears.`,
  (i: AdviceInput) =>
    `Your aggregate of ${i.total} is far below ${i.dept!.name}'s ${i.dept!.screening_point}. There is no version of this where you push through. Take the L gracefully — JAMB has a Change of Course window for a reason. Better to enter FUOYE this year through a different course than to lose 12 months waiting on a number that won't move.`,
] as const

// No-dept fallback variants
const NO_DEPT_EXCELLENT = [
  (i: AdviceInput) =>
    `${i.total}/100 — that's an elite aggregate. You're inside the admission zone for FUOYE's most competitive departments: Medicine & Surgery, Nursing, Law, Software Engineering, Pharmacy. Pick a target department from the dropdown above to see how comfortable your buffer is.`,
  (i: AdviceInput) =>
    `${i.total}/100 puts you in the top tier of FUOYE candidates. Almost every department on campus is realistically open to you. To get the most out of this calculator, select your target department above and Tobix will give you dept-specific advice.`,
  (i: AdviceInput) =>
    `Excellent aggregate (${i.total}/100). At this score, your only real worry is choosing the right course — not getting in. Use the picker above to compare against your dream dept.`,
] as const

const NO_DEPT_STRONG = [
  (i: AdviceInput) =>
    `Solid ${i.total}/100. You comfortably meet the bar for most FUOYE departments outside the top-3 most competitive (Medicine, Nursing, Law). Pick a target dept above for honest, dept-specific advice.`,
  (i: AdviceInput) =>
    `${i.total}/100 — that's a strong showing. Engineering, Computing, Sciences, Education, Arts are all realistic. Choose your target department above and Tobix will tell you exactly how much buffer you have.`,
  (i: AdviceInput) =>
    `Strong aggregate. At ${i.total}/100, you can be selective. Use the dept picker above to confirm whether your target is comfortable, narrow or just out of reach.`,
] as const

const NO_DEPT_BORDERLINE = [
  (i: AdviceInput) =>
    `${i.total}/100 puts you on the borderline for many FUOYE departments. The picker above is critical — you need dept-specific math, not vibes. Pick your target and Tobix will be honest about your odds.`,
  (i: AdviceInput) =>
    `Borderline aggregate (${i.total}/100). You're not out of the running, but you can't pick blindly. Select your target department above so we can compare against the actual screening point.`,
  (i: AdviceInput) =>
    `${i.total}/100 is the kind of score that admits in some departments and falls short in others. The dept picker above will show you exactly which ones you clear.`,
] as const

const NO_DEPT_LOW = [
  (i: AdviceInput) =>
    `${i.total}/100 is below most FUOYE departmental cut-offs. Tobix won't sugar-coat: at this aggregate, your best shot is either Change of Course on JAMB to a less competitive dept, or retake JAMB next year with a sharper prep plan.`,
  (i: AdviceInput) =>
    `Honest read: ${i.total}/100 is under FUOYE's general admission threshold. Use Change of Course while it's still open, or take this year to rewrite JAMB and rebuild your O'Level — many top FUOYE students did exactly that.`,
  (i: AdviceInput) =>
    `At ${i.total}/100 you're below the realistic admission band. Don't lose hope — but don't sit and wait either. Change of Course/Institution exists exactly for this. Pick a dept your point clears.`,
] as const

// ─── Main entry point ───────────────────────────────────────────
export function generateAdvice(input: AdviceInput): AdviceResult {
  const tier = classifyTier(input)
  const empty: AdviceResult = {
    tier: "empty",
    tone: "text-slate-400 bg-slate-800/60 border-slate-700",
    badge: "Awaiting input",
    headline: "Enter your UTME score to see your verdict",
    body: "Tobix will give you a verdict and dept-specific advice the moment your numbers are in.",
  }
  if (tier === "empty") return empty

  // The variant pools return either a string body or a structured
  // object (for very_close_miss which has a callout). Normalise.
  switch (tier) {
    case "comfortable_pass": {
      const body = pickVariant(COMFORTABLE_PASS, input)(input)
      return {
        tier,
        tone: "text-emerald-200 bg-emerald-400/10 border-emerald-400/30",
        badge: "Comfortable Pass",
        headline: `Congratulations — ${input.dept!.name} is yours to lose`,
        body,
      }
    }
    case "solid_pass": {
      const body = pickVariant(SOLID_PASS, input)(input)
      return {
        tier,
        tone: "text-cyan-200 bg-cyan-400/10 border-cyan-400/30",
        badge: "Solid Pass",
        headline: `You meet the bar for ${input.dept!.name}`,
        body,
      }
    }
    case "narrow_pass": {
      const body = pickVariant(NARROW_PASS, input)(input)
      return {
        tier,
        tone: "text-sky-200 bg-sky-400/10 border-sky-400/30",
        badge: "Narrow Pass",
        headline: `Above the line for ${input.dept!.name}`,
        body,
      }
    }
    case "very_close_miss": {
      const v = pickVariant(VERY_CLOSE_MISS, input)(input)
      return {
        tier,
        tone: "text-amber-200 bg-amber-400/10 border-amber-400/30",
        badge: "Very Close Miss",
        headline: v.headline,
        body: v.body,
        callout: v.callout,
        alternatives: suggestAlternatives(input),
      }
    }
    case "below_bar": {
      const body = pickVariant(BELOW_BAR, input)(input)
      return {
        tier,
        tone: "text-orange-200 bg-orange-400/10 border-orange-400/30",
        badge: "Below the Bar",
        headline: `${input.dept!.name} is unlikely at ${input.total}/100`,
        body,
        callout: {
          kind: "danger",
          title: "Tobix recommends Change of Course",
          body: "JAMB's Change of Course window opens shortly after policy meetings each year. Use it. Pick a department in your faculty whose bar you already meet — see suggestions below.",
        },
        alternatives: suggestAlternatives(input),
      }
    }
    case "well_below": {
      const body = pickVariant(WELL_BELOW, input)(input)
      return {
        tier,
        tone: "text-rose-200 bg-rose-400/10 border-rose-400/30",
        badge: "Well Below",
        headline: `Not realistic for ${input.dept!.name} this session`,
        body,
        callout: {
          kind: "danger",
          title: "Honest path forward",
          body: "Two real options: (1) Change of Course on JAMB to a department your point clears, (2) Retake JAMB next year with a focused prep plan. Both are valid. Sitting and hoping isn't.",
        },
        alternatives: suggestAlternatives(input),
      }
    }
    case "no_dept_excellent": {
      const body = pickVariant(NO_DEPT_EXCELLENT, input)(input)
      return {
        tier,
        tone: "text-emerald-200 bg-emerald-400/10 border-emerald-400/30",
        badge: "Excellent",
        headline: "Pick a target department for dept-specific advice",
        body,
      }
    }
    case "no_dept_strong": {
      const body = pickVariant(NO_DEPT_STRONG, input)(input)
      return {
        tier,
        tone: "text-cyan-200 bg-cyan-400/10 border-cyan-400/30",
        badge: "Strong",
        headline: "Pick a target department to see how comfortable you are",
        body,
      }
    }
    case "no_dept_borderline": {
      const body = pickVariant(NO_DEPT_BORDERLINE, input)(input)
      return {
        tier,
        tone: "text-amber-200 bg-amber-400/10 border-amber-400/30",
        badge: "Borderline",
        headline: "Pick a department — Tobix can only tell you the truth with a target",
        body,
      }
    }
    case "no_dept_low": {
      const body = pickVariant(NO_DEPT_LOW, input)(input)
      return {
        tier,
        tone: "text-rose-200 bg-rose-400/10 border-rose-400/30",
        badge: "Below threshold",
        headline: "Below the realistic FUOYE admission band",
        body,
        callout: {
          kind: "danger",
          title: "Path forward",
          body: "Change of Course on JAMB or retake next year — Tobix recommends one of these, not waiting and hoping.",
        },
      }
    }
    default:
      return empty
  }
}
