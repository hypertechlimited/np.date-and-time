/**
 * Full-year 3-Profile Diff Explorer for nMiti Core.
 *
 * Compares `Surya-Nepal`, `Ketaki-Nepal`, and `Modern-Drik` side-by-side over
 * an entire BS year: BS date shifts, sunrise tithi disagreements, exact tithi
 * end-time minute deltas, mean/max solar & lunar longitude residuals, and
 * mid-year ayanamsa snapshots.
 *
 * @module profile-diff
 */

import { addAdDays, computeSunMoon, formatNptTime, signedDiffDeg } from './astronomy';
import { adToBs, getBsYearEntry } from './conversion';
import { getDayPanchang, TITHI_NAMES } from './panchang';
import type { DateParts, ObserverLocation } from './types';

export interface ThreeProfileDisagreementRow {
  ad: DateParts;
  bsSurya: DateParts;
  bsKetaki: DateParts;
  bsDrik: DateParts;
  bsDatesDiffer: boolean;
  tithiSurya: string;
  tithiKetaki: string;
  tithiDrik: string;
  tithisDiffer: boolean;
  endSuryaNpt: string;
  endKetakiNpt: string;
  endDrikNpt: string;
  endDeltaSuryaKetakiMin: number;
  endDeltaKetakiDrikMin: number;
  endDeltaSuryaDrikMin: number;
}

export interface ThreeProfileYearDiffReport {
  bsYear: number;
  totalDays: number;
  bsDateDiffCount: number;
  tithiDiffCount: number;
  disagreementCount: number;
  meanAbsSunSuryaKetakiDeg: number;
  meanAbsMoonSuryaKetakiDeg: number;
  meanAbsMoonKetakiDrikDeg: number;
  maxAbsEndDeltaSuryaKetakiMin: number;
  maxAbsEndDeltaKetakiDrikMin: number;
  ayanamsaMidYear: {
    suryaDeg: number;
    ketakiDeg: number;
    lahiriDeg: number;
  };
  sampleDisagreements: ThreeProfileDisagreementRow[];
}

function fmtTithi(idx1to30: number): string {
  const paksha = idx1to30 <= 15 ? 'Shukla' : 'Krishna';
  return `${paksha} ${TITHI_NAMES[idx1to30 - 1]}`;
}

/**
 * Compare all three isolated profiles across an entire BS year.
 */
