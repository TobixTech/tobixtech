# December 15 TobixFuoye private prep checkpoint

Release date 2026-12-15 in Africa/Lagos. [Pinned full manifest](https://github.com/TobixTech/tobixtech/blob/61cae12a0d81b1039385bfc90dcfb8da310576af/content/study-drafts/dec15-prep-manifest.json) in draft PR #334. Reconciled 2026-12-14 20:14:50.667236 Lagos.

| Lane | Course | Level | Exam ID | Resource ID | Reader | Offline pack |
|---|---|---:|---|---|---|---|
| 09:00 | HED 108 | 100 | 5ed10800-1215-4a20-8108-000000000002 | 5ed10800-1215-4a20-8108-000000000003 | [Reader](https://tobixfuoye.com.ng/study-resources/guides/hed-108-healthful-school-environment) | hed-108-healthful-school-environment-offline-v1 v1 |
| 09:20 | RDG 205 | 200 | 6d620500-1215-4a20-8205-000000000002 | 6d620500-1215-4a20-8205-000000000003 | [Reader](https://tobixfuoye.com.ng/study-resources/guides/rdg-205-basic-care-of-patient-and-professional-ethics) | rdg-205-basic-care-of-patient-and-professional-ethics-offline-v1 v1 |
| 09:00 | ECN 205 | 200 | e6a20500-1215-4a20-8205-000000000002 | e6a20500-1215-4a20-8205-000000000003 | [Reader](https://tobixfuoye.com.ng/study-resources/guides/ecn-205-mathematics-for-economists-i) | ecn-205-mathematics-for-economists-i-offline-v1 v1 |
| 09:20 | RDG 102 | 100 | 6d610200-1215-4a20-8102-000000000002 | 6d610200-1215-4a20-8102-000000000003 | [Reader](https://tobixfuoye.com.ng/study-resources/guides/rdg-102-fundamentals-of-radiation) | rdg-102-fundamentals-of-radiation-offline-v1 v1 |
| 09:20 | PHS 212 | 200 | a4521200-1215-4a20-8212-000000000002 | a4521200-1215-4a20-8212-000000000003 | [Reader](https://tobixfuoye.com.ng/study-resources/guides/phs-212-renal-and-body-fluids-physiology) | phs-212-renal-and-body-fluids-physiology-offline-v1 v1 |

09:00 holds 2 sets, 200 questions, 2 guides and 2 offline packs. Level split 1/1/0. Remaining 8 sets, 800 questions and 8 guides, split 5/2/1.

09:20 holds 3 sets, 300 questions, 3 guides and 3 offline packs across 2 departments. Level split 1/2/0. Remaining 47 sets, 4,700 questions and 47 guides, split 29/13/5. Coverage needs 28 further verified departments.

Protected Supabase readback matched listing flags, freezes, associations and digests for all five sets. RDG 102 and PHS 212 were written this run. Each has 100 unique keyed and explained records mapped to 10 guide sections plus 20 independently authored offline records. Both are second-semester frozen. Their registered public routes are private until release. UniBix had 69 published packs out of 80 catalogue entries at readback. Recheck capacity and verify signed-in downloads at release.

December 4 recovery check. All 24 exact exam IDs in PR #259 and PR #260 already list 100 stored questions. COS 101 and its mapped reader returned HTTP 200 and linked both ways. No repeat publication or credit to the December 15 lanes. STA 121 remains live and frozen outside the lanes.

## Key-free reader previews

### RDG 102 · Fundamentals of Radiation

#### Radiation and ionization

Ionization is governed by the energy transferred in a single interaction and by the material's binding energies. An excited electron remains bound. A freed electron leaves an ion behind. Photons have no electric charge. Charged particles transfer energy by interacting with electrons and nuclei, and uncharged neutrons can produce charged recoils that then ionize matter. Nonionizing radiation can still transfer energy and cause heating. Power measures total energy transferred per unit time.

**Worked example**

A target requires 11 eV to free a bound electron. A 7 eV photon cannot do so alone. It might be absorbed if a permitted smaller energy transition matches, whereas a 14 eV photon can be sufficient for single-photon ionization.

[Reading](https://openstax.org/books/college-physics/pages/29-3-photon-energies-and-the-electromagnetic-spectrum)

#### Wavelength, frequency and photon energy

In a vacuum, c = fλ. A photon has energy E = hf = hc/λ. Separate the energy of each photon from the total beam power and photon count rate. Radio waves, infrared, visible light, ultraviolet, X-rays and gamma rays occupy frequency ranges along the same spectrum. Characteristic X-rays come from electronic transitions and gamma rays commonly come from nuclear transitions. Their energies can overlap. At a stationary boundary, frequency is preserved even when the wavelength and speed change.

**Worked example**

One beam has 300 nm photons and another 450 nm photons. The photon energy ratio is 450/300 = 1.5. If the total beam powers agree, the shorter-wavelength beam carries two thirds as many photons per second.

[Reading](https://openstax.org/books/college-physics/pages/29-3-photon-energies-and-the-electromagnetic-spectrum)

#### Atomic and nuclear notation

The atomic number Z is the proton count and defines the element. Mass number A is the number of protons plus neutrons. Isotopes share Z and differ in neutron count. Isobars share A and differ in Z. Electrons determine ion charge together with protons. Removing electrons alters the electric charge without changing nuclear identity. An unstable isotope can be radioactive even when its atoms are electrically neutral.

**Worked example**

A nucleus with A=39 and Z=19 has 20 neutrons. Its singly positive ion has 18 electrons. An A=41 isotope still has 19 protons, with two extra neutrons.

[Reading](https://openstax.org/books/college-physics/pages/31-4-nuclear-decay-and-conservation-laws)

#### Decay modes and emissions

Alpha decay removes a helium nucleus, changing A by −4 and Z by −2. Beta minus converts a neutron to a proton, raising Z by one. Beta plus and electron capture lower Z by one at fixed A. In beta decay energy is divided among several products. A daughter nucleus can emit a gamma photon as it moves to a lower nuclear energy state. A positron can annihilate with an electron and yield photons.

**Worked example**

If Z=45 and A=106, beta minus produces Z=46 and A=106. A later gamma emission leaves those values intact. Track A and Z explicitly before naming a daughter.

[Reading](https://openstax.org/books/college-physics/pages/31-4-nuclear-decay-and-conservation-laws)

#### Half-life, activity and counting statistics

Each parent nucleus has a constant decay probability per unit time for a single decay process. Population activity follows A(t) = A0 exp(−λt), with half-life ln(2)/λ. One becquerel is one transformation per second. A detector sees only a fraction of transformations and can also record background. Subtract comparable background rates, accounting for different count times. For a Poisson count, its standard deviation is approximately the square root of the count, so relative random uncertainty falls as acquisition length increases.

**Worked example**

A sample run records 150 counts in 50 s, and a background run records 60 counts in 100 s. Rates are 3.0 and 0.6 counts/s, so the estimated net count rate is 2.4 counts/s.

[Reading](https://openstax.org/books/college-physics/pages/31-5-half-life-and-activity)

#### Distance and beam geometry

From an isotropic point source the same emission flows through spheres with area 4πr². Fluence rate in empty space therefore scales as 1/r². A detector with a small face perpendicular to the radial direction intercepts a fraction of these emissions. Solid angle measures the fraction of directions intercepted. A collimated parallel beam and a nearby extended source need different geometry models. Absorbers create additional attenuation, which should be kept constant when testing the distance relation.

**Worked example**

At 2 m the reading is 36 units. At 3 m the model gives 36(2/3)² = 16 units. Check that the ratio uses the original distance in the numerator before interpreting a lower measurement.

[Reading](https://gnssn.iaea.org/main/bptc/BPTC%20Module%20Documents/Module02%20Radiation%20protection%20in%20nuclear%20facilities.pdf)

#### Photon interactions and attenuation

Photons can be absorbed, scattered or transformed into particle pairs at sufficiently high energy. Photoelectric absorption removes a photon, while Compton scattering leaves a photon with reduced energy and changed direction. A monoenergetic narrow beam follows I = I0 exp(−μx) for uncollided photons in a uniform absorber. A half-value layer is ln(2)/μ. A mixed-energy spectrum can harden because softer photons are preferentially removed. A broad detector may include some scattered radiation.

**Worked example**

With μ = 0.20 cm⁻¹ and x = 5 cm, μx = 1. Primary transmission is about 37%. This estimate assumes a narrow detector geometry that rejects most scatter.

[Reading](https://gnssn.iaea.org/main/bptc/BPTC%20Module%20Documents/Module02%20Radiation%20protection%20in%20nuclear%20facilities.pdf)

#### Measurement and dose quantities

Activity describes decay rate at a source. A detector reports counts or an instrument-specific signal. Absorbed dose in gray describes energy deposited per kilogram. Equivalent dose in sievert applies a radiation weighting to absorbed dose for a tissue. Detection involves converting deposited energy into a measurable signal, such as scintillation light. Efficiency, calibration and dead time determine how raw counts relate to the quantity of interest.

**Worked example**

A sample of mass 0.25 kg absorbs 0.015 J. The mean absorbed dose is 0.06 Gy. A detector nearby can have a separate rate in counts/s, which cannot be converted to the dose without a response model.

[Reading](https://openstax.org/books/college-physics/pages/32-2-biological-effects-of-ionizing-radiation)

#### Sources, exposure and protection concepts

Background comes from multiple natural and human-made sources. External exposure can occur without material transfer. Contamination means radioactive material is present where it is unwanted, potentially continuing exposure away from the original location. Planned uses should be justified and exposures optimized. In a steady field, shorter time lowers accumulated dose. Distance can reduce exposure in a diverging field. Shielding is chosen for the type and energy of radiation. Procedures should follow approved local safety requirements.

**Worked example**

A fixed reading of 3 μSv/h over 20 minutes corresponds to 1 μSv in that period. Reducing time to 10 minutes at that rate halves the accumulated value. This is a classroom calculation, not a clinical limit or instruction.

[Reading](https://gnssn.iaea.org/main/bptc/BPTC%20Module%20Documents/Module02%20Radiation%20protection%20in%20nuclear%20facilities.pdf)

#### Interpreting radiation measurements

Interpret radiation data by stating the units, geometry, detector settings, counting period and uncertainty. Keep control conditions matched. Stochastic variation produces scatter between repeats. Systematic bias shifts measurements in one direction and is not removed simply by averaging. A reading below the detection capability supports a qualified statement about observed signal. A negative background-subtracted estimate is possible if the underlying true excess is small and counts fluctuate.

**Worked example**

A net result is 2 counts/s with uncertainty around 5 counts/s. It does not establish a positive excess. Record the counting conditions and uncertainty, and distinguish this outcome from an exact activity of zero.

[Reading](https://openstax.org/books/college-physics/pages/31-5-half-life-and-activity)

- [FUOYE Radiography programme](https://fuoye.edu.ng/rt-department/department-of-radiography-and-radiation-science/)
- [OpenStax Photon Energies and the Electromagnetic Spectrum](https://openstax.org/books/college-physics/pages/29-3-photon-energies-and-the-electromagnetic-spectrum)
- [OpenStax Nuclear Decay and Conservation Laws](https://openstax.org/books/college-physics/pages/31-4-nuclear-decay-and-conservation-laws)
- [OpenStax Half-Life and Activity](https://openstax.org/books/college-physics/pages/31-5-half-life-and-activity)
- [IAEA Radiation Protection](https://gnssn.iaea.org/main/bptc/BPTC%20Module%20Documents/Module02%20Radiation%20protection%20in%20nuclear%20facilities.pdf)
- [OpenStax Biological Effects of Ionizing Radiation](https://openstax.org/books/college-physics/pages/32-2-biological-effects-of-ionizing-radiation)

### PHS 212 · Renal & Body fluids Physiology

#### Water compartments and tonicity

Start by locating water within cells, between cells and within blood vessels. The last two compartments make up most extracellular water. Osmolality counts dissolved particles per mass of water. Tonicity predicts the lasting effect of a solution on cell volume because membrane-permeant solutes can redistribute. Plasma sodium often tracks the ratio of extracellular solute to water. It cannot by itself measure the amount of sodium in the body.

**Worked example**

In a teaching model, 36 L of body water includes 24 L inside cells and 3 L of plasma. Extracellular volume is 12 L and the remaining 9 L in this simplified calculation is interstitial fluid.

[Reading](https://openstax.org/books/anatomy-and-physiology-2e/pages/26-chapter-review)

#### Renal circulation and filtration barrier

The renal artery branches deliver blood to afferent arterioles. The glomerulus is a capillary bed between arterioles. The filtrate crosses fenestrated endothelium, basement membrane and slit diaphragms between podocyte processes. Blood leaves through the efferent arteriole. Postglomerular capillaries accept returned solutes and water. Juxtamedullary vessels also serve the deep medulla.

**Worked example**

Trace a filtered sodium ion from glomerular capillary plasma into Bowman's space and then proximal tubular fluid. If it is reabsorbed, it subsequently crosses the tubule epithelium toward a neighboring peritubular capillary.

[Reading](https://openstax.org/books/anatomy-and-physiology-2e/pages/25-chapter-review)

#### Filtration forces and autoregulation

Filtration depends on the balance of hydrostatic and oncotic forces and the filtration coefficient. Glomerular capillary pressure is the main outward drive and capsular pressure and plasma proteins oppose it. Afferent myogenic regulation and distal salt feedback stabilize filtration over a range of pressures. Filtration fraction is the share of renal plasma flow that becomes filtrate. Changes in plasma flow and capillary pressure need to be considered together.

**Worked example**

If net outward pressure is 12 mmHg and the filtration coefficient is 9 mL/min/mmHg, the model GFR is 108 mL/min. At plasma flow of 540 mL/min, one fifth of delivered plasma is filtered per pass.

[Reading](https://openstax.org/books/anatomy-and-physiology-2e/pages/25-chapter-review)

#### Tubular transport and mass balance

A filtered substance may be returned to blood or supplemented by movement from blood into the lumen. Compute filtered load, net tubular handling and urinary excretion in matching units. Many apical carriers depend on the sodium gradient maintained by ATP-driven basolateral pumps. Water often follows osmotic gradients. Carriers have finite capacity, so more substrate can reach distal segments as filtered load rises.

**Worked example**

With a plasma concentration of 2 mg/mL and GFR of 80 mL/min, filtered load is 160 mg/min. If urinary excretion is 40 mg/min and secretion is negligible, reabsorption is 120 mg/min.

[Reading](https://openstax.org/books/anatomy-and-physiology-2e/pages/25-chapter-review)

#### Loop of Henle and medullary gradient

Opposite directions of flow along the loop allow small local gradients to build a larger axial gradient. The descending limb is permeable to water. The thick ascending limb removes NaCl while remaining relatively impermeable to water. Vasa recta exchange conserves medullary solutes while returning blood from the medulla. Urea contributes to deep medullary concentration. Distinguish creating the local osmotic conditions from allowing a collecting duct to use them.

**Worked example**

At the same medullary depth, a water-permeable segment can lose water and concentrate its lumen. A salt-transporting but water-impermeable segment can instead dilute its lumen immediately adjacent to it.

[Reading](https://openstax.org/books/anatomy-and-physiology-2e/pages/25-chapter-review)

#### ADH and water handling

Vasopressin responds to osmolality and effective circulating volume. V2 receptors on principal cells promote water-channel insertion in the apical membrane. The interstitial gradient then provides a passive driving force. High water permeability and an intact gradient together help conserve water. Osmolar and free water clearance describe how measured urine output compares with its plasma concentration reference.

**Worked example**

Urine flow is 1 mL/min, urine osmolality is 600 and plasma osmolality is 300 in the same units. Osmolar clearance is 2 mL/min and free water clearance is −1 mL/min, indicating water conservation relative to iso-osmotic excretion.

[Reading](https://openstax.org/books/anatomy-and-physiology-2e/pages/25-chapter-review)

#### Volume regulation and electrolytes

Low effective circulating volume can increase renin and aldosterone, supporting sodium conservation. Angiotensin II participates in vascular regulation and stimulates aldosterone. Aldosterone regulates principal-cell sodium uptake and potassium secretion. The driving voltages and distal solute delivery matter. Atrial stretch signals can oppose sodium retention. Extracellular potassium also regulates aldosterone directly.

**Worked example**

If distal sodium uptake removes positive charge from the lumen, the lumen becomes relatively negative. With permissive potassium channels and a supply of intracellular potassium, this electrical change supports potassium secretion.

[Reading](https://openstax.org/books/anatomy-and-physiology-2e/pages/26-chapter-review)

#### Acid-base physiology

The bicarbonate system is regulated across kidneys and lungs. Lungs control CO₂ through ventilation. Kidneys reclaim filtered bicarbonate and add new bicarbonate when excreting acid equivalents. Ammonium and phosphate buffer hydrogen in urine. Classify the primary disturbance before describing compensatory responses. Urinary pH is a measure of free hydrogen ion activity and is distinct from total acid excreted.

**Worked example**

If two samples have the same pH but one contains more excreted ammonium, the second can carry more acid equivalents. Urine pH alone would miss that difference.

[Reading](https://openstax.org/books/anatomy-and-physiology-2e/pages/26-chapter-review)

#### Clearance and urine measurements

Clearance normalizes urinary mass excretion to plasma concentration. Use measured urine flow V in the expression UV/P. A freely filtered substance unaffected by tubular transport can estimate GFR. Net secretion can elevate a marker's clearance, and net reabsorption can reduce it. Timed specimen loss and inconsistent units bias the result.

**Worked example**

A urine volume of 240 mL collected over 120 minutes equals 2 mL/min. If urine concentration is 25 times the plasma concentration, the calculated clearance is 50 mL/min.

[Reading](https://openstax.org/books/anatomy-and-physiology-2e/pages/25-chapter-review)

#### Integrated renal responses

Interpret whole-body responses by identifying the primary disturbance and then predicting sensors, signals and renal output. Water deficit raises osmolality, while isotonic extracellular loss chiefly changes volume. Effective arterial filling can diverge from total extracellular water. Renal functions also include erythropoietin secretion and vitamin D activation. In a multi-step response, distinguish predicted directions from an actual clinical diagnosis.

**Worked example**

Compare two ideal models before compensation. Losing a liter of isotonic extracellular fluid mainly reduces extracellular volume. Losing water alone increases extracellular osmolality, and subsequent water shifts from cells shrink the intracellular compartment as well.

[Reading](https://openstax.org/books/anatomy-and-physiology-2e/pages/26-chapter-review)

- [FUOYE Physiology programme](https://fuoye.edu.ng/rt-department/department-of-physiology/)
- [OpenStax The Urinary System](https://openstax.org/books/anatomy-and-physiology-2e/pages/25-chapter-review)
- [OpenStax Fluid, Electrolyte, and Acid-Base Balance](https://openstax.org/books/anatomy-and-physiology-2e/pages/26-chapter-review)

## December 15 · 09:00 release receipt

[Verified dated manifest](https://github.com/TobixTech/tobixtech/blob/eb05ea20189d75b81709545ac385943f59302380/content/study-drafts/dec15-prep-manifest.json) in PR #334. The newer manifest set entries superseded the earlier index and summary counts. All three 09:00 entries reconciled to exact protected production IDs and reviewed digests.

- HED 108 (100L), 100 questions. Exam 5ed10800-1215-4a20-8108-000000000002. Resource 5ed10800-1215-4a20-8108-000000000003. [Guide](https://tobixfuoye.com.ng/study-resources/guides/hed-108-healthful-school-environment). Offline pack hed-108-healthful-school-environment-offline-v1 v1, 20 questions.
- ECN 205 (200L), 100 questions. Exam e6a20500-1215-4a20-8205-000000000002. Resource e6a20500-1215-4a20-8205-000000000003. [Guide](https://tobixfuoye.com.ng/study-resources/guides/ecn-205-mathematics-for-economists-i). Offline pack ecn-205-mathematics-for-economists-i-offline-v1 v1, 20 questions.
- FUOYE-PRS 311 (300L), 100 questions. Exam a7531100-1215-4a20-8311-000000000002. Resource a7531100-1215-4a20-8311-000000000003. [Guide](https://tobixfuoye.com.ng/study-resources/guides/fuoye-prs-311-media-monitoring-and-evaluation-in-public-relations). Offline pack fuoye-prs-311-media-monitoring-and-evaluation-in-public-relations-offline-v1 v1, 20 questions.

Before release, all three pairs were private. One scoped paired publication call published all three. Both flags are public for each set, all question counts and digests match, and all six public routes returned HTTP 200 with correct reciprocal links. HED 108 shows its retained freeze. ECN 205 and FUOYE-PRS 311 show Start CBT.

Three independent offline packs published and match the catalogue query at 72 of 80 published entries. Anonymous catalogue and download checks returned HTTP 401. Signed-in app downloads remain unverified. Fully verified triplets 0.

Target 10 sets, 1,000 questions, 10 guides. Already live 0. Newly live 3 sets, 300 questions, 3 guides, with one set each at 100L, 200L and 300L. Verified private but blocked 0. Missing from the dated 09:00 handoff 7 sets, 700 questions and 7 guides, including 5 at 100L and 2 at 200L. The 09:20 and backlog entries were excluded.

## December 15 · 09:00 catch-up · FWL 202

[Verified additive manifest](https://github.com/TobixTech/tobixtech/blob/f63cefd4de60d1ac428b34df187a79fa58a09cc4/content/study-drafts/dec15-prep-manifest.json). FWL 202 is a 200-level second-semester FUOYE course in Agricultural Economics and Extension.

- Exam f2020000-1215-4a20-8202-000000000002. Guide f2020000-1215-4a20-8202-000000000003. [Reader](https://tobixfuoye.com.ng/study-resources/guides/fwl-202-principles-of-forestry-and-wildlife-conservation).
- 100 unique, keyed, explained, section-mapped questions. Exact persisted bank, guide and independent offline pack matched readback.
- Both publication flags are public. Both student routes returned HTTP 200 with reciprocal links. Second-semester freeze retained.
- Offline pack fwl-202-principles-of-forestry-and-wildlife-conservation-offline-v1 v1, 20 questions, is published and matched the catalogue query. Signed-in download remains unverified.

09:00 running total 4 sets and 400 questions. Remaining 5 at 100 level and 1 at 200 level. The 09:20 lane is separate.

## December 15 · 09:00 catch-up · NSC 208

[Verified full manifest](https://github.com/TobixTech/tobixtech/blob/5965de3445b9a6533e3f04b1d45c4e520da669a1/content/study-drafts/dec15-prep-manifest.json). NSC 208 is a 200-level second-semester Nursing course verified against the official FUOYE programme.

- Exam a5208000-1215-4a20-8208-000000000002. Guide a5208000-1215-4a20-8208-000000000003. [Reader](https://tobixfuoye.com.ng/study-resources/guides/nsc-208-introduction-to-medical-sociology).
- 100 unique, keyed, explained and section-mapped questions. Exact database readback matched the reviewed bank, guide and separate offline pack.
- Both flags public. Exam and reader returned HTTP 200 with reciprocal links. The second-semester exam freeze is retained.
- Offline pack nsc-208-introduction-to-medical-sociology-offline-v1 v1, 20 questions, published and returned by the catalogue query. Signed-in download remains unverified.

The 09:00 release now has 5 sets, 500 questions and 5 guides. Levels 100/200/upper are 1/3/1. Remaining 5 sets, 500 questions and 5 guides, all at 100 level. The 09:20 lane is unchanged.

### 100-level candidate review

FUOYE's public tables list several candidates with no exact exam code or verified catalogue row on production. Check departmental scope and shared-bank overlap before staging.

- PCS 107 Ethnic Conflicts in Nigeria and PCS 101 Introduction to Peace Studies, first semester. PCS 104 Socio-cultural Factors in Conflict, second semester. [FUOYE Peace and Conflict Studies](https://fuoye.edu.ng/rt-department/department-of-peace-and-conflict-studies/)
- LPU 102 Legal Methods II, second semester. Check the scope boundary with the live Legal Methods I bank. [FUOYE Public Law](https://fuoye.edu.ng/rt-department/department-of-public-law/)
- SOC 108 Element of Scientific Thoughts II, second semester. Check scope against earlier scientific-thought and general-studies banks. [FUOYE Sociology](https://fuoye.edu.ng/rt-department/department-of-sociology/)
- THA 106 Practical Production, second semester. Review overlap with the published FUOYE-THA 109 workshop before confirming a separate bank. [FUOYE Theatre and Media Arts](https://fuoye.edu.ng/rt-department/department-of-theatre-and-media-arts/)

Unused entrepreneurship aliases require a shared-scope review against existing ENT 101/102 and GST 105/106 banks. No new content credit for existing rows or aliases.

## December 15 · 09:20 release receipt

[Verified manifest](https://github.com/TobixTech/tobixtech/blob/5d06238cd99ef38211c8cb42dd6dbde811eb7a35/content/study-drafts/dec15-prep-manifest.json) in PR #334. Checked 2026-12-15 08:22:05 UTC. The complete dated 09:20 lane contained five exact sets.

- RDG 205, 200L, Radiography and Radiation Science. 100 questions. Exam 6d620500-1215-4a20-8205-000000000002. Resource 6d620500-1215-4a20-8205-000000000003. [Guide](https://tobixfuoye.com.ng/study-resources/guides/rdg-205-basic-care-of-patient-and-professional-ethics). Offline pack rdg-205-basic-care-of-patient-and-professional-ethics-offline-v1 v1, 20 questions.
- RDG 102, 100L, Radiography and Radiation Science. 100 questions. Exam 6d610200-1215-4a20-8102-000000000002. Resource 6d610200-1215-4a20-8102-000000000003. [Guide](https://tobixfuoye.com.ng/study-resources/guides/rdg-102-fundamentals-of-radiation). Offline pack rdg-102-fundamentals-of-radiation-offline-v1 v1, 20 questions.
- PHS 212, 200L, Physiology. 100 questions. Exam a4521200-1215-4a20-8212-000000000002. Resource a4521200-1215-4a20-8212-000000000003. [Guide](https://tobixfuoye.com.ng/study-resources/guides/phs-212-renal-and-body-fluids-physiology). Offline pack phs-212-renal-and-body-fluids-physiology-offline-v1 v1, 20 questions.
- KHE 102, 100L, Human Kinetics Education. 100 questions. Exam d7e10200-1215-4a20-8102-000000000002. Resource d7e10200-1215-4a20-8102-000000000003. [Guide](https://tobixfuoye.com.ng/study-resources/guides/khe-102-skill-development-and-techniques-of-track-and-field-events). Offline pack khe-102-skill-development-and-techniques-of-track-and-field-events-offline-v1 v1, 20 questions.
- PSY 106, 100L, Psychology. 100 questions. Exam c5a10600-1215-4a20-8106-000000000002. Resource c5a10600-1215-4a20-8106-000000000003. [Guide](https://tobixfuoye.com.ng/study-resources/guides/psy-106-basic-concepts-in-experimental-psychology). Offline pack psy-106-basic-concepts-in-experimental-psychology-offline-v1 v1, 20 questions.

All five pairs were private at the start. One scoped paired publication call made both flags public on every pair. Every bank retained 100 distinct keyed and explained rows, exact manifest digests and section mappings. All ten public routes returned HTTP 200 and linked to their corresponding exam or reader. RDG 205 shows Start CBT. RDG 102, PHS 212, KHE 102 and PSY 106 show their retained semester freeze.

All five independent offline packs were published and matched the catalogue query, at 79 of 80 published entries. Anonymous list and download checks returned HTTP 401. Signed-in app downloads remain unverified, so zero full triplets are verified. Recheck capacity before releasing more packs.

Target 50 sets, 5,000 questions and 50 guides across 30 departments. Already live 0. Newly released 5 sets, 500 questions and 5 guides across 4 departments. By level, 100L 3 sets and 300 questions, 200L 2 sets and 200 questions, upper 0. Verified private blocked 0. Missing from handoff 45 sets, 4,500 questions and 45 guides, split 27 at 100L, 13 at 200L and 5 upper. Department gap 26. Excludes the 09:00 lane, both 09:00 catch-up releases, and backlog.

## December 15 · 09:00 catch-up · 09:39 Lagos

Manifest 06e285f2adc79bedb7dc2f71f63384fb7ca2ae4e on PR #334. PCS 101, Introduction to Peace Studies, 100 level first semester. Official listing https://fuoye.edu.ng/rt-department/department-of-peace-and-conflict-studies/. Exam 330fc7fd-5f8f-42cf-a31d-5fcfc57b6133, resource 7ef28291-f1bd-4008-965d-4d4ff8026cb1, catalogue c604dfe3-9e0d-4ef1-8284-2d039f18699b. Private readback matched 100 distinct keyed and explained rows, ten topics and the entire reader. Scoped paired publication succeeded, both flags true, freeze false. HTTP 200 with Start CBT, guide and reciprocal exam link, including the exam-specific URL. https://tobixfuoye.com.ng/study-resources/guides/pcs-101-introduction-to-peace-studies

Independent pack pcs-101-introduction-to-peace-studies-offline-v1 v1, 20 items, private readback matched before release. Published and present in database selection, 80/80. Signed-in app download unverified. Stage subsequent offline packs privately until catalogue capacity allows release.

09:00 now 6/10 (2/3/1), missing 4 first-year sets. 09:20 unchanged 5/50 (3/2/0), missing 27/13/5. Total 49 sets, 4900 new questions and 49 guides outstanding. No other date counted.
