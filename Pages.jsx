import {useState} from 'react';
import dg from './dangerous-goods.png';
export const TOWNS=['Nairobi','Isiolo','Marsabit','Mombasa'];
export const PAGES=['About Us','Destinations','Our Fleet','Flight Schedule','Find Booking','Dangerous Goods','FAQ','Contact Us'];
const P=({title,children})=><section className="space-y-3"><h2>{title}</h2>{children}</section>;
function Lookup({api,when}){
  const [r,setR]=useState(null),[err,setErr]=useState('');
  const go=async e=>{e.preventDefault();setErr('');setR(null);try{setR(await api('lookup','POST',Object.fromEntries(new FormData(e.target))))}catch(x){setErr(x.message)}};
  return <P title="Find your booking"><form onSubmit={go} className="grid gap-3"><input name="lastName" placeholder="Last name" aria-label="Last name" required/><input name="ref" placeholder="Booking reference" aria-label="Booking reference" required/><button>Find booking</button></form>
    {err&&<p role="alert">{err}</p>}{r&&<p><b>{r.ref}</b> · {r.status}<br/>{r.flight&&`${r.flight.from} to ${r.flight.to}, ${when(r.flight.departsAt)}`}<br/>{r.names.join(', ')}</p>}</P>}
const schedule=[['Friday and Sunday','Nairobi – Isiolo – Marsabit, and return'],['Friday','Isiolo – Mombasa, and return'],['Monday','Nairobi – Isiolo, and return']];
const faq=[['How many passengers can one booking hold?','Up to 9. For larger groups, contact us.'],['How long are seats held?','30 minutes, until payment is confirmed.'],['Where is my booking reference?','Under My bookings after you log in. It starts with WA-.'],['Can I change passenger details?','Contact our customer service team.'],['Do you assist passengers with reduced mobility, or carry pets?','Contact us when you book, before you travel.']];
export default function Pages({page,api,when}){
  if(page==='About Us') return <P title="Our story"><p>William Air is a domestic airline serving the Nairobi, Mombasa, Meru, Isiolo and Marsabit regions with safe, reliable and customer-focused air services, including scheduled passenger flights, cargo, charter and aviation partnerships.</p><p><b>Vision:</b> to be a premier and most preferred regional airline in Sub-Saharan Africa, recognised for safety, reliability and exceptional customer service.</p><p><b>Mission:</b> to connect people and communities through safe, reliable and efficient air transport, with a customer-focused travel experience.</p></P>;
  if(page==='Destinations') return <P title="Where we fly"><p><b>Nairobi – Isiolo – Marsabit:</b> from Jomo Kenyatta International Airport to Isiolo International Airport and Marsabit (Segel) airstrip, serving Meru, Isiolo, Maua, Marsabit, Samburu and Laikipia.</p><p><b>Isiolo – Mombasa:</b> a direct link to the coast for holidays, business and official travel.</p></P>;
  if(page==='Our Fleet') return <P title="Our fleet"><p>ATR 72</p><p>Fokker 50</p></P>;
  if(page==='Flight Schedule') return <P title="Operating days">{schedule.map(([d,r])=><p key={r}><b>{d}</b><br/>{r}</p>)}<p>For confirmed dates, times and fares, see Flights.</p></P>;
  if(page==='Find Booking') return <Lookup api={api} when={when}/>;
  if(page==='Dangerous Goods') return <P title="Dangerous goods"><img src={dg} alt="Banned on board: fireworks, explosives, fuel, flammable liquids, gas and oxygen cylinders, toxic chemicals, radioactive material, paint, thinner, gasoline, alarm-equipped luggage, strong magnets, pepper spray and alcohol above permitted limits. Approval needed for lithium batteries, electronics, mobility aids, medical equipment, sporting equipment and dry ice."/><p>Keep spare lithium batteries and power banks in cabin baggage, with terminals protected. These are examples only. If unsure, contact us before travelling.</p></P>;
  if(page==='FAQ') return <P title="Questions">{faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</P>;
  if(page==='Contact Us') return <P title="Contact us"><p><b>Nairobi:</b> Park Place, Limuru Road, and JKIA Terminal 2</p><p><b>Isiolo:</b> Isiolo International Airport</p><p><b>Meru:</b> Meru Town booking office</p><p>info@flywilliamair.com, or use the WhatsApp button.</p></P>;
  return null}