export function buildThreeProfileYearDiff(
  bsYear: number,
  options?: { maxRows?: number; observer?: ObserverLocation }
): ThreeProfileYearDiffReport {
  const maxRows = options?.maxRows ?? 80;
  const entry = getBsYearEntry(bsYear, 'Surya-Nepal');
  const totalDays = entry.totalDays;

  let bsDateDiffCount = 0;
  let tithiDiffCount = 0;
  let disagreementCount = 0;
  let sumSunSK = 0;
  let sumMoonSK = 0;
  let sumMoonKD = 0;
  let maxEndSK = 0;
  let maxEndKD = 0;
  const rows: ThreeProfileDisagreementRow[] = [];

  for (let offset = 0; offset < totalDays; offset++) {
    const ad = addAdDays(entry.startAD, offset);
    const pS = getDayPanchang(ad, 'Surya-Nepal', options?.observer);
    const pK = getDayPanchang(ad, 'Ketaki-Nepal', options?.observer);
    const pD = getDayPanchang(ad, 'Modern-Drik', options?.observer);

    const bsSurya = adToBs(ad, 'Surya-Nepal');
    const bsKetaki = adToBs(ad, 'Ketaki-Nepal');
    const bsDrik = adToBs(ad, 'Modern-Drik');

    const bsDatesDiffer =
      bsSurya.year !== bsKetaki.year ||
      bsSurya.month !== bsKetaki.month ||
      bsSurya.day !== bsKetaki.day ||
      bsKetaki.year !== bsDrik.year ||
      bsKetaki.month !== bsDrik.month ||
      bsKetaki.day !== bsDrik.day;

    const tS = pS.tithi.value.index;
    const tK = pK.tithi.value.index;
    const tD = pD.tithi.value.index;
    const tithisDiffer = tS !== tK || tK !== tD;

    const smS = computeSunMoon(pS.sunriseJdUtc, 'Surya-Nepal');
    const smK = computeSunMoon(pK.sunriseJdUtc, 'Ketaki-Nepal');
    const smD = computeSunMoon(pD.sunriseJdUtc, 'Modern-Drik');

    sumSunSK += Math.abs(signedDiffDeg(smS.sunLongitude, smK.sunLongitude));
    sumMoonSK += Math.abs(signedDiffDeg(smS.moonLongitude, smK.moonLongitude));
    sumMoonKD += Math.abs(signedDiffDeg(smK.moonLongitude, smD.moonLongitude));

    const endSK = Math.round((pS.tithi.value.endJdUtc - pK.tithi.value.endJdUtc) * 1440);
    const endKD = Math.round((pK.tithi.value.endJdUtc - pD.tithi.value.endJdUtc) * 1440);
    const endSD = Math.round((pS.tithi.value.endJdUtc - pD.tithi.value.endJdUtc) * 1440);

    if (tS === tK && Math.abs(endSK) < 720) {
      maxEndSK = Math.max(maxEndSK, Math.abs(endSK));
    }
    if (tK === tD && Math.abs(endKD) < 720) {
      maxEndKD = Math.max(maxEndKD, Math.abs(endKD));
    }

    if (bsDatesDiffer) bsDateDiffCount++;
    if (tithisDiffer) tithiDiffCount++;
    if (bsDatesDiffer || tithisDiffer) {
      disagreementCount++;
      if (rows.length < maxRows) {
        rows.push({
          ad,
          bsSurya,
          bsKetaki,
          bsDrik,
          bsDatesDiffer,
          tithiSurya: fmtTithi(tS),
          tithiKetaki: fmtTithi(tK),
          tithiDrik: fmtTithi(tD),
          tithisDiffer,
          endSuryaNpt: formatNptTime(pS.tithi.value.endJdUtc),
          endKetakiNpt: formatNptTime(pK.tithi.value.endJdUtc),
          endDrikNpt: formatNptTime(pD.tithi.value.endJdUtc),
          endDeltaSuryaKetakiMin: endSK,
          endDeltaKetakiDrikMin: endKD,
          endDeltaSuryaDrikMin: endSD,
        });
      }
    }
  }

  const midAd = addAdDays(entry.startAD, Math.floor(totalDays / 2));
  const midP = getDayPanchang(midAd, 'Surya-Nepal', options?.observer);
  const ayanamsaMidYear = {
    suryaDeg: Number(computeSunMoon(midP.sunriseJdUtc, 'Surya-Nepal').ayanamsaDeg.toFixed(4)),
    ketakiDeg: Number(computeSunMoon(midP.sunriseJdUtc, 'Ketaki-Nepal').ayanamsaDeg.toFixed(4)),
    lahiriDeg: Number(computeSunMoon(midP.sunriseJdUtc, 'Modern-Drik').ayanamsaDeg.toFixed(4)),
  };

  return {
    bsYear,
    totalDays,
    bsDateDiffCount,
    tithiDiffCount,
    disagreementCount,
    meanAbsSunSuryaKetakiDeg: Number((sumSunSK / totalDays).toFixed(4)),
    meanAbsMoonSuryaKetakiDeg: Number((sumMoonSK / totalDays).toFixed(4)),
    meanAbsMoonKetakiDrikDeg: Number((sumMoonKD / totalDays).toFixed(4)),
    maxAbsEndDeltaSuryaKetakiMin: maxEndSK,
    maxAbsEndDeltaKetakiDrikMin: maxEndKD,
    ayanamsaMidYear,
    sampleDisagreements: rows,
  };
}
