import {
  BiometricPunchRecord,
  EmployeeAttendanceSummary,
  LabourCodeCTCStructure,
  RosterConfig,
  RosterType,
} from '../types/rosterBiometric';

/**
 * Calculates CTC and Gross salary breakdown compliant with the Indian Code on Wages (50% Rule).
 * Rule: Wages (Basic + DA) must be at least 50% of Total Remuneration (CTC / Gross).
 * If allowances exceed 50%, the excess is deemed Wages for statutory computations.
 */
export function calculateLabourCodeStructure(
  monthlyCTC: number,
  targetBasicPct = 50
): {
  traditional: LabourCodeCTCStructure;
  compliant: LabourCodeCTCStructure;
  comparison: {
    monthlyCTC: number;
    differenceInTakeHome: number;
    differenceInPFRetirement: number;
    differenceInGratuity: number;
  };
} {
  // 1. Traditional Structure (Typically 40% Basic, high Special Allowance)
  const tradBasic = Math.round(monthlyCTC * 0.4);
  const tradHra = Math.round(monthlyCTC * 0.2);
  const tradSpecial = Math.max(0, Math.round(monthlyCTC * 0.3));
  const tradPFEE = Math.round(Math.min(tradBasic, 25000) * 0.12);
  const tradPFER = Math.round(Math.min(tradBasic, 25000) * 0.12);
  const tradESIC = monthlyCTC <= 21000 ? Math.round(monthlyCTC * 0.0325) : 0;
  const tradGratuity = Math.round((tradBasic * 15) / (26 * 12)); // approx 4.81%
  const tradAllowances = tradHra + tradSpecial;
  const tradExcess = Math.max(0, tradAllowances - monthlyCTC * 0.5);
  const tradWages = tradBasic + tradExcess;
  const tradTakeHome = Math.round(monthlyCTC - (tradPFEE + tradPFER + tradESIC + tradGratuity));

  const traditional: LabourCodeCTCStructure = {
    monthlyCTC,
    annualCTC: monthlyCTC * 12,
    basic: tradBasic,
    da: 0,
    hra: tradHra,
    specialAllowance: tradSpecial,
    conveyance: 0,
    medical: 0,
    wagesForStatutory: tradWages,
    wagePercentageOfGross: Math.round((tradBasic / monthlyCTC) * 100),
    ruleCompliant: tradBasic / monthlyCTC >= 0.5,
    excessAllowanceAddedToWages: tradExcess,
    employeePF: tradPFEE,
    employerPF: tradPFER,
    employerESIC: tradESIC,
    gratuityAccrual: tradGratuity,
    netTakeHome: tradTakeHome,
  };

  // 2. New Labour Code Compliant Structure (Basic exactly 50% or configured %, PF ceiling 25k)
  const compBasicPct = Math.max(0.5, targetBasicPct / 100);
  const compBasic = Math.round(monthlyCTC * compBasicPct);
  const compHra = Math.round(monthlyCTC * 0.25);
  const compSpecial = Math.max(0, monthlyCTC - compBasic - compHra);
  const compWages = compBasic; // Since allowances (HRA 25% + Special 25%) = 50%, no excess penalty!
  const compPFEE = Math.round(Math.min(compBasic, 25000) * 0.12);
  const compPFER = Math.round(Math.min(compBasic, 25000) * 0.12);
  const compESIC = monthlyCTC <= 21000 ? Math.round(monthlyCTC * 0.0325) : 0;
  const compGratuity = Math.round((compBasic * 15) / (26 * 12)); // 4.81%
  const compTakeHome = Math.round(monthlyCTC - (compPFEE + compPFER + compESIC + compGratuity));

  const compliant: LabourCodeCTCStructure = {
    monthlyCTC,
    annualCTC: monthlyCTC * 12,
    basic: compBasic,
    da: 0,
    hra: compHra,
    specialAllowance: compSpecial,
    conveyance: 0,
    medical: 0,
    wagesForStatutory: compWages,
    wagePercentageOfGross: Math.round((compBasic / monthlyCTC) * 100),
    ruleCompliant: true,
    excessAllowanceAddedToWages: 0,
    employeePF: compPFEE,
    employerPF: compPFER,
    employerESIC: compESIC,
    gratuityAccrual: compGratuity,
    netTakeHome: compTakeHome,
  };

  return {
    traditional,
    compliant,
    comparison: {
      monthlyCTC,
      differenceInTakeHome: compTakeHome - tradTakeHome,
      differenceInPFRetirement: (compPFEE + compPFER) - (tradPFEE + tradPFER),
      differenceInGratuity: compGratuity - tradGratuity,
    },
  };
}

