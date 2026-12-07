# Section 192 (TDS on Salary) Automated Monthly Calculation Engine

## Overview & Statutory Mandate
Under **Section 192 of the Indian Income Tax Act, 1961**, every employer disbursing salary is statutorily obligated to deduct tax at source (TDS) on the estimated annual income of each employee at the average rate of income tax computed on the basis of the rates in force for the financial year.

In modern organizations, compensation comprises:
1. **Fixed Gross**: Paid on a regular monthly basis throughout the financial year.
2. **Variable Gross**: Disbursed as one-time or periodic payouts (e.g., quarterly performance bonus, statutory festival bonus, sales commissions, or one-time incentives).

This engine customizes the Payroll Dashboard to calculate:
$$\text{Monthly TDS} = \text{Fixed-Gross TDS (monthly instalment)} + \text{Variable-Pay TDS (incremental one-time)}$$

---

## 4-Step Calculation Methodology

### Step 1 — Fixed Gross TDS (12-Month Aggregate)
1. **Annual Fixed Gross Projection**:
   $$\text{Annual Fixed Gross} = \text{Actual Fixed Gross Paid YTD} + (\text{Monthly Fixed Gross} \times \text{Remaining Months in FY}) + \text{Prior Employer Gross (Form 12B)}$$
   *Where $\text{Remaining Months} = 12 - \text{Current FY Month Index} + 1$ (prorated for mid-year joiners or verified leavers).*

2. **Deductions & Exemptions**:
   - **New Tax Regime (Section 115BAC)**:
     - Standard Deduction: ₹75,000 (Revised under Budget 2024 / FY 2025-26 & 2026-27).
   - **Old Tax Regime**:
     - Standard Deduction: ₹50,000.
     - Section 10 Exemptions: House Rent Allowance (HRA under Section 10(13A)), Leave Travel Allowance (LTA).
     - Chapter VI-A Deductions: Section 80C (up to ₹1,50,000), Section 80D (Health insurance up to ₹25,000 / ₹50,000), Section 80CCD(1B) (NPS up to ₹50,000).

3. **Taxable Fixed Income**:
   $$\text{Taxable Fixed Income} = \max(0, \text{Annual Fixed Gross} - \text{Standard Deduction} - \text{Exemptions/Deductions})$$

4. **Tax on Fixed Income**:
   - Evaluated across progressive tax slabs of the employee's regime.
   - **Section 87A Rebate**:
     - If Taxable Income $\le$ Rebate Limit (₹12,00,000 under Budget 2025 / ₹7,00,000 under FY 2024-25 in New Regime, ₹5,00,000 in Old Regime), rebate equals 100% of tax up to cap, reducing base tax to ₹0.
     - **Marginal Relief**: For New Regime incomes marginally above the rebate threshold, tax payable before cess cannot exceed $\text{Taxable Income} - \text{Rebate Limit}$.
   - **Health & Education Cess**: 4% added to the net base tax after rebate.

5. **Monthly Fixed-Gross TDS**:
   $$\text{Monthly Fixed TDS} = \max\left(0, \frac{\text{Annual Tax on Fixed} - \text{TDS Deducted YTD} - \text{Prior Employer TDS}}{\text{Remaining Months}}\right)$$

---

### Step 2 — Variable Pay TDS (Incremental Method in Payout Month)
To ensure bonuses and incentives are taxed at the correct **marginal slab rate** rather than starting from zero or distorting subsequent monthly instalments:

1. Calculate total annual taxable income including prior variable payouts and the current cycle's variable payout:
   $$\text{Taxable Income with Current Variable} = \text{Taxable Fixed Income} + \text{Prior Variable Payouts YTD} + \text{Current Variable Gross}$$
2. Calculate total annual tax on this combined income ($T_{\text{with}}$) using the same slabs, rebate rules, and 4% cess.
3. Calculate total annual tax on fixed income plus prior variable payouts ($T_{\text{without}}$).
4. Incremental Variable TDS:
   $$\text{Variable TDS} = \max(0, T_{\text{with}} - T_{\text{without}})$$
5. **Full Deduction**: The entire variable TDS is deducted in the single payroll month the variable pay is disbursed.

---

