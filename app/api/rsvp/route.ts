import { env } from 'cloudflare:workers'
export const dynamic='force-dynamic'
const respond=(body:object,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
const clean=(x:unknown)=>typeof x==='string'?x.trim().replace(/[\x00-\x09\x0b-\x1f]/g,' '):''
export async function POST(request:Request){
 if(request.headers.get('sec-fetch-site')==='cross-site')return respond({},403)
 if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return respond({},415)
 const text=await request.text()
 if(text.length>4096)return respond({},413)
 let d
 try{d=JSON.parse(text)}catch{return respond({},400)}
 const receipt=clean(d?.receipt)
 if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(receipt))return respond({},400)
 const db=(env as unknown as {DB:D1Database}).DB
 if(d.withdraw===true){
   await db.prepare('DELETE FROM replies WHERE receipt=?').bind(receipt).run()
   return respond({withdrawn:true})
 }
 const guest=clean(d.guest),contact=clean(d.contact),message=clean(d.message)
 const yes=d.reply==='yes',guests=yes?Number(d.count):0,dietary=yes?clean(d.food):''
 const events=['Mehendi','Sangeet','Haldi','Wedding'].filter(e=>yes&&Array.isArray(d.fest)&&d.fest.includes(e))
 const valid=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)||/^\+?\d{7,15}$/.test(contact.replace(/[ ()-]/g,''))
 if(!guest||guest.length>85||!valid||contact.length>150||(!yes&&d.reply!=='no')||message.length>480||dietary.length>240||
   (yes&&(!events.length||!Number.isInteger(guests)||guests<1||guests>99)))return respond({error:'Check the highlighted details.'},400)
 const row=await db.prepare(`INSERT INTO replies(receipt,guest,contact,attending,guests,celebrations,dietary,message)
 VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(receipt) DO UPDATE SET guest=excluded.guest,contact=excluded.contact,attending=excluded.attending,
 guests=excluded.guests,celebrations=excluded.celebrations,dietary=excluded.dietary,message=excluded.message,submitted=unixepoch() RETURNING id`)
 .bind(receipt,guest,contact,Number(yes),guests,events.join(', '),dietary,message).first()
 return row?respond({saved:true}):respond({},503)
}
