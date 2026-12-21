"use strict";
// Manager API4 iframe bridge. No payroll data leaves the parent Manager instance.
const CYManager=(()=>{
 const paths={employees:'/api4/employee-batch',earnings:'/api4/payslip-earnings-item-batch',deductions:'/api4/payslip-deduction-item-batch',contributions:'/api4/payslip-contribution-item-batch',expenses:'/api4/profit-and-loss-statement-account-batch',liabilities:'/api4/balance-sheet-account-batch',payslips:'/api4/payslip-batch'};
 const fields=[
 {id:'gross',group:'earnings',title:'Gross salary',names:['Gross Salary','Basic Salary','Salary','Net Salary'],expense:'6000'},
 {id:'reimbursements',group:'earnings',title:'Non-taxable reimbursements',names:['Expense reimbursements','Reimbursements']},
 {id:'si',group:'deductions',title:'Employee social insurance',names:['Social Insurance - Deductions 8.80%'],liability:'2410'},
 {id:'gesy',group:'deductions',title:'Employee GeSY',names:['GeSY - Deductions 2.65%'],liability:'2410'},
 {id:'paye',group:'deductions',title:'PAYE / Income Tax',names:['PAYE','Income Tax','PAYE - Income Tax']},
 {id:'provident',group:'deductions',title:'Employee provident fund',names:['Provident Fund - Deductions','Provident Fund']},
 {id:'advances',group:'deductions',title:'Salary advances',names:['Salary Advances','Advances']},
 {id:'prepayments',group:'deductions',title:'Prepayments',names:['Prepayments']},
 {id:'other',group:'deductions',title:'Other deductions',names:['Other Deductions']},
 {id:'erSi',group:'contributions',title:'Employer social insurance',names:['Social Insurance - Contributions 8.80%'],expense:'6030',liability:'2410'},
 {id:'erGesy',group:'contributions',title:'Employer GeSY',names:['GeSY - Contributions 2.90%'],expense:'6010',liability:'2410'},
 {id:'erTraining',group:'contributions',title:'Human Resource Development',names:['Human Resource - Contributions 0.50%'],expense:'6020',liability:'2410'},
 {id:'erRedundancy',group:'contributions',title:'Redundancy fund',names:['Redundancy - Contributions 1.20%'],expense:'6005',liability:'2410'},
 {id:'erCohesion',group:'contributions',title:'Social cohesion',names:['Social Cohesion - Contributions 2.00%'],expense:'6015',liability:'2410'},
 {id:'erHoliday',group:'contributions',title:'Holiday fund',names:['Holiday Fund - Contributions','Holiday Fund']},
 {id:'erProvident',group:'contributions',title:'Employer provident fund',names:['Provident Fund - Contributions','Provident Fund']}];
 const norm=s=>String(s??'').trim().toLowerCase().replace(/\s+/g,' ');
 const guid=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
 const access=(o,k)=>o?.[k]??o?.[k[0].toUpperCase()+k.slice(1)];
 const active=arr=>arr.filter(x=>!access(x.item,'inactive'));
 function findDefault(field,items){for(const name of field.names){const match=active(items).filter(x=>norm(access(x.item,'name'))===norm(name));if(match.length===1)return match[0].key;if(match.length>1)return '';}return '';}
 const amounts=r=>({gross:r.gross,reimbursements:r.reimbursements,si:r.si,gesy:r.gesy,paye:r.paye,provident:r.provident,advances:r.advances,prepayments:r.prepayments,other:r.other,erSi:r.employer.si,erGesy:r.employer.gesy,erTraining:r.employer.training,erRedundancy:r.employer.redundancy,erCohesion:r.employer.cohesion,erHoliday:r.employer.holiday,erProvident:r.employer.provident});
 function validateMapping(field,item,accounts){
   if(!item||access(item.item,'inactive'))return 'Missing active payslip item';
   const v=item.item, group=field.group;
   const expense=accounts.expenses.find(a=>a.key===access(v,'expenseAccount')),liability=accounts.liabilities.find(a=>a.key===access(v,group==='deductions'?'account':'liabilityAccount'));
   if(group!=='deductions'&&(!expense||access(expense.item,'inactive')))return 'Missing active expense account';
   if(group!=='earnings'&&(!liability||access(liability.item,'inactive')))return 'Missing active liability account';
   if(field.expense&&String(access(expense.item,'code'))!==field.expense)return 'Expected expense account '+field.expense;
   if(field.liability&&String(access(liability.item,'code'))!==field.liability)return 'Expected liability account '+field.liability;
   if(field.id==='gross'&&norm(access(v,'name'))==='net salary')return 'Rename Net Salary to Gross Salary before posting';
   return '';
 }
 function payload(p,r,employee,items,selection){
   const am=amounts(r),value={Date:p.period+'-'+String(new Date(Date.UTC(+p.period.slice(0,4),+p.period.slice(5,7),0)).getUTCDate()).padStart(2,'0'),Reference:'CYPAY-'+p.period+'-'+employee.key,description:'CYPay payroll '+p.period,employee:employee.key,Earnings:[],Deductions:[],Contributions:[],ShowTotalsForThePeriod:true,TotalsPeriodStart:'2026-01-01',AutomaticReference:false};
   if(!guid(employee.key)||access(employee.item,'inactive')||access(employee.item,'currency'))throw Error('Select an active employee in base currency.');
   if(r.gross<=0||r.net<0)throw Error('Gross salary must be positive and net pay non-negative.');
   for(const f of fields){
     const amount=am[f.id];if(!amount)continue;
     const item=items[f.group].find(x=>x.key===selection[f.id]),error=validateMapping(f,item,items);if(error)throw Error(f.title+': '+error);
     if(f.group==='earnings')value.Earnings.push({Item:item.key,Description:f.title,Units:1,UnitPrice:amount});
     else if(f.group==='deductions')value.Deductions.push({Item:item.key,Description:f.title,DeductionAmount:amount});
     else value.Contributions.push({Item:item.key,Description:f.title,ContributionAmount:amount});
   }
   const sum=(arr,key)=>CYPay.round(arr.reduce((a,b)=>a+b[key],0));
   if(CYPay.round(sum(value.Earnings,'UnitPrice')-sum(value.Deductions,'DeductionAmount'))!==r.net||sum(value.Contributions,'ContributionAmount')!==r.employerTotal)throw Error('Native payslip totals do not reconcile.');
   return value;
 }
 // Native records are displayed from stored line amounts, never recalculated using current tax law.
 function readPayslip(record,items){
   const value=record.item,employeeKey=access(value,'employee'),employee=items.employees.find(x=>x.key===employeeKey);
   const name=employee?access(employee.item,'name'):'Unknown employee ('+(employeeKey||'missing ID')+')';
   const date=String(access(value,'date')||'').slice(0,10),reference=String(access(value,'reference')||''),description=String(access(value,'description')||'');
   const currencyKey=employee?access(employee.item,'currency'):null;
   const currency=employee?(currencyKey?'Foreign currency ('+currencyKey+')':'Base currency'):'Currency not verified';
   const warnings=[];
   if(!employee)warnings.push('Employee record missing; currency cannot be verified.');if(currencyKey)warnings.push('Foreign-currency line totals use two decimal places. Verify currency precision and exchange rates in Manager.');
   function numeric(raw,label,defaultValue){
     if(raw==null||raw===''){if(defaultValue!==undefined)return defaultValue;warnings.push(label+' missing');return null;}
     let n=Number(raw);if(!Number.isFinite(n)){warnings.push(label+' invalid');return null;}return n;
   }
   function lines(group){
     const rows=access(value,group);
     if(rows==null)return [];
     if(!Array.isArray(rows)){warnings.push(group+' is not an array');return [{name:'Unreadable '+group,description:'Review original record in Manager',amount:null}];}
     return rows.map((line,i)=>{
       const itemKey=access(line,'item'),item=items[group].find(x=>x.key===itemKey);
       const label=item?access(item.item,'name'):'Unknown item ('+(itemKey||'missing ID')+')';
       let amount=null;
       if(group==='earnings'){
         const units=numeric(access(line,'units'),'Earnings units',1),price=numeric(access(line,'unitPrice'),'Earnings rate');
         if(units!==null&&price!==null)amount=CYPay.round(units*price);
       }else{
         const n=numeric(access(line,group==='deductions'?'deductionAmount':'contributionAmount'),group+' amount');if(n!==null)amount=CYPay.round(n);
       }
       if(!item)warnings.push('Unknown '+group+' item on line '+(i+1)+'.');
       return {name:String(label||'Unnamed item'),description:String(access(line,'description')||''),amount};
     });
   }
   const earnings=lines('earnings'),deductions=lines('deductions'),contributions=lines('contributions');
   const sum=arr=>arr.some(x=>x.amount===null)?null:CYPay.round(arr.reduce((a,x)=>a+x.amount,0));
   const gross=sum(earnings),deduction=sum(deductions),employer=sum(contributions);
   const net=gross===null||deduction===null?null:CYPay.round(gross-deduction),cost=gross===null||employer===null?null:CYPay.round(gross+employer);
   return {key:record.key,employeeKey,name,date,reference,description,currency,currencyKey,verifiedCurrency:!!employee&&!currencyKey,earnings,deductions,contributions,gross,deduction,employer,net,cost,warnings};
 }
 return {paths,fields,norm,guid,access,active,findDefault,amounts,validateMapping,payload,readPayslip};
})();
if(typeof module!=='undefined')module.exports=CYManager;
if(typeof window!=='undefined'){
 const embedded=window.parent!==window;let origin=null,business=null,items=null,selection={},busy=false,detectedCurrency=null;
 const status=(s,error=false)=>{$('managerStatus').textContent=s;$('managerStatus').style.color=error?'#a03928':'';};
 const invalidate=()=>{$('managerPost').disabled=busy||!items||!currentEmployee();};
 const postStatus=(message,error=false)=>{$('postingStatus').textContent=message;$('postingStatus').className=error?'error':'post-success';};
 function bridge(type,extra={}){
  return new Promise((resolve,reject)=>{
   if(!embedded)return reject(Error('Install the URL as an external extension in Manager first.'));
   const requestId=crypto.randomUUID();let timer;
   const clean=()=>{clearTimeout(timer);window.removeEventListener('message',onMessage);};
   function onMessage(e){if(e.source!==window.parent||origin&&e.origin!==origin||e.data?.requestId!==requestId||e.data.type!==(type==='api-request'?'api-response':'page-response'))return;if(!/^https?:\/\//.test(e.origin)){clean();reject(Error('Unsupported Manager origin.'));return;}origin=e.origin;clean();resolve(e.data);}
   window.addEventListener('message',onMessage);timer=setTimeout(()=>{clean();reject(Error('Manager proxy timeout. Verify version and permissions. Do not retry a write before checking Payslips.'));},20000);
   window.parent.postMessage({type,requestId,...extra},origin||'*');
  });
 }
 async function request(path,method='GET',params={},body){const result=await bridge('api-request',{path,params,method,body});if(!(result.status>=200&&result.status<300))throw Error('Manager API '+result.status+' for '+path+': '+(result.error||'request failed'));return result.body;}
 async function batch(path){let all=[];for(let skip=0;skip<100000;){const b=await request(path,'GET',{skip,pageSize:100});if(!Array.isArray(b?.items)||b.items.some(x=>!CYManager.guid(x.key)||!x.item))throw Error('Unexpected API4 response: '+path);all.push(...b.items);if(b.items.length<100)return all;skip+=b.items.length;}throw Error('Batch limit reached; no posting permitted.');}
 async function currencyCode(){try{const b=await request('/api4/base-currency');const v=b?.item??b?.value??b;const code=CYManager.access(v,'code');return typeof code==='string'&&code.trim()?code.trim().toUpperCase():null;}catch{return null;}}
 async function context(){const p=await bridge('page-request');const b=p?.body?.query?.business;if(typeof b!=='string'||!b.trim())throw Error('Cannot identify active Manager business; posting disabled.');return b;}
 function mapping(){if(!items)return;const am=CYManager.amounts(CYPay.calculate(data()));$('managerMapping').innerHTML='<div style="overflow:auto"><table class="manager-map"><thead><tr><th>Payroll line</th><th>Existing Manager item</th><th>Amount / status</th></tr></thead><tbody>'+CYManager.fields.filter(f=>am[f.id]!==0||f.id==='gross').map(f=>{let options=CYManager.active(items[f.group]);let item=options.find(x=>x.key===selection[f.id]);let err=CYManager.validateMapping(f,item,items);return '<tr><td>'+esc(f.title)+(f.expense?' · '+f.expense:'')+'</td><td><select data-map="'+esc(f.id)+'"><option value="">Not mapped</option>'+options.map(x=>'<option value="'+esc(x.key)+'" '+(x.key===selection[f.id]?'selected':'')+'>'+esc(CYManager.access(x.item,'name'))+'</option>').join('')+'</select></td><td>'+eur(am[f.id])+'<br><span class="'+(err?'bad':'ok')+'">'+esc(err||(am[f.id]?'Ready':'Mapped'))+'</span></td></tr>';}).join('')+'</tbody></table></div>';}
 function currentEmployee(){return items?.employees.find(x=>x.key===$('managerEmployee').value);}
 function setEmployee(){const e=currentEmployee();postStatus('');if(!e){form.elements.firstName.value='';form.elements.surname.value='';form.elements.employeeId.value='';invalidate();render();return;}const name=CYManager.access(e.item,'name')||'';form.elements.firstName.value=name;form.elements.surname.value='';form.elements.employeeId.value=CYManager.access(e.item,'code')||'';render();invalidate();mapping();}
 $('managerConnect').onclick=async()=>{if(busy)return;busy=true;invalidate();items=null;detectedCurrency=null;postStatus('');$('managerSetup').hidden=true;$('managerPosting').hidden=true;$('managerConnect').disabled=true;status('Connecting to active business…');
  try{const b=await context();const groups=['employees','earnings','deductions','contributions','expenses','liabilities'];const results=await Promise.all(groups.map(k=>batch(CYManager.paths[k])));if(await context()!==b)throw Error('Active business changed.');business=b;items=Object.fromEntries(groups.map((k,i)=>[k,results[i]]));detectedCurrency=await currencyCode();$('managerCurrency').value=detectedCurrency?(detectedCurrency==='EUR'?'EUR':'OTHER'):'';$('managerCurrency').disabled=!!detectedCurrency;selection=Object.fromEntries(CYManager.fields.map(f=>[f.id,CYManager.findDefault(f,items[f.group])]));form.elements.company.value=b;
   $('managerEmployee').innerHTML='<option value="">Select employee</option>'+CYManager.active(items.employees).filter(x=>!CYManager.access(x.item,'currency')).map(x=>'<option value="'+esc(x.key)+'">'+esc(CYManager.access(x.item,'name'))+'</option>').join('');
   $('managerSetup').hidden=false;$('managerPosting').hidden=false;status('Connected: '+b+' · '+items.employees.length+' employees'+(detectedCurrency?' · '+detectedCurrency:''));mapping();
  }catch(e){status(e.message,true);}finally{busy=false;$('managerConnect').disabled=false;invalidate();}
 };
 $('managerEmployee').onchange=setEmployee;
 $('managerMapping').onchange=e=>{if(e.target.dataset.map){selection[e.target.dataset.map]=e.target.value;invalidate();mapping();}};
 $('managerCurrency').onchange=()=>{postStatus('');invalidate();};
 form.addEventListener('input',()=>{postStatus('');invalidate();try{mapping();}catch{}});
 async function build(){if(!items||!currentEmployee())throw Error('Select an employee.');if((detectedCurrency||$('managerCurrency').value)!=='EUR')throw Error('Select EUR as the base currency (the company must use EUR).');if(await context()!==business)throw Error('Business changed. Reload first.');const p=data(),r=CYPay.calculate(p);if(!/^2026-(0[1-9]|1[0-2])$/.test(p.period))throw Error('Choose a valid 2026 payroll month.');if(r.warnings.some(w=>w.includes('PAYE is an estimate')||w.includes('Central Holiday Fund applies'))&&p.payeOverride==='')throw Error('Enter PAYE for this exceptional payment or holiday fund in Tax and contribution settings.');if(r.warnings.some(w=>w.includes('Non-regular pay exceeds'))&&p.siOverride==='')throw Error('Enter the current SI base for non-regular pay above the monthly cap.');const value=CYManager.payload(p,r,currentEmployee(),items,selection);return {p,r,value};}
 $('managerPost').onclick=async()=>{if(busy)return;busy=true;invalidate();postStatus('Creating payslip…');let writeAttempted=false;
  try{const reviewed=await build();
   const v=reviewed.value;const snapshot=JSON.stringify(reviewed.p),mappingSnapshot=JSON.stringify(selection);const groups=['employees','earnings','deductions','contributions','expenses','liabilities'];const latest=Object.fromEntries(await Promise.all(groups.map(async k=>[k,await batch(CYManager.paths[k])])));const liveEmployee=latest.employees.find(x=>x.key===v.employee);if(!liveEmployee)throw Error('Employee removed. Reload.');const liveValue=CYManager.payload(reviewed.p,reviewed.r,liveEmployee,latest,selection);if(JSON.stringify(liveValue)!==JSON.stringify(v))throw Error('Mapping changed. Reload and validate again.');const existing=await batch(CYManager.paths.payslips);if(await context()!==business)throw Error('Active business changed.');const freshCurrency=await currencyCode();if(freshCurrency&&freshCurrency!=='EUR')throw Error('Business currency is not EUR.');if(JSON.stringify(data())!==snapshot||JSON.stringify(selection)!==mappingSnapshot||currentEmployee()?.key!==v.employee)throw Error('Inputs changed. Click Create again.');
   const duplicate=existing.find(x=>CYManager.access(x.item,'reference')===v.Reference||(CYManager.access(x.item,'employee')===v.employee&&String(CYManager.access(x.item,'date')).slice(0,7)===reviewed.p.period));
   if(duplicate)throw Error('Existing payslip found for this employee/month. No duplicate created. Review native Payslips.');
   // Deterministic UUID protects repeated submissions. Never overwrite an existing record.
   const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(business+'|'+v.employee+'|'+reviewed.p.period)));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;const h=[...bytes.slice(0,16)].map(x=>x.toString(16).padStart(2,'0')).join('');const key=h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
   if(existing.some(x=>x.key===key))throw Error('Existing CYPay transaction ID. No overwrite.');
   if(await context()!==business||JSON.stringify(data())!==snapshot||JSON.stringify(selection)!==mappingSnapshot||currentEmployee()?.key!==v.employee)throw Error('Company or inputs changed. Click Create again.');
   writeAttempted=true;
   await request('/api4/payslip','PUT',{}, {Key:key,Value:v});
   const verified=await batch(CYManager.paths.payslips);const saved=verified.find(x=>x.key===key);
   if(!saved)throw Error('Write response received but transaction could not be verified. Check native Payslips before retry.');
   if(CYManager.access(saved.item,'employee')!==v.employee||String(CYManager.access(saved.item,'date')).slice(0,10)!==v.Date)throw Error('Saved record mismatch. Review native Payslips; do not retry.');
   const checkLines=(name,amountKey)=>{const a=CYManager.access(saved.item,name)??[];if(!Array.isArray(a)||a.length!==v[name[0].toUpperCase()+name.slice(1)].length)throw Error('Saved line count differs. Review native Payslips.');const target=v[name[0].toUpperCase()+name.slice(1)];for(const row of target){const key=amountKey[0].toUpperCase()+amountKey.slice(1);const found=a.find(x=>CYManager.access(x,'item')===row.Item&&Math.abs(Number(CYManager.access(x,amountKey))-row[key])<.005);if(!found)throw Error('Saved line amounts differ. Review native Payslips.');}};checkLines('earnings','unitPrice');checkLines('deductions','deductionAmount');checkLines('contributions','contributionAmount');postStatus('Payslip created in Manager · '+reviewed.p.period+' · Net '+eur(reviewed.r.net));
  }catch(e){postStatus(e.message+(writeAttempted?' Check existing Payslips before retrying.':''),true);if(/Missing active|Expected expense|Expected liability|Rename Net Salary/.test(e.message))$('managerMapping').closest('details').open=true;}finally{busy=false;invalidate();}
 };
 // Read-only history: does not depend on writable account mapping or 2026 tax assumptions.
 let history=[],historyBusiness=null,historyPage=0,historyBusy=false;
 const pageSize=25,number=v=>v===null?'—':Number(v).toLocaleString('en-IE',{minimumFractionDigits:2,maximumFractionDigits:2});
 function showHistory(){ invalidate();$('createPanel').hidden=true;$('historyPanel').hidden=false; }
 function showCreate(){ $('historyPanel').hidden=true;$('createPanel').hidden=false;document.body.classList.remove('print-history'); }
 function historyStatus(message,error=false){$('historyStatus').textContent=message;$('historyStatus').style.color=error?'#a03928':'';}
 function filtered(){let employee=$('historyEmployee').value,year=$('historyYear').value,month=$('historyMonth').value,q=CYManager.norm($('historySearch').value);return history.filter(r=>(!employee||r.employeeKey===employee)&&(!year||r.date.slice(0,4)===year)&&(!month||r.date.slice(5,7)===month)&&(!q||CYManager.norm(r.name+' '+r.reference+' '+r.description).includes(q)));}
 function renderHistory(){
   const rows=filtered(),pages=Math.max(1,Math.ceil(rows.length/pageSize));historyPage=Math.min(historyPage,pages-1);
   const total=key=>rows.some(r=>!r.verifiedCurrency||r[key]===null)?'Mixed / unverified':number(CYPay.round(rows.reduce((a,r)=>a+r[key],0)));
   $('historyTotals').innerHTML=[['Payslips',String(rows.length)],['Gross earnings',total('gross')],['Deductions',total('deduction')],['Net payable',total('net')],['Employer contributions',total('employer')]].map(([k,v])=>'<article><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></article>').join('');
   $('historyList').innerHTML=rows.length?'<table class="history-table"><thead><tr><th>Date</th><th>Reference</th><th>Employee</th><th>Currency</th><th class="num">Gross</th><th class="num">Deductions</th><th class="num">Net</th><th class="num">Employer</th><th></th></tr></thead><tbody>'+rows.slice(historyPage*pageSize,(historyPage+1)*pageSize).map(r=>'<tr><td>'+esc(r.date||'—')+'</td><td>'+esc(r.reference||'—')+'</td><td>'+esc(r.name)+'</td><td>'+esc(r.verifiedCurrency?'Base':r.currencyKey?'Foreign':'Unknown')+'</td>'+['gross','deduction','net','employer'].map(k=>'<td class="num">'+number(r[k])+'</td>').join('')+'<td><button class="secondary" type="button" data-payslip="'+esc(r.key)+'">View</button></td></tr>').join('')+'</tbody></table>':'<p class="hint">No payslips match the selected filters.</p>';
   $('historyPages').innerHTML='<button class="secondary" type="button" data-page="-1" '+(historyPage===0?'disabled':'')+'>Previous</button><span>Page '+(historyPage+1)+' of '+pages+'</span><button class="secondary" type="button" data-page="1" '+(historyPage>=pages-1?'disabled':'')+'>Next</button>';
 }
 async function loadHistory(){
   if(historyBusy)return;historyBusy=true;history=[];historyBusiness=null;historyPage=0;$('historyLoad').disabled=true;$('historyFilters').hidden=true;$('historyDetail').hidden=true;$('historySheet').textContent='';historyStatus('Loading native payslips…');
   try{
     const b=await context(),groups=['employees','earnings','deductions','contributions','payslips'];
     const fetched=Object.fromEntries(await Promise.all(groups.map(async k=>[k,await batch(CYManager.paths[k])])));
     if(await context()!==b)throw Error('Active business changed. Refresh first.');
     history=fetched.payslips.map(x=>CYManager.readPayslip(x,fetched)).sort((a,b)=>b.date.localeCompare(a.date)||a.name.localeCompare(b.name));historyBusiness=b;
     let employees=[...new Map(history.map(r=>[r.employeeKey,r.name])).entries()].filter(([k])=>k);
     $('historyEmployee').innerHTML='<option value="">All employees</option>'+employees.sort((a,b)=>a[1].localeCompare(b[1])).map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('');
     $('historyYear').innerHTML='<option value="">All years</option>'+[...new Set(history.map(r=>r.date.slice(0,4)).filter(x=>/^\d{4}$/.test(x)))].sort().reverse().map(y=>'<option>'+esc(y)+'</option>').join('');
     $('historyMonth').innerHTML='<option value="">All months</option>'+Array.from({length:12},(_,i)=>'<option value="'+String(i+1).padStart(2,'0')+'">'+new Date(2026,i,1).toLocaleString('en',{month:'long'})+'</option>').join('');
     $('historySearch').value='';$('historyFilters').hidden=false;historyStatus('Loaded '+history.length+' existing payslips from '+b+'. Amounts shown in recorded transaction currency. Totals include base-currency records only when all filtered records are base currency.');renderHistory();
   }catch(e){historyStatus(e.message,true);}finally{historyBusy=false;$('historyLoad').disabled=false;}
 }
 function backHistory(){ $('historyDetail').hidden=true;$('historyFilters').hidden=false;$('historySheet').textContent='';document.body.classList.remove('print-history');}
 async function viewNative(key){
   const row=history.find(r=>r.key===key);if(!row)return;
   try{if(await context()!==historyBusiness){history=[];historyBusiness=null;$('historyFilters').hidden=true;throw Error('Company changed. Reload history.');}}
   catch(e){historyStatus(e.message,true);return;}
   const table=(title,lines,total)=>'<h3>'+esc(title)+'</h3><table class="history-detail-table"><thead><tr><th>Item</th><th>Description</th><th class="num">Amount</th></tr></thead><tbody>'+lines.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+esc(x.description)+'</td><td class="num">'+number(x.amount)+'</td></tr>').join('')+'<tr><th colspan="2">Total</th><th class="num">'+number(total)+'</th></tr></tbody></table>';
   $('historySheet').innerHTML='<div class="payslip history-payslip"><div class="title"><b>'+esc(historyBusiness)+'</b><h2>PAYSLIP</h2></div><div class="meta">'+[['Employee',row.name],['Posting date',row.date],['Reference',row.reference],['Currency',row.currency],['Description',row.description]].map(([k,v])=>'<div><span>'+esc(k)+'</span>'+esc(v||'—')+'</div>').join('')+'</div>'+table('Earnings',row.earnings,row.gross)+table('Employee deductions',row.deductions,row.deduction)+table('Employer contributions',row.contributions,row.employer)+'<div class="netrow"><span>NET PAY</span><strong>'+number(row.net)+'</strong></div><div class="manager-row"><b>Total recorded employer cost</b><b>'+number(row.cost)+'</b></div>'+row.warnings.map(x=>'<p class="alert">'+esc(x)+'</p>').join('')+'<p class="hint">Read-only copy of amounts recorded in Manager. Does not indicate whether salary has been paid.</p></div>';
   $('historyFilters').hidden=true;$('historyDetail').hidden=false;
 }
 $('historyTab').onclick=()=>{showHistory();if(embedded)loadHistory();else historyStatus('Open the extension inside Manager.io to load existing payslips.',true);};
 $('historyLoad').onclick=loadHistory;
 $('historyBack').onclick=backHistory;
 $('historyPrint').onclick=()=>{document.body.classList.add('print-history');window.print();document.body.classList.remove('print-history');};
 window.addEventListener('afterprint',()=>document.body.classList.remove('print-history'));
 for(const id of ['historyEmployee','historyYear','historyMonth','historySearch'])$(id).addEventListener('input',()=>{historyPage=0;renderHistory();});
 $('historyPages').onclick=e=>{if(e.target.dataset.page){historyPage+=Number(e.target.dataset.page);renderHistory();}};
 $('historyList').onclick=e=>{if(e.target.dataset.payslip)viewNative(e.target.dataset.payslip);};
 $('new').onclick=()=>{showCreate();form.reset();if(items)form.elements.company.value=business; $('managerEmployee').value='';invalidate();render();if(items)mapping();};
 if(!embedded){$('managerConnect').disabled=true;status('Standalone mode. Host index.html and add its URL to Manager → Settings → Extensions → Reports.');}else{
 // Do not save employee identifiers to the shared extension origin or import cross-company records.
 for(const id of ['save','clear','backup','restore'])$(id).disabled=true; $('backup').hidden=true;$('restore').closest('label').hidden=true;$('save').closest('.storage').hidden=true;
 $('records').innerHTML='<p class="hint">Payslips are saved in Manager.</p>';
 // Full employee name from Manager fits one field; native employee selection is authoritative.
 form.elements.surname.required=false;$('managerConnect').click();
 }
}