### Step 3 — Threshold Re-Evaluation & Crossing Check
- If estimated annual taxable income is at or below the basic exemption limit / Section 87A rebate threshold, TDS is ₹0.
- When variable pay is awarded to an employee whose fixed income was previously below the rebate limit, adding variable pay can push their taxable income above the threshold. The engine automatically re-evaluates the threshold, revokes the 87A rebate, and assesses the full tax liability incrementally.

---

### Step 4 — Final Deduction & Section 288B Rounding
$$\text{Monthly TDS Deducted} = \text{round}(\text{Monthly Fixed TDS} + \text{Variable TDS})$$
- Rounded to the nearest rupee in strict adherence to **Section 288B**.
- **No Negative Payroll Deduction**: If YTD TDS already deducted exceeds annual tax liability (e.g., due to salary reduction or mid-year investment declarations), monthly TDS is floored at ₹0. Refunds are issued by the Income Tax Department upon filing Form ITR-1/ITR-2, never through negative payroll deductions.

---

## Benchmark Acceptance Criteria Verification
**Example Case**:
- Fixed Annual Gross: ₹15,00,000 (Monthly: ₹1,25,000)
- Variable Pay in Month: ₹3,00,000
- Regime: New Tax Regime (Budget 2025/26 Slabs)
- Standard Deduction: ₹75,000
- Health & Education Cess: 4%

**Step 1 Calculation (Fixed)**:
- $\text{Taxable Fixed Income} = 15,00,000 - 75,000 = 14,25,000$
- Slabs:
  - ₹0 to ₹4,00,000 @ 0% = ₹0
  - ₹4,00,000 to ₹8,00,000 @ 5% = ₹20,000
  - ₹8,00,000 to ₹12,00,000 @ 10% = ₹40,000
  - ₹12,00,000 to ₹14,25,000 (₹2,25,000 @ 15%) = ₹33,750
  - Total Base Tax = ₹93,750
  - Add 4% Cess = ₹3,750
  - **Annual Tax on Fixed** = ₹97,500
  - **Monthly Fixed TDS** = $97,500 / 12 = \mathbf{₹8,125}$

**Step 2 Calculation (Variable)**:
- $\text{Taxable Income with Variable} = 14,25,000 + 3,00,000 = 17,25,000$
- Slabs on ₹17,25,000:
  - ₹0 to ₹12,00,000 = ₹60,000
  - ₹12,00,000 to ₹16,00,000 (₹4,00,000 @ 15%) = ₹60,000
  - ₹16,00,000 to ₹17,25,000 (₹1,25,000 @ 20%) = ₹25,000
  - Total Base Tax = ₹1,45,000
  - Add 4% Cess = ₹5,800
  - Total Tax with Variable = ₹1,50,800
- **Incremental Variable TDS** = $1,50,800 - 97,500 = \mathbf{₹53,300}$

**Step 4 Final Monthly Deduction in Payout Month**:
$$\text{Total TDS} = 8,125 + 53,300 = \mathbf{₹61,425}$$
*(Verified and 100% passing in automated test suite)*.

---

## Edge Cases Handled
1. **Mid-Year Joiners**: Prorates remaining active months from Date of Joining (`DOJ`) and integrates Form 12B previous employer earnings and TDS.
2. **Multiple Variable Payouts**: Computes incremental tax on top of prior variable payouts disbursed earlier in the FY.
3. **Mid-Year Leavers**: Limits remaining months based on Date of Leaving (`DOL`).
4. **Mid-Year Regime Changes / Salary Revisions**: Instant re-amortization over the remaining active cycles.
5. **Section 87A Marginal Relief**: Protects incomes slightly above the rebate limit from tax exceeding the incremental earnings.
6. **Zero/Negative Tax Safeguard**: Enforces a strict ₹0 floor to prevent illegal negative deductions.

---

## Admin Master Configuration Table
Tax configurations and slabs are completely editable via the UI and database (`tds_tax_configurations` & `tds_tax_slabs`), supporting:
- Financial Years: `2026-27`, `2025-26`, `2024-25`
- Regimes: `NEW`, `OLD`
- Slabs, Standard Deductions, 87A Rebate limits, and Cess percentages.
