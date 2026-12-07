import { StatutoryModuleKey, StatutoryRuleDetail } from '../types/statutoryQuickActions';

export const STATUTORY_RULES_REGISTRY: Record<StatutoryModuleKey, StatutoryRuleDetail> = {
  pf: {
    moduleKey: 'pf',
    title: "Employees' Provident Fund & Miscellaneous Provisions Act, 1952",
    shortName: 'EPFO / PF',
    governingAct: 'EPF & MP Act, 1952 read with EPF Scheme, 1952 & EPS 1995',
    authority: 'Employees\' Provident Fund Organisation (EPFO, Ministry of Labour & Employment)',
    remittanceDueDate: '15th of following wage month (e.g., 15th October for September wages)',
    statutoryForm: 'Electronic Challan cum Return (ECR 2.0 / Unified Portal)',
    rateStructure: 'Employee 12% + Employer 12% (3.67% EPF + 8.33% EPS)',
    wageCeiling: '₹25,000 / month (Statutory Cap under Code on Social Security). Voluntary higher contribution allowed.',
    penalInterest: 'Sec 7Q Simple Interest @ 12% p.a. + Sec 14B Penal Damages (5% to 25% p.a.)',
    criticalConditions: [
      'Mandatory for establishments with 20 or more employees',
      'EPS 8.33% contribution capped at ₹2,083/month (8.33% of ₹25,000 ceiling)',
      'EDLI Account 21 (0.50%, Min ₹200) & EPF Admin Account 02 (0.50%, Min ₹500)',
      'NCP (Non-Contributing Period) days must accurately match biometric LOP days',
    ],
    keyRules: [
      {
        heading: 'Section 6: Employee & Employer Contribution Ratio',
        description:
          'Employee contributes 12% of EPF Wages (Basic + DA + Retaining Allowance). Employer matches with 12%, split into 8.33% towards Pension Fund (EPS, max ₹2,083) and 3.67% towards Provident Fund (EPF).',
      },
      {
        heading: 'Wage Ceiling & Supreme Court Ruling (Vivekananda Vidyamandir)',
        description:
          'Statutory wage ceiling stands at ₹25,000 per month (enhanced from legacy ₹15,000 under Code on Social Security). Special allowance and other non-variable allowances must be included in PF wages if basic salary is below the ceiling and allowance is uniformly paid.',
      },
      {
        heading: 'Account 02 Admin Charges & Account 21 EDLI',
        description:
          'Admin charges @ 0.50% on EPF wages subject to minimum ₹500/month (₹75 for non-functional). EDLI contribution @ 0.50% subject to minimum ₹200/month with maximum ₹7,00,000 life insurance benefit to nominee.',
      },
    ],
    configTab: 'STATUTORY',
    navTab: 'pf',
  },
  esi: {
    moduleKey: 'esi',
    title: 'Employees\' State Insurance Act, 1948',
    shortName: 'ESIC / ESI',
    governingAct: 'Employees\' State Insurance Act, 1948 & ESI (General) Regulations, 1950',
    authority: 'Employees\' State Insurance Corporation (ESIC, MoL&E)',
    remittanceDueDate: '15th of following wage month (Regulation 31)',
    statutoryForm: 'Monthly Contribution Challan (ESIC Portal - Form 5 / Monthly Return)',
    rateStructure: 'Employee 0.75% + Employer 3.25% (Total 4.0% of Gross Wages)',
    wageCeiling: '₹21,000 / month (₹25,000 / month for Persons with Benchmark Disabilities)',
    penalInterest: 'Regulation 31A Simple Interest @ 12% p.a. for every day of delay',
    criticalConditions: [
      'Applicable to non-seasonal factories/establishments with 10 or more employees',
      'Once covered in a contribution period (Apr-Sep or Oct-Mar), employee remains covered till end of that period even if wages cross ₹21,000',
      'Daily average wage below ₹176 is exempt from employee share (Employer must pay 3.25%)',
      'Insurance number (IP Number) is mandatory for medical coverage and benefit passbook',
    ],
    keyRules: [
      {
        heading: 'Regulation 31 & Contribution Wage Thresholds',
        description:
          'Employees earning monthly gross wages up to ₹21,000 (excluding annual bonus and overtime for threshold determination) are mandatorily covered under comprehensive health and sickness benefits.',
      },
      {
        heading: 'Contribution Periods & Wage Periods',
        description:
          'Two defined contribution periods: 1st April to 30th September (Benefit period Jan to Jun) and 1st October to 31st March (Benefit period Jul to Dec). Overtime wages are included in calculation but excluded from eligibility test.',
      },
      {
        heading: 'Regulation 31A Penal Consequences',
        description:
          'Delay in depositing contribution attracts interest at 12% per annum under Regulation 31A for each day of default, plus damages under Regulation 31C ranging up to 25% of the arrears.',
      },
    ],
    configTab: 'STATUTORY',
    navTab: 'esi',
  },
  pt: {
    moduleKey: 'pt',
    title: 'State Tax on Professions, Trades, Callings and Employments Acts',
    shortName: 'Professional Tax (PT)',
    governingAct: 'Respective State Professional Tax Acts enacted under Article 276 of the Constitution',
    authority: 'State Commercial Taxes Departments (e.g., Karnataka, Maharashtra, Telangana, TN, WB)',
    remittanceDueDate: '20th of following month (e.g. Karnataka / Maharashtra Form 5A)',
    statutoryForm: 'State Form 5 / 5A Monthly Return & Challan',
    rateStructure: 'Graduated monthly slabs based on gross earnings (Max ₹2,500/year constitutional limit)',
    wageCeiling: 'Constitutional cap: ₹2,500 per financial year per assessee',
    penalInterest: 'Simple Interest @ 1.25% to 2% per month on delayed payment + penalty up to 50%',
    criticalConditions: [
      'Deduction strictly determined by the employee\'s registered state of work / location',
      'Karnataka: ₹200/month for gross salary ₹25,000 and above; ₹0 for below ₹25,000',
      'Maharashtra: ₹200/month for men (₹10,000+), ₹300 in February; women exempt up to ₹25,000',
      'Annual returns (Form 5) required by April/May of the succeeding financial year',
    ],
    keyRules: [
      {
        heading: 'Article 276 of the Constitution of India',
        description:
          'Limits the maximum total tax leviable by any State or local authority on professions, trades, callings, and employments to ₹2,500 per individual per financial year.',
      },
      {
        heading: 'State Jurisdictional Slabs & Compliance',
        description:
          'Establishments operating in multiple states must hold individual PTRC (Tax Deduction) and PTEC (Enrollment) registrations and remit to the designated state treasury portals separately.',
      },
      {
        heading: 'Late Filing Fees & Arrears Penalty',
        description:
          'Delayed filing triggers a late fee of ₹250 to ₹1,000 depending on the state, accompanied by penal interest on unpaid liability from the due date until actual realization.',
      },
    ],
    configTab: 'STATUTORY',
    navTab: 'pt',
  },
  tds: {
    moduleKey: 'tds',
    title: 'Income Tax Act, 1961 - Section 192 (Tax Deducted at Source on Salary)',
    shortName: 'Income Tax TDS',
    governingAct: 'Section 192, Section 206AA, Section 115BAC & Rule 31A of Income Tax Rules, 1962',
    authority: 'Central Board of Direct Taxes (CBDT), Income Tax Department / TRACES',
    remittanceDueDate: '7th of succeeding month (30th April for March deduction)',
    statutoryForm: 'ITNS 281 Challan (Monthly deposit) & Form 24Q (Quarterly Return)',
    rateStructure: 'Average rate of tax computed based on declared regime (Old vs New Sec 115BAC)',
    wageCeiling: 'Threshold: Exemption limit ₹3,00,000 (New) / ₹2,50,000 (Old) + ₹75,000 Std Deduction',
    penalInterest: 'Sec 201(1A) Interest @ 1.5% per month from deduction to payment date; Sec 234E ₹200/day',
    criticalConditions: [
      'New Tax Regime under Section 115BAC is the default statutory regime unless employee opts out',
      'Standard Deduction of ₹75,000 applicable for FY 2026-27 under both regimes',
      'Section 206AA mandate: Failure to furnish valid 10-digit PAN mandates flat 20% TDS deduction',
      'Quarterly Form 24Q returns due on 31st July (Q1), 31st Oct (Q2), 31st Jan (Q3), 31st May (Q4)',
    ],
    keyRules: [
      {
        heading: 'Section 192: Calculation on Average Rate',
        description:
          'Employer is required to estimate the employee\'s annual taxable income, calculate the resultant annual tax after eligible deductions/rebates, and deduct 1/12th each month.',
      },
      {
        heading: 'Section 206AA: Higher Rate for Missing / Invalid PAN',
        description:
          'If an employee does not provide a valid permanent account number (PAN), TDS must be deducted at higher of: (i) prescribed slab rate, or (ii) 20%. No indexation or rebate is allowed.',
      },
      {
        heading: 'Section 234E & Section 271H Penalties',
        description:
          'Mandatory late fee of ₹200 per day for delay in filing quarterly Form 24Q. Assessing Officer may also levy penalties between ₹10,000 and ₹1,00,000 for prolonged non-filing.',
      },
    ],
    configTab: 'STATUTORY',
    navTab: 'tds',
  },
  labour_code: {
    moduleKey: 'labour_code',
    title: 'Code on Wages, 2019 - 50% Basic Wage & Gratuity Rule',
    shortName: 'Wage Code 2026',
    governingAct: 'Section 2(y) of the Code on Wages, 2019 & Section 4 Payment of Gratuity Act, 1972',
    authority: 'Ministry of Labour & Employment (Central & State Rules)',
    remittanceDueDate: 'Ongoing monthly payroll computation & annual actuarial gratuity valuation',
    statutoryForm: 'Wage Register Form I / Payroll Register Labor Audit Annexure',
    rateStructure: 'Minimum 50% Basic + DA on CTC; Gratuity 15/26 days per year (approx 4.81% of wage)',
    wageCeiling: 'No upper ceiling on 50% ratio; statutory gratuity max limit ₹20,00,000',
    penalInterest: 'Retrospective PF and Gratuity arrears with interest if non-compliant',
    criticalConditions: [
      'Basic wages must comprise at least 50% of the employee\'s Total Gross / CTC',
      'Any excluded allowances (HRA, Special Allowance, Conveyance) exceeding 50% are automatically deemed wages',
      'Deemed wages must be included in the calculation base for PF contributions and Gratuity liability',
      'Gratuity accrual calculated as (Basic + DA) × (15 / 26) per year of continuous service',
    ],
    keyRules: [
      {
        heading: 'Section 2(y) Wage Definition & 50% Exclusion Cap',
        description:
          'Under the new labor codes, allowances excluded from "wages" (like HRA, conveyance, travel allowance) cannot exceed 50% of total remuneration. Any excess amount is deemed part of wages for all social security computations.',
      },
      {
        heading: 'Impact on PF and Gratuity Outgo',
        description:
          'Restructuring compensation packages to ensure Basic >= 50% prevents unexpected retrospective claims during labor inspections and EPFO audit assessments.',
      },
      {
        heading: 'Gratuity Accrual Standard (15/26 Days Rule)',
        description:
          'Gratuity is payable on exit (after 5 years, or 1 year under fixed-term contracts) calculated as 15 days\' wages for every completed year of service, where a month is taken as 26 working days.',
      },
    ],
    configTab: 'LABOUR_CODE',
    navTab: 'validation',
  },
  disbursement: {
    moduleKey: 'disbursement',
    title: 'Corporate Disbursement & RBI Electronic Banking Guidelines',
    shortName: 'NEFT / RTGS Payout',
    governingAct: 'Payment and Settlement Systems Act, 2007 read with RBI Electronic Payment Guidelines',
    authority: 'Reserve Bank of India (RBI) & Corporate Disbursement Banking Partner',
    remittanceDueDate: 'Salary Disbursement Date (usually last day of month or 1st-7th of succeeding month)',
    statutoryForm: 'Corporate Bulk NEFT / RTGS / CMS File (11-character IFSC format)',
    rateStructure: '100% net salary payable via digital direct benefit transfer (DBT)',
    wageCeiling: 'Payment of Wages Act mandate: Timely disbursement within 7-10 days of wage period close',
    penalInterest: 'Section 15 Payment of Wages Act penalties for unlawful deduction or delayed payout',
    criticalConditions: [
      'Account number and 11-digit alphanumeric IFSC code must be strictly validated before batch release',
      'Zero arithmetic mismatch between Total Gross, Total Deductions, and Net Disbursable Amount',
      'All critical blockers (missing PAN, invalid IFSC, unlinked UAN) must be resolved or exempted',
      'Batch control totals must precisely match statutory register net totals to the penny',
    ],
    keyRules: [
      {
        heading: 'Payment of Wages Act Mandate',
        description:
          'All wages must be paid through bank transfer or electronic clearing service into the bank account of the employee. Timely payment must occur before expiry of 7th to 10th day after wage period.',
      },
      {
        heading: 'IFSC Format & Account Integrity Verification',
        description:
          'Indian Financial System Code (IFSC) must be exactly 11 characters: first 4 alphabetic bank code, 5th character "0", and last 6 alphanumeric branch code. Prevents returned NEFT batches.',
      },
      {
        heading: 'Mathematical Audit Reconciliation',
        description:
          'Disbursement engine validates that Gross Earnings minus Statutory Deductions strictly equals Disbursable Net. Any tolerance deviation halts automated corporate payout release.',
      },
    ],
    configTab: 'COMPANY',
    navTab: 'validation',
  },
  total: {
    moduleKey: 'total',
    title: 'Consolidated Statutory Compliance Master',
    shortName: 'Total Statutory Remittance',
    governingAct: 'Comprehensive Indian Labour & Tax Statutes (EPF, ESI, PT, TDS, Wage Code)',
    authority: 'Unified Regulatory Compliance (Central & State Regulatory Bodies)',
    remittanceDueDate: 'Multi-staggered: 7th (TDS), 15th (PF & ESI), 20th (PT)',
    statutoryForm: 'Unified Statutory Challans Package & Reconciliation Register',
    rateStructure: 'Composite statutory burden (typically 12% to 22% of payroll gross depending on slabs)',
    wageCeiling: 'Multi-tiered regulatory thresholds across social security and direct tax',
    penalInterest: 'Cumulative statutory penal liabilities across tax and social security authorities',
    criticalConditions: [
      'Cross-reconciliation between payroll deductions and statutory deposit receipts',
      'Zero unremitted deductions held beyond regulatory due dates',
      'Comprehensive audit trail for external auditors and government inspections',
      'Month-over-month variance analysis to detect anomalous spikes early',
    ],
    keyRules: [
      {
        heading: 'Employer Statutory Fiduciary Responsibility',
        description:
          'Deductions made from employee wages are held in trust by the employer and must be deposited with respective statutory authorities within strict timelines to avoid personal liability and prosecution.',
      },
      {
        heading: 'Audit & Reconciliation Governance',
        description:
          'Monthly reconciliation between payroll registers, general ledger postings, and challan acknowledgments ensures compliance before filing statutory annual and quarterly returns.',
      },
      {
        heading: 'Integrated Compliance Calendar Tracking',
        description:
          'Synchronizing due dates (7th, 15th, 20th) avoids compounded penal interest across multiple ministries and maintains high enterprise compliance readiness scores.',
      },
    ],
    configTab: 'STATUTORY',
    navTab: 'reconciliation',
  },
};
