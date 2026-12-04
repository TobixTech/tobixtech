import dec05PrepExamReading from "@/content/study-drafts/dec05-new-reader-exams.json"
import dec04WaveGExamReading from "@/content/study-drafts/dec04-catchup-wave-g-exams.json"
import dec04WaveFExamReading from "@/content/study-drafts/dec04-catchup-wave-f-exams.json"
import dec04WaveEExamReading from "@/content/study-drafts/dec04-catchup-wave-e-exams.json"
import dec04WaveDExamReading from "@/content/study-drafts/dec04-catchup-wave-d-exams.json"
import dec04RecoveryExamReading from "@/content/study-drafts/dec04-recovery-exams.json"
import waveEleven from "@/content/study-drafts/dec03-cbt-wave-eleven-exams.json"
import waveTen from "@/content/study-drafts/dec03-cbt-wave-ten-exams.json"
import waveNine from "@/content/study-drafts/dec03-cbt-wave-nine-exams.json"
import waveEight from "@/content/study-drafts/dec03-cbt-wave-eight-exams.json"
import waveSeven from "@/content/study-drafts/dec03-cbt-wave-seven-exams.json"
import waveSix from "@/content/study-drafts/dec03-cbt-wave-six-exams.json"
import waveFive from "@/content/study-drafts/dec03-cbt-wave-five-exams.json"
import waveFour from "@/content/study-drafts/dec03-cbt-wave-four-exams.json"
import waveThree from "@/content/study-drafts/dec03-cbt-wave-three-exams.json"
import waveTwo from "@/content/study-drafts/dec03-cbt-wave-two-exams.json"
import waveOne from "@/content/study-drafts/dec03-cbt-wave-one-exams.json"
import computingExamReading from "@/content/study-drafts/dec03-computing-exam-reading.json"

import revisionExamReading from "@/content/study-drafts/legacy-revision-exams.json"

