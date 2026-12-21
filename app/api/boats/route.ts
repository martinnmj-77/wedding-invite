import {env} from 'cloudflare:workers'
const db=()=> (env as unknown as {DB:D1Database}).DB
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
export const dynamic='force-dynamic'
export async function GET(request:Request){
 const page=Number(new URL(request.url).searchParams.get('page')||0)
 if(!Number.isSafeInteger(page)||page<0||page>100000)return json({error:'Invalid page'},400)
 const [items,total]=await db().batch([
   db().prepare('SELECT id,sender,note FROM wishes WHERE hidden=0 ORDER BY id DESC LIMIT 12 OFFSET ?').bind(page*12),
   db().prepare('SELECT count(*) AS n FROM wishes WHERE hidden=0')
 ])
 return json({boats:items.results,total:total.results[0].n})
}
export async function POST(request:Request){
 if(request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Open the invitation first.'},403)
 if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return json({},415)
 if(Number(request.headers.get('content-length'))>4096)return json({},413)
 const data=await request.json().catch(()=>null) as {sender?:unknown,note?:unknown,receipt?:unknown}|null
 const clean=(s:unknown)=>typeof s==='string'?s.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim():''
 const sender=data?.anonymous===true?'':clean(data?.sender).replace(/\s+/g,' '),note=clean(data?.note),receipt=clean(data?.receipt)
 if((!sender&&data?.anonymous!==true)||!note||note.length>360||sender.length>48||!/^[a-f0-9-]{36}$/.test(receipt))return json({error:'Please check your name and note.'},400)
 const results=await db().batch([
   db().prepare('INSERT INTO wishes(receipt,sender,note) VALUES(?,?,?) ON CONFLICT(receipt) DO NOTHING').bind(receipt,sender,note),
   db().prepare('SELECT id,sender,note FROM wishes WHERE receipt=?').bind(receipt)
 ])
 return json(results[1].results[0],201)
}
