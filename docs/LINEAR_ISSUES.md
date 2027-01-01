# Linear Issues — P-HYA-29

> Full mirror of all issues from Linear project "nMiti 2.0: Verified Nepali Calendar, Panchang and Jyotish".
> Synced: 2027-01-01 | Total: 19 issues

---

## M0 Proof

### [ ] HYA-648 — Engine: explain every remaining month-start miss with the Surya Siddhanta model (BS 1975–2083)
**Status:** Backlog | **Priority:** [HIGH]
**Created:** 2026-12-27 | **Updated:** 2026-12-31

Context: document R15 in this project.

**Goal:** a clean-room engine that reproduces official month starts, with every exception explained.

**Do**

* Re-derive the month-start rule from classical or official sources, written by someone who has not read proprietary code.
* List each miss with its distance in minutes from the deciding boundary.
* Test bija and deshantara corrections one at a time, holding back years not used for tuning.
* Check Unicodist's 1,008/1,008 claim.

**Done when:** the rule has a cited source and each remaining miss is explained or recorded as unexplained.

---

### [~] HYA-649 — Data: build a primary-source test set from NPNS almanac PDFs
**Status:** In Progress | **Priority:** [HIGH]
**Created:** 2026-12-27 | **Updated:** 2027-01-01

Libraries may copy each other, so they cannot prove accuracy.

**Do**

