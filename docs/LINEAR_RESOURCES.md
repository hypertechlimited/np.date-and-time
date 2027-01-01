# Linear Resources — P-HYA-29

> Full mirror of all documents/resources from Linear project.
> Synced: 2027-01-01 | Total: 8 documents

---

## 1 · Blueprint: what we build and how it works
**Last updated:** 2026-12-31

## Vision and scope (proposed 31 Dec 2026, not yet approved)

**Vision:** the Nepali calendar you can check. The answer first, the proof one tap away.

| Stage | Build | Move on when |
| -- | -- | -- |
| M0 Proof | Test set, licences, 10 user interviews | Misses are explained and data use is cleared |
| M1 Engine | Repository, automated tests | Anyone can reproduce our results |
| M2 Panchang | Festival rules with sources | Every released rule is cited |
| M3 Product | Today (offline), Month, Convert, Festivals, API | Real users rely on it |
| M4 Jyotish | Kundali, private on the device | Calculation is verified and kept apart from opinion |

**Possible additions:** Nepal Sambat dates, home screen widgets, calendar subscription, alerts when an official date changes.

**Held back for now:** horoscopes, marketplace features, ads.

**Open decision:** for users abroad, headline Nepal's official festival date (recommended, with local tithi times below) or recalculate it for their city.

## Product

For people in Nepal and abroad: today's date, tithi and festivals. For developers: an API and package. Later, for astrologers: verified calculations.

## How it works

```mermaid
flowchart LR
  A[Sun and Moon<br/>Surya Siddhanta] --> B[Month starts<br/>BS calendar]
  A --> C[Tithi and other limbs]
  B --> D[Lunar months]
  C --> D
  D --> E[Festival rules]
  F[Official almanac<br/>yearly override] --> G[Published value]
  B --> G
  C --> G
  E --> G
  G --> H[API] --> I[Web, app, widgets]
```

| Step | Rule |
| -- | -- |
| BS month start | Kathmandu day holding the sun's sign change. Magh after sunset: next day. Shrawan before sunrise: previous day |
| Tithi | Each 12° of moon minus sun; the one at sunrise names the day |
| Lunar month | New moon to new moon, named by the sun's sign. No sign change inside: adhik (extra) month |
| Festival | A tithi in a lunar month at a set time of day |
| Published value | Official almanac wins; otherwise computed and marked provisional |

## Every value carries

```json
{"value": "...", "status": "official | computed | disputed",
 "profile": "surya-nepal", "rule": "...", "source": "...", "engine": "0.1.0"}
```

## Structure (proposed)

```
nmiti/
  core/        sun, moon, sunrise, month, tithi (no dependencies)
  festivals/   rules as data + yearly official overrides
  data/        almanac facts with file hash and page
  api/         versioned JSON
  web/         site and widgets
  app/         mobile
  research/    experiments, blind tests, negative results
  docs/        methods and decisions
```

Language is not decided. The old plans used Dart and Flutter; keeping them is the default unless HYA's team prefers otherwise.

## Principles

1. Calculation and prediction stay separate.
2. Disagreements are shown, with the reason.
3. Birth details are private by default.
4. No copied code. Every rule has a cited source before release.

---

## 2 · Wireframes (mobile first, draft 1)
**Last updated:** 2026-12-28

Low-fidelity drafts. Values in brackets are placeholders. Bottom navigation: Today · Month · Convert · Festivals · More.

## A. Today

```
┌──────────────────────────────┐
│ nMiti          📍Kathmandu ▾ │
├──────────────────────────────┤
│  [BS date, large]            │
│  [weekday] · [AD date]       │
│  तिथि [name] till [time]     │
│  ✔ Official  · How we know ▸ │
├──────────────────────────────┤
│ Sunrise [..]   Sunset [..]   │
│ Nakshatra [..] Yoga [..]     │
├──────────────────────────────┤
│ Next festival: [name] in [n]d│
└──────────────────────────────┘
```

## B. Month

```
┌──────────────────────────────┐
│ ‹   [Month] [Year]        ›  │
│ आ  सो  मं  बु  बि  शु  श      │
│ 1   2   3   4   5   6   7    │
│ t   t   t  t●   t   t   t    │
│ ... (t = tithi, ● festival)  │
│ Legend: solid official,      │
│         dashed provisional   │
└──────────────────────────────┘
```

## C. Day detail: "How we know"

```
┌──────────────────────────────┐
│ ← [BS date]                  │
│ Tithi    [name]              │
│ Starts   [time]              │
│ Ends     [time]              │
│ Rule     at sunrise          │
│ Source   [almanac, page]     │
│ Other methods differ ▸       │
│ [Report an error]            │
└──────────────────────────────┘
```

## D. Convert

```
┌──────────────────────────────┐
│ ( BS → AD )   ( AD → BS )    │
│ Year [..] Month [..] Day [..]│
│ Result: [date], [weekday]    │
│ Status: official/provisional │
│ [Copy]  [Share]              │
└──────────────────────────────┘
```

## E. Festival

```
┌──────────────────────────────┐
│ [Festival]        [date]     │
│ In [n] days · [remind me]    │
│ Why this date:               │
│   [tithi] at [time of day]   │
│ Your city abroad: [date]     │
└──────────────────────────────┘
```

## F. Accuracy (public)

