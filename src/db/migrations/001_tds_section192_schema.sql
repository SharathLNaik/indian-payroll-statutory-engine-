-- =============================================================================
-- Migration: 001_tds_section192_schema.sql
-- Description: Automated Section 192 Monthly TDS Calculation Engine Schema
-- Covers: Tax configurations, slab rates, employee declarations, monthly
--         computations (Fixed vs Variable split), audit logs, and variable history.
-- =============================================================================

-- 1. Master Configuration Table for Tax Regimes and Slabs
CREATE TABLE IF NOT EXISTS tds_tax_configurations (
    id VARCHAR(50) PRIMARY KEY,
    financial_year VARCHAR(10) NOT NULL, -- e.g., '2026-27', '2025-26', '2024-25'
    regime VARCHAR(10) NOT NULL CHECK (regime IN ('NEW', 'OLD')),
    standard_deduction NUMERIC(12, 2) NOT NULL DEFAULT 75000.00,
    rebate_limit_87a NUMERIC(12, 2) NOT NULL DEFAULT 1200000.00,
    max_rebate_amount NUMERIC(12, 2) NOT NULL DEFAULT 60000.00,
    cess_rate_percent NUMERIC(5, 2) NOT NULL DEFAULT 4.00,
    basic_exemption_limit NUMERIC(12, 2) NOT NULL DEFAULT 400000.00,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_fy_regime UNIQUE (financial_year, regime)
);

-- 2. Tax Slabs per Configuration
CREATE TABLE IF NOT EXISTS tds_tax_slabs (
    id VARCHAR(50) PRIMARY KEY,
    config_id VARCHAR(50) NOT NULL REFERENCES tds_tax_configurations(id) ON DELETE CASCADE,
    slab_order INT NOT NULL,
    min_income NUMERIC(12, 2) NOT NULL,
    max_income NUMERIC(12, 2), -- NULL represents Infinity / No Upper Bound
    tax_rate_percent NUMERIC(5, 2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_config_slab_order UNIQUE (config_id, slab_order)
);

-- 3. Employee Tax Profiles & Chapter VI-A Declarations
CREATE TABLE IF NOT EXISTS employee_tax_profiles (
    employee_code VARCHAR(50) PRIMARY KEY,
    pan VARCHAR(10) NOT NULL,
    selected_regime VARCHAR(10) NOT NULL DEFAULT 'NEW' CHECK (selected_regime IN ('NEW', 'OLD')),
    financial_year VARCHAR(10) NOT NULL DEFAULT '2026-27',
    
    -- Chapter VI-A & Section 10 Deductions (for Old Regime)
    declared_80c NUMERIC(12, 2) DEFAULT 0.00,
    declared_80d NUMERIC(12, 2) DEFAULT 0.00,
    declared_hra_exemption NUMERIC(12, 2) DEFAULT 0.00,
    declared_lta_exemption NUMERIC(12, 2) DEFAULT 0.00,
    declared_nps_80ccd1b NUMERIC(12, 2) DEFAULT 0.00,
    declared_other_exemptions NUMERIC(12, 2) DEFAULT 0.00,
    
    -- Mid-Year Joiner (Form 12B) Prior Employment
    has_previous_employment BOOLEAN DEFAULT FALSE,
    previous_employer_income NUMERIC(12, 2) DEFAULT 0.00,
    previous_employer_tds NUMERIC(12, 2) DEFAULT 0.00,
    
    -- Dates for pro-rating
    date_of_joining DATE,
    date_of_leaving DATE,
    
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Monthly Section 192 TDS Computations (Per Payroll Run)
CREATE TABLE IF NOT EXISTS employee_monthly_tds_computations (
    id VARCHAR(50) PRIMARY KEY,
    employee_code VARCHAR(50) NOT NULL,
    payroll_month VARCHAR(20) NOT NULL, -- e.g., 'September 2026'
    financial_year VARCHAR(10) NOT NULL, -- e.g., '2026-27'
    payroll_month_index INT NOT NULL,   -- 1 (Apr) to 12 (Mar)
    remaining_months INT NOT NULL,       -- Remaining payroll cycles including current
    
    -- Inputs
    monthly_fixed_gross NUMERIC(12, 2) NOT NULL,
    monthly_variable_gross NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    ytd_fixed_gross NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    ytd_tds_deducted NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    
    -- Step 1: Fixed Gross Projections
    projected_annual_fixed_gross NUMERIC(12, 2) NOT NULL,
    standard_deduction NUMERIC(12, 2) NOT NULL,
    total_exemptions_deductions NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    taxable_fixed_income NUMERIC(12, 2) NOT NULL,
    annual_fixed_base_tax NUMERIC(12, 2) NOT NULL,
    annual_fixed_rebate_87a NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    annual_fixed_cess NUMERIC(12, 2) NOT NULL,
    annual_fixed_total_tax NUMERIC(12, 2) NOT NULL,
    monthly_fixed_tds NUMERIC(12, 2) NOT NULL,
    
    -- Step 2: Incremental Variable Pay Taxation
    total_taxable_income_with_var NUMERIC(12, 2) NOT NULL,
    annual_total_base_tax NUMERIC(12, 2) NOT NULL,
    annual_total_rebate_87a NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    annual_total_cess NUMERIC(12, 2) NOT NULL,
    annual_total_tax NUMERIC(12, 2) NOT NULL,
    variable_pay_tds NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    
    -- Step 4: Final Deductions (Rounded as per Sec 288B)
    total_monthly_tds_deducted NUMERIC(12, 2) NOT NULL,
    
    computation_status VARCHAR(20) DEFAULT 'COMPUTED',
    computed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Audit Log of Every TDS Computation
CREATE TABLE IF NOT EXISTS tds_audit_logs (
    id VARCHAR(50) PRIMARY KEY,
    employee_code VARCHAR(50) NOT NULL,
    payroll_month VARCHAR(20) NOT NULL,
    financial_year VARCHAR(10) NOT NULL,
    formula_version VARCHAR(20) NOT NULL DEFAULT 'v2.6-Sec192',
    inputs_json JSONB NOT NULL,
    calculation_breakdown_json JSONB NOT NULL,
    monthly_fixed_tds NUMERIC(12, 2) NOT NULL,
    variable_tds NUMERIC(12, 2) NOT NULL,
    total_monthly_tds NUMERIC(12, 2) NOT NULL,
    triggered_by VARCHAR(100) NOT NULL, -- e.g., 'PAYROLL_RUN', 'VARIABLE_UPDATE', 'REGIME_CHANGE'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Variable Payout Records History
CREATE TABLE IF NOT EXISTS tds_variable_payout_history (
    id VARCHAR(50) PRIMARY KEY,
    employee_code VARCHAR(50) NOT NULL,
    financial_year VARCHAR(10) NOT NULL,
    payroll_month VARCHAR(20) NOT NULL,
    payout_category VARCHAR(50) NOT NULL, -- 'BONUS', 'INCENTIVE', 'COMMISSION', 'ARREARS'
    variable_gross_amount NUMERIC(12, 2) NOT NULL,
    incremental_taxable_base NUMERIC(12, 2) NOT NULL,
    variable_tds_deducted NUMERIC(12, 2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for high-throughput queries
CREATE INDEX IF NOT EXISTS idx_tds_audit_emp ON tds_audit_logs(employee_code);
CREATE INDEX IF NOT EXISTS idx_tds_audit_month ON tds_audit_logs(payroll_month, financial_year);
CREATE INDEX IF NOT EXISTS idx_tds_comp_emp_month ON employee_monthly_tds_computations(employee_code, payroll_month);
