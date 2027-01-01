import {useEffect,useState} from 'react';
import logo from './logo.png';
const token=()=>{try{return JSON.parse(localStorage.getItem('wa'))?.token||''}catch{return ''}};
export default function Verify({code,seat}){
  const [d,setD]=useState(null),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
  const call=async(url,opts={})=>{const r=await fetch(url,{...opts,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token()}});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Could not check this ticket. Try again.');return j};
  const load=()=>call(`/api/verify/${encodeURIComponent(code)}?seat=${encodeURIComponent(seat)}`).then(setD).catch(e=>setErr(e.message));
  useEffect(()=>{load()},[]);
  const checkIn=async(method='POST')=>{setBusy(true);setErr('');try{await call('/api/checkin',{method,body:JSON.stringify({ref:code,seat})})}catch(e){setErr(e.message)}await load();setBusy(false)};
  const [label,colour]=!d?['Checking…','bg-slate-500']:d.checkedInAt?['ALREADY CHECKED IN','bg-orange-600']:d.status==='paid'?['VALID TICKET','bg-green-700']:d.status==='held'?['UNPAID: NOT VALID','bg-red-700']:['NOT VALID: '+d.status.toUpperCase(),'bg-red-700'];
  const when=t=>new Date(t).toLocaleString('en-KE',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Nairobi'});
  return <main className="mx-auto max-w-md space-y-4 p-4">
    <img src={logo} alt="William Air" className="mx-auto w-56"/>
    {err&&<p role="alert" className="rounded bg-red-100 p-3 text-red-800">{err}</p>}
    {(d||!err)&&<div className={'rounded-xl p-6 text-center text-2xl font-bold text-white '+colour}>{label}</div>}
    {d&&<div className="space-y-2 rounded-xl bg-white p-5 shadow">
      <p><b>{code}</b> · Seat {seat}</p><p>{d.from} to {d.to}<br/>{when(d.departsAt)}</p>
      {d.name&&<p>Passenger: <b>{d.name}</b><br/>ID: {d.idNumber}</p>}
      {d.checkedInAt&&<p>Checked in {when(d.checkedInAt)}</p>}
      {d.staff&&d.status==='paid'&&!d.checkedInAt&&<button className="w-full py-4 text-lg" disabled={busy} onClick={()=>checkIn()}>Check in passenger</button>}
      {d.staff&&d.checkedInAt&&<button className="w-full bg-slate-600" disabled={busy} onClick={()=>confirm('Undo this check-in?')&&checkIn('DELETE')}>Undo check-in</button>}
      {!d.staff&&<p className="text-sm">Staff: <a className="underline" href="/">log in as admin</a>, then scan again to check in.</p>}
    </div>}
  </main>}
