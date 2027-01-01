import rateLimit from 'express-rate-limit';
const env=process.env;
const BASE=env.MPESA_ENV==='production'?'https://api.safaricom.co.ke':'https://sandbox.safaricom.co.ke';
const ready=()=>['MPESA_CONSUMER_KEY','MPESA_CONSUMER_SECRET','MPESA_SHORTCODE','MPESA_PASSKEY','MPESA_CALLBACK_URL'].every(k=>env[k]);
async function call(path,body){
  const a=await fetch(BASE+'/oauth/v1/generate?grant_type=client_credentials',{headers:{Authorization:'Basic '+Buffer.from(env.MPESA_CONSUMER_KEY+':'+env.MPESA_CONSUMER_SECRET).toString('base64')},signal:AbortSignal.timeout(15000)});
  if(!a.ok) throw new Error('M-Pesa sign-in failed: check the consumer key and secret');
  const {access_token}=await a.json();
  const Timestamp=new Date(Date.now()+3*36e5).toISOString().replace(/\D/g,'').slice(0,14);
  const Password=Buffer.from(env.MPESA_SHORTCODE+env.MPESA_PASSKEY+Timestamp).toString('base64');
  const r=await fetch(BASE+path,{method:'POST',headers:{Authorization:'Bearer '+access_token,'Content-Type':'application/json'},body:JSON.stringify({BusinessShortCode:env.MPESA_SHORTCODE,Password,Timestamp,...body}),signal:AbortSignal.timeout(15000)});
  return r.json()}
export default function mpesaRoutes(app,{Booking,Flight,auth,fail,release}){
  // Called only after Safaricom itself confirms the payment
  async function settle(id,checkout){
    const b=await Booking.findOneAndUpdate({_id:id,'mpesa.paidId':null},{'mpesa.paidId':checkout},{new:true});
    if(!b){await Booking.updateOne({_id:id,'mpesa.paidId':{$ne:checkout}},{'mpesa.refund':true});return}
    if(await Booking.findOneAndUpdate({_id:id,status:'held'},{status:'paid',paymentNote:'M-Pesa'})) return;
    if(b.status==='expired'){
      const seats=b.passengers.map(p=>p.seat),n=seats.length;
      const f=await Flight.findOneAndUpdate({_id:b.flight,seats:{$nin:seats},status:{$ne:'cancelled'},$expr:{$lte:[{$add:['$taken',n]},'$capacity']}},{$inc:{taken:n},$push:{seats:{$each:seats}}});
      if(f){await Booking.updateOne({_id:id},{status:'paid',paymentNote:'M-Pesa'});return}}
    await Booking.updateOne({_id:id},{'mpesa.refund':true})} // money received but no seat
  async function check(b,checkout){
    const q=await call('/mpesa/stkpushquery/v1/query',{CheckoutRequestID:checkout});
    console.log('M-Pesa check',b.ref,q.ResultCode??q.errorCode,q.ResultDesc??q.errorMessage);
    if(String(q.ResultCode)==='0') await settle(b._id,checkout);
    return q}
  app.post('/api/mpesa/pay/:id',rateLimit({windowMs:10*60e3,limit:20}),auth(),async(req,res)=>{
    if(!ready()) return fail(res,503,'M-Pesa is not set up yet');
    const phone=String(req.body.phone).replace(/\D/g,'').replace(/^0/,'254');
    if(!/^254[17]\d{8}$/.test(phone)) return fail(res,400,'Enter a valid Safaricom number');
    await release();
    // One prompt per minute per booking; the seat hold is extended while paying
    const b=await Booking.findOneAndUpdate({_id:req.params.id,user:req.user._id,status:'held',$or:[{'mpesa.at':null},{'mpesa.at':{$lt:new Date(Date.now()-60e3)}}]},{'mpesa.at':new Date(),$max:{expiresAt:new Date(Date.now()+5*60e3)}},{new:true});
    if(!b) return fail(res,409,'A prompt was just sent, or this hold has expired');
    const Amount=env.MPESA_ENV==='production'?Math.ceil(b.total):1; // sandbox charges KES 1 only
    const r=await call('/mpesa/stkpush/v1/processrequest',{TransactionType:'CustomerPayBillOnline',Amount,PartyA:phone,PartyB:env.MPESA_SHORTCODE,PhoneNumber:phone,CallBackURL:env.MPESA_CALLBACK_URL,AccountReference:b.ref,TransactionDesc:'Flight ticket'});
    if(r.ResponseCode!=='0'){console.error('STK push refused:',r.errorMessage||r.ResponseDescription);return fail(res,502,'M-Pesa could not send the prompt. Try again shortly')}
    await Booking.updateOne({_id:b._id},{$push:{'mpesa.checkouts':r.CheckoutRequestID}});
    res.json({ok:true})});
  app.get('/api/mpesa/status/:id',auth(),async(req,res)=>{
    let b=await Booking.findOne({_id:req.params.id,user:req.user._id});
    if(!b) return fail(res,404,'Booking not found');
    let failed,latest=true;
    // Check recent prompts, newest first: the passenger may have paid an earlier one
    for(const id of [...(b.mpesa?.checkouts||[])].reverse().slice(0,3)){
      if(b.mpesa.paidId) break;
      const q=await check(b,id);
      if(latest&&q.ResultCode!==undefined&&!['0','4999'].includes(String(q.ResultCode))) failed=q.ResultDesc;
      latest=false;
      b=await Booking.findById(b._id)}
    res.json({status:b.status,failed,refund:b.mpesa?.refund})});
  // The callback is public, so it is never trusted on its own
  app.post('/api/mpesa/callback',async(req,res)=>{
    const c=req.body?.Body?.stkCallback;
    console.log('M-Pesa callback received',c?.ResultCode,c?.ResultDesc);
    const b=c&&await Booking.findOne({'mpesa.checkouts':String(c.CheckoutRequestID)});
    if(b&&c.ResultCode===0){
      await check(b,String(c.CheckoutRequestID));
      const receipt=c.CallbackMetadata?.Item?.find(i=>i.Name==='MpesaReceiptNumber')?.Value;
      if(receipt) await Booking.updateOne({_id:b._id,'mpesa.paidId':String(c.CheckoutRequestID)},{'mpesa.receipt':String(receipt)})}
    res.json({ResultCode:0,ResultDesc:'Accepted'})});
}
