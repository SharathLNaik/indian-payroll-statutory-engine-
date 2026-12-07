import { ValidatedRecord } from './payroll';
import { CompanyHRConfig } from './companyDashboard';

export type StatutoryModuleKey = 'pf' | 'esi' | 'pt' | 'tds' | 'labour_code' | 'disbursement' | 'total';

export interface StatutoryQuickActionItem {
  id: string;
  label: string;
  sublabel?: string;
  iconType: 'download' | 'rules' | 'config' | 'navigate' | 'audit';
  onClick: () => void;
  variant?: 'default' | 'primary' | 'emerald' | 'amber' | 'indigo';
}

export interface StatutoryRuleDetail {
  moduleKey: StatutoryModuleKey;
  title: string;
  shortName: string;
  governingAct: string;
  authority: string;
  remittanceDueDate: string;
  statutoryForm: string;
  rateStructure: string;
  wageCeiling: string;
  penalInterest: string;
  criticalConditions: string[];
  keyRules: {
    heading: string;
    description: string;
  }[];
  configTab: 'STATUTORY' | 'LABOUR_CODE' | 'COMPANY' | 'FRONT_END' | 'BACK_END';
  navTab: 'pf' | 'esi' | 'pt' | 'tds' | 'validation' | 'reconciliation';
}
