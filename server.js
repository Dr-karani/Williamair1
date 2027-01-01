import express from 'express';import mongoose from 'mongoose';import bcrypt from 'bcryptjs';import jwt from 'jsonwebtoken';import rateLimit from 'express-rate-limit';import crypto from 'node:crypto';
const {JWT_SECRET,ADMIN_EMAIL,ADMIN_PASSWORD,PORT=4000}=process.env;
// Remove hidden characters, spaces, quotes and extra text often added when pasting on a phone
const MONGODB_URI=(process.env.MONGODB_URI||'').replace(/[^\x21-\x7E]|["']/g,'').match(/mongodb(\+srv)?:\/\/.+/i)?.[0].replace(/^mongodb(\+srv)?/i,m=>m.toLowerCase());
if(!MONGODB_URI||!JWT_SECRET) throw new Error('Set MONGODB_URI and JWT_SECRET in .env');
const {Schema,model}=mongoose;
import {LAYOUTS,seatList} from './seats.js';
import mpesaRoutes from './mpesa.js';
const TOWNS=['Nairobi','Isiolo','Marsabit','Mombasa'];
const User=model('User',new Schema({name:{type:String,required:true},email:{type:String,required:true,unique:true,lowercase:true},password:String,role:{type:String,enum:['customer','agent','admin'],default:'customer'},approved:{type:Boolean,default:true}}));
const Flight=model('Flight',new Schema({from:{type:String,enum:TOWNS},to:{type:String,enum:TOWNS},departsAt:{type:Date,required:true},arrivesAt:{type:Date,required:true},price:{type:Number,min:0,required:true},capacity:{type:Number,min:1,required:true},minimum:{type:Number,default:1},taken:{type:Number,default:0},aircraft:{type:String,enum:Object.keys(LAYOUTS),default:'ATR 72'},seats:[String],status:{type:String,enum:['open','confirmed','delayed','cancelled'],default:'open'},notice:String}));
const Booking=model('Booking',new Schema({ref:{type:String,unique:true},flight:{type:Schema.Types.ObjectId,ref:'Flight'},user:{type:Schema.Types.ObjectId,ref:'User'},passengers:[{_id:false,name:String,idNumber:String,seat:String,checkedInAt:Date}],phone:String,total:Number,status:{type:String,enum:['held','paid','cancelled','expired'],default:'held'},expiresAt:Date,paymentNote:String,mpesa:{checkouts:[String],at:Date,paidId:String,receipt:String,refund:Boolean},request:{type:{type:String},note:String}},{timestamps:true}));

const app=express();app.set('trust proxy',1);app.use(express.json({limit:'50kb'}));
const fail=(res,code,error)=>res.status(code).json({error});
const session=u=>({token:jwt.sign({id:u.id},JWT_SECRET,{expiresIn:'8h'}),user:{name:u.name,role:u.role}});
const auth=(...roles)=>async(req,res,next)=>{
  try{const {id}=jwt.verify((req.headers.authorization||'').slice(7),JWT_SECRET);req.user=await User.findById(id)}catch{}
  if(!req.user) return fail(res,401,'Please log in');
  if(roles.length&&!roles.includes(req.user.role)) return fail(res,403,'Not allowed');
  if(!req.user.approved) return fail(res,403,'Your agent account is awaiting approval');
  next()};
app.use('/api/auth',rateLimit({windowMs:15*60e3,limit:30}));
app.post('/api/auth/signup',async(req,res)=>{
  const {name,email,password,role}=req.body;
  if(!name||!email||String(password).length<8) return fail(res,400,'Name, email and a password of 8+ characters are required');
  if(await User.exists({email:String(email).toLowerCase()})) return fail(res,409,'Email already registered');
  const agent=role==='agent';
  const u=await User.create({name,email,password:await bcrypt.hash(String(password),12),role:agent?'agent':'customer',approved:!agent});
  res.json(session(u))});
app.post('/api/auth/login',async(req,res)=>{
  const u=await User.findOne({email:String(req.body.email).toLowerCase()});
  if(!u||!await bcrypt.compare(String(req.body.password),u.password)) return fail(res,401,'Wrong email or password');
  res.json(session(u))});

// Seat holds expire after 30 minutes; each booking is released only once
async function release(){
  let b;while((b=await Booking.findOneAndUpdate({status:'held',expiresAt:{$lt:new Date()}},{status:'expired'})))
    await free(b)}
function free(b){return Flight.updateOne({_id:b.flight},{$inc:{taken:-b.passengers.length},$pull:{seats:{$in:b.passengers.map(p=>p.seat).filter(Boolean)}}})}
app.get('/api/flights',async(req,res)=>{await release();res.json(await Flight.find({departsAt:{$gt:new Date()}}).sort('departsAt'))});
app.post('/api/bookings',auth(),async(req,res)=>{
  await release();
  const {flightId,phone}=req.body;
  const passengers=(Array.isArray(req.body.passengers)?req.body.passengers:[]).map(p=>({name:String(p.name||'').trim(),idNumber:String(p.idNumber||'').trim(),seat:String(p.seat||'')}));
  if(!mongoose.isValidObjectId(flightId)||!phone||!passengers.length||passengers.length>9||passengers.some(p=>!p.name||!p.idNumber)) return fail(res,400,'Complete all passenger details');
  const n=passengers.length;
  const seats=passengers.map(p=>p.seat),flight=await Flight.findById(flightId);
  if(!flight||new Set(seats).size!==n||seats.some(x=>!seatList(flight.aircraft).includes(x))) return fail(res,400,'Choose a valid seat for each passenger');
  // Atomic check and increment prevents overbooking
  const f=await Flight.findOneAndUpdate({_id:flightId,seats:{$nin:seats},status:{$ne:'cancelled'},departsAt:{$gt:new Date()},$expr:{$lte:[{$add:['$taken',n]},'$capacity']}},{$inc:{taken:n},$push:{seats:{$each:seats}}},{new:true});
  if(!f) return fail(res,409,'That seat was just taken. Please choose another');
  try{res.json(await Booking.create({ref:'WA-'+crypto.randomBytes(4).toString('hex').toUpperCase(),flight:f._id,user:req.user._id,passengers,phone,total:n*f.price,expiresAt:new Date(Date.now()+30*60e3)}))}
  catch(e){await free({flight:f._id,passengers});throw e}});
app.get('/api/bookings',auth(),async(req,res)=>{await release();res.json(await Booking.find(req.user.role==='admin'?{}:{user:req.user._id}).populate('flight').populate('user','name role').sort('-createdAt'))});
app.patch('/api/bookings/:id',auth('admin','agent'),async(req,res)=>{
  const mine=req.user.role==='admin'?{}:{user:req.user._id},{status,paymentNote}=req.body;
  let b;
  if(status==='paid') b=await Booking.findOneAndUpdate({_id:req.params.id,status:'held',expiresAt:{$gt:new Date()},...mine},{status,paymentNote:String(paymentNote||'')},{new:true});
  else if(status==='cancelled'&&req.user.role==='admin'){
    b=await Booking.findOneAndUpdate({_id:req.params.id,status:{$in:['held','paid']}},{status});
    if(b) await free(b)}
  b?res.json({ok:true}):fail(res,409,'Booking cannot be changed')});

app.post('/api/flights',auth('admin'),async(req,res)=>{
  const {from,to,departsAt,arrivesAt,price,aircraft,minimum}=req.body;
  const capacity=seatList(aircraft).length;
  if(from===to) return fail(res,400,'Choose two different towns');
  res.json(await Flight.create({from,to,departsAt,arrivesAt,price,capacity,minimum,aircraft}))});
app.patch('/api/flights/:id',auth('admin'),async(req,res)=>{
  await Flight.updateOne({_id:req.params.id},{status:String(req.body.status),notice:String(req.body.notice||'').slice(0,200)},{runValidators:true});res.json({ok:true})});
app.put('/api/flights/:id',auth('admin'),async(req,res)=>{
  const {departsAt,arrivesAt,price,capacity}=req.body;
  if(!(new Date(arrivesAt)>new Date(departsAt))||!(+price>=0)||!(+capacity>=1)) return fail(res,400,'Check the dates, price and seats');
  const f=await Flight.findOneAndUpdate({_id:req.params.id,taken:{$lte:+capacity}},{departsAt,arrivesAt,price,capacity},{runValidators:true});
  f?res.json({ok:true}):fail(res,409,'Seats cannot be fewer than those already booked')});
app.use('/api/lookup',rateLimit({windowMs:15*60e3,limit:10}));
app.post('/api/lookup',async(req,res)=>{
  await release();
  const b=await Booking.findOne({ref:String(req.body.ref).trim().toUpperCase()}).populate('flight');
  const last=String(req.body.lastName).trim().toLowerCase();
  if(!b||!b.passengers.some(p=>p.name.toLowerCase().split(/\s+/).at(-1)===last)) return fail(res,404,'No booking matches those details');
  res.json({ref:b.ref,status:b.status,flight:b.flight,names:b.passengers.map(p=>p.name+' (seat '+(p.seat||'-')+')')})});
app.use(['/api/verify','/api/checkin'],rateLimit({windowMs:15*60e3,limit:200}));
app.get('/api/verify/:ref',async(req,res)=>{
  await release();
  const b=await Booking.findOne({ref:String(req.params.ref)}).populate('flight');
  const p=b?.passengers.find(x=>x.seat===String(req.query.seat));
  if(!p||!b.flight) return fail(res,404,'No such ticket. Do not accept it.');
  let staff=false;
  try{const {id}=jwt.verify((req.headers.authorization||'').slice(7),JWT_SECRET);staff=!!await User.exists({_id:id,role:'admin'})}catch{}
  const {from,to,departsAt,status}=b.flight;
  res.json({from,to,departsAt,status:status==='cancelled'?'cancelled':b.status,checkedInAt:p.checkedInAt,staff,...(staff&&{name:p.name,idNumber:p.idNumber})})});
app.post('/api/checkin',auth('admin'),async(req,res)=>{
  const ref=String(req.body.ref),seat=String(req.body.seat);
  const b=await Booking.findOne({ref}).populate('flight');
  if(!b||b.flight?.status==='cancelled') return fail(res,409,'This ticket cannot be checked in');
  const day=d=>new Date(d).toLocaleDateString('en-CA',{timeZone:'Africa/Nairobi'});
  if(day(b.flight.departsAt)!==day(Date.now())) return fail(res,409,'Check-in is only allowed on the day of departure');
  // Atomic: a seat can only be checked in once
  const r=await Booking.updateOne({_id:b._id,status:'paid',passengers:{$elemMatch:{seat,checkedInAt:null}}},{$set:{'passengers.$.checkedInAt':new Date()}});
  r.modifiedCount?res.json({ok:true}):fail(res,409,'Already checked in, or not paid')});
app.post('/api/bookings/:id/request',auth(),async(req,res)=>{
  const type=req.body.type==='Cancellation'?'Cancellation':'Date change';
  const r=await Booking.updateOne({_id:req.params.id,user:req.user._id,status:{$in:['held','paid']}},{request:{type,note:String(req.body.note||'').slice(0,300)}});
  r.matchedCount?res.json({ok:true}):fail(res,409,'This booking cannot be changed')});
app.delete('/api/bookings/:id/request',auth('admin'),async(req,res)=>{await Booking.updateOne({_id:req.params.id},{$unset:{request:1}});res.json({ok:true})});
app.delete('/api/checkin',auth('admin'),async(req,res)=>{
  const r=await Booking.updateOne({ref:String(req.body.ref),'passengers.seat':String(req.body.seat)},{$unset:{'passengers.$.checkedInAt':1}});
  r.modifiedCount?res.json({ok:true}):fail(res,409,'Nothing to undo')});
mpesaRoutes(app,{Booking,Flight,auth,fail,release});
app.get('/api/agents',auth('admin'),async(req,res)=>res.json(await User.find({role:'agent'}).select('name email approved')));
app.patch('/api/agents/:id',auth('admin'),async(req,res)=>{await User.updateOne({_id:req.params.id,role:'agent'},{approved:!!req.body.approved});res.json({ok:true})});

app.use(express.static('dist'));
app.use((err,req,res,next)=>{console.error(err);fail(res,400,'Request could not be completed')});
await mongoose.connect(MONGODB_URI);
// The ADMIN_EMAIL account is always an admin and uses ADMIN_PASSWORD
if(ADMIN_EMAIL&&ADMIN_PASSWORD)
  await User.findOneAndUpdate({email:ADMIN_EMAIL.trim().toLowerCase()},{$set:{role:'admin',approved:true,password:await bcrypt.hash(ADMIN_PASSWORD,12)},$setOnInsert:{name:'Admin'}},{upsert:true});
app.listen(PORT,()=>console.log('API on '+PORT));