export const examReading: Record<string, string[]> = {
  "a1012026-1120-4101-8101-202611200101": ["/study-resources/guides/gst-101-use-of-english"],
  ...computingExamReading,
  ...revisionExamReading,
  ...waveOne,
  ...waveTwo,
  ...waveThree,
  ...waveFour,
  ...waveFive,
  ...waveSix,
  ...waveSeven,
  ...waveEight,
  ...waveNine,
  ...waveTen,
  ...waveEleven,
  ...dec04RecoveryExamReading,
  ...dec04WaveDExamReading,
  ...dec04WaveEExamReading,
  ...dec04WaveFExamReading,
  ...dec04WaveGExamReading,
  ...dec05PrepExamReading,
  "1b60901f-69d6-5bb8-b05f-4c8de648d4ba": ["/study-resources/guides/csc-206-theory-of-computation"],
  "18afc1f7-2be3-4025-984e-4b8025c41777": ["/study-resources/guides/acc-201-record-analysis"],
  "7a5bf6b8-e104-4405-b390-8b7b29c62873": ["/study-resources/guides/acc-202-record-analysis"],
  "9d3d207e-0b9e-41dc-8954-91c2427b99e9": ["/study-resources/guides/acc-206-record-analysis"],
  "3b34a30b-690d-43aa-a82e-7c48259ce7ea": ["/study-resources/guides/acc-207-record-analysis"],
  "8b3be7d3-8554-4d73-9363-d631eae54a5e": ["/study-resources/guides/acc-213-record-analysis"],
  "e4e6c7c3-90ea-4a03-a83f-de85ae30f744": ["/study-resources/guides/acc-216-record-analysis"],
  "3dcf334a-e887-48bf-a1b8-de9d27a6843f": ["/study-resources/guides/acc-303-record-analysis"],
  "936bfee4-8d28-4b5e-9837-2581eeb7a48f": ["/study-resources/guides/acc-304-record-analysis"],
  "855186ad-84fe-4cf9-a84d-06f3e0752205": ["/study-resources/guides/acc-315-record-analysis"],
  "1caaaf6c-009e-4ec1-85aa-d524ec0173cc": ["/study-resources/guides/acc-407-record-analysis"],
  "580f486f-06f1-4f78-86e5-4f80b55966b1": ["/study-resources/guides/acc-408-record-analysis"],
  "4eda34b8-baa2-405a-a5e6-6e182351dc67": ["/study-resources/guides/acc-413-record-analysis"],
  "2b887648-ab6a-4e43-842e-ef2f0c7da659": ["/study-resources/guides/bua-204-record-analysis"],
  "75b048f1-810d-4b82-a1e3-e3dc3a86b653": ["/study-resources/guides/bua-216-record-analysis"],
  "f7aa534a-70c5-45a8-967e-f2e98849498c": ["/study-resources/guides/bus-204-record-analysis"],
  "3720fb28-d9e6-432a-a9e0-db182aa0f560": ["/study-resources/guides/bus-302-record-analysis"],
  "14fcb931-c014-43ff-b3da-7297e741e89f": ["/study-resources/guides/bus-304-record-analysis"],
  "ab26f285-1aa5-4b5b-b0ee-163ffd357d6c": ["/study-resources/guides/bus-306-record-analysis"],
  "0e053602-e12e-486f-b934-85cfe53c1743": ["/study-resources/guides/bus-307-record-analysis"],
  "1b747022-ac66-48d5-a5ec-1ddec8cd0404": ["/study-resources/guides/bus-308-record-analysis"],
  "c7c73bae-0408-4b26-a74a-682496297acb": ["/study-resources/guides/bus-309-record-analysis"],
  "7c7fe4b9-6110-460b-86aa-fa3a11d4d171": ["/study-resources/guides/bus-315-record-analysis"],
  "a7457875-7a99-44c5-8719-9e466eb15a55": ["/study-resources/guides/bus-316-record-analysis"],
  "a1f1b725-0e97-45ba-b193-bd3e02fa86ca": ["/study-resources/guides/bus-401-record-analysis"],
  "559f36a8-3f64-4666-83c9-93cb5e906237": ["/study-resources/guides/bus-408-record-analysis"],
  "e0d70a4f-2606-4f50-bdb2-8fa9eb38188c": ["/study-resources/guides/bus-411-record-analysis"],
  "d3c5eacf-a5da-4122-b877-47bbc34473a7": ["/study-resources/guides/cms-303-record-analysis"],
  "7b8d998d-41bc-40ae-a48e-aa63d5b7ce0a": ["/study-resources/guides/ecn-201-record-analysis"],
  "117e3cee-17d3-4826-a6a3-a9099c32ea48": ["/study-resources/guides/ecn-204-record-analysis"],
  "511b1387-0628-49d2-9fca-3091c3d07643": ["/study-resources/guides/ent-312-record-analysis"],
  "33433265-19f2-44c2-915b-ca1c370fc152": ["/study-resources/guides/fin-101-record-analysis"],
  "3f0f4683-035d-4307-905a-e186303b366f": ["/study-resources/guides/gst-205-record-analysis"],
  "4c3e7a0c-8105-4ac5-84fb-396ec4a3d403": ["/study-resources/guides/pad-203-record-analysis"],
  "22205ff6-837b-41ee-8599-11352897b03b": ["/study-resources/guides/pad-402-record-analysis"],
  "a6194858-cfef-4e28-9dec-438d12ef796e": ["/study-resources/guides/pad-407-record-analysis"],
  "7a2d79c7-7ee5-4c88-9b7e-9dfc9335bb33": ["/study-resources/guides/prs-203-record-analysis"],
  "b4a81cf2-9d03-43f0-a982-2e20f698575b": ["/study-resources/guides/prs-205-record-analysis"],
  "d515da23-48f3-45f4-91a0-fbcce981f6db": ["/study-resources/guides/prs-309-record-analysis"],
  "af39f527-21bd-4ef9-8420-9deba6371947": ["/study-resources/guides/prs-401-record-analysis"],
  "8cb8dd2d-04e4-46e9-95a8-8d41bdbc04c8": ["/study-resources/guides/acc-203"],
  "05184a56-058b-4037-adf7-3968351c37f7": [
    "/study-resources/guides/gst-206-contingency-planning",
    "/study-resources/guides/gst-206-operational-planning",
    "/study-resources/guides/gst-206-standing-plan",
    "/study-resources/guides/gst-206-strategic-planning",
    "/study-resources/guides/gst-206-tactical-planning"
  ],
  "05e52a48-ec20-4e5d-b144-89c2559580d4": [
    "/study-resources/guides/csc-302"
  ],
  "0f714d17-9630-4af8-beff-dbc1e6032a19": [
    "/study-resources/guides/acc-303"
  ],
  "198e634b-160a-440f-acd2-279f19fda361": [
    "/study-resources/guides/acc-101-accrued-expense",
    "/study-resources/guides/acc-101-accrued-revenue",
    "/study-resources/guides/acc-101-depreciation",
    "/study-resources/guides/acc-101-prepaid-expense",
    "/study-resources/guides/acc-101-unearned-revenue"
  ],
  "1c37dea2-a3c4-4b86-b407-b5f155ade848": [
    "/study-resources/guides/csc-321"
  ],
  "2082feb8-5182-47a0-96d1-4f370b65d17a": [
    "/study-resources/guides/prs-301-cluster-sample",
    "/study-resources/guides/prs-301-simple-random-sample",
    "/study-resources/guides/prs-301-stratified-sample",
    "/study-resources/guides/prs-301-systematic-sample",
    "/study-resources/guides/prs-301-voluntary-response"
  ],
  "2f9f4691-d693-4f03-b533-1a7621b13751": [
    "/study-resources/guides/ecn-101-budget-constraint",
    "/study-resources/guides/ecn-101-diminishing-marginal-utility",
    "/study-resources/guides/ecn-101-marginal-analysis",
    "/study-resources/guides/ecn-101-opportunity-cost",
    "/study-resources/guides/ecn-101-sunk-cost"
  ],
  "34b5e616-16f8-4f2d-b121-a1c620c6c3b7": [
    "/study-resources/guides/bua-201-controlling-performance",
    "/study-resources/guides/bua-201-evaluating-alternatives",
    "/study-resources/guides/bua-201-identifying-alternatives",
    "/study-resources/guides/bua-201-implementation",
    "/study-resources/guides/bua-201-setting-objectives"
  ],
  "37269af3-2cef-4060-a09e-438c4fc87f19": [
    "/study-resources/guides/csc-404"
  ],
  "3b172f32-4c41-4adb-8c68-88f32ab5ceb1": [
    "/study-resources/guides/eng-102-dangling-modifier",
    "/study-resources/guides/eng-102-parallel-structure",
    "/study-resources/guides/eng-102-pronoun-reference",
    "/study-resources/guides/eng-102-subject-verb-agreement",
    "/study-resources/guides/eng-102-tense-consistency"
  ],
  "403169db-0076-485c-bd2e-9b252c57b0fe": [
    "/study-resources/guides/edu-111-aligned-assessment",
    "/study-resources/guides/edu-111-formative-use-of-evidence",
    "/study-resources/guides/edu-111-guided-practice",
    "/study-resources/guides/edu-111-observable-objective",
    "/study-resources/guides/edu-111-summative-judgement"
  ],
  "4d508ad6-fe3f-4f3f-b770-26ea56e4237d": [
    "/study-resources/guides/mth-101"
  ],
  "66f9389e-8de8-461c-826b-91a71d0600eb": [
    "/study-resources/guides/csc-211"
  ],
  "8ce13f17-e52b-434b-ab5b-a6a84e8bc858": [
    "/study-resources/guides/pad-201-hierarchy",
    "/study-resources/guides/pad-201-merit-recruitment",
    "/study-resources/guides/pad-201-patronage",
    "/study-resources/guides/pad-201-rulemaking",
    "/study-resources/guides/pad-201-specialisation"
  ],
  "9ad395c5-1c65-4cbe-aba0-af2ceafa8afb": [
    "/study-resources/guides/els-102-dramatic-irony",
    "/study-resources/guides/els-102-first-person-narration",
    "/study-resources/guides/els-102-foreshadowing",
    "/study-resources/guides/els-102-indirect-characterisation",
    "/study-resources/guides/els-102-symbolism"
  ],
  "9f8bb825-3d8f-4c54-b3b7-6d7703e31d74": [
    "/study-resources/guides/csc-309"
  ],
  "a35864ab-cf34-48aa-8353-414835a2a4e0": [
    "/study-resources/guides/csc-407"
  ],
  "bbd33acd-4ef8-4e96-83bf-66359957f8c3": [
    "/study-resources/guides/sta-112"
  ],
  "bbdc0949-7bfa-403c-bf8a-8922087eebf1": [
    "/study-resources/guides/csc-413"
  ],
  "ccf098ad-0753-4593-9559-27324755e961": [
    "/study-resources/guides/cms-101-channel-choice",
    "/study-resources/guides/cms-101-decoding",
    "/study-resources/guides/cms-101-encoding",
    "/study-resources/guides/cms-101-feedback",
    "/study-resources/guides/cms-101-noise"
  ]
}
