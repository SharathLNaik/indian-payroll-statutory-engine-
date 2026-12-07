/**
 * Database Schema and Type Definitions for Section 192 TDS Engine
 */

export interface TDSTaxConfigurationDB {
  id: string;
  financialYear: string;
  regime: 'NEW' | 'OLD';
  standardDeduction: number;
  rebateLimit87A: number;
  maxRebateAmount: number;
  cessRatePercent: number;
  basicExemptionLimit: number;
  isActive: boolean;
  description: string;
  slabs: TDSTaxSlabDB[];
}

export interface TDSTaxSlabDB {
  id: string;
  configId: string;
  slabOrder: number;
  minIncome: number;
  maxIncome: number | null; // null = infinity
  taxRatePercent: number;
}

export interface EmployeeTaxProfileDB {
  employeeCode: string;
  pan: string;
  selectedRegime: 'NEW' | 'OLD';
  financialYear: string;
  declared80C: number;
  declared80D: number;
  declaredHraExemption: number;
  declaredLtaExemption: number;
  declaredNps80CCD1B: number;
  declaredOtherExemptions: number;
  hasPreviousEmployment: boolean;
  previousEmployerIncome: number;
  previousEmployerTds: number;
  dateOfJoining?: string;
  dateOfLeaving?: string;
}

export interface TDSAuditLogDB {
  id: string;
  employeeCode: string;
  employeeName?: string;
  payrollMonth: string;
  financialYear: string;
  formulaVersion: string;
  inputs: Record<string, any>;
  breakdown: Record<string, any>;
  monthlyFixedTds: number;
  variableTds: number;
  totalMonthlyTds: number;
  triggeredBy: string;
  timestamp: string;
}

export interface TDSVariablePayoutRecordDB {
  id: string;
  employeeCode: string;
  financialYear: string;
  payrollMonth: string;
  payoutCategory: string;
  variableGrossAmount: number;
  incrementalTaxableBase: number;
  variableTdsDeducted: number;
  createdAt: string;
}
