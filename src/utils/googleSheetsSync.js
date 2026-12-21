/**
 * Google Sheets Real-time Live Sync Utility
 * Directly pulls the latest live data from Google Sheets with zero caching.
 */

export const SPREADSHEET_ID = '1EBABef97HhkgSBbh4thuiJ8Twey8pKvsWJuJlaf1ws8';

// Configuration for all months in Google Sheets
export const SHEET_CONFIG = {
  '01': {
    name: 'มกราคม 2569',
    compGid: '1705387900',   // ค่าชดเชย 1
    diffGid: '2144916075',   // เลขไมล์ Diff 1
    tanksGid: '1580669641',  // ยอดส่ง 1
    detailGid: '277935568'   // รายละเอียดชดเชยน้ำมัน ม.ค.
  },
  '03': { name: 'มีนาคม 2569', compGid: '1372603448', diffGid: '1766239945' },
  '04': { name: 'เมษายน 2569', compGid: '148629339', diffGid: '2074752255' },
  '05': { name: 'พฤษภาคม 2569', compGid: '448001912', diffGid: '1427241011' },
  '06': { name: 'มิถุนายน 2569', compGid: '403366828', diffGid: '1862188402' },
  '07': { name: 'กรกฎาคม 2569', compGid: '845798235', diffGid: '445467613' },
  '08': { name: 'สิงหาคม 2569', compGid: '1565238636', diffGid: '1456535403' },
  '09': { name: 'กันยายน 2569', compGid: '771609346', diffGid: '582576194' },
  '10': {
    name: 'ตุลาคม 2569',
    compGid: '1923881986',   // ค่าชดเชย 10
    diffGid: '1173352041',   // เลขไมล์ Diff 10
    tanksGid: '375387489',   // ยอดส่ง 10
    detailGid: '29931557'    // รายละเอียดชดเชยน้ำมัน ต.ค.
  },
  '11': {
    name: 'พฤศจิกายน 2569',
    compGid: '965952839',    // ค่าชดเชย 11
    diffGid: '822357899',    // เลขไมล์ Diff 11
    tanksGid: '1330045554',  // ยอดส่ง 11
    detailGid: '861334704'   // รายละเอียดชดเชยน้ำมัน พ.ย.
  },
  '12': {
    name: 'ธันวาคม 2569',
    compGid: '1792864549',   // ค่าชดเชย 12
    diffGid: '1195506991',   // เลขไมล์ Diff 12
    tanksGid: '883599154',   // ยอดส่ง 12
    detailGid: '1033889378'  // รายละเอียดชดเชยน้ำมัน ธ.ค.
  }
};

/**
 * Fast RFC 4180 compliant CSV parser
 */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const next = text[i + 1];
    if (c === '"') {
      if (inQuotes && next === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      row.push(cur.trim());
      cur = '';
    } else if ((c === '\r' || c === '\n') && !inQuotes) {
      if (c === '\r' && next === '\n') i++;
      row.push(cur.trim());
      cur = '';
      if (row.length > 1) rows.push(row);
      row = [];
    } else {
      cur += c;
    }
  }
  if (cur.length || row.length) {
    row.push(cur.trim());
    if (row.length > 1) rows.push(row);
  }
  return rows;
}

