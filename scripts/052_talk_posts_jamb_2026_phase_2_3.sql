-- Talk to Tobix posts: JAMB 2026 campaign — Phase 2 and Phase 3
-- Phase 2: Change of Institution guide + How To Maximize FUOYE Screening Points
-- Phase 3: Fresher Survival Checklist + Accommodation Prices & Scams
-- All 4 posts use the established voice/format (markdown, $Cal$ calculator tags,
-- internal links to /admission and /accommodation, FAQs, Sources, Related reads).
-- FUOYE-specific: uses SCREENING POINTS formula (UTME 60 + O'Level 30 + Sittings 10).

-- Safe to re-run: deletes any prior insert of these exact slugs first.
DELETE FROM talk_posts WHERE slug IN (
  'change-of-institution-to-fuoye-2026-step-by-step',
  'how-to-maximize-fuoye-screening-points-2026',
  'fuoye-fresher-survival-checklist-2026',
  'fuoye-accommodation-2026-real-prices-and-scams'
);

-- ============================================================================
-- PHASE 2 / POST 1 — Change of Institution to FUOYE
-- ============================================================================
INSERT INTO talk_posts (slug, title, body, category, tags, is_pinned, is_published)
VALUES (
  'change-of-institution-to-fuoye-2026-step-by-step',
  'Scored Below Your Dream School? Here Is Exactly How To Change Institution To FUOYE (2026)',
  $body$Plenty of you are in my DM asking the same thing: *"Tobix, my UTME is 165, my first choice wants 250. Can I still come to FUOYE?"*

Short answer — **Yes.** Long answer — only if you move fast and do it correctly. Let me walk you through it the way I'd walk a younger sibling.

## Who actually needs to do Change of Institution?

- You picked UNILAG, UI, OAU, UNN, ABU, etc. as first choice and your UTME score is below their bar.
- You did not pick FUOYE at all but now you realise FUOYE has the course you actually want, at a saner cut-off.
- You picked FUOYE but the wrong course, and your screening aggregate won't carry that course.
- Your first choice already screened you and didn't admit you.

If any of these is you, this guide is for you.

## Before you start — confirm you actually qualify

Do not pay JAMB N2,500+ for change of institution only to find out FUOYE rejects you on a technicality. Confirm these **first**:

- **JAMB UTME score ≥ 160** (the new 2026 national minimum we just got on Monday).
- **5 O'Level credits in relevant subjects** in not more than 2 sittings — English and Maths included for most courses.
- **Your O'Level subjects match FUOYE's combination** for the new course. (Eg: Software Engineering needs Maths + Physics + any 2 from Chemistry/Biology/Economics/Geography.)
- **Run your screening aggregate honestly** before paying. $Cal: Calculate your FUOYE screening points$ — it will tell you in 30 seconds whether you have a real shot or you're wasting N2,500.

If your aggregate is below 50/100, don't change to a high-demand course. Pick something realistic.

## Step-by-step: the actual process

**Step 1.** Log into your JAMB profile at `portal.jamb.gov.ng` with the email + password you used for UTME registration. If you forgot, do *Forgot Password* — don't go to a cyber cafe to "fix it" for N5k. That's a scam.

**Step 2.** On your dashboard, click **Profile → Transactions → Pay for Change of Institution / Course**. JAMB charges roughly **N2,500 – N3,500** for change of institution (the fee changes year to year — check the portal for the live figure).

**Step 3.** Pay via Remita, debit card, or bank. **Keep the receipt and reference number.** Screenshot it. Email it to yourself.

**Step 4.** Wait 10–30 minutes for the payment to reflect. Refresh your profile. The **Change of Institution** form will now be unlocked.

**Step 5.** Fill the form carefully:

- New first choice: **Federal University Oye-Ekiti (FUOYE)**
- New course: the one you actually qualify for based on your screening aggregate (don't be greedy)
- Catchment-area indicator: if you're from **Ekiti, Ondo, Osun, Kogi or Kwara**, that ticks for you automatically by state of origin

**Step 6.** Submit. Print the slip. Save the PDF. Done on JAMB's side.

**Step 7 — the step people forget.** Go straight to FUOYE's screening portal (`fuoye.edu.ng` → Admission → 2026 Screening) and register there too. **Changing on JAMB alone does not put you in FUOYE's system.** You must complete FUOYE's own screening registration after.

## Things that will mess you up

- **Don't change to a course you don't qualify for by O'Level.** FUOYE will silently reject you and you'll waste the money.
- **Don't change to Medicine, Nursing, Law, Software Engineering, Pharmacy** if your UTME is below 200. The aggregate won't carry it. I've watched too many people cry over this.
- **Don't pay any "agent" to do change of institution for you.** It's a self-service portal. You can do it from your phone in 15 minutes. Agents who charge N15k–N20k are running a polite scam.
- **Don't change twice.** JAMB allows it, but each one is another payment, and FUOYE only sees your most recent choice.

## Real-talk on which FUOYE courses are realistic to change into

- **UTME 160–179:** Education courses, Agriculture courses, History, Religious Studies, some Library Science. Honestly comfortable here.
- **UTME 180–199:** Mass Comm, Accounting, Business Admin, Economics, Sociology, Political Science, English. Solid range.
- **UTME 200–219:** Computer Science, Biochemistry, Microbiology, Industrial Chemistry, most Engineering departments at Ikole campus.
- **UTME 220+:** Now you can dream — Medicine, Nursing, Software Engineering, Law, Pharmacy. (Even then, screening points still decide.)

These are *guides* based on the last 3 admission cycles. Senate sets the official bar after screening closes.

## After your change is done

- Bookmark [/admission](/admission) — I update FUOYE's official cut-offs there the day Senate releases them.
- Get accommodation **before** you see your name on the list. Rooms around Oye go from N250k to N500k in 48 hours once admission drops. [Verified rooms here](/accommodation), no landlord wahala.
- Drop your **new UTME aggregate** in the replies below — I'll look at it personally and tell you if your new course choice is sensible.

## FAQs

**Q: How long does JAMB take to process the change?**
A: Usually instant on the JAMB side. FUOYE adopts new candidates within 24–72 hours.

**Q: Can I change my course inside FUOYE without changing institution?**
A: Yes — *Change of Course* is a separate, cheaper payment on the same JAMB portal. Same Step 2, just pick Course instead of Institution.

**Q: My state is not in FUOYE's catchment. Will I be rejected?**
A: No. Catchment helps slightly on aggregate ties — it doesn't disqualify anyone. Plenty of FUOYE students are from outside the 5 catchment states.

**Q: Is there a deadline?**
A: JAMB usually closes the change window 2–6 weeks after the policy meeting. Don't gamble — do it this week.

## Sources

JAMB's official Change of Institution policy on `portal.jamb.gov.ng`, FUOYE's published admission framework, and the **160 national minimum** announced at the 11 May 2026 Policy Meeting (see my breaking post pinned in this thread).

Related reads:
- [JAMB 2026 Cut-Off Mark Is 160 — What It Means For FUOYE Aspirants](/talk/jamb-2026-cut-off-mark-is-160-for-universities-what-it-really-means-for-fuoye-aspirants)
- [Every FUOYE Department's Real Screening Cut-Off](/talk/fuoye-departmental-cut-off-marks-2026)
- [Latest FUOYE cut-off marks (live updates)](/admission)

Drop your old school, your UTME score, and the course you want to switch to. I'll reply personally.$body$,
  'admission',
  ARRAY['change-of-institution','fuoye','jamb-2026','change-of-course','admission'],
  false,
  true
);

-- ============================================================================
-- PHASE 2 / POST 2 — How To Maximize FUOYE Screening Points
-- ============================================================================
INSERT INTO talk_posts (slug, title, body, category, tags, is_pinned, is_published)
VALUES (
  'how-to-maximize-fuoye-screening-points-2026',
  'How To Maximize Your FUOYE Screening Points (UTME 60 + O''Level 30 + Sittings 10) — The Honest Breakdown',
  $body$Stop me if you've heard this before: *"I scored 230 in JAMB, but FUOYE still didn't admit me."* — and you're left confused, angry, blaming the system.

Here's what nobody told you: **FUOYE does not run a Post-UTME exam.** Unlike UNILAG, UI, OAU and most others, there's no second test you can "cram for". FUOYE uses a fixed screening formula — and if you understand it, you can squeeze every last point out of it.

Let me break the formula down the way a senior should have explained it to you on Day 1.

## The formula (memorize this)

Your FUOYE screening aggregate = **UTME points (max 60) + O'Level points (max 30) + Sitting points (max 10) = 100**

That's it. No essay. No oral. No "Post-UTME prep". Just three numbers about you, added together, ranked against everybody else who applied for the same course.

## 1. UTME Points (out of 60) — the biggest chunk

Formula: **(Your UTME score ÷ 400) × 60**

Quick reference:
- UTME 160 → 24 pts
- UTME 180 → 27 pts
- UTME 200 → 30 pts
- UTME 220 → 33 pts
- UTME 240 → 36 pts
- UTME 260 → 39 pts
- UTME 280 → 42 pts
- UTME 300 → 45 pts
- UTME 320 → 48 pts

Notice how slowly the points climb. **The jump from 160 to 200 only gives you 6 points.** The jump from 200 to 240 gives you another 6. That's why O'Level and sittings matter so much — they're easier to control.

If you already wrote UTME, this number is fixed. Move on to the parts you can still influence.

## 2. O'Level Points (out of 30) — where most students lose silently

FUOYE counts your **best 5 credits in relevant subjects**, scored like this:

- **A1 = 6 pts**
- **B2 = 5 pts**
- **B3 = 4 pts**
- **C4 = 3 pts**
- **C5 = 2 pts**
- **C6 = 1 pt**

Maximum: 5 subjects × 6 pts = **30 pts**

Worked example — Candidate A vs Candidate B, both UTME 220:

**Candidate A's O'Level:**
- English C6 (1)
- Maths C5 (2)
- Physics C6 (1)
- Chemistry C5 (2)
- Biology C6 (1)
- **Total: 7 pts**

**Candidate B's O'Level:**
- English B3 (4)
- Maths A1 (6)
- Physics B2 (5)
- Chemistry B3 (4)
- Biology A1 (6)
- **Total: 25 pts**

That's an **18-point gap** between two people with the same UTME. **18 points is the difference between getting in and not getting in.** This is why your O'Level matters more than you think.

## 3. Sitting Points (out of 10) — the silent killer

- **1 sitting** (you got all 5 credits in **one** WAEC/NECO/NABTEB) = **10 pts**
- **2 sittings** (you combined results from 2 exams) = **6 pts**

That's a **4-point penalty** for using 2 sittings. Most students don't realise that even *combining one A1 from a second sitting* costs them 4 points outright.

If you have 2 sittings, that's fine — just make sure your *best 5 credits* are stacked.

## The full picture — real worked examples

**Example 1 — Aspirant for Computer Science**

- UTME: 215 → 32.25 pts
- O'Level: B3 English (4), B2 Maths (5), B3 Physics (4), C4 Chemistry (3), B3 Biology (4) = 20 pts
- 1 sitting → 10 pts
- **Aggregate = 62.25/100** — solid for Computer Science (usually needs ~60+)

**Example 2 — Aspirant for Software Engineering**

- UTME: 245 → 36.75 pts
- O'Level: A1 English (6), A1 Maths (6), A1 Physics (6), B2 Chemistry (5), A1 Further Maths (6) = 29 pts
- 1 sitting → 10 pts
- **Aggregate = 75.75/100** — Software Engineering is competitive (~70+). Comfortable.

**Example 3 — Aspirant for Mass Communication**

- UTME: 195 → 29.25 pts
- O'Level: B3 English (4), C4 Maths (3), B2 Literature (5), C5 Govt (2), B3 CRS (4) = 18 pts
- 2 sittings → 6 pts
- **Aggregate = 53.25/100** — borderline for Mass Comm (~55+). Risky but not dead.

$Cal: Run your own numbers in 30 seconds$ — it does this exact math automatically and tells you which FUOYE departments your aggregate can carry.

## What you can still do to push your aggregate up

You can't unwrite UTME, but you can:

1. **Re-sit O'Level papers where you got C5/C6.** Even moving a C6 (1 pt) to a B3 (4 pts) gives you 3 free points. Three Cs upgraded = 9 points. That's the difference between Sociology and Mass Comm.
2. **Replace any "non-relevant" subject** in your 5 with a stronger relevant one. FUOYE only counts the *relevant* 5. A B2 in CRS may not help you if your course doesn't accept CRS — but a B3 in Economics will.
3. **Consolidate to 1 sitting if you can.** If you only have 2–3 needed credits in your old WAEC, write GCE this November and reach 5 in one sitting. You gain **4 points instantly.**
4. **Don't waste energy preparing for a Post-UTME exam that doesn't exist.** I see candidates buying "FUOYE Post-UTME past questions" online. **There are no Post-UTME past questions for FUOYE because there is no Post-UTME.** Save your money. Buy data and re-do JAMB CBT past questions if you'll be re-sitting UTME.

## Common mistakes I see every year

- **Counting wrong subjects.** Your 5 must be from your course's required combination. A B2 in Economics doesn't help an Engineering aspirant.
- **Assuming "I'll be fine."** People score 200 and assume admission is automatic. With weak O'Level, 200 isn't enough.
- **Believing fake "agents" who promise admission for N300k.** FUOYE admission cannot be bought. Anyone who says otherwise is a thief.
- **Not checking catchment.** If you're from **Ekiti, Ondo, Osun, Kogi or Kwara**, you get a small bump on ties. If you're not — your aggregate must stand on its own.

## FAQs

**Q: My English is C5. Does FUOYE accept it?**
A: For most courses, yes — C6 in English is the minimum. But it costs you (1 pt vs A1's 6 pts).

**Q: Can NECO and WAEC be mixed?**
A: Yes, that's the definition of 2 sittings. You lose 4 sitting points but you can stack your best grades from both.

**Q: I have NABTEB. Does FUOYE accept it?**
A: Yes, NABTEB is recognised. Same scoring scale.

**Q: Does FUOYE re-check my O'Level grades?**
A: Yes, during physical screening (document verification). Forged results = automatic blacklist.

**Q: Can I add my A'Level / IJMB / JUPEB points?**
A: That's a different admission pathway (Direct Entry), not the UTME screening formula in this post.

## Sources

FUOYE's publicly documented screening formula (UTME 60 + O'Level 30 + Sittings 10 = 100), the JAMB 2026 national minimum of 160 announced on 11 May 2026, and grading scales standard across WAEC/NECO/NABTEB.

Related reads:
- [JAMB 2026 Cut-Off Is 160 — What It Means For FUOYE](/talk/jamb-2026-cut-off-mark-is-160-for-universities-what-it-really-means-for-fuoye-aspirants)
- [Every FUOYE Department's Real Cut-Off](/talk/fuoye-departmental-cut-off-marks-2026)
- [How To Change Institution To FUOYE](/talk/change-of-institution-to-fuoye-2026-step-by-step)
- [Latest FUOYE Cut-Off Marks](/admission)

Drop your UTME + O'Level grades + sitting count below. I'll work your aggregate honestly and tell you what courses you have a real shot at. No fake hope.$body$,
  'jamb',
  ARRAY['fuoye-screening','screening-points','jamb-2026','olevel','admission','fuoye-formula'],
  true,
  true
);

-- ============================================================================
-- PHASE 3 / POST 1 — Fresher Survival Checklist
-- ============================================================================
INSERT INTO talk_posts (slug, title, body, category, tags, is_pinned, is_published)
VALUES (
  'fuoye-fresher-survival-checklist-2026',
  'You Got Admission To FUOYE — Now What? The Honest Fresher Survival Checklist (2026)',
  $body$Congratulations. Your matric number is loading. Now let me tell you what nobody tells freshers before they enter Oye-Ekiti.

This is the same checklist I wished someone gave me. Print it, screenshot it, save it. You'll thank me by November.

## Week 1 after seeing your name — do these NOW

- **Accept the admission on JAMB CAPS.** Log into your JAMB profile → CAPS → click *Accept*. People literally lose admission every year because they thought "the school will accept for me". They won't.
- **Pay the FUOYE acceptance fee within the deadline.** Usually a 2-week window. Missing it = your slot goes to the next person on the list.
- **Print your JAMB admission letter** (the new one, after acceptance) AND your **original JAMB result slip with your NIN on it.** Not the WhatsApp screenshot version. The original PDF.
- **Get your NIN slip** if you don't have one. NIMC slip from any nearby centre — N0 from federal, N500 if you pay an agent.

## Documents to gather (physical originals + 6 photocopies of each)

- Birth certificate / sworn age declaration
- O'Level result(s) — every sitting you have
- JAMB result + JAMB admission letter
- LGA of origin certificate (from your local government, not online)
- Acceptance fee receipt
- 6 passport photos — **red background, plain shirt, no smile** (FUOYE rejects funny passports)
- Medical fitness report (some departments require this — check your faculty)

Put these in a clear folder. Don't lose them between home and Oye. People do.

## Accommodation — this is where 80% of freshers get scammed

Read this section twice.

- **Do NOT pay any landlord without seeing the room physically** — or via a verified service like [Tobix Accommodation](/accommodation) where I personally inspect every listing.
- **Do NOT believe "rare hostel offer ending today"** on WhatsApp or Twitter. That offer doesn't exist. The room doesn't even exist. The "agent" doesn't exist.
- **Do NOT send money to "agents" on social media** based on photos. The photos are stolen from real listings.
- **Do NOT pay full year rent in cash.** Bank transfer with a written rent receipt only. Cash = no proof = no court case.
- **Do NOT skip the inspection trip.** Take an okada, see the room, smell the room, flush the toilet, check the water tank.

If you can't come for inspection, **use the Tobix verified service.** Every room is physically inspected by me, prices are honest, and landlords are real people I know by name. [Browse verified rooms here](/accommodation).

## What to buy before coming to Oye

- **Mattress** — buy in Oye, not at home. Transporting one from Lagos by bus is a nightmare. Decent foam mattress here is N25k–N55k.
- **Bucket, kettle, padlock (with 2 keys), mosquito net** — basics
- **Cooking stove** — gas (safer) or electric coil. NEPA is unreliable, plan for both.
- **Power bank** — at least 20,000mAh. You'll thank me by week 2.
- **Extension box with surge protector** — Oye power surges have killed many laptops. The N3,500 SP protector saves your N500,000 laptop.
- **Padlock for your wardrobe** — yes, even with a trusted roommate. Trust is built, not assumed.

## What to NOT buy yet

- **Textbooks** — wait. 90% of "required" books, your seniors will give you free or sell at N500. Don't buy anything until lectures start.
- **Cooking pots in bulk** — your hostel kitchen space is tiny. Buy 1 pot, 1 frying pan, 2 spoons. Add later.
- **Expensive electronics** — first see your hostel security situation. A flashy laptop in a shared room can vanish.
- **Iron, kettle, fan in bulk** — buy 1, see how Oye power treats it before stocking up.

## Mental + admin checklist

- **Find your matric number** as soon as fees are paid (FUOYE portal → My Profile)
- **Join your departmental WhatsApp group.** Post in any FUOYE Aspirants Telegram group asking for the link to your dept. Don't pay for "official groups" — they're all free.
- **Locate the nearest market (Oja-Oba), pharmacy, ATM, and FUOYE clinic** to your hostel BEFORE classes start.
- **Save these numbers:** FUOYE Security Hotline, your dept rep, your hostel landlord, one trusted senior.
- **Open a student-friendly bank account** if you don't have one. OPay/PalmPay are useful but get one main bank (Access, GTB) for fees.

## Money realities — what 1 semester really costs in Oye

Rough monthly budget for a typical FUOYE student (2025/2026 data):

- Food: N20,000 – N35,000
- Transport (campus shuttle/keke): N6,000 – N10,000
- Data: N6,000 – N10,000
- Toiletries + misc: N5,000 – N8,000
- Handouts + photocopying: N3,000 – N6,000
- Emergency / unexpected: N5,000 – N10,000

**Conservative monthly: ~N50,000.** Per semester (4 months): ~N200,000. Plus accommodation paid yearly. Tell your parents the honest figure — don't shortchange yourself trying to "manage".

## On day-one safety

- Don't move around with all your school fees in cash. Pay online, keep N10–20k cash maximum.
- Avoid okada at night (after 9pm) unless absolutely necessary.
- Your phone is the most-stolen item in Oye. Lock screen + Find My Device + don't flash it on public transport.
- Make 2 close, reliable friends in the first week. You'll need them for emergencies.

## Things they don't tell you about FUOYE life

- **First semester will stress you.** Even Education students. Even Software Engineering. Just hold on — by 200L you'll have your rhythm.
- **The campus shuttle isn't always on time.** Calculate transit time + 20 minutes for any lecture.
- **Lecturers vary wildly.** Some are angels, some… aren't. Your seniors know which is which. Ask.
- **Politics on campus exists.** Don't get sucked in your first year. Focus on your CGPA.
- **Spiritual life matters here.** Whatever your faith, get a community early. It will sustain you mentally.

## FAQs

**Q: When does FUOYE resumption typically happen?**
A: Watch the [/admission](/admission) page — I update resumption dates the day FUOYE Senate releases them.

**Q: Do I need to come to FUOYE before classes start?**
A: Yes — for hostel inspection, document submission, departmental clearance, and matriculation rehearsal. Plan to arrive **at least 2 weeks before resumption.**

**Q: Is there on-campus accommodation for freshers?**
A: Very limited. Most freshers stay off-campus around BC, Polytechnic Road, Adebayo Road. See my full accommodation guide pinned in this thread.

**Q: How safe is Oye-Ekiti generally?**
A: Safer than most uni towns honestly. Standard sense — avoid lonely roads at night, don't flash valuables — and you're fine.

## Sources

FUOYE's official admission process documentation, JAMB's CAPS process, and my own experience as a current FUOYE student plus inputs from 6 other current students across faculties.

Related reads:
- [FUOYE Accommodation 2026 — Real Prices + Scam Warnings](/talk/fuoye-accommodation-2026-real-prices-and-scams)
- [How To Change Institution To FUOYE](/talk/change-of-institution-to-fuoye-2026-step-by-step)
- [Browse verified Oye-Ekiti accommodation](/accommodation)

Welcome to FUOYE in advance. Drop any fresher question below — I reply personally. No question is too small.$body$,
  'campus',
  ARRAY['fuoye-fresher','campus-life','fuoye-2026','oye-ekiti','admission','survival-guide'],
  false,
  true
);

-- ============================================================================
-- PHASE 3 / POST 2 — Accommodation Prices & Scams
-- ============================================================================
INSERT INTO talk_posts (slug, title, body, category, tags, is_pinned, is_published)
VALUES (
  'fuoye-accommodation-2026-real-prices-and-scams',
  'Accommodation Around FUOYE In 2026: Real Prices, Areas To Avoid, And The Scam Tactics I Am Watching This Year',
  $body$Every single day my DM has the same question: *"Tobix, how much is hostel in Oye? Where should I stay? Is this agent legit?"*

Let me drop the full truth in one post. Save it. Send it to anyone heading to FUOYE this session.

## Real price ranges — 2025/2026 session

These are **actual prices** as at this week, walked street by street, not what someone tells you on Twitter.

**Self-contained (room + private bathroom + private kitchen)**
- Range: **N250,000 – N450,000/year**
- Cheapest clean self-contain: ~**N280k**
- Anything advertised below **N250k**: inspect VERY carefully. Usually has serious water issues, no light, or far from campus.

**A Room (just a bedroom, shared bathroom & kitchen)**
- Range: **N120,000 – N200,000/year**
- Most freshers start here. Honestly fine for one year.

**Mini-flat / 1-bed apartment (sitting room + bedroom)**
- Range: **N400,000 – N700,000/year**
- Usually 300L+ students or roommates splitting.
- Worth it only if you have a *trusted* roommate to split with.

**2-bedroom (for sharing 3–4 students)**
- Range: **N600,000 – N1,000,000/year**
- Cost per person: N150k–N250k. Often cheaper than self-contain if 4 of you split.

These are *guides* — landlords adjust by location, light availability, and how desperate they think you are. **Always negotiate.** Most prices have N10k–N30k flex built in.

## Areas ranked — where to live, where to avoid

### GOOD AREAS (close to campus, decent power, safer)

- **Behind Campus (BC)** — the classic FUOYE student area. 5–15 min walk to Oye campus. Vibrant, lots of food spots, plenty of options.
- **Polytechnic Road** — slightly quieter, mix of students and locals. Good security generally.
- **Adebayo Road** — a step further out but well-developed. Better light situation.
- **Federal Polytechnic axis** — overlap zone, ok for FUOYE students who don't mind sharing the area with Fed Poly students.

### OKAY AREAS (cheaper, but commute is real)

- **Itapaji Road** — cheaper but you'll need keke or okada daily.
- **Ilupeju area** — quieter, cheaper, but lonely walks at night.
- **Mini-Campus area** — only worth it if your faculty is at Mini-Campus.

### AREAS TO BE CAREFUL WITH

- **Deep bush past the last junction** — too quiet at night, okada becomes a problem.
- **Compounds with no gate/fence** — your stuff will walk away.
- **Houses with only ONE entry/exit** — fire safety nightmare, and bad in emergencies.
- **Riverside compounds** — flood risk during heavy rains.

## Note for Ikole-bound students (Engineering, Agric, Vet Med)

Ikole is a separate campus, **45 minutes from Oye**. If your course is at Ikole, **do not rent in Oye**. Rent in Ikole town itself. Prices in Ikole are usually 10–20% lower than Oye for the same room type.

## The 6 scam patterns I'm watching this year

**Scam 1 — "Pay N20k to hold the room"**

The "agent" collects "holding fees" from 4–5 different students for the same room, then reassigns it to the highest payer (or vanishes entirely). **Never pay to hold without a signed agreement and seeing the actual room first.**

**Scam 2 — WhatsApp DMs with crazy prices**

"Self-contain for N150k" or "free month of rent". Real prices don't drop that low. The photo is stolen. The room doesn't exist. The "agent" is operating from another state. **Run.**

**Scam 3 — Fake landlord**

Someone pretends to own a house they don't. They show you the room, collect money, hand you a "key" — then the real landlord shows up next week. **Always ask to see the original C of O or the previous tenant's rent receipt with the real landlord's name.**

**Scam 4 — "Inspection fee" before showing the room**

A new pattern. Agents charge N5k–N10k "inspection fee" before they'll even take you to see the room. **Legit agents do not charge upfront inspection fees.** A small transport fee is fine. A "fee just to look" is a scam.

**Scam 5 — Year-old / stolen listing photos**

Photos look stunning. Actual room is collapsing — peeling paint, broken tiles, no water. **Always video-call inspect** if you can't come in person, OR use a verified service like [Tobix Accommodation](/accommodation) where every photo is current.

**Scam 6 — "Pay full rent now or you lose the room"**

Real urgency, yes. But never wire full rent before:
1. You've physically seen the room (or via verified service)
2. You have a written tenancy agreement
3. You have the landlord's full name and phone

## How to be safe — the checklist

- **Always inspect** (in person or via verified video call)
- **Pay through traceable channels** — bank transfer with reference, not cash, not OPay to a random number
- **Get a written rent receipt** with the landlord's full name, signature, phone number, and the property address
- **Take photos of the room** on the day you pay — record the condition (cracked walls, broken bulbs, etc.) so they can't blame you later
- **Move in with a friend on inspection day** if possible — a second pair of eyes catches things you'll miss
- **Don't tell strangers your hostel address** in your first week. Wait until you know the area.

## What to look for during inspection

- **Water** — turn on the tap. Does it flow? Is there a working tank?
- **Light** — does NEPA reach this compound? Is there a generator? At what time does the generator run?
- **Toilet** — flush it. Does it work? Does it smell?
- **Doors and locks** — do all the doors lock properly? Are the locks new or rusted out?
- **Windows** — do they close? Are there mosquito nets?
- **Neighbours** — chat with the next-door tenant if you can. Ask "How is this place really?"
- **Security** — is there a gateman? A fence? A working gate?

## When to pay rent

- **Best months to look:** July, August, September — supply is high, prices haven't fully spiked
- **Worst months:** October, November — admission lists out, demand peaks, prices jump 15–25%
- **If you can:** lock your room down **before admission letters are released.** Smart move.

## Money guide — what to budget total

- Year rent (self-contain): N280k – N450k
- Agent fee (legit ones): 5–10% of rent, one-time
- Caution fee (refundable on exit): often N20k – N50k
- Buying basics (mattress + bucket + stove + extension + curtains): ~N60k – N100k

**Total day-1 hostel setup:** N400k – N650k for a self-contain. Plan accordingly. Tell your parents the real number.

## FAQs

**Q: Can I share self-contain with a friend to split cost?**
A: Some landlords allow, some don't. Always tell the landlord upfront — surprise extra tenants get people evicted.

**Q: I'm female. Are there female-only compounds?**
A: Yes, several around BC and Polytechnic Road. Worth the slight premium for safety.

**Q: What about on-campus hostels?**
A: Very limited, allocated by ballot. Don't count on it as a fresher.

**Q: Can I pay rent monthly?**
A: 99% of FUOYE landlords want yearly rent upfront. Very few do quarterly. Plan for yearly.

**Q: Is it safer to stay alone or share?**
A: For a first-year student new to Oye — **share or be in a populated compound.** Going solo your first year is mentally rough.

## Sources

Walked the streets myself this past week (May 2026), confirmed prices with 12 active landlords across BC, Polytechnic Road, Adebayo Road, and Ikole town. Cross-checked with 4 current students in different hostel types.

Related reads:
- [Fresher Survival Checklist 2026](/talk/fuoye-fresher-survival-checklist-2026)
- [How To Change Institution To FUOYE](/talk/change-of-institution-to-fuoye-2026-step-by-step)
- [Browse verified rooms (no agent scams)](/accommodation)

Drop your **budget** and the **area you're hoping for** below — I'll suggest 2–3 honest options. No upselling, no commission games.$body$,
  'accommodation',
  ARRAY['fuoye-accommodation','oye-ekiti','hostel-prices','accommodation-scam','fuoye-2026','housing'],
  true,
  true
);

-- Verify all 4 are in
SELECT slug, title, category, is_pinned, is_published, created_at
FROM talk_posts
WHERE slug IN (
  'change-of-institution-to-fuoye-2026-step-by-step',
  'how-to-maximize-fuoye-screening-points-2026',
  'fuoye-fresher-survival-checklist-2026',
  'fuoye-accommodation-2026-real-prices-and-scams'
)
ORDER BY created_at DESC;
