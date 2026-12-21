# CYPay Manager.io extension v1.4 (2026)

A static Cyprus payroll calculator with native Manager API4 iframe integration. Includes standalone Excel payslip and print/PDF generation, and a reviewed native payslip creation workflow. **Test against a disposable Manager business before production.**

## Deploy

1. Create a GitHub repository named `cypay`.
2. Upload the contents of this folder (index.html, styles.css, payroll.js, xlsx.js, payslip-template.js, app.js, manager.js, README.md, optional tests and .nojekyll).
3. Settings → Pages → Deploy from a branch → main / (root) → Save.
4. Use the actual Pages URL provided by GitHub as an external extension endpoint in Manager → Settings → Extensions → New Extension; placement Reports.
5. Open the extension inside a test business. CYPay automatically loads the active business. Select an employee, enter payroll amounts, verify Holiday Fund rate and any applicable YTD data, then click Create payslip in Manager beside the preview. Mapping is automatic when the expected items exist; correct only exceptions.

No API key or user credentials are stored in the repository. The public website serves code only. Payroll data passes via the parent Manager iframe API directly to the active business. Browser local record saving is disabled in embedded mode. Do not upload employee workbooks, real payslips or client data to GitHub.

## Existing Manager configuration

CYPay resolves employee and item UUIDs from the active business; it never hard-codes object keys or creates ledger accounts/items.

| Payroll item | Expense | Liability |
| --- | --- | --- |
| Gross Salary | 6000 | employee clearing via native payslip |
| Social Insurance - Deductions 8.80% | — | 2410 |
| GeSY - Deductions 2.65% | — | 2410 |
| Social Insurance - Contributions 8.80% | 6030 | 2410 |
| GeSY - Contributions 2.90% | 6010 | 2410 |
| Human Resource - Contributions 0.50% | 6020 | 2410 |
| Redundancy - Contributions 1.20% | 6005 | 2410 |
| Social Cohesion - Contributions 2.00% | 6015 | 2410 |

**Rename the earnings item “Net Salary” to “Gross Salary”** without changing expense account 6000. Native payslips subtract employee deductions from gross earnings, so the existing label would be misleading. Configure an income tax liability and PAYE deduction item if applicable. Optional items (holiday fund, provident fund, advances, reimbursements, other deductions) must be explicitly mapped to suitable accounts before any nonzero amounts can post. For optional deductions, this pilot requires a balance-sheet account; salary advances should be appropriately classified. PAYE is not assigned to 2410. No automatic settings updates.

## Posting controls
- Account codes checked from actual chart of accounts, not item names alone.
- EUR base currency is detected via the Manager base-currency endpoint, or selected manually if it is unavailable. Foreign-currency employees are excluded. Employee chosen from Manager is authoritative.
- One deliberate Create payslip in Manager click initiates validation and posting; no extra validation button, review checkbox or modal. Accounting posting date is period-end; payout date is only shown on standalone payslip.
- Checks for any existing payslip for the employee/month, including manual slips; blocks duplicates rather than overwriting. Deterministic UUID and reference. Native PUT endpoint is create-or-update; never intentionally updates existing record. Concurrent writes by another session cannot be fully locked by this client; single operator recommended. After any timeout, check native Payslips before retry.
- Reloads current employees/items/chart immediately before submission; checks parent business context. Reads the record back and checks employee/date/line values before reporting success. No actual payments, filing or sending payslips.
- No Manager API test credentials were provided. Mock mapping and tax engine tests passed; not live-tested. May require adjustment for the particular Manager version's API serialization, proxy or permissions.

## API basis

API4 source at Manager-io/Manager commit 8556e79d25d2b021d2196d9eb5a00cc4c345b259: ManagerServer/Model/Payslip.cs, Employee.cs, PayslipEarningsItem.cs, PayslipDeductionItem.cs, PayslipContributionItem.cs, ProfitAndLossStatementAccount.cs, BalanceSheetAccount.cs; API/Businesses/Business/PutObjectEndpoint.cs and GetObjectBatchEndpoint.cs. Documented API4 payslip endpoints: https://forum.manager.io/t/http-429-on-put-api2-payslip-form-rate-limit-policy-for-batch-payroll-operations/67753

Read endpoints: /api4/employee-batch, /api4/payslip-earnings-item-batch, /api4/payslip-deduction-item-batch, /api4/payslip-contribution-item-batch, /api4/profit-and-loss-statement-account-batch, /api4/balance-sheet-account-batch, /api4/payslip-batch. Write: PUT /api4/payslip with {Key, Value}. Parent iframe bridge matches requestId, source and origin.

## Tax sources and scope

2026 only; regular monthly Cyprus employment. See payroll.js for 2026 rates. Sources: https://sisweb.mlsi.gov.cy/anotato2025/ (2026 ceiling), https://www.gov.cy/mof-tax/en/documents/forologiki-dilosi-eisodimatos-atomoy/ (tax bands), https://www.gov.cy/media/sites/167/2026/01/TD59A-_-2026_English.pdf (TD59A), https://www.businessincyprus.gov.cy/doing-business-in-cyprus/running-and-growing-your-business/ (contributions), https://www.gesy.org.cy/ (GESY).

PAYE and annual SI forecasts are estimates. Review year-to-date income bases, bonus allocations, TD59A allowances and unusual circumstances. For exceptional pay and Holiday Fund use independently verified PAYE override. Enter verified holiday fund rate or confirm exemption. No eligibility inference, statutory submissions, wage compliance check, automatic YTD retrieval, pension relief or tax-year switching. Use official payroll records and qualified review before posting.

## v1.2 — Existing native payslips

Click **Existing payslips** inside the installed extension. CYPay requests the active business's employees, payslip items and posted payslips via the same iframe API. Filter by employee, year, month and reference; click View to open a read-only payslip, with stored earnings, deductions, employer contributions and calculated net/cost totals. Print / PDF is available. Historical data is not re-rated with 2026 taxes; prior years are read-only. For foreign currency, two-decimal amounts are provisional, and aggregate monetary totals are suppressed if filtered records include other/unverified currencies. These figures are not payment reconciliation; actual net amounts disbursed need separate payment records. No edit, delete, copy or automatic posting is performed for historical entries. Use + New payslip to create a 2026 entry as described above; refresh history after posting.

Deployment for an isolated release: create a `1.2` folder at your GitHub Pages root and upload all contents into it; use `https://andreasair.github.io/cypay/1.2/` only after verifying Pages publishes the folder. To update the stable endpoint, replace all matching root files. Source assets use versioned cache query strings.

## v1.3 — Simplified posting

One click creates the native payslip after automated validation. No draft label in the Excel or print exports. No generic accountant review checkbox. Only nonzero payslip mappings are shown; the Holiday Fund rate is visible in the main earnings inputs (0 means exempt). For unusual earnings, use the relevant verified PAYE and SI overrides in settings. Business context, mappings, duplicate prevention, currency check, and read-back remain enforced. The mock API test in posting-tests.js confirms successful posting and duplicate rejection. Live Manager testing is still required.

Publish the complete release in a folder named 1.3, or replace the root release. Endpoint after GitHub Pages deployment: https://andreasair.github.io/cypay/1.3/

## v1.4 — Unified payslip printing

Existing payslips → View → Print / PDF uses the same shared payslip template and A4 print styles as the new payslip preview. Three side-by-side columns show earnings, deductions and employer contributions, followed by net pay and signature lines. Historical records use their original amounts and available metadata, without recalculating taxes or guessing payment dates.

Publish all files in folder `1.4`. Endpoint after Pages deployment: https://andreasair.github.io/cypay/1.4/
