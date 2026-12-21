"use strict";
// Shared print-ready payslip for live calculations and posted Manager records.
const CYSlip=(()=>{
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const number=n=>n===null||n===undefined||!Number.isFinite(Number(n))?'—':Number(n).toLocaleString('en-IE',{minimumFractionDigits:2,maximumFractionDigits:2});
 function money(n,currency){if(number(n)==='—')return '—';if(currency==='EUR')return Number(n).toLocaleString('en-IE',{style:'currency',currency:'EUR'});return number(n)+(currency&&/^[A-Z]{3}$/.test(currency)?' '+currency:'');}
 function render({company,meta,earnings,deductions,contributions,gross,deductionTotal,employerTotal,net,cost,extraLabel='',extraAmount=null,currency='',notes='',warnings=[]}){
   const columns=[earnings,deductions,contributions];
   let rows='';
   for(let i=0;i<Math.max(1,...columns.map(a=>a.length));i++)rows+='<tr>'+columns.map(a=>{const line=a[i];return line?'<td>'+escape(line.name)+(line.description&&line.description!==line.name?'<span class="line-description">'+escape(line.description)+'</span>':'')+'</td><td class="amount">'+number(line.amount)+'</td>':'<td></td><td></td>';}).join('')+'</tr>';
   rows+='<tr class="total"><td>Total earnings</td><td class="amount">'+number(gross)+'</td><td>Total deductions</td><td class="amount">'+number(deductionTotal)+'</td><td>Total contributions</td><td class="amount">'+number(employerTotal)+'</td></tr><tr><td>'+escape(extraLabel)+'</td><td class="amount">'+(extraLabel?number(extraAmount):'')+'</td><td>Net salary</td><td class="amount">'+number(net)+'</td><td>Total cost</td><td class="amount">'+number(cost)+'</td></tr>';
   return '<div class="payslip"><div class="title"><b>'+escape(company||'Company name')+'</b><h2>PAYSLIP</h2></div><div class="meta">'+meta.map(([k,v])=>'<div><span>'+escape(k)+'</span>'+escape(v||'—')+'</div>').join('')+'</div><table class="paytable"><colgroup>'+Array(3).fill('<col class="label"><col class="val">').join('')+'</colgroup><thead><tr><th colspan="2">Earnings</th><th colspan="2">Employee deductions</th><th colspan="2">Employer contributions</th></tr></thead><tbody>'+rows+'</tbody></table><div class="netrow"><span>NET PAY</span><strong>'+money(net,currency)+'</strong></div>'+(notes?'<div class="notes"><b>Notes</b> '+escape(notes)+'</div>':'')+(warnings.length?'<div class="slip-warnings">'+warnings.map(w=>'<p class="alert">'+escape(w)+'</p>').join('')+'</div>':'')+'<div class="signatures"><div>Employer signature</div><div>Employee signature</div></div></div>';
 }
 return {render,number,money};
})();
if(typeof module!=='undefined')module.exports=CYSlip;
