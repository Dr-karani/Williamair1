import {useState} from 'react';
import logo from './logo.png';
const MAIN=['Home','About Us','Destinations','Our Fleet','Flight Schedule','Blog','Contact Us'];
const MORE=['Find Booking','Dangerous Goods','FAQ'];
const plain='bg-transparent p-0 ';
export function Header({page,go,s,signOut}){
  const [open,setOpen]=useState(false);
  const nav=p=>{setOpen(false);go(p==='Home'?'flights':p)};
  const on=p=>page===p||(p==='Home'&&page==='flights');
  const account=s?[[s.user.role==='admin'?'Dashboard':'My Bookings',()=>nav('bookings')],['Log out',()=>{setOpen(false);signOut()}]]:[['Log in / Agents',()=>nav('account')]];
  return <header className="sticky top-0 z-30 bg-white shadow-md">
    <div className="hidden bg-[#052677] text-sm text-white lg:block"><div className="mx-auto flex max-w-6xl justify-between px-4 py-1.5"><a href="mailto:info@flywilliamair.com">info@flywilliamair.com</a>
      <div className="flex gap-5">{[...MORE.map(p=>[p,()=>nav(p)]),...account].map(([t,f])=><button key={t} onClick={f} className={plain+'text-sm'}>{t}</button>)}</div></div></div>
    <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
      <button onClick={()=>nav('Home')} className={plain}><img src={logo} alt="William Air home" className="w-44 lg:w-52"/></button>
      <nav className="hidden gap-5 lg:flex">{MAIN.map(p=><button key={p} onClick={()=>nav(p)} className={plain+'rounded-none border-b-2 py-2 text-sm text-[#052677] '+(on(p)?'border-[#EBF32C] font-bold':'border-transparent')}>{p}</button>)}</nav>
      <button aria-label="Menu" aria-expanded={open} onClick={()=>setOpen(!open)} className={plain+'text-3xl text-[#052677] lg:hidden'}>{open?'✕':'☰'}</button>
    </div>
    {open&&<nav className="max-h-[75vh] overflow-y-auto border-t border-slate-200 px-4 pb-4 lg:hidden">{[...[...MAIN,...MORE].map(p=>[p,()=>nav(p)]),...account].map(([t,f])=><button key={t} onClick={f} className={plain+'block w-full rounded-none border-b border-slate-100 py-3 text-left text-[#052677]'}>{t}</button>)}</nav>}
  </header>}
export function Footer({go}){
  const col=(t,list)=><div><h3 className="mb-3 font-bold text-[#EBF32C]">{t}</h3>{list.map(p=><button key={p} onClick={()=>go(p)} className={plain+'block py-1 text-left font-normal'}>{p}</button>)}</div>;
  return <footer className="no-print border-t-4 border-[#EBF32C] bg-[#031646] text-white">
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
      <div><img src={logo} alt="William Air" className="w-52 rounded bg-white p-3"/><p className="mt-3 text-sm opacity-80">Connecting Nairobi, Isiolo, Marsabit and Mombasa with safe, reliable, customer-focused air services.</p></div>
      {col('Company',['About Us','Our Fleet','Destinations','Blog'])}
      {col('Travel',['Flight Schedule','Find Booking','Dangerous Goods','FAQ'])}
      <div className="text-sm"><h3 className="mb-3 text-base font-bold text-[#EBF32C]">Visit us</h3><p>Park Place, Limuru Road, Nairobi<br/>JKIA Terminal 2<br/>Isiolo International Airport<br/>Meru Town booking office</p><a className="mt-2 block underline" href="mailto:info@flywilliamair.com">info@flywilliamair.com</a></div>
    </div><p className="border-t border-white/15 py-4 text-center text-sm opacity-70">© {new Date().getFullYear()} William Air. Expand Your Horizons.</p></footer>}
