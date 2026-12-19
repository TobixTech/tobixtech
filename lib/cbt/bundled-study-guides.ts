import "server-only"

import sePilotDec04 from "@/content/study-drafts/dec04-se-pilot-guides.json"
import dec04WaveG from "@/content/study-drafts/dec04-catchup-wave-g-guides.json"
import dec04WaveF from "@/content/study-drafts/dec04-catchup-wave-f-guides.json"
import dec04WaveE from "@/content/study-drafts/dec04-catchup-wave-e-guides.json"
import dec04WaveD from "@/content/study-drafts/dec04-catchup-wave-d-guides.json"
import dec04Recovery from "@/content/study-drafts/dec04-recovery-guides.json"
import csc206 from "@/content/study-drafts/dec04-csc206-guide.json"
import waveEleven from "@/content/study-drafts/dec03-cbt-wave-eleven-guides.json"
import waveTen from "@/content/study-drafts/dec03-cbt-wave-ten-guides.json"
import waveNine from "@/content/study-drafts/dec03-cbt-wave-nine-guides.json"
import waveEight from "@/content/study-drafts/dec03-cbt-wave-eight-guides.json"
import waveSeven from "@/content/study-drafts/dec03-cbt-wave-seven-guides.json"
import waveSix from "@/content/study-drafts/dec03-cbt-wave-six-guides.json"
import waveFive from "@/content/study-drafts/dec03-cbt-wave-five-guides.json"
import waveFour from "@/content/study-drafts/dec03-cbt-wave-four-guides.json"
import waveThree from "@/content/study-drafts/dec03-cbt-wave-three-guides.json"
import waveTwo from "@/content/study-drafts/dec03-cbt-wave-two-guides.json"
import waveOne from "@/content/study-drafts/dec03-cbt-wave-one-guides.json"
import readings1 from "@/content/study-drafts/dec02-reconciliation-1.json"
import readings9 from "@/content/study-drafts/dec02-reconciliation-9.json"
import readings17 from "@/content/study-drafts/dec02-reconciliation-17.json"
import readings25 from "@/content/study-drafts/dec02-reconciliation-25.json"
import readings33 from "@/content/study-drafts/dec02-reconciliation-33.json"
import computingGuides from "@/content/study-drafts/dec03-computing-guides.json"
import revisionGuides from "@/content/study-drafts/legacy-revision-guides.json"
import guides from "@/app/study-resources/guides/[slug]/guides.json"
import caseGuides from "@/app/study-resources/guides/[slug]/case-guides.json"

// Only the web reader's explicit fallback bundles, never arbitrary draft files.
// The caller must check publication and school before using these for an API response.
const additionalGuides = [sePilotDec04, csc206, dec04Recovery, dec04WaveD, dec04WaveE, dec04WaveF, dec04WaveG, readings1, readings9, readings17, readings25, readings33, computingGuides, revisionGuides, waveOne, waveTwo, waveThree, waveFour, waveFive, waveSix, waveSeven, waveEight, waveNine, waveTen, waveEleven].flat()
const additionalBySlug = new Map(additionalGuides.map(entry => [entry.slug, entry]))
// Preserve first-match precedence if old bundles contain the same slug.
for (const entry of [...additionalGuides].reverse()) additionalBySlug.set(entry.slug, entry)

export function findBundledStudyGuide(slug: string) {
  const additional = additionalBySlug.get(slug) ?? caseGuides.find(entry => entry.slug === slug)
  const guide = additional ?? guides.find(entry => entry.code.toLowerCase().replace(" ", "-") === slug)
  return guide ? { guide, additional } : null
}
