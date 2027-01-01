import {useState} from 'react';
export default function PayMpesa({b,api,done}){
  const [msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
  if(b.status!=='held')return null;
  const pay=async()=>{
    const phone=prompt('M-Pesa number',b.phone);if(!phone)return;
    setBusy(true);
    try{
      await api('mpesa/pay/'+b._id,'POST',{phone});
      setMsg('Check your phone and enter your M-Pesa PIN.');
      for(let i=0;i<8;i++){
        await new Promise(r=>setTimeout(r,8000));
        const s=await api('mpesa/status/'+b._id).catch(()=>({}));
        if(s.status==='paid'){setMsg('Payment received.');done();break}
        if(s.failed){setMsg(s.failed);break}
        if(i===7)setMsg('Not confirmed yet. Reload later before paying again.')}
    }catch(e){setMsg(e.message)}
    setBusy(false)};
  return <div className="no-print mt-2 space-y-2"><button className="bg-green-700" disabled={busy} onClick={pay}>{busy?'Waiting for M-Pesa…':'Pay with M-Pesa'}</button>{msg&&<p role="status" className="text-sm">{msg}</p>}</div>}