```
┌──────────────────────────────┐
│ How often are we right?      │
│ Month starts  [n / total]    │
│ Tithi days    [n / total]    │
│ Festivals     [n / total]    │
│ Misses and why ▸             │
└──────────────────────────────┘
```

## G. Kundali (M4)

```
┌──────────────────────────────┐
│ Birth date, time, place      │
│ 🔒 Stays on your device      │
│ [Chart]  Lagna · Rashi       │
│ Calculated ▸ | Opinion ▸     │
└──────────────────────────────┘
```

## Screens still to design

Onboarding, language choice, search, settings, offline and error states.

---

## 3 · Research: what is proven, how we challenge it, old work index
**Last updated:** 2026-12-31

## Status check, 31 Dec 2026 (read this first)

| Claim | Status | Source |
| -- | -- | -- |
| Month starts BS 1975–2083 | 1,291 / 1,308 (Nepal time), 1,295 (Kathmandu mean time). Replaces 1,293 below | R17, library reference |
| Five limbs by Saurokta, other planets by Ketaki | Stated in the Samiti's 2084 notice as reported by the press | [Khabarhub](<https://khabarhub.com/2026/11/1023584/>) |
| Bija −4 and modern true sunrise | Inferred from numbers, not stated by the Samiti | R17 |
| 2084 almanac | Expected by the second week of Magh; festival decisions were pending on 22 Dec | [Nepal Khabar](<https://nepalkhabar.com/society/294490-2026-12-22-8-30-41>) |
| Outside check of tithi method | Another project reports 6,120 / 6,209 days (BS 2067–2083) against Hamro Patro. Not rerun by us, secondary reference | [OSN PR 20](<https://github.com/Unicodist/OSN.NepaliCalendar/pull/20>) |
| Outside claim on month starts | All 1,008 months of BS 2000–2083. Unverified; we have not scored the same range | [OSN issue 16](<https://github.com/Unicodist/OSN.NepaliCalendar/issues/16>) |

**Still open:** our own reading of the official PDFs, primary texts for festival rules, the 2000–2083 comparison, licences, a code repository.

## Evidence so far (28 Dec 2026)

| Claim | Result | Weakness |
| -- | -- | -- |
| Month starts, BS 1975–2083 | 1,293 / 1,308 | Exception rules were found by fitting; reference is a library |
| Sunrise tithi, 2082–2083 | 730 / 730 | Data source filters with a similar model |
| 2083 festival holidays, rules written before running | 12 / 15 | One year; rules not yet cited from texts |

**Festival misses:** Janmashtami (no day matched at midnight), Bhai Tika (tithi held on 10 and 11 Nov; official 11), Fagu Purnima (computed 22 Mar; official 21 Mar for hill districts). Not tuned afterwards. The extra Jestha month of 2083 was detected.

Holiday dates compared against published 2083 lists, for example [Mercantile's](<https://www.mercantile.com.np/holidaylist.php>) and [Nepal Info Spot's](<https://nepalinfospot.com/tools/nepali-calendar/2083>), not the Gazette itself.

## Challenge ladder

**Update 31 Dec 2026:** see R17. An independent rebuild reproduces 367 printed end times within 1 minute, 730/730 sunrise tithi, 1,291–1,295 of 1,308 month starts, and 46/49 festival dates before rule changes. It also reproduces the 2084 line below. Ladder step 4 (our own reading of the PDF) is still open.

A claim moves up only when it passes the step.

1. **Reproduces** known values.
2. **Held out:** passes years not used to build it.
3. **Pre-registered:** prediction written and dated before checking.
4. **Primary source:** read by us from the official PDF.
5. **Adversarial:** tested on days where a boundary is within minutes.
6. **Second reader:** someone else reruns it from the docs.

Negative results are recorded. Nothing is called "Done" without code and a test we hold.

## Blind prediction, registered today

The prototype engine gives BS 2084 month lengths `31,32,31,32,31,30,30,30,29,29,30,31`. Compare with the official 2084 almanac when published. Do not edit this line.

## Old work: how to treat it

| Source | Keep | Caution |
| -- | -- | -- |
| [R15](<https://linear.app/hyamuji/document/r15-surya-siddhanta-explains-bs-month-starts-27-dec-2026-6f4951b62a0a>) month starts | Method and results | Licence note applies |
| [R16](<https://linear.app/hyamuji/document/r16-surya-siddhanta-reproduces-the-official-tithis-27-dec-2026-6047be1342f4>) tithi | Method and results | Pre-filtered data |
| [Old charter](<https://linear.app/hyamuji/document/nmiti-what-we-are-building-charter-draft-1-f4bf76f34d9d>) | Principles | Superseded by the blueprint |
| (https://linear.app/hyamuji/issue/HYA-401/r6a-master-plan-nepal-first-public-truth-data-panchang-what-we-proved), (https://linear.app/hyamuji/issue/HYA-439/r10-reverse-engineering-and-leap-plan-market-gaps-competitor-system) plans | Market gaps, obstacle list | Engine claims refer to code we do not have |
| (https://linear.app/hyamuji/issue/HYA-448/r109-calendar-methods-corpus-month-lengths-festival-nirnaya-vyapti), (https://linear.app/hyamuji/issue/HYA-367/build-festival-rules-module-tithi-at-sunrise-engine-variant-rules-npns) | Festival rule classes and cases | Cite primary texts before encoding |
| (https://linear.app/hyamuji/issue/HYA-371/resolve-kojagrat-purnima-2083-printed-oct-25-vs-r6-web-adjudication) | Kojagrat dispute | Useful hard test |
| (https://linear.app/hyamuji/issue/HYA-357/watch-official-2084-patro-publication-add-verified-row-within-7-days), 359 | 2084 watch, disputed years | Open |
| R3–R8 documents linked from old issues | Not found in the document list | Re-do what we need |

## Open questions

* Which bija and sunrise conventions does the Samiti state itself?
* Which planet method applies (an old note says Ketaki)?
* What are the terms for publishing almanac facts?
* Do people in Nepal want this, and what would they pay for?

---

## 4 · Daily research plan and log (29 Dec 2026 – 11 Jan 2027)
**Last updated:** 2026-12-31

Runs daily at 05:00 Asia/Kathmandu through a Linear automation.

## Plan

| Day | Date | Question | Issue |
| -- | -- | -- | -- |
| 1 | 29 Dec | Which official almanac PDFs can be obtained, for which years? | (https://linear.app/hyamuji/issue/HYA-649/data-build-a-primary-source-test-set-from-npns-almanac-pdfs) |
| 2 | 30 Dec | What does the Samiti itself say about its method, bija and sunrise? | (https://linear.app/hyamuji/issue/HYA-649/data-build-a-primary-source-test-set-from-npns-almanac-pdfs) |
| 3 | 31 Dec | Is there a classical or official source for the two month-start exceptions? | (https://linear.app/hyamuji/issue/HYA-652/legal-licences-clean-room-rules-and-terms-for-almanac-facts) |
| 4 | 1 Jan | What licences and terms apply to sources and almanac facts? | (https://linear.app/hyamuji/issue/HYA-652/legal-licences-clean-room-rules-and-terms-for-almanac-facts) |
| 5 | 2 Jan | Which cited rule decides Janmashtami? | (https://linear.app/hyamuji/issue/HYA-656/festivals-cited-rules-tie-breaks-and-yearly-official-overrides-start) |
| 6 | 3 Jan | Which cited rule decides Bhai Tika when the tithi covers two days? | (https://linear.app/hyamuji/issue/HYA-656/festivals-cited-rules-tie-breaks-and-yearly-official-overrides-start) |
| 7 | 4 Jan | Week 1 attack: which claims are weak, wrong or unsupported? | (https://linear.app/hyamuji/issue/HYA-653/research-blind-test-with-2081-and-older-almanacs-plus-boundary-day) |
| 8 | 5 Jan | Why did the Fagu Purnima prediction miss? | (https://linear.app/hyamuji/issue/HYA-656/festivals-cited-rules-tie-breaks-and-yearly-official-overrides-start) |
| 9 | 6 Jan | What are the cited rules for adhik and kshaya months? | (https://linear.app/hyamuji/issue/HYA-656/festivals-cited-rules-tie-breaks-and-yearly-official-overrides-start) |
| 10 | 7 Jan | How are nakshatra, yoga and karana defined, and what can test them? | (https://linear.app/hyamuji/issue/HYA-655/panchang-nakshatra-yoga-and-karana-tested-against-official-days) |
| 11 | 8 Jan | Which planet method does the Samiti use? Check the Ketaki note. | (https://linear.app/hyamuji/issue/HYA-660/jyotish-research-lagna-and-planet-methods-then-define-the-editorial) |
| 12 | 9 Jan | What do users need? Draft the interview guide. | (https://linear.app/hyamuji/issue/HYA-657/product-interview-10-users-in-nepal-and-abroad) |
| 13 | 10 Jan | What is missing or unclear in the wireframes? | (https://linear.app/hyamuji/issue/HYA-659/web-today-month-day-detail-convert-and-accuracy-screens) |
| 14 | 11 Jan | Final report: proven, disproven, unknown, next two weeks | All |

## Each day

1. Re-check one claim from the day before and try to disprove it.
2. State today's question and what result would prove us wrong.
3. Research, preferring official and primary sources.
4. Log: finding, links, confidence (high, medium, low), what failed, one improvement for tomorrow.
5. Comment on the linked issue if something changed.

A day with no answer is logged as no answer.

## Log

Newest entry last.

### 31 Dec 2026 (manual session; covers days 1–3 and 8)

* **Day 1, almanacs:** NPNS publishes 2082 and 2083 PDFs; a third party's text extraction of both was used. Own reading of the PDFs still to do. Confidence: medium.
* **Day 2, method, bija, sunrise:** the Samiti's notice names Saurokta for the five limbs and Ketaki for planets. Bija −4 and a modern true sunrise are inferred from printed positions. Confidence: high for the numbers, the wording is not stated by the Samiti.
* **Day 3, night exceptions:** Makara half supported by a secondary quotation of Dharmasindhu; Karka half not confirmed. Confidence: low to medium.
* **Day 8, Fagu Purnima:** two observances (hills, Terai). Confidence: high for 2082 and 2083.
* **What failed:** 3 of 49 festival rules on the first run; some month starts stay unexplained.
* **Next:** read the PDFs directly; find the primary text for the Karka rule. Details in R17.

---

## R17 · Independent engine rebuild tested on the official 2082–83 almanac (31 Dec 2026)
**Last updated:** 2026-12-31

## Summary

A new engine, written without reading third-party calendar code, reproduces the printed Sun, Moon and end times of the official Rashtriya Panchang 2082 and 2083.

| Test | Result | Kind |
| -- | -- | -- |
| Sun at sunrise, 511 days | median error 1.6″ | sunrise rule fitted on this data |
| Moon at sunrise, 511 days | median 7″ (without bija about 390″) | sunrise rule fitted on this data |
| Printed tithi, nakshatra, yoga, karana end times, 367 | all within 1 min, median 16 s | not used in the fit, same years |
| Printed sankranti times, 20 | all within 1.3 min | not used in the fit |
| Sunrise tithi vs gharbeti data, 730 days | 730 / 730 (724 without bija) | secondary data |
| Month starts BS 1975–2083 vs nepali_datetime | 1,291 / 1,308 (Nepal time); 1,295 (Kathmandu mean time) | library reference |
| Festival dates vs almanac, 49 | 46 / 49 before changes; 49 / 49 after 3 changes | after-the-fact for those 3 |
| Adhik Jestha 2083 | 17 May – 15 Jun, matches |  |

Controls: with bija removed only 4% of end times fall within 1 minute; meridian +1° gives 0%.

## Method found

* Sun and Moon: Surya Siddhanta, lunar apogee bija −4.
* Positions are read at **true sunrise at Kathmandu computed with modern values** (obliquity 23.44°, ayanamsa fitted at 24.30°, full equation of time), about 13 s rms. This is inferred from the numbers, not stated by the Samiti.
* Month start: civil day holding the sankranti; Makara after sunset moves forward, Karka before sunrise moves back.

## How the Samiti decides (public sources)

* The 2077 formation order gives it festivals, muhurta and saait, and approval of every patro and wall calendar ([Makalu Khabar](<https://www.makalukhabar.com/2025/09/99977524898/>), [NPNS page](<https://npns.gov.np/pages/formation-order-8>); full order text not yet read).
* For 2084 it asked makers to submit by Asoj 20, 2083: five limbs by the Saurokta method, other planets by Ketaki; non-accepted methods are refused ([OnlineKhabar](<https://www.onlinekhabar.com/?p=2015441>)).
* Disputed days are ruled from dharma texts, e.g. Bhai Tika 2083 ([Himalpress](<https://himalpress.com/2026/11/bhai-tika-auspicious-time-for-tihar/>)); Mha Puja cited the Krityavatika and Newar patros ([Setopress](<https://www.setopress.com/article/75804>)).

## Festival rules: what changed

Vijaya Dashami and Bhai Tika follow the sunrise tithi (the first guess was afternoon); Ghode Jatra follows the afternoon new moon. Fagu Purnima is two observances: hills on the chirdaha night, Terai at the next sunrise. No rule is cited from a primary text yet.

## Forecast for BS 2084 (frozen 30 Dec 2026)

Month lengths `31,32,31,32,31,30,30,30,29,29,30,31`, identical to the 28 Dec line. No 2084 ingress is within 30 minutes of a day boundary. nepali_datetime has `31,31,32,31,31,30,30,30,29,30,30,30`. First date they differ: Ashadh 1 (engine 16 Jun 2027, library 15 Jun).

| Festival | AD | BS 2084 |
| -- | -- | -- |
| Akshaya Tritiya | 2027-05-09 | Baisakh 26 |
| Buddha Jayanti | 2027-05-20 | Jestha 6 |
| Guru Purnima | 2027-07-18 | Shrawan 2 |
| Nag Panchami | 2027-08-06 | Shrawan 21 |
| Janai Purnima | 2027-08-17 | Shrawan 32 |
| Gai Jatra | 2027-08-18 | Bhadra 1 |
| Janmashtami | 2027-08-24 | Bhadra 7 |
| Kushe Aunsi | 2027-08-31 | Bhadra 14 |
| Teej | 2027-09-03 | Bhadra 17 |
| Ghatasthapana | 2027-10-01 | Ashwin 14 |
| Phulpati | 2027-10-06 | Ashwin 19 |
| Maha Ashtami | 2027-10-07 | Ashwin 20 |
| Maha Navami | 2027-10-09 | Ashwin 22 |
| Vijaya Dashami | 2027-10-10 (first rule: 10-09) | Ashwin 23 |
| Kojagrat | 2027-10-14 | Ashwin 27 |
| Laxmi Puja | 2027-10-29 | Kartik 12 |
| Govardhan Puja | 2027-10-30 | Kartik 13 |
| Bhai Tika | 2027-10-31 | Kartik 14 |
| Haribodhini | 2027-11-09 | Kartik 23 |
| Dhanya Purnima | 2027-12-13 | Mangsir 27 |
| Shree Panchami | 2028-01-31 | Magh 17 |
| Shivaratri | 2028-02-23 | Falgun 11 |
| Holi (hills) | 2028-03-10 | Falgun 27 |
| Holi (Terai) | 2028-03-11 | Falgun 28 |
| Ghode Jatra | 2028-03-25 (first rule: 03-26) | Chaitra 12 |
| Chaite Dashain | 2028-04-03 | Chaitra 21 |
| Ram Navami | 2028-04-03 | Chaitra 21 |

## Weaknesses

* Almanac numbers come from a third party's OCR text of the official PDFs ([sait-watch](<https://github.com/Santoshkumaradhikari/santoshkumaradhikari.github.io>)), not our own reading. Only rows that scanned cleanly were used.
* Two sunrise constants are fitted. 2082–83 are not independent of the design; 2084 is the real test.
* Neither that repository nor [gharbeti-khata-calendar](<https://github.com/reportrad/gharbeti-khata-calendar>) showed a licence file. Test use only; see (https://linear.app/hyamuji/issue/HYA-652/legal-licences-clean-room-rules-and-terms-for-almanac-facts).
* The unexplained months sit close to a day boundary; only old printed patros can settle them.

## Leads

* Old patros: British Library Endangered Archives EAP1485 has scans dated VS 1958–1973, e.g. [VS 1973](<https://eap.bl.uk/archive-file/EAP1485-1-3-86>).
* Makara night rule: secondary pages quote Dharmasindhu ([example](<https://www.beloud.com/news/154423908>)). The Karka half is not yet confirmed.
* Worth learning from: [grahan](<https://dev.to/svarbhanu/a-library-named-eclipse-should-compute-eclipses-grahan-10-3h9b>) publishes error figures and flags projected dates; [kaalavidya](<https://pypi.org/project/kaalavidya/>) offers both Surya and Drik modes.

## Code

`nmiti-core-0.1.0.zip` was delivered in chat: day, month and festival commands, 5 passing tests. It is **not yet in a repository** ((https://linear.app/hyamuji/issue/HYA-654/engine-core-package-and-repository-with-golden-tests-in-ci)).

---

## R18 · How the Panchang Samiti works: process, sources and resources (31 Dec 2026)
**Last updated:** 2026-12-31

## What is new

* The Samiti's formation order has a **first amendment**, published by the culture and tourism ministry on 30 Asar 2083 ([page](<https://tourism.gov.np/content/730/nepal-panchang-adjudicatory-development-committee--formation--order-/>)). **We have not read its text.** R17 refers only to the 2077 order.
* Publishing wall calendars, not only panchangs, is reported to need Samiti approval. This may affect our product.

## Legal basis

* Formation order 2077: approved by cabinet 20 Poush 2077, gazette 2078/04/18 ([PDF, Law Commission](<https://lawcommission.gov.np/np/wp-content/uploads/2021/10/%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2-%E0%A4%AA%E0%A4%9E%E0%A5%8D%E0%A4%9A%E0%A4%BE%E0%A4%99%E0%A5%8D%E0%A4%97-%E0%A4%A8%E0%A4%BF%E0%A4%B0%E0%A5%8D%E0%A4%A3%E0%A4%BE%E0%A4%AF%E0%A4%95-%E0%A4%B5%E0%A4%BF%E0%A4%95%E0%A4%BE%E0%A4%B8-%E0%A4%B8%E0%A4%AE%E0%A4%BF%E0%A4%A4%E0%A4%BF-%E0%A4%97%E0%A4%A0%E0%A4%A8-%E0%A4%86%E0%A4%A6%E0%A5%87%E0%A4%B6-%E0%A5%A8%E0%A5%A6%E0%A5%AD%E0%A5%AD.pdf>); our fetch of the PDF failed).
* Press reports say section 7 (ञ) and (ठ) require approval before publishing a panchang or calendar ([Aarambha News, Mar 2025](<https://aarambhanews.com/archives/4348>)). The same report gives fees under the 2079 operating directive: Rs 10,000 for calendars sold, 5,000 for free ones, 2,000 for educational ones. These predate the amendment.
* **Unknown:** whether apps, websites or APIs are covered.

## Yearly cycle (2084 example)

| When | Step | Source |
| -- | -- | -- |
| Late Bhadra 2083 | Call for submissions | [Bishwa Samachar](<https://bishwasamachar.com/headline/42322/>) |
| By 20 Asoj 2083 | Makers submit calculations. New makers submit handwritten drafts for 2084–2086 and their full working | [Khabarhub](<https://khabarhub.com/2026/11/1023584/>) |
| Then | Calculations are checked | [Nepal Khabar](<https://nepalkhabar.com/society/294490-2026-12-22-8-30-41>) |
| As of 7 Poush 2083 | Festival and muhurta decisions under discussion | Same |
| By second week of Magh 2083 | Approved 2084 panchangs expected in the market | Same |

## Method rules

* Panchang part by **Saurokta**; other planets by **Ketaki**. Late, incomplete or non-accepted methods are refused ([Khabarhub](<https://khabarhub.com/2026/11/1023584/>)).
* 2083 was approved under the same method.
* Bija −4 and modern true sunrise remain **our inference** (R17), not a Samiti statement.

## Who is approved

19 panchangs published up to 2083 are due for 2084 approval, with 5 new applicants. The Samiti's own Rashtriya Panchangam has run since 2079 ([Nepal Khabar](<https://nepalkhabar.com/society/294490-2026-12-22-8-30-41>)).

## Resources to collect

| Resource | Link | State |
| -- | -- | -- |
| Samiti site and downloads menu | [npns.gov.np](<https://npns.gov.np/pages/formation-order-8/>) | Menu seen |
| Panchang 2082 | [page](<https://npns.gov.np/pages/the-year-of-2082-bs-3/>) | Not read by us |
| Panchang 2083 | [page](<https://npns.gov.np/pages/panchanga-of-the-year-2083-5>) | Not read by us |
| Newar months 2083 | [page](<https://npns.gov.np/pages/newari-months-of-the-year-2083>) | Not read; useful for Nepal Sambat |
| Muhurta 2083 | [page](<https://npns.gov.np/pages/moments-9>) | Not read |
| Operating directive | [page](<https://npns.gov.np/pages/internal-management-direction-7>) | Not read |
| Background | [page](<https://npns.gov.np/pages/background>) | Not read |
| Old patros VS 1958–1973 | [British Library EAP1485](<https://eap.bl.uk/archive-file/EAP1485-1-3-86>) | Lead from R17 |

## Next checks

1. Read the amended order and the operating directive; record what needs approval.
2. Ask the Samiti whether digital products need approval, and on what terms.
3. Read the 2082 and 2083 PDFs ourselves.
4. When 2084 appears, score the frozen forecast in R17 before changing any code.

Confidence: high that the amendment page exists; medium for process details (press reports); none on the amendment's contents.

---

## R19 · Data plan: who provides what, and what "world class" means (proposed)
**Last updated:** 2026-12-31

Status: **proposed, not yet approved.**

## Who provides what

| Data | Provider | How we use it |
| -- | -- | -- |
| Computed days, tithi, limbs, festivals | Our engine | Published as computed until confirmed |
| Official dates and method | Panchang Samiti (NPNS) | The official value wins; also our test |
| True sky positions | [JPL DE440/DE441](<https://ssd.jpl.nasa.gov/doc/de440_de441.html>) | Independent astronomy check |
| History | Old patros (R18 lists a lead) | Harder tests |
| Festival rules | Dharma texts, with qualified reviewers | Cite each rule |
| Errors in use | Users and patro makers | Logged, checked, corrected |

## Two profiles

* **Surya-Nepal:** Surya Siddhanta, to match the official panchang.
* **Modern:** JPL-based, for astronomical accuracy. Show the difference; do not mix the two.
* Planets: the Samiti specifies **Ketaki**. We have not built or sourced it ((https://linear.app/hyamuji/issue/HYA-660/jyotish-research-lagna-and-planet-methods-then-define-the-editorial)).

## Yearly cycle

1. Compute the coming year and freeze it with a date.
2. When the official patro appears, score every value.
3. Record each difference and its cause. Apply official values as overrides, keeping the computed value.
4. Change the engine only after scoring, then retest older years.

## "World class": proposed measures

* Every value shows status, rule and source.
* Computed scores are published separately from official overrides.
* Modern positions are checked against JPL within a stated error.
* Someone else can reproduce the results from the repository.
* Kundali calculation is verified; interpretation is labelled as tradition, not proven prediction.

## Licence note

[Swiss Ephemeris](<https://astro.com/swisseph/swephinfo_p.htm>) is dual licensed: AGPL (our whole project must be AGPL or compatible) or a paid professional licence ([contract, September 2026 edition, updated 9 November](<https://www.astro.com/swisseph/secont_e_2609.pdf?nhor=563>): CHF 700, unlimited projects, valid 6 years, then renewal). If we offer API services, outside businesses using them need their own Swiss Ephemeris licence. Decide before using it ((https://linear.app/hyamuji/issue/HYA-652/legal-licences-clean-room-rules-and-terms-for-almanac-facts)). JPL publishes its ephemeris files for download ([export information](<https://ssd.jpl.nasa.gov/planets/eph_export.html>)).

---

## nMiti 2.0 — Project Canvas & Blueprint
**Last updated:** 2027-01-01

# nMiti 2.0 — Project Canvas

> **"Miti" (میتी) means "date" in Nepali.** nMiti = Nepal + Miti = Nepal's Date.
> A verified Nepali calendar, panchang, and jyotish engine where every answer shows its rule, source, and confidence.

---

## 1. Executive Summary

|  |  |
| -- | -- |
| **Project** | nMiti 2.0: Verified Nepali Calendar, Panchang and Jyotish |
| **Linear ID** | (https://linear.app/hyamuji/project/nmiti-20-verified-nepali-calendar-panchang-and-jyotish-c4bdb196398c) |
| **Team** | HyaMuji |
| **Repository** | hypertechlimited/np.date-and-time |
| **Vision** | Nepal-accurate calendar engine with verifiable, source-attributed answers |
| **Status** | Backlog — pre-development |

---

## 2. The Problem

> *"Bikram Sambat is lunisolar. Month lengths are not fixed — a month that ran 31 days last year may run 32 this year, and which months those are varies year to year in a pattern that is not derivable arithmetically."*

Nepal runs on **Bikram Sambat (BS)**, a sidereal solar calendar based on the **Surya Siddhanta**. Unlike Gregorian, BS ↔ AD conversion has **no simple formula**. Existing solutions either:

* Use lookup tables (limited range, need yearly updates)
* Use astronomical computation (may not match official almanac)
* Lack verification against primary sources

---

## 3. Solution Architecture

```mermaid
graph TB
    subgraph Sources["Data Sources"]
        PDF[Official Almanac PDFs<br/>Nepal Panchanga Samiti]
        GAZ[Government Gazette<br/>Holidays]
        SAIT[Auspicious Saait Dates]
        SE[Swiss Ephemeris<br/>Astronomical Engine]
    end

    subgraph Engine["nMiti Core Engine"]
        BS[BS ↔ AD Conversion]
        PANCH[Panchang Calculator<br/>Tithi · Nakshatra · Yoga · Karana]
        FEST[Festival Rules Engine]
        JYOT[Jyotish Module<br/>Kundali · Dasha · Yogas]
    end

    subgraph Output["Output Layer"]
        API[REST API]
        WEB[Web App]
        LIB[Libraries<br/>TS · Python · Go]
        MCP[MCP Server<br/>AI Agents]
    end

    PDF --> BS
    GAZ --> FEST
    SAIT --> FEST
    SE --> PANCH
    SE --> JYOT
    BS --> API
    PANCH --> API
    FEST --> WEB
    JYOT --> MCP
```

---

## 4. Phased Roadmap

```mermaid
gantt
    title nMiti 2.0 Roadmap
    dateFormat  YYYY-MM-DD
    axisFormat  %b %d

    section M0 Proof
    Legal & licensing review           :m0a, 2027-01-05, 30d
    Read official PDFs                 :m0b, 2027-01-05, 20d
    Golden test dataset                :m0c, 2027-01-25, 15d
    Find domain reviewer               :m0d, 2027-01-20, 25d
  
    section M1 Engine
    BS ↔ AD conversion                 :m1a, 2027-02-15, 30d
    Tithi calculation                  :m1b, 2027-02-15, 30d
    Golden tests in CI                 :m1c, 2027-03-01, 15d
  
    section M2 Panchang
    Five limbs                         :m2a, 2027-03-15, 30d
    Lunar months                       :m2b, 2027-03-15, 20d
    Festival rules                     :m2c, 2027-04-01, 30d
  
    section M3 Product
    REST API                           :m3a, 2027-04-15, 30d
    Web app                            :m3b, 2027-04-15, 45d
    User testing                       :m3c, 2027-05-15, 15d
  
    section M4 Jyotish
    Lagna calculation                  :m4a, 2027-05-15, 30d
    Graha positions                    :m4b, 2027-05-15, 30d
    Interpretation labelling           :m4c, 2027-06-01, 15d
```

| Milestone | Target | Exit Criteria |
| -- | -- | -- |
| **M0 Proof** | 15 Feb 2027 | PDFs read, rules cited, blind test published, licences clear |
| **M1 Engine** | Mar 2027 | BS conversion + tithi with golden tests in CI |
| **M2 Panchang** | Apr 2027 | Five limbs, lunar months, festival rules tested |
| **M3 Product** | May 2027 | API + web app live, real user tested |
| **M4 Jyotish** | Jun 2027 | Verified lagna and graha calculations |

---

## 5. Technology Stack

```mermaid
graph LR
    subgraph Decision["Language Decision"]
        TS[TypeScript<br/>Recommended]
        PY[Python]
        Dart[Dart]
    end

    subgraph Astronomy["Astronomy Engine"]
        SWISSEPH[Swiss Ephemeris<br/>AGPL — legal review needed]
        WASM[WASM Port<br/>For browser/edge]
        LOOKUP[Lookup Tables<br/>Official data]
    end

    subgraph Distribution["Distribution"]
        NPM[npm @nmiti/calendar]
        PIP[PyPI nmiti-calendar]
        GO[Go Module]
        API[REST API<br/>api.nmiti.dev]
    end

    TS --> WASM
    PY --> SWISSEPH
    WASM --> NPM
    SWISSEPH --> PIP
    LOOKUP --> API
```

| Component | Recommendation | Rationale |
| -- | -- | -- |
| **Core Language** | TypeScript | WASM-ready, web-first, great types |
| **Astronomy** | Swiss Ephemeris (WASM) | Gold standard, NASA/JPL precision |
| **Calendar Data** | Hybrid: official tables + astronomical | Accuracy + future-proof |
| **API** | REST + OpenAPI | Wide adoption |
| **Testing** | Golden vectors from official almanac | Verifiable correctness |

---

## 6. Data Flow

```mermaid
flowchart TD
    subgraph Input["Input"]
        AD[Gregorian Date]
        BS-input[Bikram Sambat Date]
        LOC[Location<br/>77 districts + diaspora]
        DT[Date & Time]
    end

    subgraph Process["Processing"]
        CONV{Conversion Type}
        ASTR[Astronomical Calc<br/>Swiss Ephemeris]
        TABLE[Lookup Table<br/>Official data]
        PANCH[Panchang Engine]
    end

    subgraph Output["Output"]
        RESULT[Verified Result<br/>+ source + confidence]
    end

    AD --> CONV
    BS-input --> CONV
    LOC --> ASTR
    DT --> ASTR
    CONV -->|Official range| TABLE
    CONV -->|Future/Projected| ASTR
    TABLE --> PANCH
    ASTR --> PANCH
    PANCH --> RESULT
```

**Design Rule:** Every output value carries `status`, `profile`, `rule`, and `source` metadata.

---

## 7. Team Structure

```mermaid
graph TD
    PO[Project Owner<br/>Decisions & Scope]
    TL[Technical Lead<br/>Architecture]
    DEV[ Developers<br/>Engine & API ]
    DR[Domain Reviewer<br/>Qualified Jyotishi]
    LEGAL[Legal Advisor<br/>Licensing]
  
    PO --> TL
    TL --> DEV
    DR -->|Verifies| DEV
    LEGAL -->|Clears| PO
```

| Role | Status | Notes |
| -- | -- | -- |
| Project Owner | ⚠️ **Needed** | Blocking all decisions |
| Technical Lead | ❓ TBD | Language decision pending |
| Domain Reviewer | ❓ Needed | (https://linear.app/hyamuji/issue/HYA-664/reviewer-find-a-qualified-nepali-jyotishi-or-dharmashastra-scholar-to): Find qualified Jyotishi |
| Legal Advisor | ❓ Needed | (https://linear.app/hyamuji/issue/HYA-662/legal-read-the-amended-samiti-order-and-confirm-whether-apps-and-apis), (https://linear.app/hyamuji/issue/HYA-652/legal-licences-clean-room-rules-and-terms-for-almanac-facts) |

---

## 8. Risk Register

| Risk | Impact | Probability | Mitigation |
| -- | -- | -- | -- |
| Samiti data licensing restrictions | 🔴 High | Medium | Early legal review ((https://linear.app/hyamuji/issue/HYA-662/legal-read-the-amended-samiti-order-and-confirm-whether-apps-and-apis)) |
| Swiss Ephemeris AGPL contamination | 🔴 High | Medium | Clean-room review ((https://linear.app/hyamuji/issue/HYA-652/legal-licences-clean-room-rules-and-terms-for-almanac-facts)) |
| Astronomical calc ≠ official almanac | 🟡 Medium | High | Hybrid approach, label sources |
| No qualified domain reviewer | 🟡 Medium | Medium | (https://linear.app/hyamuji/issue/HYA-664/reviewer-find-a-qualified-nepali-jyotishi-or-dharmashastra-scholar-to) recruitment |
| Project ownership unclear | 🔴 High | High | Assign owner immediately |

---

## 9. Success Metrics

```mermaid
quadrantChart
    title Verification Coverage
    x-axis Low Verification --> High Verification
    y-axis Low Coverage --> High Coverage
    quadrant-1 Gold Standard
    quadrant-2 Needs Work
    quadrant-3 Experimental
    quadrant-4 Solid Foundation
    BS Conversion: [0.95, 0.98]
    Tithi Calculation: [0.90, 0.95]
    Nakshatra: [0.85, 0.90]
    Festival Dates: [0.70, 0.75]
    Jyotish/Kundali: [0.10, 0.20]
```

| Metric | Target | Current |
| -- | -- | -- |
| BS ↔ AD accuracy vs official | 100% | Prototype: 98.7% |
| Tithi end-time precision | ±1 min | Prototype: ±1 min |
| Test coverage | 95% | 0% |
| Official PDF sources read | All | 0 (third-party OCR only) |
| License clearance | 100% | Pending |

---

## 10. Immediate Action Items

```mermaid
mindmap
  root((nMiti 2.0<br/>Start Here))
    Governance
      Assign Project Owner
      Resolve duplicate project P-NMITI-30
    Legal
      Samiti approval HYA-662
      License review HYA-652
    Data
      Read official PDFs HYA-649
      Build golden test dataset
    Team
      Find domain reviewer HYA-664
      Decide core language
    Tech
      Set up repository
      Initial scaffold
```

| \# | Action | Issue | Priority |
| -- | -- | -- | -- |
| 1 | Assign project owner | — | 🔴 Blocking |
| 2 | Legal: Samiti order review | (https://linear.app/hyamuji/issue/HYA-662/legal-read-the-amended-samiti-order-and-confirm-whether-apps-and-apis) | 🔴 High |
| 3 | Legal: License clean-room | (https://linear.app/hyamuji/issue/HYA-652/legal-licences-clean-room-rules-and-terms-for-almanac-facts) | 🔴 High |
| 4 | Read 2082/2083 almanac PDFs | (https://linear.app/hyamuji/issue/HYA-649/data-build-a-primary-source-test-set-from-npns-almanac-pdfs) | 🟡 Medium |
| 5 | Find qualified Jyotishi reviewer | (https://linear.app/hyamuji/issue/HYA-664/reviewer-find-a-qualified-nepali-jyotishi-or-dharmashastra-scholar-to) | 🟡 Medium |
| 6 | Decide core language | — | 🟡 Medium |
| 7 | Scaffold repository | — | 🟢 Low |

---

## 11. Design Principles

> [!IMPORTANT]
> These rules come from the existing project blueprint and must be followed:

1. **Computed vs. Official separated** — store both, show official first
2. **Every value carries metadata** — status, profile, rule, source
3. **Festival rules are data, not code** — update without redeploy
4. **Never mix profiles silently** — Surya-Nepal vs. Modern always labeled
5. **Verification before features** — M0 Proof before any production code

---

## 12. Documents & References

| Document | Purpose |
| -- | -- |
| [1 · Blueprint](<https://linear.app/hyamuji/document/1-blueprint>) | What we build and how |
| [3 · Research](<https://linear.app/hyamuji/document/3-research>) | What is proven, how we challenge it |
| [R17 · Engine Test](<https://linear.app/hyamuji/document/r17>) | Independent engine rebuild results |
| [R18 · Samiti Process](<https://linear.app/hyamuji/document/r18>) | How the Panchang Samiti works |
| [R19 · Data Plan](<https://linear.app/hyamuji/document/r19>) | Who provides what data |

**External References:**

* [ionepal/nepali-date](<https://github.com/ionepal/nepali-date>) — Official BS libraries
* [fusionstrings/panchangam](<https://github.com/fusionstrings/panchangam>) — Swiss Ephemeris WASM
* [VedAstro](<https://github.com/VedAstro/VedAstro>) — Vedic astrology suite

---

*Canvas created: 2027-01-01 | Last updated: 2027-01-01*

---
