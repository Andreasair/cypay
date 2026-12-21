  function zipStore(files){
    const encoder=new TextEncoder(), chunks=[],central=[];let offset=0,centralSize=0;
    const table=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
    const crc32=bytes=>{let c=0xffffffff;for(const b of bytes)c=table[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;};
    const bytes=n=>new Uint8Array(n),set=(arr,pos,value,size)=>{const d=new DataView(arr.buffer);size===2?d.setUint16(pos,value,true):d.setUint32(pos,value,true);};
    for(const [name,text] of Object.entries(files)){
      const filename=encoder.encode(name),data=encoder.encode(text),crc=crc32(data);
      const local=bytes(30);set(local,0,0x04034b50,4);set(local,4,20,2);set(local,6,0x800,2);set(local,12,33,2);set(local,14,crc,4);set(local,18,data.length,4);set(local,22,data.length,4);set(local,26,filename.length,2);
      const cd=bytes(46);set(cd,0,0x02014b50,4);set(cd,4,20,2);set(cd,6,20,2);set(cd,8,0x800,2);set(cd,14,33,2);set(cd,16,crc,4);set(cd,20,data.length,4);set(cd,24,data.length,4);set(cd,28,filename.length,2);set(cd,42,offset,4);
      chunks.push(local,filename,data);central.push(cd,filename);offset+=local.length+filename.length+data.length;centralSize+=cd.length+filename.length;
    }
    const end=bytes(22);set(end,0,0x06054b50,4);set(end,8,Object.keys(files).length,2);set(end,10,Object.keys(files).length,2);set(end,12,centralSize,4);set(end,16,offset,4);
    return new Blob([...chunks,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  }
function exportPayslip(p,r){
 const x=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
 const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const str=(ref,val,style=0)=>'<c r="'+ref+'" t="inlineStr" s="'+style+'"><is><t xml:space="preserve">'+x(val)+'</t></is></c>';
 const num=(ref,v,style=1)=>'<c r="'+ref+'" s="'+style+'"><v>'+Number(v)+'</v></c>';
 const row=(i,arr,h=20)=>'<row r="'+i+'" ht="'+h+'" customHeight="1">'+arr.join('')+'</row>';
 const {earn,ded,emp}=getLines(p,r);
 const rows=[row(1,[str('A1',p.company||'Company',2)],28),row(2,[str('A2',p.approved?'PAYSLIP — 2026':'PAYSLIP — DRAFT / 2026',3)],28),
 row(4,[str('A4','Employer no.'),str('B4',p.employerNo),str('D4','Period'),str('E4',p.period)]),
 row(5,[str('A5','Name'),str('B5',p.firstName),str('D5','Payment date'),str('E5',p.payDate)]),
 row(6,[str('A6','Surname'),str('B6',p.surname),str('D6','Start date'),str('E6',p.startDate)]),
 row(7,[str('A7','SI no.'),str('B7',p.siNo),str('D7','Net salary'),num('E7',r.net,4)]),
 row(8,[str('A8','Employee ID'),str('B8',p.employeeId)]),
 row(9,[str('A9','Earnings',3),str('C9','Employee deductions',3),str('E9','Employer contributions',3)],26)];
 for(let i=0;i<Math.max(earn.length,ded.length,emp.length);i++){
  let j=i+10,a=[];for(const [list,c1,c2] of [[earn,'A','B'],[ded,'C','D'],[emp,'E','F']]){if(list[i])a.push(str(c1+j,list[i][0]),num(c2+j,list[i][1]));}rows.push(row(j,a));
 }
 rows.push(row(20,[str('A20','Total earnings',5),num('B20',r.gross,4),str('C20','Total deductions',5),num('D20',r.deductions,4),str('E20','Total contributions',5),num('F20',r.employerTotal,4)]),
 row(21,[str('A21','Reimbursements'),num('B21',r.reimbursements),str('C21','NET SALARY',5),num('D21',r.net,4),str('E21','TOTAL COST',5),num('F21',r.cost,4)],26),
 row(23,[str('A23','Notes: '+(p.notes||''))],42),row(24,[str('D24','Employee name'),str('F24','Net pay')]),row(25,[str('D25',p.firstName+' '+p.surname),num('F25',r.net,4)]),
 row(27,[str('A27','Employer signature: __________________'),str('E27','Employee signature: __________________')],26));
 const styles=xml+'<styleSheet xmlns="'+ns+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;€&quot; #,##0.00;[Red](&quot;€&quot; #,##0.00)"/></numFmts><fonts count="3"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="15"/><name val="Arial"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF173E55"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="164" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
 const merges=['A1:F1','A2:F2','B4:C4','E4:F4','B5:C5','E5:F5','B6:C6','E6:F6','B7:C7','E7:F7','B8:C8','A9:B9','C9:D9','E9:F9','A23:F23','D25:E25','A27:C27','E27:F27'];
 const files={
 '[Content_Types].xml':xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
 '_rels/.rels':xml+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 'xl/workbook.xml':xml+'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Payslip" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm.Print_Area" localSheetId="0">Payslip!$A$1:$F$27</definedName></definedNames></workbook>',
 'xl/_rels/workbook.xml.rels':xml+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>',
 'xl/worksheets/sheet1.xml':xml+'<worksheet xmlns="'+ns+'"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:F27"/><sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><sheetFormatPr defaultRowHeight="20"/><cols>'+[26,17,26,17,28,17].map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+rows.join('')+'</sheetData><mergeCells count="'+merges.length+'">'+merges.map(m=>'<mergeCell ref="'+m+'"/>').join('')+'</mergeCells><pageMargins left="0.25" right="0.25" top="0.35" bottom="0.35" header="0.1" footer="0.1"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="1"/></worksheet>',
 'xl/styles.xml':styles};
 return zipStore(files);
}
