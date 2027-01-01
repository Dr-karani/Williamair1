import {useEffect,useState} from 'react';
import QRCode from 'qrcode';
import logo from './logo.png';
function Pass({b,p,when}){
  const [qr,setQr]=useState('');
  useEffect(()=>{QRCode.toDataURL(`${location.origin}/?verify=${b.ref}&seat=${p.seat||''}`,{margin:1,width:320}).then(setQr)},[b.ref,p.seat]);
  const item=(k,v)=><div><small className="text-slate-500 uppercase">{k}</small><div className="text-lg font-bold text-[#052677]">{v}</div></div>;
  const paid=b.status==='paid';
  return <div className="overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-lg break-inside-avoid">
    <div className="flex items-center justify-between border-b-4 border-[#EBF32C] p-4"><img src={logo} alt="William Air" className="w-36"/><b className={paid?'text-green-700':'text-red-700'}>{paid?'PAID TICKET':'NOT VALID FOR TRAVEL: '+b.status.toUpperCase()}</b></div>
    <div className="flex flex-col items-center gap-4 p-4 sm:flex-row">
      <div className="grid w-full flex-1 grid-cols-2 gap-3">{item('From',b.flight.from)}{item('To',b.flight.to)}{item('Departs',when(b.flight.departsAt))}{item('Seat',p.seat||'-')}{item('Passenger',p.name)}{item('Reference',<span className="whitespace-nowrap text-base">{b.ref}</span>)}</div>
      {qr&&<img src={qr} alt={'QR code for '+b.ref} className="w-40"/>}
    </div></div>}
export default function Ticket({b,when}){
  const [open,setOpen]=useState(false);
  if(!b.flight)return null;
  return <div className="mt-2 space-y-3"><button className="no-print" onClick={()=>setOpen(!open)}>{open?'Hide tickets':'View tickets'}</button>
    {open&&b.passengers.map((p,i)=><Pass key={i} b={b} p={p} when={when}/>)}</div>}