export function cleanNum(val) {
  if (!val) return 0;
  const cleaned = String(val).replace(/,/g, '').trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

/**
 * Build CSV export URL with cache-busting timestamp using gviz/tq (Direct 200 with CORS)
 */
export function getExportUrl(gid) {
  const timestamp = Date.now();
  return `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:csv&gid=${gid}&_t=${timestamp}`;
}

/**
 * Robust Google Sheets CSV fetcher with automatic gviz/tq and export fallback
 */
export async function fetchCsvFromGoogle(gid, preferExport = false) {
  const timestamp = Date.now();
  const gvizUrl = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:csv&gid=${gid}&_t=${timestamp}`;
  const exportUrl = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/export?format=csv&gid=${gid}&_t=${timestamp}`;
  const urls = preferExport ? [exportUrl, gvizUrl] : [gvizUrl, exportUrl];

  for (const url of urls) {
    try {
      // Use Simple CORS GET request (no custom headers) to avoid OPTIONS preflight issues in browsers
      const res = await fetch(url, {
        method: 'GET',
        cache: 'no-store'
      });
      if (res.ok) {
        const text = await res.text();
        if (text && text.trim().length > 0) return text;
      }
    } catch (e) {
      console.warn(`Google Sheets fetch warning for gid ${gid} (${url}):`, e);
    }
  }

  throw new Error(`Google Sheets fetch failed for gid ${gid}`);
}

/**
 * Fetch and parse daily compensation data from Google Sheets for a specific month
 */
export async function fetchLiveDailyComp(monthKey, basePrice = 30.0) {
  const cfg = SHEET_CONFIG[monthKey];
  if (!cfg || !cfg.compGid) return null;

  const csvText = await fetchCsvFromGoogle(cfg.compGid);
  const rows = parseCsv(csvText);

  const daily = [];
  const prices = {};
  let summary = null;

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.length < 3) continue;

    const dayName = row[0] ? row[0].trim() : '';
    const dateStr = row[1] ? row[1].trim() : '';

    // Check if row has a valid date string (e.g. 01/11/2026, 1/11/2026, 1/11/2569)
    const dateMatch = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (dateMatch) {
      const day = parseInt(dateMatch[1], 10);
      if (!day) continue;

      const km = cleanNum(row[2]);
      const litres = cleanNum(row[3]);
      const price = cleanNum(row[4]);
      const compRate = cleanNum(row[5]) || Math.max(0, price - basePrice);
      const comp = cleanNum(row[6]);
      const tanks = cleanNum(row[7]);
      const perTank = cleanNum(row[8]);

      if (price > 0) prices[day] = price;
      daily.push({
        day,
        dayName,
        dateStr,
        km,
        litres,
        price,
        compRate,
        comp,
        tanks,
        perTank,
        isSunday: dayName === 'อาทิตย์'
      });
      continue;
    }

    // Detect summary row
    if (dayName.includes('ผลรวม') || dateStr.includes('ผลรวม') || (!dateStr && cleanNum(row[2]) > 0 && r >= 15)) {
      summary = {
        totalKm: cleanNum(row[2]),
        totalLitres: cleanNum(row[3]),
        avgPrice: cleanNum(row[4]),
        avgCompRate: cleanNum(row[5]),
        totalComp: cleanNum(row[6]),
        totalTanks: cleanNum(row[7]),
        costPerTank: cleanNum(row[8])
      };
    }
  }

  // If summary row was not found, calculate from daily rows
  if (!summary && daily.length > 0) {
    const totalKm = daily.reduce((s, r) => s + r.km, 0);
    const totalLitres = daily.reduce((s, r) => s + r.litres, 0);
    const totalComp = daily.reduce((s, r) => s + r.comp, 0);
    const totalTanks = daily.reduce((s, r) => s + r.tanks, 0);
    const activeDays = daily.filter(r => r.km > 0 && r.price > 0);
    const avgPrice = activeDays.length ? (activeDays.reduce((s, r) => s + r.price, 0) / activeDays.length) : 0;
    const avgCompRate = Math.max(0, avgPrice - basePrice);
    const costPerTank = totalTanks > 0 ? totalComp / totalTanks : 0;

    summary = {
      totalKm,
      totalLitres,
      avgPrice,
      avgCompRate,
      totalComp,
      totalTanks,
      costPerTank
    };
  }

  // Ensure all days of the month exist so daily view calendar has complete sequence
  const thaiDays = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัส', 'ศุกร์', 'เสาร์'];
  const monthNum = parseInt(monthKey, 10);
  const daysInMonth = (monthKey === '02') ? 28 : (['04', '06', '09', '11'].includes(monthKey) ? 30 : 31);
  const dailyMap = {};
  daily.forEach(d => { dailyMap[d.day] = d; });
  const completeDaily = [];

  for (let d = 1; d <= daysInMonth; d++) {
    if (dailyMap[d]) {
      completeDaily.push(dailyMap[d]);
    } else {
      const date = new Date(2026, monthNum - 1, d);
      const dayName = thaiDays[date.getDay()];
      const dateStr = `${String(d).padStart(2, '0')}/${monthKey}/2569`;
      completeDaily.push({
        day: d,
        dayName,
        dateStr,
        km: 0,
        litres: 0,
        price: 0,
        compRate: 0,
        comp: 0,
        tanks: 0,
        perTank: 0,
        isSunday: dayName === 'อาทิตย์'
      });
    }
  }

  return {
    monthKey,
    daily: completeDaily,
    prices,
    summary,
    timestamp: Date.now()
  };
}

/**
 * Fetch and parse driver Diff summary data for a specific month
 */
