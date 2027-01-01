import {useEffect,useState} from 'react';
import {Header,Footer} from './Chrome.jsx';
import {Hero,Extras} from './Home.jsx';
import {FaWhatsapp} from 'react-icons/fa';
import Ticket from './Ticket.jsx';
import Reports from './Reports.jsx';
import {RouteMap,FareCalendar,Manage} from './Tools.jsx';
import PayMpesa from './PayMpesa.jsx';
import SeatMap from './SeatMap.jsx';
import {LAYOUTS} from './seats.js';
import Pages,{TOWNS} from './Pages.jsx';
const stored=()=>{try{return JSON.parse(localStorage.getItem('wa'))}catch{return null}};
async function api(path,method='GET',body){
  const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+(stored()?.token||'')},body:body&&JSON.stringify(body)});
  const d=await r.json().catch(()=>({}));if(!r.ok) throw new Error(d.error||'Server unavailable');return d}
const data=e=>{e.preventDefault();return Object.fromEntries(new FormData(e.target))};
const local=d=>new Date(+new Date(d)+3*36e5).toISOString().slice(0,16);
const towns=TOWNS.map(t=><option key={t}>{t}</option>);
const when=d=>new Date(d).toLocaleString('en-KE',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Nairobi'});
const Field=({label,...p})=><label className="text-sm font-medium">{label}<input required {...p}/></label>;
const box="grid gap-3 border-t-4 border-[#052677] bg-white p-5 shadow sm:grid-cols-2";

export default function App(){
  const [s,setS]=useState(stored),[page,setPage]=useState('flights'),[flights,setFlights]=useState([]),[bookings,setBookings]=useState([]),[agents,setAgents]=useState([]),[pick,setPick]=useState(null),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false),[q,setQ]=useState({from:'',to:'',date:''}),[sel,setSel]=useState([]),[trip,setTrip]=useState('oneway'),[out,setOut]=useState(null),[edit,setEdit]=useState(null);
  const role=s?.user.role;
  const go=p=>{setPage(p);setMsg('');scrollTo(0,0)};
  const load=async()=>{try{setFlights(await api('flights'));if(s){setBookings(await api('bookings'));if(role==='admin')setAgents(await api('agents'))}}catch(e){setMsg(e.message)}};
  useEffect(()=>{load()},[s,page]);
  const run=async fn=>{setBusy(true);setMsg('');try{await fn();await load()}catch(e){setMsg(e.message);setSel([]);await load()}setBusy(false)};
  const sign=(v)=>{try{v?localStorage.setItem('wa',JSON.stringify(v)):localStorage.removeItem('wa')}catch{}setS(v);setBookings([]);setPage('flights')};
  const auth=mode=>e=>{const v=data(e);run(async()=>sign(await api('auth/'+mode,'POST',v)))};
  const shown=flights.filter(f=>(!out||f.departsAt>out.arrivesAt)&&(!q.from||f.from===q.from)&&(!q.to||f.to===q.to)&&(!q.date||new Date(f.departsAt).toLocaleDateString('en-CA',{timeZone:'Africa/Nairobi'})===q.date));
  return <div className="min-h-screen bg-slate-50 text-slate-800">
    <Header page={page} go={go} s={s} signOut={()=>sign(null)}/>
    {page==='flights'&&<Hero/>}
    <main id="book" className="mx-auto max-w-6xl space-y-6 p-4">
      {msg&&<p role="alert" className="bg-red-100 p-3 text-red-800">{msg}</p>}
      {page==='account'&&!s&&<div className="grid gap-6">
        <form className={box} onSubmit={auth('login')}><h2 className="sm:col-span-2">Log in</h2><Field label="Email" name="email" type="email"/><Field label="Password" name="password" type="password"/><button disabled={busy}>Log in</button></form>
        <form className={box} onSubmit={auth('signup')}><h2 className="sm:col-span-2">Sign up</h2><Field label="Full name" name="name"/><Field label="Email" name="email" type="email"/><Field label="Password (8+ characters)" name="password" type="password" minLength={8}/><label className="text-sm font-medium">Account type<select name="role"><option value="customer">Customer</option><option value="agent">Agent (needs approval)</option></select></label><button disabled={busy}>Create account</button></form></div>}
      <Pages go={go} page={page} api={api} when={when}/>
      {page==='flights'&&<>
        <div className={box}><label>From<select value={q.from} onChange={e=>setQ({...q,from:e.target.value})}><option value="">Any</option>{towns}</select></label><label>To<select value={q.to} onChange={e=>setQ({...q,to:e.target.value})}><option value="">Any</option>{towns}</select></label><label>Date<input type="date" value={q.date} onChange={e=>setQ({...q,date:e.target.value})}/></label></div>
        <div className="flex gap-2">{[['oneway','One way'],['return','Return']].map(([k,t])=><button key={k} aria-pressed={trip===k} className={trip===k?'':'border border-[#052677] bg-white text-[#052677]'} onClick={()=>{setTrip(k);setOut(null)}}>{t}</button>)}</div>
        {out&&<p className="rounded bg-yellow-100 p-3">Outbound reserved. Now choose your return flight. <button onClick={()=>{setOut(null);go('bookings')}}>Skip</button></p>}
        <RouteMap from={q.from} pick={n=>setQ({from:n,to:'',date:''})}/>
        <h2>Available flights</h2>
        <FareCalendar flights={flights.filter(f=>(!q.from||f.from===q.from)&&(!q.to||f.to===q.to)&&(!out||f.departsAt>out.arrivesAt))} date={q.date} pick={date=>setQ({...q,date})}/>{!shown.length&&<p>No flights listed for this search.</p>}
        {shown.map(f=><div key={f._id} className="flex flex-wrap justify-between gap-3 bg-white p-4 shadow">
          <div><b>{f.from} to {f.to}</b><br/>{when(f.departsAt)}, arrives {when(f.arrivesAt)}<br/>KES {f.price.toLocaleString()} · {f.capacity-f.taken} seats left · <b className={f.status==='cancelled'?'text-red-700':f.status==='delayed'?'text-orange-600':'text-green-700'}>{f.status}</b>{f.notice&&<><br/><small>{f.notice}</small></>}</div>
          <div className="flex gap-2 self-center"><button disabled={f.status==='cancelled'||f.taken>=f.capacity} onClick={()=>{if(!s)return setPage('account');setPick(f);setSel([])}}>Book</button>
          {role==='admin'&&<button onClick={()=>setEdit(f)}>Edit</button>}
          {role==='admin'&&<select aria-label="Flight status" value={f.status} onChange={e=>{const status=e.target.value,notice=status==='delayed'||status==='cancelled'?prompt('Message to passengers')||'':'';run(()=>api('flights/'+f._id,'PATCH',{status,notice}))}}><option>open</option><option disabled={f.taken<f.minimum}>confirmed</option><option>delayed</option><option>cancelled</option></select>}</div></div>)}
        {edit&&role==='admin'&&<form key={edit._id} className={box} onSubmit={e=>{const v=data(e);run(async()=>{await api('flights/'+edit._id,'PUT',{...v,departsAt:v.departsAt+'+03:00',arrivesAt:v.arrivesAt+'+03:00'});setEdit(null)})}}>
          <h2 className="sm:col-span-2">Edit {edit.from} to {edit.to}</h2><Field label="Departs" name="departsAt" type="datetime-local" defaultValue={local(edit.departsAt)}/><Field label="Arrives" name="arrivesAt" type="datetime-local" defaultValue={local(edit.arrivesAt)}/><Field label="Price (KES)" name="price" type="number" min={0} defaultValue={edit.price}/><Field label="Seats" name="capacity" type="number" min={1} defaultValue={edit.capacity}/><button disabled={busy}>Save changes</button><button type="button" onClick={()=>setEdit(null)}>Close</button></form>}
        {pick&&s&&<form className={box} onSubmit={e=>{const v=data(e);run(async()=>{await api('bookings','POST',{flightId:pick._id,phone:v.phone,passengers:sel.map(seat=>({seat,name:v['n'+seat],idNumber:v['i'+seat]}))});
            if(trip==='return'&&!out){setOut(pick);setQ({from:pick.to,to:pick.from,date:''});setSel([]);setPick(null)}else{setOut(null);setPick(null);go('bookings')}})}}>
          <h2 className="sm:col-span-2">{pick.from} to {pick.to}, {when(pick.departsAt)}</h2>
          <ol className="flex flex-wrap gap-2 text-sm sm:col-span-2">{['Flight','Seats','Passengers','Reserve'].map((t,i)=><li key={t} className={'rounded-full px-3 py-1 '+(i===0||sel.length&&i<3?'bg-[#052677] text-white':i===1?'bg-[#EBF32C]':'bg-slate-200')}>{i+1}. {t}</li>)}</ol>
          <SeatMap flight={flights.find(f=>f._id===pick._id)||pick} sel={sel} setSel={setSel}/>
          <Field label="Contact phone" name="phone" type="tel"/>
          {sel.map(n=><div key={n} className="contents"><Field label={`Seat ${n}: passenger name`} name={'n'+n}/><Field label={`Seat ${n}: ID or passport number`} name={'i'+n}/></div>)}
          <p>Seats: {sel.join(', ')||'none'} · Total: KES {(sel.length*pick.price).toLocaleString()}. Held for 30 minutes.</p><button disabled={busy||!sel.length}>Reserve seats</button></form>}
      </>}
      {page==='bookings'&&s&&<>
        {role==='admin'&&<>
          <form className={box+' no-print'} onSubmit={e=>{const v=data(e),form=e.target;run(async()=>{await api('flights','POST',{...v,departsAt:v.departsAt+'+03:00',arrivesAt:v.arrivesAt+'+03:00'});form.reset()})}}>
            <h2 className="sm:col-span-2">Add flight</h2><label>From<select name="from">{towns}</select></label><label>To<select name="to" defaultValue="Isiolo">{towns}</select></label>
            <Field label="Departs" name="departsAt" type="datetime-local"/><Field label="Arrives" name="arrivesAt" type="datetime-local"/><Field label="Price (KES)" name="price" type="number" min={0}/><label>Aircraft<select name="aircraft">{Object.keys(LAYOUTS).map(a=><option key={a}>{a}</option>)}</select></label><Field label="Minimum passengers" name="minimum" type="number" min={1}/><button disabled={busy}>Add flight</button></form>
          <div className="no-print"><h2>Agents</h2>{agents.map(a=><p key={a._id} className="mb-2">{a.name} ({a.email}) <button onClick={()=>run(()=>api('agents/'+a._id,'PATCH',{approved:!a.approved}))}>{a.approved?'Suspend':'Approve'}</button></p>)}</div></>}
        {role==='admin'&&<Reports flights={flights} bookings={bookings} when={when}/>}
        <h2>Bookings</h2>{role==='admin'&&<p>Paid revenue: KES {bookings.filter(b=>b.status==='paid').reduce((t,b)=>t+b.total,0).toLocaleString()}</p>}
        {bookings.map(b=><article key={b._id} className="bg-white p-4 shadow"><b>{b.ref}</b> · {b.status}<br/>{b.flight&&`${b.flight.from} to ${b.flight.to}, ${when(b.flight.departsAt)}`}<br/>{b.passengers.map(p=>p.name+' (seat '+(p.seat||'-')+')').join(', ')} · {b.phone} · KES {b.total.toLocaleString()}<br/><small>Booked by {b.user?.name} ({b.user?.role})</small>
          {['delayed','cancelled'].includes(b.flight?.status)&&<p role="alert" className="mt-2 rounded bg-orange-100 p-2">Flight {b.flight.status}. {b.flight.notice}</p>}
          <PayMpesa b={b} api={api} done={()=>run(async()=>{})}/>
          {b.mpesa?.receipt&&<p className="text-sm">M-Pesa receipt: {b.mpesa.receipt}</p>}
          {b.mpesa?.refund&&<p role="alert" className="mt-2 rounded bg-red-100 p-2">Payment needs a refund or review. Contact the team.</p>}
          <Manage b={b} role={role} api={api} run={run}/>
          <Ticket b={b} when={when}/>
          <div className="no-print mt-2 flex gap-2">{role!=='customer'&&b.status==='held'&&<button onClick={()=>{const n=prompt('Payment method and reference');if(n)run(()=>api('bookings/'+b._id,'PATCH',{status:'paid',paymentNote:n}))}}>Record payment</button>}
          {role==='admin'&&['held','paid'].includes(b.status)&&<button onClick={()=>confirm('Cancel this booking?')&&run(()=>api('bookings/'+b._id,'PATCH',{status:'cancelled'}))}>Cancel</button>}</div></article>)}
        {!!bookings.length&&<button className="no-print" onClick={()=>print()}>Print or save as PDF</button>}
      </>}
    </main>
    {page==='flights'&&<Extras/>}
    <Footer go={go}/>
    <a href={'https://wa.me/'+(import.meta.env.VITE_WHATSAPP||'')} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp" className="no-print fixed bottom-5 right-5 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-4xl text-white shadow-lg"><FaWhatsapp aria-hidden="true"/></a>
  </div>}