/**
 * Summarizes attendance and biometric punch compliance for all employees based on Roster Config
 */
export function summarizeEmployeeAttendance(
  punches: BiometricPunchRecord[],
  rosterConfig: RosterConfig,
  employeeCodes: string[]
): Record<string, EmployeeAttendanceSummary> {
  const summaryMap: Record<string, EmployeeAttendanceSummary> = {};

  // Group punches by employee
  punches.forEach((p) => {
    if (!summaryMap[p.employeeCode]) {
      summaryMap[p.employeeCode] = {
        employeeCode: p.employeeCode,
        employeeName: p.employeeName,
        department: '',
        rosterType: p.rosterType,
        totalDaysPresent: 0,
        totalWorkingHours: 0,
        weeklyHoursLogged: 0,
        graceInstancesUsed: 0,
        graceInstancesRemaining: rosterConfig.frontEndMaxGraceInstances,
        isSaturdayOffQualified: false,
        saturdayOffStatus: 'NOT_ELIGIBLE',
        shortfallDays: 0,
        lopDays: 0,
        biometricSyncRate: 100,
      };
    }

    const current = summaryMap[p.employeeCode];
    if (p.status !== 'ABSENT') {
      current.totalDaysPresent += 1;
      current.totalWorkingHours += p.netWorkingHours;
      current.weeklyHoursLogged += p.netWorkingHours;
    }

    if (p.status === 'GRACE_USED') {
      current.graceInstancesUsed += 1;
      current.graceInstancesRemaining = Math.max(
        0,
        rosterConfig.frontEndMaxGraceInstances - current.graceInstancesUsed
      );
    }

    if (p.status === 'SHORTFALL') {
      current.shortfallDays += 1;
    }

    // Check Back-End Saturday Week-Off rule: 48 effective hours (excluding lunch)
    if (p.rosterType === 'BACK_END') {
      if (current.weeklyHoursLogged >= rosterConfig.backEndWeeklyHoursThresholdForSatOff) {
        current.isSaturdayOffQualified = true;
        current.saturdayOffStatus = 'ELIGIBLE';
      }
    }
  });

  return summaryMap;
}

/**
 * Automatically pairs raw biometric device punch logs (timestamped strings)
 * into linked In-Punch / Out-Punch daily records.
 */
export function autoPairBiometricLogs(
  rawPunches: {
    employeeCode: string;
    employeeName: string;
    timestamp: string; // "YYYY-MM-DD HH:mm:ss"
    deviceId?: string;
  }[],
  rosterAssignments: Record<string, RosterType>,
  config: RosterConfig
): BiometricPunchRecord[] {
  // Group by employeeCode + date
  const grouped: Record<string, string[]> = {};
  const empNames: Record<string, string> = {};

  rawPunches.forEach((rp) => {
    const [datePart, timePart] = rp.timestamp.split(' ');
    const key = `${rp.employeeCode}_${datePart}`;
    if (!grouped[key]) grouped[key] = [];
    if (timePart) grouped[key].push(timePart.substring(0, 5));
    empNames[rp.employeeCode] = rp.employeeName;
  });

  const results: BiometricPunchRecord[] = [];

  Object.entries(grouped).forEach(([key, times], index) => {
    const [empCode, dateStr] = key.split('_');
    times.sort();
    const punchIn = times[0] || '09:00';
    const punchOut = times.length > 1 ? times[times.length - 1] : '18:00';

    const rosterType = rosterAssignments[empCode] || 'FRONT_END';

    // Calculate hours
    const [inH, inM] = punchIn.split(':').map(Number);
    const [outH, outM] = punchOut.split(':').map(Number);
    const inTotalMinutes = inH * 60 + inM;
    const outTotalMinutes = outH * 60 + outM;
    const diffMinutes = Math.max(0, outTotalMinutes - inTotalMinutes);
    const totalDurationHours = Math.round((diffMinutes / 60) * 100) / 100;
    const lunchBreakHours = totalDurationHours >= 6 ? 1.0 : 0.5;
    const netWorkingHours = Math.max(0, Math.round((totalDurationHours - lunchBreakHours) * 100) / 100);

    // Evaluate status
    let status: BiometricPunchRecord['status'] = 'ON_TIME';
    let remarks = 'Standard punch logged.';

    if (rosterType === 'FRONT_END') {
      const [shiftH, shiftM] = config.frontEndShiftStart.split(':').map(Number);
      const shiftMinutes = shiftH * 60 + shiftM;
      if (inTotalMinutes > shiftMinutes + config.frontEndGraceMinutes) {
        status = 'LATE';
        remarks = `Late punch beyond ${config.frontEndGraceMinutes} mins grace limit.`;
      } else if (inTotalMinutes > shiftMinutes) {
        status = 'GRACE_USED';
        remarks = `Late arrival. Counted towards monthly 6-grace limit.`;
      }
    } else {
      // Back-End (8 AM to 8 PM flexible, 9 hrs incl lunch)
      const isWithinWindow = inH >= 8 && outH <= 20;
      if (totalDurationHours >= config.backEndDailyHoursInclLunch && isWithinWindow) {
        status = 'FLEXI_MET';
        remarks = `Completed ${totalDurationHours} hrs in 8am-8pm window. Target met.`;
      } else {
        status = 'SHORTFALL';
        remarks = `Shortfall: ${totalDurationHours} hrs logged (Target ${config.backEndDailyHoursInclLunch} hrs).`;
      }
    }

    results.push({
      id: `PUNCH-GEN-${index + 1}`,
      employeeCode: empCode,
      employeeName: empNames[empCode] || empCode,
      date: dateStr,
      dayOfWeek: new Date(dateStr).toLocaleDateString('en-US', { weekday: 'short' }),
      punchIn,
      punchOut,
      rosterType,
      totalDurationHours,
      lunchBreakHours,
      netWorkingHours,
      status,
      isWithinWindow: true,
      remarks,
    });
  });

  return results;
}

