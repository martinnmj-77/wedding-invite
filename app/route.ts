import invitation from '../invite.html?raw'
export function GET(){
 return new Response(invitation,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}})
}
