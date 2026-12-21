const assert=require('node:assert/strict');
const CYPay=require('./payroll.js');global.CYPay=CYPay;
const M=require('./manager.js'),crypto=require('node:crypto');
const k=()=>crypto.randomUUID(), groups={employees:[],earnings:[],deductions:[],contributions:[],expenses:[],liabilities:[]};
const expense={},liability={};
for(const code of ['6000','6030','6010','6020','6005','6015']){expense[code]=k();groups.expenses.push({key:expense[code],item:{code,name:'Expense '+code}});}
liability['2410']=k();groups.liabilities.push({key:liability['2410'],item:{code:'2410',name:'Social Insurance Liability'}});
for(const f of M.fields){const item={name:f.names[0]};if(f.expense)item.expenseAccount=expense[f.expense];if(f.liability)item[f.group==='deductions'?'account':'liabilityAccount']=liability[f.liability];groups[f.group].push({key:k(),item});}
const employee={key:k(),item:{name:'Example employee'}},selection=Object.fromEntries(M.fields.map(f=>[f.id,M.findDefault(f,groups[f.group])]));
let p={salary:700,payments:12,holidayExempt:true,period:'2026-07'},r=CYPay.calculate(p);let v=M.payload(p,r,employee,groups,selection);
assert.equal(v.Date,'2026-07-31');assert.equal(v.Earnings.length,1);assert.equal(v.Earnings[0].UnitPrice,700);assert.equal(v.Deductions.length,2);assert.equal(v.Contributions.length,5);
assert.equal(CYPay.round(v.Earnings[0].UnitPrice-v.Deductions.reduce((a,x)=>a+x.DeductionAmount,0)),619.85);assert.equal(CYPay.round(v.Contributions.reduce((a,x)=>a+x.ContributionAmount,0)),107.8);
assert.throws(()=>M.payload(p,r,employee,groups,{...selection,si:''}),/Missing active/);
assert.throws(()=>M.payload({...p,salary:2500},CYPay.calculate({...p,salary:2500}),employee,groups,selection),/PAYE/);
groups.earnings[0].item.name='Net Salary';assert.throws(()=>M.payload(p,r,employee,groups,selection),/Rename Net Salary/);
console.log('Native payroll mapping and totals tests passed.');
const oldEmployee={key:k(),item:{name:'Archived employee',inactive:true}};groups.employees.push(oldEmployee);
groups.earnings[0].item.name='Basic wages';
const historic={key:k(),item:{Date:'2025-03-31T00:00:00',Reference:'LEGACY-001',employee:oldEmployee.key,Earnings:[{Item:groups.earnings[0].key,Units:10,UnitPrice:123.456},{Item:groups.earnings[0].key,UnitPrice:100}],Deductions:[{Item:groups.deductions[0].key,DeductionAmount:120}],Contributions:[{Item:groups.contributions[0].key,ContributionAmount:110}]}};
const h=M.readPayslip(historic,groups);
assert.equal(h.date,'2025-03-31');assert.equal(h.name,'Archived employee');assert.equal(h.gross,1334.56);assert.equal(h.deduction,120);assert.equal(h.net,1214.56);assert.equal(h.cost,1444.56);
assert.equal(h.earnings[0].name,'Basic wages');
assert(M.readPayslip({key:k(),item:{...historic.item,Earnings:[{Item:groups.earnings[0].key}]}},groups).gross===null);
assert(M.readPayslip({key:k(),item:{...historic.item,Earnings:{wrong:true}}},groups).gross===null);
assert.equal(M.readPayslip({key:k(),item:{...historic.item,employee:k()}},groups).verifiedCurrency,false);
console.log('Historical reading, stored amounts, inactive/missing employee and invalid data tests passed.');