/**
 * Generates dynamic biometric punch records for uploaded payroll employees
 * so the Roster & Biometric views immediately reflect newly uploaded staff names.
 */
export function generatePunchesForPayrollEmployees(
  employees: { Employee_Code?: string; Employee_Name?: string; Department?: string }[],
  config: RosterConfig = {
    frontEndShiftStart: '09:30',
    frontEndShiftEnd: '18:30',
    frontEndGraceMinutes: 15,
    frontEndMaxGraceInstances: 6,
    backEndWindowStart: '08:00',
    backEndWindowEnd: '20:00',
    backEndDailyHoursInclLunch: 9.0,
    backEndLunchMinutes: 60,
    backEndWeeklyHoursThresholdForSatOff: 48.0,
    workingDaysInMonth: 26,
  }
): BiometricPunchRecord[] {
  if (!employees || employees.length === 0) return [];
  const records: BiometricPunchRecord[] = [];
  const days = [
    { date: '2026-09-14', dayOfWeek: 'Mon' },
    { date: '2026-09-15', dayOfWeek: 'Tue' },
    { date: '2026-09-16', dayOfWeek: 'Wed' },
    { date: '2026-09-17', dayOfWeek: 'Thu' },
    { date: '2026-09-18', dayOfWeek: 'Fri' },
  ];

  employees.slice(0, 30).forEach((emp, empIdx) => {
    const empCode = emp.Employee_Code || `EMP${1001 + empIdx}`;
    const empName = emp.Employee_Name || `Employee ${empIdx + 1}`;
    const isFrontEnd = empIdx % 2 === 0;
    const rosterType: RosterType = isFrontEnd ? 'FRONT_END' : 'BACK_END';

    days.forEach((day, dayIdx) => {
      const punchIn = isFrontEnd
        ? (dayIdx === 1 ? '09:42' : '09:28')
        : (dayIdx === 2 ? '09:15' : '08:45');
      const punchOut = isFrontEnd ? '18:32' : '18:00';
      const duration = isFrontEnd ? 9.07 : 9.25;
      const lunch = 1.0;
      const net = Math.round((duration - lunch) * 100) / 100;
      const status: BiometricPunchRecord['status'] = isFrontEnd
        ? (dayIdx === 1 ? 'GRACE_USED' : 'ON_TIME')
        : 'FLEXI_MET';

      records.push({
        id: `PUNCH-UPL-${empCode}-${dayIdx}`,
        employeeCode: empCode,
        employeeName: empName,
        date: day.date,
        dayOfWeek: day.dayOfWeek,
        punchIn,
        punchOut,
        rosterType,
        totalDurationHours: duration,
        lunchBreakHours: lunch,
        netWorkingHours: net,
        status,
        isWithinWindow: true,
        remarks: isFrontEnd
          ? (dayIdx === 1 ? 'Grace arrival used' : 'Shift adherence on-time')
          : '9h daily window fulfilled',
      });
    });
  });

  return records;
}
