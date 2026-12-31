import {seatList} from './seats.js';
export default function SeatMap({flight,sel,setSel}){
  const type=flight.aircraft||'ATR 72',taken=flight.seats||[];
  const toggle=n=>setSel(sel.includes(n)?sel.filter(x=>x!==n):sel.length<9?[...sel,n]:sel);
  return <div className="sm:col-span-2">
    <p className="text-sm">{type}: tap your seats (up to 9). White is free, yellow is yours, grey is taken.</p>
    <div className="mx-auto mt-3 grid w-fit grid-cols-[repeat(2,2.75rem)_1.5rem_repeat(2,2.75rem)] gap-1.5 rounded-t-[6rem] border-2 border-slate-300 px-4 pt-16 pb-6">
      {seatList(type).map(n=>{const off=taken.includes(n),on=sel.includes(n);
        return <button type="button" key={n} disabled={off} aria-pressed={on} onClick={()=>toggle(n)} style={n.endsWith('D')?{gridColumnStart:4}:undefined}
          className={'h-11 rounded-t-xl border p-0 text-xs '+(off?'border-slate-400 bg-slate-400 text-white':on?'border-[#052677] bg-[#EBF32C] text-[#052677]':'border-[#052677] bg-white text-[#052677]')}>{n}</button>})}
    </div></div>}
