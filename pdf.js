// Generador PDF local (sin bibliotecas remotas). Usa las fuentes estándar PDF y el logo empaquetado.
const euro = n => new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(Number(n)||0);
const calc = j => (j.lines||[]).reduce((s,x)=>s+Math.max(0,(Number(x.qty)||0)*(Number(x.unitPrice)||0)-(Number(x.discount)||0)),0);
function win(str){
  const replacements = {'€':128,'‘':145,'’':146,'“':147,'”':148,'–':150,'—':151,'…':133,'•':149,'Œ':140,'œ':156};
  let out='';
  for(const char of String(str||'')){
    const code=char.codePointAt(0);
    out+=String.fromCharCode(replacements[char]??(code<=255?code:63));
  }
  return out;
}
function esc(s){ return win(s).replaceAll('\\','\\\\').replaceAll('(','\\(').replaceAll(')','\\)').replaceAll('\n',' '); }
function wrap(s,max=75){
  const words=String(s||'').split(/\s+/).filter(Boolean);let lines=[],current='';
  for(let w of words){
    if(w.length>max){ if(current){lines.push(current);current='';}while(w.length>max){lines.push(w.slice(0,max));w=w.slice(max);} }
    if((current+' '+w).trim().length>max){lines.push(current);current=w;}else current=(current+' '+w).trim();
  }
  if(current)lines.push(current); return lines.length?lines:[''];
}
function toBytes(binary){const b=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++) b[i]=binary.charCodeAt(i)&255;return b;}
function joinBytes(parts){const len=parts.reduce((s,p)=>s+p.length,0);const b=new Uint8Array(len);let pos=0;for(const p of parts){b.set(p,pos);pos+=p.length;}return b;}
function pdfDocument(contentStreams,jpg,jpgW,jpgH){
  const pages=contentStreams.length;
  const font=3+pages*2, fontBold=font+1, img=font+2;
  const objs=[];objs[1]=toBytes('<< /Type /Catalog /Pages 2 0 R >>');
  const kids=[];
  for(let i=0;i<pages;i++) kids.push(`${3+i*2} 0 R`);
  objs[2]=toBytes(`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pages} >>`);
  for(let i=0;i<pages;i++){
    const pg=3+i*2,stream=pg+1;
    objs[pg]=toBytes(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R /F2 ${fontBold} 0 R >> /XObject << /Logo ${img} 0 R >> >> /Contents ${stream} 0 R >>`);
    const data=toBytes(contentStreams[i]);
    objs[stream]=joinBytes([toBytes(`<< /Length ${data.length} >>\nstream\n`),data,toBytes('\nendstream')]);
  }
  objs[font]=toBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  objs[fontBold]=toBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  objs[img]=joinBytes([toBytes(`<< /Type /XObject /Subtype /Image /Width ${jpgW} /Height ${jpgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`),jpg,toBytes('\nendstream')]);
  const parts=[toBytes('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')],offsets=[0];let position=parts[0].length;
  for(let i=1;i<objs.length;i++){
    offsets[i]=position;
    const item=joinBytes([toBytes(`${i} 0 obj\n`),objs[i],toBytes('\nendobj\n')]);parts.push(item);position+=item.length;
  }
  const xref=position;
  let trailer=`xref\n0 ${objs.length}\n0000000000 65535 f \n`;
  for(let i=1;i<objs.length;i++)trailer+=`${String(offsets[i]).padStart(10,'0')} 00000 n \n`;
  trailer+=`trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  parts.push(toBytes(trailer));
  return new Blob([joinBytes(parts)],{type:'application/pdf'});
}
export async function makeBudgetPDF(state,job){
  const client=state.clients.find(c=>c.id===job.clientId);
  if(!client) throw new Error('No existe el cliente de este trabajo');
  const jpg= new Uint8Array(await (await fetch('./assets/logo-pdf.jpg')).arrayBuffer());
  const items=job.lines||[];
  const chunks=[];
  for(let i=0;i<Math.max(items.length,1);i+=10) chunks.push(items.slice(i,i+10));
  const contents=[];
  const date=new Intl.DateTimeFormat('ca-ES',{day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date());
  for(let page=0;page<chunks.length;page++){
    const cmds=[];
    function text(t,x,y,size=10,bold=false){cmds.push(`BT /${bold?'F2':'F1'} ${size} Tf 0.1 0.17 0.13 rg 1 0 0 1 ${x} ${y} Tm (${esc(t)}) Tj ET`);}
    function line(x1,y1,x2,y2,green=false){cmds.push(`${green?'0.12 0.49 0.34':'0.83 0.87 0.84'} RG 0.8 w ${x1} ${y1} m ${x2} ${y2} l S`);}
    function rect(x,y,w,h,green=false){cmds.push(`${green?'0.92 0.97 0.94':'0.97 0.98 0.97'} rg ${x} ${y} ${w} ${h} re f`);}
    cmds.push('q 245 0 0 114 43 709 cm /Logo Do Q');
    text('PRESSUPOST',393,779,15,true);
    text(`Data: ${date}`,395,758,9);
    text(`Pàgina ${page+1}/${chunks.length}`,395,742,8);
    line(43,699,552,699,true);
    text('CLIENT',43,678,8,true);text(client.artistName||client.name,43,660,12,true);
    text('TREBALL',43,636,8,true);text(String(job.title).slice(0,66),43,619,12,true);
    if((state.settings.studioContact||'').trim())text(String(state.settings.studioContact).slice(0,100),43,599,8);
    rect(43,559,509,30,true);
    text('CONCEPTE',52,570,9,true);text('QTT.',367,570,9,true);text('PREU',410,570,9,true);text('TOTAL',496,570,9,true);
    let y=538;
    for(const i of chunks[page]){
      const subtotal=Math.max(0,(Number(i.qty)||0)*(Number(i.unitPrice)||0)-(Number(i.discount)||0));
      text(String(i.label||'').slice(0,51),52,y,9);
      text(String(Number(i.qty)||0),373,y,9);
      text(euro(i.unitPrice),408,y,9);
      text(euro(subtotal),483,y,9,true);
      if(Number(i.discount)>0)text(`Descompte: ${euro(i.discount)}`,52,y-12,7);
      line(43,y-17,552,y-17);
      y-=32;
    }
    if(page===chunks.length-1){
      const end=Math.max(150,y-29);
      rect(339,end-7,213,40,true);
      text('TOTAL PRESSUPOST',352,end+9,9,true);
      text(euro(calc(job)),450,end+9,13,true);
      const below=Math.min(176,end-28);
      text('CONDICIONS',43,below,9,true);
      const intro=`Sessions presencials incloses: ${Number(job.sessionLimit)||0} · Revisions de mescla incloses: ${Number(job.revisionLimit)||0}.`;
      text(intro.slice(0,100),43,below-17,9);
      const lines=wrap(state.settings.conditions||'',105).slice(0,4);
      lines.forEach((s,i)=>text(s,43,below-34-(i*12),8));
    }
    line(43,59,552,59);
    text(state.settings.studioName||'La Casa Anglesa Studio',43,43,8,true);
    text('Music & Prod',468,43,8);
    contents.push(cmds.join('\n')+'\n');
  }
  return pdfDocument(contents,jpg,773,361);
}
