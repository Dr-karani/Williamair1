export default function Reports({flights,bookings,when}){
  const rows=f=>bookings.filter(b=>b.flight?._id===f._id&&['held','paid'].includes(b.status)).flatMap(b=>b.passengers.map(p=>({...p,ref:b.ref,status:b.status,phone:b.phone}))).sort((a,b)=>String(a.seat).localeCompare(String(b.seat),undefined,{numeric:true}));
  const csv=f=>{const q=v=>{const t=String(v??'');return '"'+(/^[=+\-@]/.test(t)?"'"+t:t).replace(/"/g,'""')+'"'};
    const text=[['Seat','Name','ID','Phone','Reference','Status'],...rows(f).map(r=>[r.seat,r.name,r.idNumber,r.phone,r.ref,r.status])].map(r=>r.map(q).join(',')).join('\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}));a.download=`manifest-${f.from}-${f.to}.csv`;a.click()};
  return <div className="no-print space-y-3"><h2>Flight reports</h2>
    {flights.map(f=>{const r=rows(f),money=bookings.filter(b=>b.flight?._id===f._id&&b.status==='paid').reduce((t,b)=>t+b.total,0),pct=Math.round(100*f.taken/f.capacity);
      return <details key={f._id} className="rounded-xl bg-white p-4 shadow"><summary><b>{f.from} to {f.to}</b>, {when(f.departsAt)} · {f.taken}/{f.capacity} seats · KES {money.toLocaleString()} paid</summary>
        <div className="my-3 h-2 rounded bg-slate-200"><div className="h-2 rounded bg-[#052677]" style={{width:pct+'%'}}/></div>
        {r.map(p=><p key={p.ref+p.seat} className="border-b py-1 text-sm">{p.seat||'-'} · {p.name} · {p.ref} · {p.status}{p.checkedInAt?' · checked in':''}</p>)}
        <button className="mt-3" disabled={!r.length} onClick={()=>csv(f)}>Download passenger list</button></details>})}</div>}
