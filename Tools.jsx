const town={Nairobi:[120,200],Isiolo:[160,130],Marsabit:[200,40],Mombasa:[245,280]};
export function RouteMap({from,pick}){
  return <div className="rounded-xl bg-white p-4 shadow"><b className="text-[#052677]">Our routes: tap a town to see its flights</b>
    <svg viewBox="0 0 340 320" className="mx-auto w-full max-w-md">{[['Nairobi','Isiolo'],['Isiolo','Marsabit'],['Isiolo','Mombasa']].map(([a,b])=><line key={a+b} x1={town[a][0]} y1={town[a][1]} x2={town[b][0]} y2={town[b][1]} stroke="#2654A4" strokeWidth="2" strokeDasharray="6 5"/>)}
    {Object.entries(town).map(([n,[x,y]])=><g key={n} role="button" tabIndex={0} aria-label={'Flights from '+n} className="cursor-pointer" onClick={()=>pick(n)} onKeyDown={e=>e.key==='Enter'&&pick(n)}><circle cx={x} cy={y} r="22" fill="transparent"/><circle cx={x} cy={y} r="9" fill={from===n?'#EBF32C':'#052677'} stroke="#052677" strokeWidth="3"/><text x={x+16} y={y+5} fontSize="15" fontWeight="700" fill="#052677">{n}</text></g>)}</svg></div>}
export function FareCalendar({flights,date,pick}){
  const days={};flights.filter(f=>f.status!=='cancelled'&&f.taken<f.capacity).forEach(f=>{const d=new Date(f.departsAt).toLocaleDateString('en-CA',{timeZone:'Africa/Nairobi'});days[d]=Math.min(days[d]??Infinity,f.price)});
  return <div className="flex gap-2 overflow-x-auto pb-2">{Object.entries(days).sort().map(([d,p])=><button key={d} onClick={()=>pick(d===date?'':d)} className={'shrink-0 border text-sm '+(d===date?'border-[#052677] bg-[#EBF32C] text-[#052677]':'border-slate-300 bg-white text-[#052677]')}>{new Date(d+'T12:00').toLocaleDateString('en-KE',{weekday:'short',day:'numeric',month:'short'})}<br/><b>KES {p.toLocaleString()}</b></button>)}</div>}
export function Manage({b,role,api,run}){
  if(!['held','paid'].includes(b.status))return null;
  const send=type=>{const note=prompt(type==='Date change'?'Which date would you like?':'Reason for cancelling');if(note)run(()=>api('bookings/'+b._id+'/request','POST',{type,note}))};
  return <div className="no-print mt-2 space-y-2">{b.request?.type&&<p className="rounded bg-yellow-100 p-2 text-sm"><b>{b.request.type} requested:</b> {b.request.note}</p>}
    {role==='admin'?b.request?.type&&<button onClick={()=>run(()=>api('bookings/'+b._id+'/request','DELETE'))}>Mark handled</button>
    :!b.request?.type&&<div className="flex gap-2"><button onClick={()=>send('Date change')}>Request date change</button><button onClick={()=>send('Cancellation')}>Request cancellation</button></div>}</div>}
