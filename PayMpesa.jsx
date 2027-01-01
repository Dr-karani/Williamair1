import {useState} from 'react';
export default function PayMpesa({b,api,done}){
  const [msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
  const sent=b.mpesa?.checkouts?.length;
  if(b.status!=='held'&&!(b.status==='expired'&&sent))return null;
  const verify=async()=>{setBusy(true);
    try{const s=await api('mpesa/status/'+b._id);setMsg(s.status==='paid'?'Payment received.':s.failed||'Safaricom has not confirmed it yet.');done()}catch(e){setMsg(e.message)}
    setBusy(false)};
  const pay=async()=>{
    const phone=prompt('M-Pesa number',b.phone);if(!phone)return;
    setBusy(true);
    try{
      await api('mpesa/pay/'+b._id,'POST',{phone});
      setMsg('Check your phone and enter your M-Pesa PIN.');done();
      for(let i=0;i<8;i++){
        await new Promise(r=>setTimeout(r,8000));
        const s=await api('mpesa/status/'+b._id).catch(()=>({}));
        if(s.status==='paid'){setMsg('Payment received.');done();break}
        if(s.failed){setMsg(s.failed);break}
        if(i===7)setMsg('Not confirmed yet. Reload later before paying again.')}
    }catch(e){setMsg(e.message)}
    setBusy(false)};
  return <div className="no-print mt-2 space-y-2"><div className="flex flex-wrap gap-2">{b.status==='held'&&<button className="bg-green-700" disabled={busy} onClick={pay}>{busy?'Waiting for M-Pesa…':'Pay with M-Pesa'}</button>}
    {!!sent&&<button disabled={busy} onClick={verify}>Check payment</button>}</div>{msg&&<p role="status" className="text-sm">{msg}</p>}</div>}