export async function fetchLiveDriverDiff(monthKey) {
  const cfg = SHEET_CONFIG[monthKey];
  if (!cfg || !cfg.diffGid) return null;

  const csvText = await fetchCsvFromGoogle(cfg.diffGid);
  const rows = parseCsv(csvText);

  // If detailGid is provided (e.g. Month 11, 12), fetch full export CSV to avoid gviz/tq row truncation
  const driverDetailMap = {};
  if (cfg.detailGid) {
    try {
      const detailText = await fetchCsvFromGoogle(cfg.detailGid, true);
      const dRows = parseCsv(detailText);
      for (let r = 1; r < dRows.length; r++) {
          const dRow = dRows[r];
          if (!dRow || !dRow[0] || isNaN(parseInt(dRow[0], 10))) continue;
          const eId = dRow[0].trim();
          const km = cleanNum(dRow[5]);
          const comp = cleanNum(dRow[7]);
          const litres = cleanNum(dRow[10]);
          const tanks = cleanNum(dRow[12]);
          if (!driverDetailMap[eId]) {
            driverDetailMap[eId] = {
              workingDays: 0,
              totalKm: 0,
              totalLitres: 0,
              totalCompensation: 0,
              deliveryUnits: 0,
              branchName: dRow[14]?.trim() || ''
            };
          }
          if (km > 0) {
            driverDetailMap[eId].workingDays += 1;
            driverDetailMap[eId].totalKm += km;
            driverDetailMap[eId].totalLitres += litres;
            driverDetailMap[eId].totalCompensation += comp;
            driverDetailMap[eId].deliveryUnits += tanks;
          }
        }
    } catch (e) {
      console.warn('Live detail fetch error:', e);
    }
  }

  const drivers = [];
  const monthRecords = {};
  const daysInMonth = (monthKey === '02') ? 28 : (['04', '06', '09', '11'].includes(monthKey) ? 30 : 31);

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row || !row[1] || isNaN(parseInt(row[1], 10))) continue;
    const empId = row[1].trim();
    const vehicleNo = row[2] ? row[2].trim() : '';
    const firstName = row[3] ? row[3].trim() : '';
    const lastName = row[4] ? row[4].trim() : '';
    const diffType = row[9] ? row[9].trim() : '';
    if (diffType !== 'DIFF. + 10%') continue;

    // Extract daily km records for filtered breakdown views
    monthRecords[empId] = {};
    for (let d = 1; d <= daysInMonth; d++) {
      const colIdx = 9 + d;
      const val = row[colIdx] ? row[colIdx].trim() : '';
      monthRecords[empId][d] = {
        crm: val,
        history: val,
        tripReport: '',
        deliveryUnits: 0
      };
    }

    const diffTotalKm = cleanNum(row[41]);
    const diffWorkingDays = cleanNum(row[42]);
    const vehicleType = row[44] ? row[44].trim() : 'กระบะ 4 ล้อ';
    const fuelConsumption = cleanNum(row[45]) || 11.0;
    const diffTotalLitres = cleanNum(row[46]);
    const diffTotalComp = cleanNum(row[47]);
    const diffBranchName = row[67] ? row[67].trim() : '';
    const diffDeliveryUnits = cleanNum(row[7]) || cleanNum(row[69]) || 0;

    const detail = driverDetailMap[empId];
    const totalKm = (detail && detail.totalKm > 0) ? parseFloat(detail.totalKm.toFixed(2)) : diffTotalKm;
    const workingDays = (detail && detail.workingDays > 0) ? detail.workingDays : diffWorkingDays;
    const totalLitres = (detail && detail.totalLitres > 0) ? parseFloat(detail.totalLitres.toFixed(2)) : diffTotalLitres;
    const totalCompensation = (detail && detail.totalCompensation > 0) 
      ? parseFloat(detail.totalCompensation.toFixed(2)) 
      : ((monthKey === '11' || monthKey === '12') ? 0 : diffTotalComp);
    const branchName = (detail && detail.branchName) || diffBranchName;
    const deliveryUnits = (detail && detail.deliveryUnits > 0) ? detail.deliveryUnits : diffDeliveryUnits;
    const compPerTank = deliveryUnits > 0 ? totalCompensation / deliveryUnits : 0;
    const branchId = vehicleNo.length >= 2 ? vehicleNo.substring(0, 2) : '10';

    drivers.push({
      empId,
      vehicleNo,
      fullName: `${firstName} ${lastName}`.trim(),
      branch: branchId,
      branchName,
      vehicleType,
      fuelConsumption,
      workingDays,
      totalKm,
      totalLitres,
      totalCompensation,
      deliveryUnits,
      compPerTank: parseFloat(compPerTank.toFixed(2))
    });
  }

  return {
    monthKey,
    drivers,
    records: monthRecords,
    timestamp: Date.now()
  };
}
