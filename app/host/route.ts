import {env} from 'cloudflare:workers'
import {getChatGPTUser,chatGPTSignInPath,chatGPTSignOutPath} from '../chatgpt-auth'
export const dynamic='force-dynamic'
const settings=()=>env as unknown as {DB:D1Database,HOST_EMAIL?:string}
const escape=(s:unknown)=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const page=(s:string,status=200)=>new Response(`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Wedding host book</title>
<style>body{margin:32px auto;padding:0 18px 70px;max-width:780px;background:#faf3e5;color:#113f3a;font:17px/1.5 system-ui}h1,h2,h3{font:normal 2.3em Georgia;margin-bottom:12px}h2{font-size:1.75em}h3{font-size:1.45em;margin:0}article{background:#fffdf8;border:1px solid #dac7a7;padding:20px;margin:14px 0;border-radius:10px;overflow-wrap:anywhere}p{white-space:pre-line;margin:8px 0}button,a{display:inline-block;background:#103f3c;color:#fff7df;padding:12px 18px;border:none;font:inherit;border-radius:24px;text-decoration:none;margin:5px 4px 5px 0}nav{display:flex;flex-wrap:wrap}small{color:#695031}</style>
<h1>Wedding host book</h1>${s}</html>`,{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"}})
async function denied(){
 const user=await getChatGPTUser()
 if(!user)return page(`<p>Sign in with the host’s ChatGPT account to manage RSVPs and wishes.</p><a target="_top" href="${chatGPTSignInPath('/host')}">Sign in with ChatGPT</a>`)
 if(!settings().HOST_EMAIL||user.email.trim().toLowerCase()!==settings().HOST_EMAIL?.toLowerCase())return page(`<p>This account has no host access.</p><a target="_top" href="${chatGPTSignOutPath('/host')}">Switch account</a>`,403)
}
export async function GET(req:Request){
 const stop=await denied();if(stop)return stop
 const url=new URL(req.url),db=settings().DB
 const wishes=url.searchParams.has('wishes'),n=Math.min(100000,Math.max(0,parseInt(url.searchParams.get('p')||'0')||0))
 const nav=`<nav><a href="/host">RSVPs</a><a href="/host?wishes=1">Pond wishes</a><a target="_top" href="${chatGPTSignOutPath('/host')}">Sign out</a></nav>`
 const query=wishes?'SELECT id,note,sender,hidden FROM wishes ORDER BY id DESC':'SELECT guest,contact,attending,guests,celebrations,dietary,message FROM replies ORDER BY submitted DESC,id DESC'
 const {results}=await db.prepare(query+' LIMIT 41 OFFSET ?').bind(n*40).all()
 const base=wishes?'?wishes=1&':'?'
 let intro='<h2>Pond wishes</h2><p>Hidden wishes stay in this book. Restore them here at any time.</p>'
 if(!wishes){
  const totals=await db.prepare("SELECT COUNT(*) AS replies,COALESCE(SUM(guests),0) AS guests,COALESCE(SUM(1-attending),0) AS declines FROM replies").first()
  const counts=await Promise.all(['Mehendi','Sangeet','Haldi','Wedding'].map(async event=>event+' '+await db.prepare("SELECT COALESCE(SUM(guests),0) AS seats FROM replies WHERE instr(celebrations,?)>0").bind(event).first('seats')))
  intro=`<h2>${totals?.guests} attending</h2><p>${totals?.replies} replies · ${totals?.declines} declines</p><p>${counts.join(' · ')}</p>`
 }
 return page(nav+intro+(results.length?results.slice(0,40).map(r=>wishes?
 `<article><h3>${escape(r.sender||'Anonymous')}</h3><p>${escape(r.note)}</p><small>${r.hidden?'Hidden':'Public'}</small><form method="post"><input type="hidden" name="id" value="${Number(r.id)}"><button name="hide" value="${r.hidden?0:1}">${r.hidden?'Restore to pond':'Hide from pond'}</button></form></article>`:
 `<article><h3>${escape(r.guest)}</h3><p>${escape(r.contact)}</p><b>${r.attending?'Attending · '+Number(r.guests):'Declined'}</b><p>${escape(r.celebrations)}</p>${r.dietary?'<p>Dietary needs · '+escape(r.dietary)+'</p>':''}<p>${escape(r.message)}</p></article>`).join(''):'<p>No entries yet.</p>')+
 (n?'<a href="'+base+'p='+(n-1)+'">Newer</a>':'')+(results.length>40?'<a href="'+base+'p='+(n+1)+'">Older</a>':''))
}
export async function POST(req:Request){
 const stop=await denied();if(stop)return stop
 if(req.headers.get('origin')!==new URL(req.url).origin)return page('Open the host book first.',403)
 const f=await req.formData(),id=Number(f.get('id')),hide=f.get('hide')
 if(!Number.isSafeInteger(id)||!['1','0'].includes(String(hide)))return page('Invalid entry.',400)
 await settings().DB.prepare('UPDATE wishes SET hidden=? WHERE id=?').bind(Number(hide),id).run()
 return new Response(null,{status:303,headers:{Location:'/host'+new URL(req.url).search,'Cache-Control':'no-store'}})
}
