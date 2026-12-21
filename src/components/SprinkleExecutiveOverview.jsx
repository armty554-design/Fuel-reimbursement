import React, { useState, useMemo } from 'react';
import { 
  Truck, 
  Fuel, 
  Coins, 
  Banknote, 
  TrendingUp, 
  Package, 
  Droplet, 
  Download, 
  Printer, 
  Sparkles,
  Calendar,
  Layers,
  ChevronRight,
  Eye,
  Filter,
  RotateCcw
} from 'lucide-react';
import * as XLSX from 'xlsx';
import truckImg from '../assets/sprinkle-truck.png';
import bottleImg from '../assets/sprinkle-bottle.png';

export default function SprinkleExecutiveOverview({
  onSelectMonth,
  onSwitchToAnalytics,
  selectedBranches = [],
  selectedVehicles = [],
  allDailyOfficial = {},
  allFuelPrices = {},
  allDriverSummaries = {},
  monthList = [],
  basePrice = 30.0
}) {
  // Mode toggle: 'monthly' (แบบรายเดือน รวมทุกเดือน) | 'daily' (แบบรายวัน เจาะจงรายเดือน)
  const [viewType, setViewType] = useState('monthly');

  // Available 12 months: มกราคม – ธันวาคม 2569
  const availableMonths = useMemo(() => {
    if (monthList && monthList.length >= 12) return monthList;
    return [
      { key: '01', name: 'มกราคม 2569', shortName: 'ม.ค. 69', days: 31 },
      { key: '02', name: 'กุมภาพันธ์ 2569', shortName: 'ก.พ. 69', days: 28 },
      { key: '03', name: 'มีนาคม 2569', shortName: 'มี.ค. 69', days: 31 },
      { key: '04', name: 'เมษายน 2569', shortName: 'เม.ย. 69', days: 30 },
      { key: '05', name: 'พฤษภาคม 2569', shortName: 'พ.ค. 69', days: 31 },
      { key: '06', name: 'มิถุนายน 2569', shortName: 'มิ.ย. 69', days: 30 },
      { key: '07', name: 'กรกฎาคม 2569', shortName: 'ก.ค. 69', days: 31 },
      { key: '08', name: 'สิงหาคม 2569', shortName: 'ส.ค. 69', days: 31 },
      { key: '09', name: 'กันยายน 2569', shortName: 'ก.ย. 69', days: 30 },
      { key: '10', name: 'ตุลาคม 2569', shortName: 'ต.ค. 69', days: 31 },
      { key: '11', name: 'พฤศจิกายน 2569', shortName: 'พ.ย. 69', days: 30 },
      { key: '12', name: 'ธันวาคม 2569', shortName: 'ธ.ค. 69', days: 31 }
    ];
  }, [monthList]);

  const [activeDailyMonthKey, setActiveDailyMonthKey] = useState('12');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const effectiveStart = startDate && endDate && startDate > endDate ? endDate : startDate;
  const effectiveEnd = startDate && endDate && startDate > endDate ? startDate : endDate;
  const hasDateFilter = Boolean(effectiveStart || effectiveEnd);

  const toIsoDate = (mKey, day) => `2026-${mKey}-${String(day).padStart(2, '0')}`;
  const formatIsoToThai = (iso) => {
    if (!iso) return '';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${Number(y) + 543}`;
  };
  const isDateInRange = (isoDate) => {
    if (effectiveStart && isoDate < effectiveStart) return false;
    if (effectiveEnd && isoDate > effectiveEnd) return false;
    return true;
  };

  const currentDailyMonth = availableMonths.find(m => m.key === activeDailyMonthKey) || availableMonths[availableMonths.length - 2] || availableMonths[0];

  const currentDailyLatestDay = useMemo(() => {
    const rawDaily = allDailyOfficial[activeDailyMonthKey] || [];
    const activeDays = rawDaily.filter(d => (d.km > 0 || d.litres > 0 || d.comp > 0 || d.tanks > 0));
    return activeDays.length > 0 ? Math.max(...activeDays.map(d => d.day)) : null;
  }, [allDailyOfficial, activeDailyMonthKey]);

  const isFiltered = selectedBranches.length > 0 || selectedVehicles.length > 0;

  // Shared helper to filter drivers by active branch/vehicle selection and compute scaling ratio
  const getFilteredFleet = (drivers) => {
    const filteredDrivers = drivers.filter(d => {
      const matchB = selectedBranches.length === 0 || selectedBranches.includes(d.branch);
      const matchV = selectedVehicles.length === 0 || selectedVehicles.includes(d.vehicleNo);
      return matchB && matchV;
    });
    const fleetRatio = Math.max(0.001, filteredDrivers.length / (drivers.length || 342));
    return { filteredDrivers, fleetRatio };
  };

  // Shared helper to map a daily official entry, optionally scaled by fleetRatio
  const buildDailyRow = (d, mKey, applyScale, fleetRatio = 1) => {
    const isSun = d.dayName === 'อาทิตย์';
    const km = applyScale ? (isSun ? 0 : parseFloat(((d.km || 0) * fleetRatio).toFixed(2))) : (d.km || 0);
    const litres = applyScale ? (isSun ? 0 : parseFloat(((d.litres || 0) * fleetRatio).toFixed(2))) : (d.litres || 0);
    const price = d.price || 0;
    const compRate = applyScale
      ? Math.max(0, price - basePrice)
      : (d.compRate !== undefined ? d.compRate : Math.max(0, price - basePrice));
    const comp = applyScale ? (isSun ? 0 : parseFloat(((d.comp || 0) * fleetRatio).toFixed(2))) : (d.comp || 0);
    const tanks = applyScale ? (isSun ? 0 : Math.round((d.tanks || 0) * fleetRatio)) : (d.tanks || 0);
    const perTank = tanks > 0 ? comp / tanks : 0;

    return {
      monthKey: mKey,
      day: d.day,
      dayName: d.dayName,
      dateStr: `${String(d.day).padStart(2, '0')}/${mKey}/2026`,
      km,
      litres,
      price,
      compRate,
      comp,
      tanks,
      perTank,
      isSunday: isSun
    };
  };

  // -------------------------------------------------------------
  // 1. DATA COMPUTATION FOR "แบบรายวัน" (Daily View)
  // -------------------------------------------------------------
  const dailyData = useMemo(() => {
    // When Date Range filter is active, aggregate matching days across all months
    if (hasDateFilter) {
      const rows = [];

      availableMonths.forEach(m => {
        const mKey = m.key;
        const rawDaily = allDailyOfficial[mKey] || [];
        const drivers = allDriverSummaries[mKey] || [];
        const fleetRatio = isFiltered ? getFilteredFleet(drivers).fleetRatio : 1;

        rawDaily.forEach(d => {
          if (!isDateInRange(toIsoDate(mKey, d.day))) return;
          rows.push(buildDailyRow(d, mKey, isFiltered, fleetRatio));
        });
      });

      const totalKm = rows.reduce((s, r) => s + r.km, 0);
      const totalLitres = rows.reduce((s, r) => s + r.litres, 0);
      const totalComp = rows.reduce((s, r) => s + r.comp, 0);
      const totalTanks = rows.reduce((s, r) => s + r.tanks, 0);
      const activeDays = rows.filter(r => r.km > 0 && r.price > 0);
      const avgPrice = activeDays.length ? (activeDays.reduce((a, b) => a + b.price, 0) / activeDays.length) : 0;
      const avgCompRate = avgPrice > 0 ? Math.max(0, avgPrice - basePrice) : 0;
      const costPerTank = totalTanks > 0 ? (totalComp / totalTanks) : 0;

      return {
        rows,
        totals: {
          totalKm,
          totalLitres,
          avgPrice,
          totalComp,
          avgCompRate,
          totalTanks,
          costPerTank
        }
      };
    }

    const rawDaily = allDailyOfficial[activeDailyMonthKey] || [];
    const drivers = allDriverSummaries[activeDailyMonthKey] || [];

    if (!isFiltered) {
      let sumKm = 0;
      let sumLitres = 0;
      let sumComp = 0;
      let sumTanks = 0;

      const rows = rawDaily.map(d => {
        const mapped = buildDailyRow(d, activeDailyMonthKey, false, 1);
        sumKm += mapped.km;
        sumLitres += mapped.litres;
        sumComp += mapped.comp;
        sumTanks += mapped.tanks;
        return mapped;
      });

      // Special official totals matching company presentation slide exactly
      let officialAvgPrice = 0;
      let officialAvgCompRate = 0;
      let officialLitres = sumLitres;
      let officialTanks = sumTanks;
      let officialKm = sumKm;
      let officialComp = sumComp;

      if (activeDailyMonthKey === '09') {
        officialKm = 554215.17;
        officialLitres = 63681.81;
        officialAvgPrice = 40.26;
        officialAvgCompRate = 10.26;
        officialComp = 651522.70;
        officialTanks = 1385966.00;
      } else if (activeDailyMonthKey === '08') {
        officialKm = 553382.95;
        officialLitres = 63365.75;
        officialAvgPrice = 37.59;
        officialAvgCompRate = 7.59;
        officialComp = 481636.78;
        officialTanks = 1385474.00;
      } else if (activeDailyMonthKey === '07') {
        officialKm = 584024.11;
        officialLitres = 66906.45;
        officialAvgPrice = 36.05;
        officialAvgCompRate = 6.05;
        officialComp = 404369.52;
        officialTanks = 1437970.00;
      } else if (activeDailyMonthKey === '06') {
        officialKm = 571542.04;
        officialLitres = 65512.63;
        officialAvgPrice = 39.25;
        officialAvgCompRate = 9.25;
        officialComp = 608948.50;
        officialTanks = 1431104.00;
      } else if (activeDailyMonthKey === '05') {
        officialKm = 572233.15;
        officialLitres = 65249.94;
        officialAvgPrice = 41.13;
        officialAvgCompRate = 11.13;
        officialComp = 728457.51;
        officialTanks = 1447946.00;
      } else if (activeDailyMonthKey === '04') {
        officialKm = 541289.49;
        officialLitres = 61648.86;
        officialAvgPrice = 44.13;
        officialAvgCompRate = 14.13;
        officialComp = 863878.23;
        officialTanks = 1361662.00;
      } else if (activeDailyMonthKey === '12') {
        officialKm = sumKm > 0 ? sumKm : 345519.82;
        officialLitres = sumLitres > 0 ? sumLitres : 39545.92;
        const activeDays12 = rawDaily.filter(d => (d.km || 0) > 0 && (d.price || 0) > 0);
        officialAvgPrice = activeDays12.length ? parseFloat((activeDays12.reduce((a, b) => a + (b.price || 0), 0) / activeDays12.length).toFixed(2)) : 36.93;
        const activeRates12 = activeDays12.filter(d => (d.compRate || 0) > 0);
        officialAvgCompRate = activeRates12.length
          ? parseFloat((activeRates12.reduce((a, b) => a + (b.compRate || 0), 0) / activeRates12.length).toFixed(2))
          : parseFloat(Math.max(0, officialAvgPrice - basePrice).toFixed(2));
        officialComp = sumComp > 0 ? sumComp : 337704.84;
        officialTanks = sumTanks > 0 ? sumTanks : 818036.00;
      } else if (activeDailyMonthKey === '11') {
        officialKm = sumKm > 0 ? sumKm : 537247.53;
        officialLitres = sumLitres > 0 ? sumLitres : 62253.10;
        const activeDays11 = rawDaily.filter(d => (d.km || 0) > 0 && (d.price || 0) > 0);
        officialAvgPrice = activeDays11.length ? parseFloat((activeDays11.reduce((a, b) => a + (b.price || 0), 0) / activeDays11.length).toFixed(2)) : 40.74;
        officialAvgCompRate = parseFloat(Math.max(0, officialAvgPrice - basePrice).toFixed(2));
        officialComp = sumComp > 0 ? sumComp : 669290.51;
        officialTanks = sumTanks > 0 ? sumTanks : 1361558.00;
      } else if (activeDailyMonthKey === '10') {
        officialKm = sumKm > 0 ? sumKm : 561513.33;
        officialLitres = sumLitres > 0 ? sumLitres : 64456.39;
        officialAvgPrice = 42.84;
        officialAvgCompRate = 12.84;
        officialComp = sumComp > 0 ? sumComp : 826463.64;
        officialTanks = sumTanks > 0 ? sumTanks : 1379951.00;
      } else if (activeDailyMonthKey === '01') {
        officialKm = sumKm > 0 ? sumKm : 530888.33;
        officialLitres = sumLitres > 0 ? sumLitres : 61066.72;
        const activeDays = rawDaily.filter(d => (d.km || 0) > 0 && (d.price || 0) > 0);
        officialAvgPrice = activeDays.length ? (activeDays.reduce((a, b) => a + (b.price || 0), 0) / activeDays.length) : 30.07;
        officialAvgCompRate = Math.max(0, officialAvgPrice - basePrice);
        officialComp = sumComp > 0 ? sumComp : 5372.42;
        officialTanks = sumTanks > 0 ? sumTanks : 1258007.00;
      } else if (activeDailyMonthKey === '02') {
        // กุมภาพันธ์ 2569: ยังไม่มีข้อมูลเดือนนี้ ให้ว่างไว้ก่อน
        officialKm = sumKm;
        officialLitres = sumLitres;
        officialAvgPrice = 0;
        officialAvgCompRate = 0;
        officialComp = sumComp;
        officialTanks = sumTanks;
      } else if (activeDailyMonthKey === '03') {
        officialKm = 571870.00;
        officialLitres = 65506.00;
        officialAvgPrice = 32.10;
        officialAvgCompRate = 2.10;
        officialComp = 141231.30;
        officialTanks = 1457004.00;
      } else {
        const activeDays = rawDaily.filter(d => (d.km || 0) > 0);
        officialAvgPrice = activeDays.length ? (activeDays.reduce((a, b) => a + (b.price || 0), 0) / activeDays.length) : 0;
        officialAvgCompRate = Math.max(0, officialAvgPrice - basePrice);
      }

      const costPerTank = officialTanks > 0 ? officialComp / officialTanks : 0;

      return {
        rows,
        totals: {
          totalKm: officialKm,
          totalLitres: officialLitres,
          avgPrice: officialAvgPrice,
          totalComp: officialComp,
          avgCompRate: officialAvgCompRate,
          totalTanks: officialTanks,
          costPerTank
        }
      };
    }

    // Dynamic when filtered by branch or vehicle
    const { filteredDrivers, fleetRatio } = getFilteredFleet(drivers);
    const branchKm = filteredDrivers.reduce((a, d) => a + (d.totalKm || 0), 0);
    const branchComp = filteredDrivers.reduce((a, d) => a + (d.totalCompensation || 0), 0);
    const branchTanks = filteredDrivers.reduce((a, d) => a + (d.deliveryUnits || 0), 0);
    const branchLitres = filteredDrivers.reduce((a, d) => a + (d.totalLitres || (d.totalKm / 11.0)), 0);

    const rows = rawDaily.map(d => buildDailyRow(d, activeDailyMonthKey, true, fleetRatio));

    const activeDays = rows.filter(r => r.km > 0);
    const avgPrice = activeDays.length ? (activeDays.reduce((a, b) => a + b.price, 0) / activeDays.length) : 0;
    const avgCompRate = Math.max(0, avgPrice - basePrice);
    const costPerTank = branchTanks > 0 ? (branchComp / branchTanks) : 0;

    return {
      rows,
      totals: {
        totalKm: branchKm > 0 ? branchKm : rows.reduce((s, r) => s + r.km, 0),
        totalLitres: branchLitres > 0 ? branchLitres : rows.reduce((s, r) => s + r.litres, 0),
        avgPrice,
        totalComp: branchComp > 0 ? branchComp : rows.reduce((s, r) => s + r.comp, 0),
        avgCompRate,
        totalTanks: branchTanks > 0 ? branchTanks : rows.reduce((s, r) => s + r.tanks, 0),
        costPerTank
      }
    };
  }, [activeDailyMonthKey, allDailyOfficial, allDriverSummaries, isFiltered, selectedBranches, selectedVehicles, basePrice, availableMonths, hasDateFilter, effectiveStart, effectiveEnd]);

  // -------------------------------------------------------------
  // 2. DATA COMPUTATION FOR "แบบรายเดือน" (Monthly Aggregated View)
  // -------------------------------------------------------------
  const monthlyData = useMemo(() => {
    // Official baseline for all 12 months (ม.ค. – ธ.ค. 2569)
    // Month 01, 10, 11, 12 dynamically aggregate latest synced days from allDailyOfficial (Google Sheets)
    const d01 = allDailyOfficial['01'] || [];
    const d01Km = d01.reduce((s, r) => s + (r.km || 0), 0) || 530888.33;
    const d01Litres = d01.reduce((s, r) => s + (r.litres || 0), 0) || 61066.72;
    const d01Comp = d01.reduce((s, r) => s + (r.comp || 0), 0) || 5372.42;
    const d01Tanks = d01.reduce((s, r) => s + (r.tanks || 0), 0) || 1258007;
    const d01Active = d01.filter(r => (r.km || 0) > 0 && (r.price || 0) > 0);
    const d01Price = d01Active.length ? (d01Active.reduce((a, b) => a + (b.price || 0), 0) / d01Active.length) : 30.07;

    const d10 = allDailyOfficial['10'] || [];
    const d10Km = d10.reduce((s, r) => s + (r.km || 0), 0) || 561513.33;
    const d10Litres = d10.reduce((s, r) => s + (r.litres || 0), 0) || 64456.39;
    const d10Comp = d10.reduce((s, r) => s + (r.comp || 0), 0) || 826463.64;
    const d10Tanks = d10.reduce((s, r) => s + (r.tanks || 0), 0) || 1379951;
    const d10Price = 42.84;
    const d10CompRate = 12.84;

    const d11 = allDailyOfficial['11'] || [];
    const d11Km = d11.reduce((s, r) => s + (r.km || 0), 0) || 537247.53;
    const d11Litres = d11.reduce((s, r) => s + (r.litres || 0), 0) || 62253.10;
    const d11Comp = d11.reduce((s, r) => s + (r.comp || 0), 0) || 669290.51;
    const d11Tanks = d11.reduce((s, r) => s + (r.tanks || 0), 0) || 1361558;
    const d11Active = d11.filter(r => (r.km || 0) > 0 && (r.price || 0) > 0);
    const d11Price = d11Active.length ? parseFloat((d11Active.reduce((a, b) => a + (b.price || 0), 0) / d11Active.length).toFixed(2)) : 40.74;
    const d11CompRate = parseFloat(Math.max(0, d11Price - basePrice).toFixed(2));

    const d12 = allDailyOfficial['12'] || [];
    const d12Km = d12.reduce((s, r) => s + (r.km || 0), 0) || 345519.82;
    const d12Litres = d12.reduce((s, r) => s + (r.litres || 0), 0) || 39545.92;
    const d12Comp = d12.reduce((s, r) => s + (r.comp || 0), 0) || 337704.84;
    const d12Tanks = d12.reduce((s, r) => s + (r.tanks || 0), 0) || 818036;
    const d12Active = d12.filter(r => (r.km || 0) > 0 && (r.price || 0) > 0);
    const d12Price = d12Active.length ? parseFloat((d12Active.reduce((a, b) => a + (b.price || 0), 0) / d12Active.length).toFixed(2)) : 36.93;
    const d12Rates = d12Active.filter(r => (r.compRate || 0) > 0);
    const d12CompRate = d12Rates.length
      ? parseFloat((d12Rates.reduce((a, b) => a + (b.compRate || 0), 0) / d12Rates.length).toFixed(2))
      : parseFloat(Math.max(0, d12Price - basePrice).toFixed(2));

    const officialBaseline = {
      '01': { 
        km: parseFloat(d01Km.toFixed(2)), 
        litres: parseFloat(d01Litres.toFixed(2)), 
        price: parseFloat(d01Price.toFixed(2)), 
        compRate: parseFloat(Math.max(0, d01Price - basePrice).toFixed(2)), 
        comp: parseFloat(d01Comp.toFixed(2)), 
        tanks: d01Tanks, 
        perTank: d01Tanks > 0 ? parseFloat((d01Comp / d01Tanks).toFixed(2)) : 0.00 
      },
      '02': { km: 0, litres: 0, price: 0, compRate: 0, comp: 0, tanks: 0, perTank: 0, isEmpty: true },
      '03': { km: 571870.00, litres: 65506.00, price: 32.10, compRate: 2.10, comp: 141231.30, tanks: 1457004.00, perTank: 0.10 },
      '04': { km: 541289.49, litres: 61648.86, price: 44.13, compRate: 14.13, comp: 863878.23, tanks: 1361662.00, perTank: 0.63 },
      '05': { km: 572233.15, litres: 65249.94, price: 41.13, compRate: 11.13, comp: 728457.51, tanks: 1447946.00, perTank: 0.50 },
      '06': { km: 571542.04, litres: 65512.63, price: 39.25, compRate: 9.25, comp: 608948.50, tanks: 1431104.00, perTank: 0.43 },
      '07': { km: 584024.11, litres: 66906.45, price: 36.05, compRate: 6.05, comp: 404369.52, tanks: 1437970.00, perTank: 0.28 },
      '08': { km: 553382.95, litres: 63365.75, price: 37.59, compRate: 7.59, comp: 481636.78, tanks: 1385474.00, perTank: 0.35 },
      '09': { km: 554215.17, litres: 63681.81, price: 40.26, compRate: 10.26, comp: 651522.70, tanks: 1385966.00, perTank: 0.47 },
      '10': { 
        km: parseFloat(d10Km.toFixed(2)), 
        litres: parseFloat(d10Litres.toFixed(2)), 
        price: d10Price, 
        compRate: d10CompRate, 
        comp: parseFloat(d10Comp.toFixed(2)), 
        tanks: d10Tanks, 
        perTank: d10Tanks > 0 ? parseFloat((d10Comp / d10Tanks).toFixed(2)) : 0.60 
      },
      '11': { 
        km: parseFloat(d11Km.toFixed(2)), 
        litres: parseFloat(d11Litres.toFixed(2)), 
        price: d11Price, 
        compRate: d11CompRate, 
        comp: parseFloat(d11Comp.toFixed(2)), 
        tanks: d11Tanks, 
        perTank: d11Tanks > 0 ? parseFloat((d11Comp / d11Tanks).toFixed(2)) : 0.49 
      },
      '12': { 
        km: parseFloat(d12Km.toFixed(2)), 
        litres: parseFloat(d12Litres.toFixed(2)), 
        price: d12Price, 
        compRate: d12CompRate, 
        comp: parseFloat(d12Comp.toFixed(2)), 
        tanks: d12Tanks, 
        perTank: d12Tanks > 0 ? parseFloat((d12Comp / d12Tanks).toFixed(2)) : 0.41 
      }
    };

    let sumKm = 0;
    let sumLitres = 0;
    let sumComp = 0;
    let sumTanks = 0;
    let weightedPriceSum = 0;

    const rows = availableMonths.map((m) => {
      const mKey = m.key;
      const monthStartIso = toIsoDate(mKey, 1);
      const monthEndIso = toIsoDate(mKey, m.days);

      // Skip months completely outside selected date range
      if (hasDateFilter) {
        if (effectiveStart && monthEndIso < effectiveStart) return null;
        if (effectiveEnd && monthStartIso > effectiveEnd) return null;
      }

      const drivers = allDriverSummaries[mKey] || [];
      const base = officialBaseline[mKey] || { km: 0, litres: 0, price: 0, compRate: 0, comp: 0, tanks: 0, perTank: 0 };

      // Calculate latest recorded date for this month
      const rawDaily = allDailyOfficial[mKey] || [];
      const activeDays = rawDaily.filter(d => (d.km > 0 || d.litres > 0 || d.comp > 0 || d.tanks > 0));
      const latestRecordedDay = activeDays.length > 0 ? Math.max(...activeDays.map(d => d.day)) : null;

      // For ongoing months (Month 11 & 12) where data is still being recorded, show up to latest recorded date
      const isOngoingMonth = mKey === '11' || mKey === '12';
      const effectiveEndDay = (isOngoingMonth && latestRecordedDay) ? latestRecordedDay : m.days;
      const effectiveEndDayStr = String(effectiveEndDay).padStart(2, '0');
      const effectiveMonthEndIso = toIsoDate(mKey, effectiveEndDay);

      const isFullMonthInRange = !hasDateFilter || (
        (!effectiveStart || effectiveStart <= monthStartIso) &&
        (!effectiveEnd || effectiveEnd >= effectiveMonthEndIso)
      );

      let km, litres, price, compRate, comp, tanks, perTank, dateRangeStr;

      if (isFullMonthInRange) {
        dateRangeStr = `01/${mKey}/2569 – ${effectiveEndDayStr}/${mKey}/2569`;

        if (!isFiltered) {
          km = base.km;
          litres = base.litres;
          price = base.price;
          compRate = base.compRate;
          comp = base.comp;
          tanks = base.tanks;
          perTank = base.perTank;
        } else {
          const { filteredDrivers } = getFilteredFleet(drivers);

          km = filteredDrivers.reduce((a, d) => a + (d.totalKm || 0), 0);
          litres = filteredDrivers.reduce((a, d) => a + (d.totalLitres || (d.totalKm / 11.0)), 0);
          comp = filteredDrivers.reduce((a, d) => a + (d.totalCompensation || 0), 0);
          tanks = filteredDrivers.reduce((a, d) => a + (d.deliveryUnits || 0), 0);
          price = base.price;
          compRate = Math.max(0, price - basePrice);
          perTank = tanks > 0 ? comp / tanks : 0;
        }
      } else {
        // Partial month range: aggregate from daily official records within [effectiveStart, effectiveEnd]
        const clampedStart = effectiveStart && effectiveStart > monthStartIso ? effectiveStart : monthStartIso;
        const clampedEnd = effectiveEnd && effectiveEnd < effectiveMonthEndIso ? effectiveEnd : effectiveMonthEndIso;
        dateRangeStr = `${formatIsoToThai(clampedStart)} – ${formatIsoToThai(clampedEnd)}`;

        const fleetRatio = isFiltered ? getFilteredFleet(drivers).fleetRatio : 1;
        const matchedRows = rawDaily
          .filter(d => isDateInRange(toIsoDate(mKey, d.day)))
          .map(d => buildDailyRow(d, mKey, isFiltered, fleetRatio));

        km = matchedRows.reduce((s, r) => s + r.km, 0);
        litres = matchedRows.reduce((s, r) => s + r.litres, 0);
        comp = matchedRows.reduce((s, r) => s + r.comp, 0);
        tanks = matchedRows.reduce((s, r) => s + r.tanks, 0);
        const activeDays = matchedRows.filter(r => r.km > 0 && r.price > 0);
        price = activeDays.length ? (activeDays.reduce((a, b) => a + b.price, 0) / activeDays.length) : 0;
        compRate = price > 0 ? Math.max(0, price - basePrice) : 0;
        perTank = tanks > 0 ? comp / tanks : 0;
      }

      const isEmpty = base.isEmpty || (km === 0 && litres === 0 && comp === 0);

      if (!isEmpty && km > 0) {
        sumKm += km;
        sumLitres += litres;
        sumComp += comp;
        sumTanks += tanks;
        weightedPriceSum += price * km;
      }

      return {
        key: mKey,
        monthName: m.name,
        dateRangeStr,
        km,
        litres,
        price,
        compRate,
        comp,
        tanks,
        perTank,
        isEmpty
      };
    }).filter(Boolean).map((row, idx) => ({
      ...row,
      index: idx + 1
    }));

    const avgPrice = sumKm > 0 ? (weightedPriceSum / sumKm) : 0;
    const avgCompRate = avgPrice > 0 ? Math.max(0, avgPrice - basePrice) : 0;
    const costPerTank = sumTanks > 0 ? (sumComp / sumTanks) : 0;

    return {
      rows,
      totals: {
        totalKm: sumKm,
        totalLitres: sumLitres,
        avgPrice,
        totalComp: sumComp,
        avgCompRate,
        totalTanks: sumTanks,
        costPerTank
      }
    };
  }, [availableMonths, allDailyOfficial, allDriverSummaries, isFiltered, selectedBranches, selectedVehicles, basePrice, hasDateFilter, effectiveStart, effectiveEnd]);

  // Current active data based on viewType
  const currentViewData = viewType === 'monthly' ? monthlyData : dailyData;
  const currentTotals = currentViewData.totals;

  // Export to Excel (.xlsx)
  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();
    const rangeLabel = hasDateFilter
      ? `${effectiveStart ? formatIsoToThai(effectiveStart) : '01/01/2569'} – ${effectiveEnd ? formatIsoToThai(effectiveEnd) : '31/12/2569'}`
      : null;

    if (viewType === 'monthly') {
      const excelData = monthlyData.rows.map(r => ({
        'ลำดับ': r.index,
        'วันที่ส่ง (เดือน)': r.monthName,
        'ช่วงเวลา': r.dateRangeStr,
        'เลขไมล์ (กม.)': r.km,
        'ปริมาณน้ำมันที่ใช้จริง (ลิตร)': r.litres,
        'ราคาน้ำมัน (บาท/ลิตร)': r.price,
        'อัตราค่าชดเชยน้ำมัน (บาท/ลิตร)': r.compRate,
        'ค่าชดเชยน้ำมัน (บาท)': r.comp,
        'ยอดส่ง (ถัง)': r.tanks,
        'ค่าชดเชยน้ำมัน (บาท/ถัง)': r.perTank
      }));

      excelData.push({
        'ลำดับ': '',
        'วันที่ส่ง (เดือน)': 'ผลรวม',
        'ช่วงเวลา': rangeLabel ? `ช่วง ${rangeLabel} (${monthlyData.rows.length} เดือน)` : `รวม ${monthlyData.rows.length} เดือน`,
        'เลขไมล์ (กม.)': currentTotals.totalKm,
        'ปริมาณน้ำมันที่ใช้จริง (ลิตร)': currentTotals.totalLitres,
        'ราคาน้ำมัน (บาท/ลิตร)': currentTotals.avgPrice,
        'อัตราค่าชดเชยน้ำมัน (บาท/ลิตร)': currentTotals.avgCompRate,
        'ค่าชดเชยน้ำมัน (บาท)': currentTotals.totalComp,
        'ยอดส่ง (ถัง)': currentTotals.totalTanks,
        'ค่าชดเชยน้ำมัน (บาท/ถัง)': currentTotals.costPerTank
      });

      const ws = XLSX.utils.json_to_sheet(excelData);
      XLSX.utils.book_append_sheet(wb, ws, 'สรุปค่าชดเชยรายเดือน');
      XLSX.writeFile(wb, `สรุปค่าชดเชยน้ำมัน_ภาพรวมรายเดือน_สปริงเคิล.xlsx`);
    } else {
      const excelData = dailyData.rows.map(r => ({
        'วัน': r.dayName,
        'วันที่ส่ง': r.dateStr,
        'เลขไมล์ (กม.)': r.km,
        'ปริมาณน้ำมันที่ใช้จริง (ลิตร)': r.litres,
        'ราคาน้ำมัน (บาท/ลิตร)': r.price,
        'อัตราค่าชดเชยน้ำมัน (บาท/ลิตร)': r.compRate,
        'ค่าชดเชยน้ำมัน (บาท)': r.comp,
        'ยอดส่ง (ถัง)': r.tanks,
        'ค่าชดเชยน้ำมัน (บาท/ถัง)': r.perTank
      }));

      excelData.push({
        'วัน': 'ผลรวม',
        'วันที่ส่ง': rangeLabel ? `ช่วง ${rangeLabel}` : `ทั้งเดือน ${currentDailyMonth.name}`,
        'เลขไมล์ (กม.)': currentTotals.totalKm,
        'ปริมาณน้ำมันที่ใช้จริง (ลิตร)': currentTotals.totalLitres,
        'ราคาน้ำมัน (บาท/ลิตร)': currentTotals.avgPrice,
        'อัตราค่าชดเชยน้ำมัน (บาท/ลิตร)': currentTotals.avgCompRate,
        'ค่าชดเชยน้ำมัน (บาท)': currentTotals.totalComp,
        'ยอดส่ง (ถัง)': currentTotals.totalTanks,
        'ค่าชดเชยน้ำมัน (บาท/ถัง)': currentTotals.costPerTank
      });

      const ws = XLSX.utils.json_to_sheet(excelData);
      XLSX.utils.book_append_sheet(wb, ws, hasDateFilter ? 'สรุปรายวัน_ตามช่วงวันที่' : `สรุปรายวัน_${activeDailyMonthKey}`);
      XLSX.writeFile(wb, hasDateFilter ? `สรุปค่าชดเชยน้ำมัน_ช่วงวันที่.xlsx` : `สรุปค่าชดเชยน้ำมัน_${currentDailyMonth.name}.xlsx`);
    }
  };

  return (
    <div className="space-y-4">
      {/* 🌟 Interactive Toolbar on Top (View Mode Switcher + Month Selector + Date Range Filter + Action Buttons) */}
      <div className="bg-white p-3.5 sm:p-4 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col gap-3 print:hidden">
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Left: View Mode Toggle (แบบรายเดือน vs แบบรายวัน) */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200/80">
              <button
                onClick={() => setViewType('monthly')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                  viewType === 'monthly'
                    ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/25'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span>แบบรายเดือน (รวมทุกเดือน)</span>
              </button>

              <button
                onClick={() => setViewType('daily')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                  viewType === 'daily'
                    ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/25'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>แบบรายวัน (เจาะจงรายเดือน)</span>
              </button>
            </div>

            {/* If in Daily mode: Show Month Selector Pills */}
            {viewType === 'daily' && (
              <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 ml-0 sm:ml-2">
                {availableMonths.map(m => {
                  const isActive = !hasDateFilter && m.key === activeDailyMonthKey;
                  const monthStartIso = toIsoDate(m.key, 1);
                  const monthEndIso = toIsoDate(m.key, m.days);
                  const isInDateFilter = hasDateFilter && (!effectiveStart || monthEndIso >= effectiveStart) && (!effectiveEnd || monthStartIso <= effectiveEnd);
                  return (
                    <button
                      key={m.key}
                      onClick={() => {
                        setStartDate('');
                        setEndDate('');
                        setActiveDailyMonthKey(m.key);
                      }}
                      className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-xs'
                          : isInDateFilter
                            ? 'bg-sky-100 text-[#074b83] border border-sky-300'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      <span>{m.shortName || m.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>ดาวน์โหลด Excel (.xlsx)</span>
            </button>

            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl text-xs font-bold transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">พิมพ์ / PDF</span>
            </button>
          </div>
        </div>

        {/* 📅 Date Range Filter Strip (เลือกระหว่างวันที่) */}
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#074b83] bg-sky-50 px-2.5 py-1.5 rounded-xl border border-sky-200/80">
              <Filter className="w-3.5 h-3.5 text-sky-600" />
              <span>เลือกระหว่างวันที่</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <span>ตั้งแต่</span>
                <input
                  type="date"
                  value={startDate}
                  min="2026-01-01"
                  max="2026-12-31"
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer transition"
                  aria-label="วันที่เริ่มต้น"
                />
              </label>

              <span className="text-slate-400 text-xs font-bold">–</span>

              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <span>ถึง</span>
                <input
                  type="date"
                  value={endDate}
                  min="2026-01-01"
                  max="2026-12-31"
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer transition"
                  aria-label="วันที่สิ้นสุด"
                />
              </label>

              {hasDateFilter && (
                <button
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-bold transition cursor-pointer"
                  title="ล้างตัวกรองช่วงวันที่"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>ล้างวันที่</span>
                </button>
              )}
            </div>
          </div>

          {hasDateFilter && (
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-sky-900 bg-sky-50/90 border border-sky-200 px-3 py-1 rounded-xl self-start sm:self-auto">
              <Calendar className="w-3.5 h-3.5 text-sky-600" />
              <span>
                กำลังแสดง: {effectiveStart ? formatIsoToThai(effectiveStart) : '01/01/2569'} – {effectiveEnd ? formatIsoToThai(effectiveEnd) : '31/12/2569'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 🌊 SPRINKLE OFFICIAL INFOGRAPHIC SLIDE CANVAS */}
      <div className="bg-gradient-to-b from-[#e3f2fd] via-[#f0f8ff] to-[#ffffff] p-4 sm:p-6 rounded-3xl border-2 border-sky-300/80 shadow-xl overflow-hidden relative">
        
        {/* Water Waves Decorative Background Header */}
        <div className="absolute top-0 left-0 right-0 h-44 bg-gradient-to-r from-sky-400/30 via-blue-500/20 to-sky-400/30 pointer-events-none" />
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-sky-300/20 rounded-full blur-3xl pointer-events-none" />

        {/* 🚛 Header Area Matching the Presentation Slide */}
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-4 pb-4 border-b border-sky-200/60">
          
          {/* Left: Sprinkle Delivery Truck Graphic (Transparent) */}
          <div className="flex items-center w-full md:w-auto justify-center md:justify-start">
            <div className="relative group flex items-center justify-center">
              <img 
                src={truckImg} 
                alt="รถจัดส่งน้ำสปริงเคิล" 
                className="w-48 sm:w-60 md:w-68 max-h-24 sm:max-h-28 object-contain drop-shadow-md hover:scale-105 transition-transform duration-300" 
              />
            </div>
          </div>

          {/* Center: Slide Official Title */}
          <div className="text-center flex-1">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-[#074b83] drop-shadow-xs">
              สรุปค่าชดเชยน้ำมัน รถจัดส่งน้ำสปริงเคิล
            </h1>
            <div className="mt-1.5 inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-white/90 border border-sky-300 text-sky-900 text-xs sm:text-sm font-bold shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-sky-600" />
              <span>
                {hasDateFilter
                  ? `ข้อมูลสะสมช่วงวันที่ ${effectiveStart ? formatIsoToThai(effectiveStart) : '01/01/2569'} – ${effectiveEnd ? formatIsoToThai(effectiveEnd) : '31/12/2569'}${viewType === 'daily' ? ` (รวม ${dailyData.rows.length} วัน)` : ` (รวม ${monthlyData.rows.length} เดือน)`}`
                  : viewType === 'monthly'
                    ? `ข้อมูลสะสมภาพรวมรายเดือน ประจำปี 2569 (รวม ${monthlyData.rows.length} เดือน)`
                    : `ข้อมูลสะสม ณ วันที่ 1 - ${((activeDailyMonthKey === '11' || activeDailyMonthKey === '12') && currentDailyLatestDay) ? currentDailyLatestDay : currentDailyMonth.days} ${currentDailyMonth.name}`}
              </span>
            </div>
          </div>

          {/* Right: Large Badge "ค่าชดเชยน้ำมันต่อถัง" with Sprinkle Water Bottle */}
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-[#0c4076] to-[#072a50] text-white px-5 py-3 rounded-2xl shadow-lg border border-sky-400/40 text-center min-w-[150px]">
              <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-sky-200">
                <Droplet className="w-3.5 h-3.5 text-sky-400 fill-sky-400" />
                <span>ค่าชดเชยน้ำมันต่อถัง</span>
              </div>
              <div className="text-3xl sm:text-4xl font-black text-[#facc15] tracking-tight leading-none mt-1">
                {currentTotals.costPerTank.toFixed(2)}
              </div>
              <div className="text-[11px] text-sky-100 font-bold mt-0.5">
                บาท/ถัง
              </div>
            </div>

            <div className="hidden sm:flex flex-col items-center justify-center">
              <img 
                src={bottleImg} 
                alt="ถังน้ำดื่มสปริงเคิล 18.9 ลิตร" 
                className="w-16 h-28 sm:w-20 sm:h-32 object-contain drop-shadow-xl hover:scale-105 transition-transform duration-300"
              />
            </div>
          </div>
        </div>

        {/* 📊 6 KPI Cards Matching the Presentation Infographic */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5 my-4">
          
          {/* Card 1: ระยะทางรวม */}
          <div className="bg-white p-3 rounded-2xl border border-sky-200 shadow-2xs flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-sky-100/80 text-[#074b83] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-500 truncate">ระยะทางรวม</div>
              <div className="text-sm sm:text-base font-extrabold text-[#074b83] tabular-nums truncate">
                {currentTotals.totalKm.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-[10px] font-bold text-sky-600">กม.</div>
            </div>
          </div>

          {/* Card 2: ปริมาณน้ำมันที่ใช้จริง */}
          <div className="bg-white p-3 rounded-2xl border border-sky-200 shadow-2xs flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-sky-100/80 text-[#074b83] flex items-center justify-center shrink-0">
              <Fuel className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-500 truncate">ปริมาณน้ำมันที่ใช้จริง</div>
              <div className="text-sm sm:text-base font-extrabold text-[#074b83] tabular-nums truncate">
                {currentTotals.totalLitres.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-[10px] font-bold text-sky-600">ลิตร</div>
            </div>
          </div>

          {/* Card 3: ราคาน้ำมันเฉลี่ย */}
          <div className="bg-white p-3 rounded-2xl border border-sky-200 shadow-2xs flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-sky-100/80 text-[#074b83] flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-500 truncate">ราคาน้ำมันเฉลี่ย</div>
              <div className="text-sm sm:text-base font-extrabold text-[#074b83] tabular-nums truncate">
                {currentTotals.avgPrice.toFixed(2)}
              </div>
              <div className="text-[10px] font-bold text-sky-600">บาท/ลิตร</div>
            </div>
          </div>

          {/* Card 4: รวมค่าชดเชยน้ำมัน */}
          <div className="bg-white p-3 rounded-2xl border border-sky-200 shadow-2xs flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-sky-100/80 text-[#074b83] flex items-center justify-center shrink-0">
              <Banknote className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-500 truncate">รวมค่าชดเชยน้ำมัน</div>
              <div className="text-sm sm:text-base font-extrabold text-[#074b83] tabular-nums truncate">
                {currentTotals.totalComp.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-[10px] font-bold text-sky-600">บาท</div>
            </div>
          </div>

          {/* Card 5: อัตราค่าชดเชยเฉลี่ย */}
          <div className="bg-white p-3 rounded-2xl border border-sky-200 shadow-2xs flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-sky-100/80 text-[#074b83] flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-500 truncate">อัตราค่าชดเชยเฉลี่ย</div>
              <div className="text-sm sm:text-base font-extrabold text-[#074b83] tabular-nums truncate">
                {currentTotals.avgCompRate.toFixed(2)}
              </div>
              <div className="text-[10px] font-bold text-sky-600">บาท/ลิตร</div>
            </div>
          </div>

          {/* Card 6: ยอดส่งรวม */}
          <div className="bg-white p-3 rounded-2xl border border-sky-200 shadow-2xs flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-sky-100/80 text-[#074b83] flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-500 truncate">ยอดส่งรวม</div>
              <div className="text-sm sm:text-base font-extrabold text-[#074b83] tabular-nums truncate">
                {currentTotals.totalTanks.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-[10px] font-bold text-sky-600">ถัง</div>
            </div>
          </div>

        </div>

        {/* 📋 THE TABLE (ตารางข้อมูลแสดงผลตามสไตล์ทางการ) */}
        <div className="bg-white rounded-2xl border border-sky-300 shadow-sm overflow-hidden">
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <table className="w-full text-xs text-left border-collapse">
              {/* Dark Navy Table Header */}
              <thead className="bg-[#074b83] text-white font-bold sticky top-0 z-10 border-b border-[#053a66]">
                <tr>
                  {viewType === 'monthly' ? (
                    <>
                      <th className="py-2.5 px-3 text-center w-16 border-r border-sky-700/50">ลำดับ</th>
                      <th className="py-2.5 px-4 text-left border-r border-sky-700/50 min-w-[170px]">
                        วันที่ส่ง (เดือน)
                      </th>
                    </>
                  ) : (
                    <>
                      <th className="py-2.5 px-3 text-center w-20 border-r border-sky-700/50">วัน</th>
                      <th className="py-2.5 px-3 text-center w-24 border-r border-sky-700/50">วันที่ส่ง</th>
                    </>
                  )}
                  <th className="py-2.5 px-3 text-right border-r border-sky-700/50">เลขไมล์ (กม.)</th>
                  <th className="py-2.5 px-3 text-right border-r border-sky-700/50">ปริมาณน้ำมันที่ใช้จริง (ลิตร)</th>
                  <th className="py-2.5 px-3 text-right border-r border-sky-700/50">ราคาน้ำมัน (บาท/ลิตร)</th>
                  <th className="py-2.5 px-3 text-right border-r border-sky-700/50">อัตราค่าชดเชยน้ำมัน (บาท/ลิตร)</th>
                  <th className="py-2.5 px-3 text-right border-r border-sky-700/50 bg-[#063e6e]">
                    ค่าชดเชยน้ำมัน (บาท)
                  </th>
                  <th className="py-2.5 px-3 text-right border-r border-sky-700/50">ยอดส่ง (ถัง)</th>
                  <th className="py-2.5 px-3 text-right">ค่าชดเชยน้ำมัน (บาท/ถัง)</th>
                  {viewType === 'monthly' && (
                    <th className="py-2.5 px-3 text-center w-24">เจาะลึก</th>
                  )}
                </tr>
              </thead>

              {/* Table Body */}
              <tbody className="divide-y divide-slate-100">
                {viewType === 'monthly' ? (
                  monthlyData.rows.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Calendar className="w-8 h-8 text-slate-300" />
                          <span className="font-semibold text-slate-600 text-sm">ไม่พบข้อมูลในช่วงวันที่ที่เลือก</span>
                          <span className="text-xs text-slate-400">ลองปรับช่วงวันที่หรือกด &quot;ล้างวันที่&quot; เพื่อดูข้อมูลทั้งหมด</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                  // ------------------------------------------
                  // ROWS FOR "แบบรายเดือน" (Monthly Rows)
                  // ------------------------------------------
                  monthlyData.rows.map(row => (
                    <tr 
                      key={row.key}
                      className="hover:bg-sky-50/50 transition-colors text-slate-800"
                    >
                      <td className="py-3 px-3 text-center border-r border-slate-100 tabular-nums font-bold text-slate-500">
                        {row.index}
                      </td>
                      <td className="py-3 px-4 border-r border-slate-100 font-extrabold text-[#074b83] text-sm">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-sky-600" />
                          <span>{row.monthName}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-normal">
                          {row.dateRangeStr}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right border-r border-slate-100 tabular-nums font-medium text-slate-800">
                        {row.isEmpty ? '-' : row.km.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-right border-r border-slate-100 tabular-nums text-slate-700">
                        {row.isEmpty ? '-' : row.litres.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-right border-r border-slate-100 tabular-nums font-medium text-slate-800">
                        {row.isEmpty || row.price === 0 ? '-' : row.price.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right border-r border-slate-100 tabular-nums text-slate-700">
                        {row.isEmpty ? '-' : row.compRate.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right border-r border-slate-100 tabular-nums font-bold text-[#074b83] bg-sky-50/20 text-sm">
                        {row.isEmpty ? '-' : row.comp.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-right border-r border-slate-100 tabular-nums font-medium text-slate-800">
                        {row.isEmpty ? '-' : row.tanks.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-bold text-slate-900">
                        {row.isEmpty ? '-' : row.perTank.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {row.isEmpty ? (
                          <span className="text-[11px] font-semibold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-xl">
                            ยังไม่มีข้อมูล
                          </span>
                        ) : (
                          <button
                            onClick={() => {
                              if (hasDateFilter) {
                                const monthObj = availableMonths.find(m => m.key === row.key);
                                const mStart = toIsoDate(row.key, 1);
                                const mEnd = toIsoDate(row.key, monthObj?.days || 30);
                                setStartDate(effectiveStart && effectiveStart > mStart ? effectiveStart : mStart);
                                setEndDate(effectiveEnd && effectiveEnd < mEnd ? effectiveEnd : mEnd);
                              }
                              setActiveDailyMonthKey(row.key);
                              setViewType('daily');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-sky-100 hover:bg-sky-200 text-[#074b83] rounded-xl text-[11px] font-bold transition cursor-pointer"
                            title="คลิกเพื่อเปิดดูรายละเอียดรายวันของเดือนนี้"
                          >
                            <Eye className="w-3 h-3" />
                            <span>ดูรายวัน</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                  )
                ) : dailyData.rows.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Calendar className="w-8 h-8 text-slate-300" />
                          <span className="font-semibold text-slate-600 text-sm">
                            {hasDateFilter
                              ? 'ไม่พบข้อมูลรายวันในช่วงวันที่ที่เลือก'
                              : `ยังไม่มีข้อมูลประจำเดือน ${currentDailyMonth?.name || 'กุมภาพันธ์ 2569'}`}
                          </span>
                          <span className="text-xs text-slate-400">
                            {hasDateFilter
                              ? 'ลองเปลี่ยนช่วงวันที่ หรือกดปุ่ม "ล้างวันที่" ด้านบน'
                              : 'ยังไม่มีบันทึกข้อมูลในเดือนนี้ ให้ว่างไว้ก่อน'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    // ------------------------------------------
                    // ROWS FOR "แบบรายวัน" (Daily Rows)
                    // ------------------------------------------
                    dailyData.rows.map(row => {
                      const isSunday = row.isSunday;

                      return (
                        <tr 
                          key={`${row.monthKey || activeDailyMonthKey}-${row.day}`}
                          className={`transition-colors ${
                            isSunday 
                              ? 'bg-red-50/70 text-red-600 font-bold hover:bg-red-100/60' 
                              : 'hover:bg-sky-50/40 text-slate-800'
                          }`}
                        >
                          <td className={`py-2 px-3 text-center border-r border-slate-100 font-semibold ${
                            isSunday ? 'text-red-600' : 'text-slate-700'
                          }`}>
                            {row.dayName}
                          </td>
                          <td className={`py-2 px-3 text-center border-r border-slate-100 tabular-nums ${
                            isSunday ? 'text-red-600' : 'text-slate-700'
                          }`}>
                            {row.dateStr}
                          </td>
                          <td className={`py-2 px-3 text-right border-r border-slate-100 tabular-nums font-medium ${
                            isSunday ? 'text-red-600' : 'text-slate-800'
                          }`}>
                            {row.km > 0 ? row.km.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                          </td>
                          <td className={`py-2 px-3 text-right border-r border-slate-100 tabular-nums ${
                            isSunday ? 'text-red-600' : 'text-slate-700'
                          }`}>
                            {row.litres > 0 ? row.litres.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                          </td>
                          <td className={`py-2 px-3 text-right border-r border-slate-100 tabular-nums ${
                            isSunday ? 'text-red-600' : 'text-slate-800 font-medium'
                          }`}>
                            {row.price > 0 ? row.price.toFixed(2) : '-'}
                          </td>
                          <td className={`py-2 px-3 text-right border-r border-slate-100 tabular-nums ${
                            isSunday ? 'text-red-600' : 'text-slate-700'
                          }`}>
                            {row.compRate > 0 ? row.compRate.toFixed(2) : '0.00'}
                          </td>
                          <td className={`py-2 px-3 text-right border-r border-slate-100 tabular-nums font-bold ${
                            isSunday ? 'text-red-600' : 'text-[#074b83] bg-sky-50/20'
                          }`}>
                            {row.comp > 0 ? row.comp.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                          </td>
                          <td className={`py-2 px-3 text-right border-r border-slate-100 tabular-nums ${
                            isSunday ? 'text-red-600' : 'text-slate-800 font-medium'
                          }`}>
                            {row.tanks > 0 ? row.tanks.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                          </td>
                          <td className={`py-2 px-3 text-right tabular-nums font-bold ${
                            isSunday ? 'text-red-600' : 'text-slate-900'
                          }`}>
                            {row.perTank > 0 ? row.perTank.toFixed(2) : '0.00'}
                          </td>
                        </tr>
                      );
                    })
                  )}
              </tbody>

              {/* 🏆 Dark Blue Footer Summary Row Matching the Slide Exactly */}
              <tfoot className="bg-[#074b83] text-white font-extrabold sticky bottom-0 z-10 border-t-2 border-[#053a66] shadow-md">
                <tr>
                  <td colSpan={2} className="py-3 px-3 text-center border-r border-sky-700/50 text-sm">
                    ผลรวม
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums border-r border-sky-700/50 text-sm">
                    {currentTotals.totalKm.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums border-r border-sky-700/50 text-sm">
                    {currentTotals.totalLitres.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums border-r border-sky-700/50 text-sm">
                    {currentTotals.avgPrice.toFixed(2)}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums border-r border-sky-700/50 text-sm">
                    {currentTotals.avgCompRate.toFixed(2)}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums border-r border-sky-700/50 text-base text-yellow-300 bg-[#053e6d]">
                    {currentTotals.totalComp.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums border-r border-sky-700/50 text-sm">
                    {currentTotals.totalTanks.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-sm text-yellow-300">
                    {currentTotals.costPerTank.toFixed(2)}
                  </td>
                  {viewType === 'monthly' && (
                    <td className="py-3 px-3 text-center text-xs text-sky-200">
                      -
                    </td>
                  )}
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* 📌 Official Footer Note Matching the Slide */}
        <div className="mt-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-700">
          <div className="font-semibold text-slate-800">
            หมายเหตุ *ข้อมูลอาจมีการเปลี่ยนแปลง แผนการบันทึกเลขไมล์จริง และข้อมูล History ของ GPS ASIA
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            บริษัท เอ็ม วอ.เตอร์ จำกัด
          </div>
        </div>

      </div>
    </div>
  );
}