* Collect every almanac PDF available from [npns.gov.np](<http://npns.gov.np>), with file hashes.
* Record month lengths for each year, checked by a second reader.
* Run the engine and our dataset against them.
* Confirm the terms for publishing the extracted facts (see (https://linear.app/hyamuji/issue/HYA-362/commons-legal-review-publishing-tithipanchang-reference-data-layer-2)).

**Done when:** each row marked official cites a PDF and page.

---

### [x] HYA-652 — Legal: licences, clean-room rules and terms for almanac facts
**Status:** Canceled | **Priority:** [URGENT]
**Created:** 2026-12-28 | **Updated:** 2027-01-01

Skipped per project owner decision (2027-01-01). Legal review deferred.

---

### [ ] HYA-653 — Research: blind test with 2081 and older almanacs, plus boundary-day stress set
**Status:** Backlog | **Priority:** [HIGH]
**Created:** 2026-12-28 | **Updated:** 2026-12-31

**Do:** write predictions for almanac years we have not used, commit them with a date, then read the almanacs. List days where a tithi changes within 30 minutes of sunrise and check those separately.

**Done when:** hits and misses are published, with no tuning after the check.

---

### [ ] HYA-657 — Product: interview 10 users in Nepal and abroad
**Status:** Backlog | **Priority:** [MED]
**Created:** 2026-12-28 | **Updated:** 2027-01-01

Include households, diaspora users, a developer and an astrologer. Ask what they use now, what goes wrong, and test the wireframes.

**Done when:** notes are summarised and the wireframes updated.

---

### [ ] HYA-661 — Check the 2084 forecast against the first approved 2084 patro (from about Magh 15, 2083)
**Status:** Backlog | **Priority:** [HIGH]
**Created:** 2026-12-31 | **Updated:** 2027-01-01

Compare the frozen forecast in R17 (month lengths and festival dates) with the official 2084 almanac. Do not edit the forecast first.

Approved patros have usually appeared from Magh; 2083's were delayed to Falgun, so the date may slip.

**Pass:** all 12 month lengths match. Report every festival miss. Quickest early check: Ashadh 1, 2084 should be 16 Jun 2027 (libraries say 15 Jun).

---

### [x] HYA-662 — Legal: read the amended Samiti order and confirm whether apps and APIs need approval
**Status:** Canceled | **Priority:** [URGENT]
**Created:** 2026-12-31 | **Updated:** 2027-01-01

Skipped per project owner decision (2027-01-01). Legal review deferred.

---

### [~] HYA-663 — Freeze: commit nmiti-core 0.1.0 and the 2084 forecast to Git before the patro appears
**Status:** In Progress | **Priority:** [URGENT]
**Created:** 2027-01-01 | **Updated:** 2027-01-01

The only code is a zip delivered in chat, and the 2084 forecast sits in an editable document (R17). A dated commit makes the blind test checkable and stops the code being lost.

**Do**

* Create a private repository.
* Commit nmiti-core 0.1.0 exactly as delivered. No fixes or port in this commit.
* Add the R17 forecast (month lengths and festival dates) as a file, tag it `forecast-2084`, and push.
* Record the commit hash in a comment here.

**Done when:** the tag is on the remote, dated before we had the official 2084 almanac.

---

### [ ] HYA-664 — Reviewer: find a qualified Nepali jyotishi or dharmashastra scholar to sign off festival rules
**Status:** Backlog | **Priority:** [HIGH]
**Created:** 2027-01-01 | **Updated:** 2027-01-01

Software can compute a tithi. Deciding which day a festival falls on needs textual judgement, so every released rule needs a named human reviewer.

**Do**

* List 2–3 candidates and agree how they review and are credited.
* First set: Janmashtami, Bhai Tika, Fagu Purnima, and the Makara and Karka night rules.

**Done when:** a reviewer has agreed and signed off the first set, with texts cited.

---

## M1 Engine

### [ ] HYA-651 — Engine: ship the official-Nepal (Surya Siddhanta) sun, moon and tithi as the core profile
**Status:** Backlog | **Priority:** [URGENT]
**Created:** 2026-12-28 | **Updated:** 2027-01-01

See R16 (old project) and R17.

**Do**

* Run nmiti-core against the 2082 and 2083 daily tithis and list every differing day.
* Keep Surya-Nepal and Modern as separate named profiles, and compare them.
* Re-check festival dates, especially where the two profiles differ.
* Confirm the result against the official PDFs ((https://linear.app/hyamuji/issue/HYA-649/data-build-a-primary-source-test-set-from-npns-almanac-pdfs)) before making it the default.

**Done when:** the difference count is recorded, both profiles are selectable, and every API value names its profile.

*1 Jan 2027: replaced a step that relied on an older Dart engine we do not have.*

---

### [ ] HYA-654 — Engine: core package and repository with golden tests in CI
**Status:** Backlog | **Priority:** [HIGH]
**Created:** 2026-12-28 | **Updated:** 2027-01-01

Committing 0.1.0 unchanged and tagging the forecast is now its own M0 issue. This issue is the proper package.

**Do**

* Start once the `forecast-2084` tag exists. Score 2084 with the tagged code, not the new package.
* Choose the language (Dart, TypeScript or staying in Python).
* Build the core to the blueprint structure, using 0.1.0 outputs as golden tests.

**Done when:** BS to AD and AD to BS, month lengths and sunrise tithi pass golden tests in CI with no third-party runtime dependency.

---

## M2 Panchang and festivals

### [ ] HYA-655 — Panchang: nakshatra, yoga and karana tested against official days
**Status:** Backlog | **Priority:** [MED]
**Created:** 2026-12-28 | **Updated:** 2026-12-28

**Done when:** each limb has start and end times and a recorded match rate against values read from the official almanac.

---

### [ ] HYA-656 — Festivals: cited rules, tie-breaks and yearly official overrides (start with 3 misses)
**Status:** Backlog | **Priority:** [HIGH]
**Created:** 2026-12-28 | **Updated:** 2026-12-28

First run on 2083: 12 of 15. Misses: Janmashtami, Bhai Tika, Fagu Purnima.

**Do:** cite the classical rule for each festival, including what happens when a tithi covers two days or none. Include lunar months and adhik and kshaya months.

**Done when:** rules are data with citations, and they pass a year not used to write them.

---

### [ ] HYA-665 — Official lists: Samiti saait dates and Gazette public holidays
**Status:** Backlog | **Priority:** [HIGH]
**Created:** 2027-01-01 | **Updated:** 2027-01-01

Families look up saait (marriage, bratabandha, house entry) and holidays, and neither had an issue. They come from different authorities: the Samiti for saait, government notices in the Gazette for holidays.

**Do**

* Enter the current lists with source, page and date read.
* Keep each as its own data layer. Do not compute saait until the rules are cited and reviewed.
* Support dates that can only be announced (for example Eid, by moon sighting).
* Check the terms for republishing ((https://linear.app/hyamuji/issue/HYA-652/legal-licences-clean-room-rules-and-terms-for-almanac-facts), (https://linear.app/hyamuji/issue/HYA-662/legal-read-the-amended-samiti-order-and-confirm-whether-apps-and-apis)).

**Done when:** every entry shows official status and its source.

---

## M3 Product

### [ ] HYA-658 — API: v1 contract with status, profile, rule and source on every value
**Status:** Backlog | **Priority:** [MED]
**Created:** 2026-12-28 | **Updated:** 2026-12-28

Endpoints: today, date, month, convert, festivals.

**Done when:** a versioned schema is published and tested against the engine.

---

### [ ] HYA-659 — Web: Today, Month, Day detail, Convert and Accuracy screens
**Status:** Backlog | **Priority:** [MED]
**Created:** 2026-12-28 | **Updated:** 2026-12-28

Build from the wireframes document, mobile first, in Nepali and English.

**Done when:** the screens work offline for the calendar and show official or provisional status.

---

### [ ] HYA-666 — Family dates by tithi: janma tithi and shraddha reminders, kept on the device
**Status:** Backlog | **Priority:** [MED]
**Created:** 2027-01-01 | **Updated:** 2027-01-01

Tithi birthdays and yearly shraddha fall on a different date each year, which makes them a direct use of the engine.

**Do**

* Cite which part of the day decides the tithi for each use, and how extra months and skipped tithis are handled (reviewer sign-off).
* Offline reminders; family dates stay on the device by default.
* Test the idea in the user interviews ((https://linear.app/hyamuji/issue/HYA-657/product-interview-10-users-in-nepal-and-abroad)).

**Done when:** rules are cited and reviewed, and reminders work offline.

---

## M4 Jyotish

### [ ] HYA-660 — Jyotish: research lagna and planet methods, then define the editorial firewall
**Status:** Backlog | **Priority:** [LOW]
**Created:** 2026-12-28 | **Updated:** 2027-01-01

**Do:** find the planet method the Samiti uses, test lagna and graha positions, and write the rules for labelling interpretation and protecting birth data.

**Done when:** methods are chosen with evidence. No prediction feature ships before this.

---

### [ ] HYA-667 — Kundali inputs: old Nepal time, ghadi-pala birth times and the Moon model
**Status:** Backlog | **Priority:** [LOW]
**Created:** 2027-01-01 | **Updated:** 2027-01-01

* **Old clock time:** most sources, including the [tz database](<https://lists.iana.org/hyperkitty/list/tz@iana.org/thread/X3LVW3VTLWK6MWBAZNJRXFNS6MWIF7AO/>), have Nepal on UTC+5:30 from 1920 until 1986. [One page](<https://timeanddate.com/time/zone/nepal>) says 1956. Verify before relying on it.
* **Traditional records:** birth time may be given in ghadi and pala after sunrise.
* **Moon model:** Surya Siddhanta and modern Moon positions can differ by a degree or more. That can change the nakshatra pada (and so the nwaran name letter) and move dasha dates by months.

**Done when:** both kinds of birth time work, the profile used is shown, and differences between profiles are visible.

---
