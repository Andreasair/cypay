# CYPay — Cyprus Payroll v1.0

A local-first browser-based payroll calculator and payslip generator for **ordinary Cyprus employment, tax year 2026**. No external scripts, API keys, server, or transmission of entered payroll data. Not a complete statutory payroll system.

## Quick start

- Open `CYPay-v1.0.html` directly for the standalone version, or open `index.html` in the extracted ZIP folder.
- Enter company and employee details, pay period, earnings, deductions and annual salary count.
- Expand Tax and contribution settings. Confirm Central Holiday Fund status, current-year GESY and SI contribution bases, and signed TD59A allowances when relevant.
- Verify the result against SIS and the official TD59A. Set a verified PAYE or SI base override whenever appropriate.
- Review the payslip, mark it reviewed only after checks, and print/save PDF or download Excel. The Excel file is an editable snapshot of the calculation, not a second payroll engine.
- Save optional records in browser storage, or export/import a JSON backup. A record is keyed by company, SI/employee ID (or name) and pay period, and saving an existing key replaces its draft.

## Manager.io / LedgerX

This is a **manual-entry standalone extension candidate**. To try it as an external extension, upload the extracted files to a static host you control (e.g. GitHub Pages), then enter the HTTPS address of `index.html` in the external extension endpoint if your Manager edition supports it. Select the available Reports or other appropriate placement and test in a disposable business. No Manager API is used yet, and no data or journal entries are posted. Embedded storage behavior can vary between browsers. For confidential records, keep the application on a trusted host and avoid saving sensitive data on shared computers.

## Rate sources (2026)

- [Social Insurance 2026 ceiling](https://sisweb.mlsi.gov.cy/anotato2025/) — EUR 5,742 per month, 68,904 annual.
- [Official income tax bands](https://www.gov.cy/mof-tax/en/documents/forologiki-dilosi-eisodimatos-atomoy/) — 0% up to 22,000; 20%, 25%, 30%, 35%.
- [TD59A 2026 and instructions](https://www.gov.cy/media/sites/167/2026/01/TD59A-_-2026_English.pdf) — annual tax base, 20% aggregate cap on qualifying contributions, specific documented allowances and withholding.
- [GESY contributions](https://www.gesy.org.cy/sites/Sites?d=Desktop&locale=en_US&lookuphost=%2Fen-us%2F&lookuppage=hiofinancing) — employee 2.65%, employer 2.90%, annual ceiling EUR 180,000.
- [Business in Cyprus](https://www.businessincyprus.gov.cy/doing-business-in-cyprus/running-and-growing-your-business/) — SI 8.8% each, redundancy 1.2%, HR development 0.5%, cohesion 2%.
- [Employer contributions](https://www.mlsi.gov.cy/mlsi/sdg/sdg.nsf/All/EA4F396F80C4BAA8C22586A10042659F) — conditional Central Holiday Fund, employer contribution rates and inclusion of holiday fund in contribution earnings.
- [Employer guide](https://www.mlsi.gov.cy/mlsi/sid/sidv2.nsf/0/551C82BEE69E2FC9C2257A170034B0EC/%24file/Employer%27s%20Guide.pdf) — non-regular pay requires allocation to relevant earning periods; older examples have historical SI rates, not used here.
- Functional inspiration: https://cyprussalary.com/; original CYPay interface and supplied payslip layout.

## Calculation scope and limitations

- Standard monthly payroll, 12/13/14 salary payments. Ordinary salary and cash earnings are treated as taxable and insurable; non-taxable reimbursements are separate and must be properly classified.
- SI monthly and annual ceilings are enforced; enter cumulative insurable earnings from prior pay periods. For exceptional remuneration (bonus/13th/14th/commission spanning periods), confirm the available insured allocation and enter an override if the normal monthly cap is not appropriate. The annual forecast is an estimate.
- GESY annual ceiling uses the supplied prior taxable GESY earnings and separate employer/employee rates. Social cohesion is not capped.
- Holiday Fund applies only where required. Rate 0 is an assumption until exemption confirmed; check actual entitlement/rate and treatment of holiday earnings and contribution allocation. PAYE may need manual correction.
- PAYE is estimated using progressive tax, annualised standard salary and capped eligible contributions. Exceptional earnings, part-year employment, prior-period corrections, multiple employers/income sources, first-employment relief, family/housing allowances and special tax regimes require accountant review. Enter only independently verified annual TD59A deductions in the appropriate buckets. Complex cases should use a confirmed period PAYE override. No eligibility inference is made.
- Employer and employee provident fund rates are configurable, but tax deductibility depends on approved arrangements. No automatic statutory submissions, e-filing, payroll journals, minimum wage, leave or employment law compliance checks.
- No encryption or access controls for optional local-storage records or JSON exports. Do not treat this as a secure multi-user payroll database. Excel exports contain entered identifiers; share securely.
- The supplied workbook's three-column-group structure is retained; the mistaken 1.2% training / 0.5% redundancy formulas are corrected. No employee personal details from the supplied workbook are embedded.
- Test against official payroll software before production or filing. New tax-year limits must be implemented and verified before using other years.

## Files

- index.html — interface
- styles.css — responsive layout and print
- payroll.js — computation engine
- xlsx.js — browser Excel export
- app.js — UI, local draft history, backup and import
- tests.js — Node calculation regression tests
