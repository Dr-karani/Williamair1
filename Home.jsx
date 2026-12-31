import {useEffect,useState} from 'react';
import atr from './atr.jpg';import fokker from './fokker.jpg';import isiolo from './isiolo.jpg';import nairobi from './nairobi.jpg';import mombasa from './mombasa.jpg';import aerial from './aerial.jpg';import plane from './atr-cutout.png';
const slides=[[null,'Your Journey. Our Priority.','Flights linking Nairobi, Isiolo, Marsabit and Mombasa.'],[aerial,'Expand Your Horizons.','Fly over the distance and arrive ready for the day.'],[isiolo,'The north is closer.','Isiolo International Airport, gateway to northern Kenya.']];
const wrap='mx-auto max-w-6xl px-4 py-14';
const title='mb-6 text-3xl font-bold text-[#052677] [font-family:Tinos,serif]';
export function Hero(){
  const [i,setI]=useState(0);
  useEffect(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const t=setInterval(()=>setI(n=>(n+1)%slides.length),6000);return()=>clearInterval(t)},[]);
  return <div className="no-print">
    <section className="relative grid min-h-[560px] items-end overflow-hidden bg-[#052677] text-white">
      {slides.map(([src],n)=>{const C=src?'img':'div';return <C key={n} {...(src?{src,alt:''}:{})} className={(src?'':'bg-gradient-to-b from-[#1c5fc0] to-[#8fc0ee] ')+'absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 '+(n===i?'opacity-100':'opacity-0')}/>})}
      <div className="absolute inset-0 bg-gradient-to-t from-[#031646] via-[#031646]/55 to-transparent"/>
      {i===0&&<img src={plane} alt="" className="fly absolute top-6 right-[4%] w-[88%] max-w-3xl"/>}
      <div className="relative mx-auto w-full max-w-6xl px-4 pb-12">
        <h1 className="max-w-xl text-5xl leading-tight font-bold [font-family:Tinos,serif] md:text-7xl">{slides[i][1]}</h1>
        <p className="mt-3 max-w-md text-lg">{slides[i][2]}</p>
        <a href="#book" className="mt-6 inline-block rounded bg-[#EBF32C] px-7 py-3 font-bold text-[#052677]">Book your flight</a>
        <div className="mt-6 flex gap-2">{slides.map((_,n)=><button key={n} aria-label={'Slide '+(n+1)} onClick={()=>setI(n)} className={'h-1.5 w-10 p-0 '+(n===i?'bg-[#EBF32C]':'bg-white/40')}/>)}</div>
      </div>
    </section>
    <aside className="bg-[#EBF32C] px-4 py-5 text-center text-[#052677]"><b className="text-xl [font-family:Tinos,serif]">Special offers: coming soon</b><br/>Watch this space for fare deals.</aside>
  </div>}
const places=[[nairobi,'Nairobi','Depart from Jomo Kenyatta International Airport.'],[isiolo,'Isiolo','Your link to Meru, Samburu and the north.'],[mombasa,'Mombasa','Holidays and business on the coast.']];
const why=[['Simple booking','Reserve up to 9 seats with one reference.'],['Regional focus','Routes that connect counties, commerce and families.'],['Real people','Message our team on WhatsApp.']];
export function Extras(){
  return <div className="no-print">
    <section className={wrap}><h2 className={title}>Where will you go?</h2><div className="grid gap-5 md:grid-cols-3">{places.map(([src,n,t])=><figure key={n} className="overflow-hidden rounded-lg bg-white shadow-lg"><img src={src} alt={n+' airport'} loading="lazy" className="h-56 w-full object-cover"/><figcaption className="p-4"><b className="text-xl text-[#052677]">{n}</b><br/>{t}</figcaption></figure>)}</div></section>
    <section className="bg-[#052677] text-white"><div className={wrap}><h2 className="mb-6 text-3xl font-bold [font-family:Tinos,serif]">Our fleet</h2><div className="grid gap-6 md:grid-cols-2">{[[atr,'ATR 72'],[fokker,'Fokker 50']].map(([src,n])=><figure key={n}><img src={src} alt={n} loading="lazy" className="h-64 w-full rounded-lg object-cover"/><figcaption className="mt-2"><b className="text-xl text-[#EBF32C]">{n}</b></figcaption></figure>)}</div></div></section>
    <section className={wrap}><h2 className={title}>Why fly William Air</h2><div className="grid gap-6 md:grid-cols-3">{why.map(([a,b])=><div key={a} className="border-t-4 border-[#EBF32C] pt-3"><b className="text-lg text-[#052677]">{a}</b><p>{b}</p></div>)}</div></section>
    <section className="bg-white"><div className={wrap+' text-center'}><h2 className={title}>Flown with us?</h2><p>Tell us how it went. Genuine passenger reviews will appear here.</p><a className="mt-4 inline-block rounded border-2 border-[#052677] px-6 py-2 font-bold text-[#052677]" href="mailto:info@flywilliamair.com?subject=My%20William%20Air%20review">Share your experience</a></div></section>
  </div>}
