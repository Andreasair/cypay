const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),CYPay=require('./payroll.js');
global.CYPay=CYPay;const M=require('./manager.js'),k=()=>crypto.randomUUID();
const groups={employees:[{key:k(),item:{name:'Example employee',code:'E001'}}],earnings:[],deductions:[],contributions:[],expenses:[],liabilities:[],payslips:[]};
const expense={},liability={};
for(const code of ['6000','6030','6010','6020','6005','6015']){expense[code]=k();groups.expenses.push({key:expense[code],item:{code}});}
liability['2410']=k();groups.liabilities.push({key:liability['2410'],item:{code:'2410'}});
for(const f of M.fields){const item={name:f.names[0]};if(f.expense)item.expenseAccount=expense[f.expense];if(f.liability)item[f.group==='deductions'?'account':'liabilityAccount']=liability[f.liability];groups[f.group].push({key:k(),item});}
const elements={},el=id=>elements[id]??=({value:'',checked:false,disabled:false,hidden:false,textContent:'',innerHTML:'',style:{},addEventListener(){},closest(){return this},click(){return this.onclick?.()}});
const form={elements:{company:el('company'),firstName:el('firstName'),surname:el('surname'),employeeId:el('employeeId')},addEventListener(){},reset(){}};
const p={salary:'700',payments:'12',period:'2026-07',holidayRate:'0',holidayExempt:true,siOverride:'',payeOverride:'',td59:false};
const listeners=new Set();let writes=0,autoConnect;
const parent={postMessage(q){let response={type:q.type==='page-request'?'page-response':'api-response',requestId:q.requestId,status:200,body:null};
 if(q.type==='page-request')response.body={query:{business:'TEST COMPANY'}};
 else if(q.path==='/api4/base-currency')response.body={code:'EUR'};
 else if(q.path==='/api4/payslip'&&q.method==='PUT'){writes++;groups.payslips.push({key:q.body.Key,item:q.body.Value});response.body=true;}
 else{const name=Object.keys(M.paths).find(k=>M.paths[k]===q.path);response.body={items:name?groups[name]:[]};}
 queueMicrotask(()=>{for(const handler of [...listeners])handler({source:parent,origin:'https://test.manager.invalid',data:response});});}};
const window={parent,addEventListener(type,fn){if(type==='message')listeners.add(fn)},removeEventListener(type,fn){listeners.delete(fn)}};
const context={window,document:{body:{classList:{add(){},remove(){}}}},$:el,form,data:()=>({...p}),render(){},esc:s=>String(s??''),eur:v=>String(v),CYPay,crypto:crypto.webcrypto,TextEncoder,setTimeout,clearTimeout,console};
el('managerConnect').click=function(){autoConnect=this.onclick()};
vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'manager.js'),'utf8'),context);
(async()=>{await autoConnect;assert.equal(el('managerCurrency').value,'EUR');assert.equal(el('managerCurrency').disabled,true);el('managerEmployee').value=groups.employees[0].key;el('managerEmployee').onchange();assert.equal(el('managerPost').disabled,false);await el('managerPost').onclick();assert.equal(writes,1);assert.match(el('postingStatus').textContent,/Payslip created/);await el('managerPost').onclick();assert.equal(writes,1);assert.match(el('postingStatus').textContent,/Existing payslip/);console.log('Single-click native write, currency detection, read-back and duplicate guard passed against mock API.');})().catch(e=>{console.error(e);process.exitCode=1;});
