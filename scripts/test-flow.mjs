import assert from 'node:assert/strict'
import postgres from 'postgres'
import { randomUUID, randomBytes } from 'node:crypto'
const url = process.env.DATABASE_URL
assert(new URL(url).pathname.endsWith('_test'), 'Usá una base separada con nombre terminado en _test')
const db = postgres(url, { ssl: process.env.DATABASE_SSL === 'false' ? false : 'require', max: 1 })
const base = process.env.TEST_APP_URL || 'http://localhost:3000'
const suffix = randomUUID().slice(0,8)
const password = randomBytes(18).toString('base64url')
const users = []
async function call(path, body, cookie='', method='POST') {
  const response = await fetch(base+path, { method, headers: { 'Content-Type':'application/json', ...(cookie ? { Cookie:cookie } : {}) }, ...(method === 'GET' ? {} : { body:JSON.stringify(body) }), redirect:'manual' })
  const data = await response.json().catch(()=>null)
  return { status:response.status, data, cookie:response.headers.get('set-cookie')?.split(';')[0] }
}
try {
  const email = 'admin-'+suffix+'@test.invalid'
  const [admin] = await db`INSERT INTO accounts(email,password_hash,role) VALUES (${email},crypt(${password},gen_salt('bf',4)),'admin') RETURNING id`
  users.push(admin.id)
  const login = await call('/api/auth/login',{email,password})
  assert.equal(login.status,200); assert(login.cookie?.includes('inv_session'))
  const adminCookie = login.cookie
  const settings = await call('/api/admin/settings',{whatsapp:'1000',panel:'2000',full:'3000',holder:'PRUEBA',bank:'PRUEBA',alias:'TEST.NO.TRANSFERIR',cbu:''},adminCookie)
  assert.equal(settings.status,200)
  const registration = await call('/api/auth/register',{email:'client-'+suffix+'@test.invalid',name:'Cliente de prueba',password,role:'admin',payment_status:'approved'})
  assert.equal(registration.status,201)
  const clientCookie = registration.cookie
  const [client] = await db`SELECT * FROM accounts WHERE email = ${'client-'+suffix+'@test.invalid'}`
  users.push(client.id)
  assert.equal(client.role,'client'); assert.equal(client.payment_status,'draft')
  assert.equal((await call('/api/admin/settings',{},clientCookie)).status,403)
  assert.equal((await call('/api/dashboard/invitation',{},clientCookie,'PUT')).status,403)
  assert.equal((await call('/api/checkout',{plan:'full',theme:'boho',opening:'inventada'},clientCookie)).status,400)
  const checkout = await call('/api/checkout',{plan:'full',theme:'boho',opening:'curtain',price:1,payment_status:'approved'},clientCookie)
  assert.equal(checkout.status,200)
  const [ordered] = await db`SELECT quoted_price,payment_status FROM accounts WHERE id = ${client.id}`
  assert.equal(Number(ordered.quoted_price),3000); assert.equal(ordered.payment_status,'pending')
  const [event] = await db`SELECT * FROM events WHERE client_id = ${client.id}`
  assert.equal(event.content.opening_style,'curtain')
  assert.equal((await fetch(base+'/inv/'+event.slug)).status,404)
  assert.equal((await call('/api/checkout',{reference:'Transferencia de prueba'},clientCookie,'PATCH')).status,200)
  assert.equal((await call('/api/admin/clients/'+client.id,{payment_status:'approved'},adminCookie,'PATCH')).status,200)
  const value = {event_name:'<script>alert(1)</script> & Celebración',event_date:'2027-11-07',venue:'Salón de prueba',template_id:'boho',primary_color:'#647648',secondary_color:'#9a7070',max_capacity:3,content:{opening_style:'stars',message:'Texto <img src=x onerror=alert(1)>',whatsapp:'5491112345678'}}
  assert.equal((await call('/api/dashboard/invitation',value,clientCookie,'PUT')).status,200)
  for (const [path, heading] of [['/dashboard','Editar mi invitación'], ['/dashboard/editar','Editá tu invitación']]) {
    const view = await fetch(base+path,{headers:{Cookie:clientCookie},redirect:'manual'})
    assert.equal(view.status,200,path+' debe abrir con una fecha guardada')
    assert((await view.text()).includes(heading),path+' debe renderizar el panel sin errores')
  }
  const page = await fetch(base+'/inv/'+event.slug); assert.equal(page.status,200)
  const html = await page.text(); assert(!html.includes('<script>alert(1)</script>'))
  assert.equal((await call('/api/dashboard/invitation',{...value,content:{map_url:'javascript:alert(1)'}},clientCookie,'PUT')).status,400)
  assert.equal((await call('/api/dashboard/invitation',{...value,content:{opening_style:'inventada'}},clientCookie,'PUT')).status,400)
  const gift = await call('/api/gifts',{event_id:event.id,name:'Regalo de prueba',store_url:'https://example.com'},clientCookie)
  assert.equal(gift.status,201)
  const reserves = await Promise.all([1,2].map(n=>call('/api/public/gifts',{slug:event.slug,giftId:gift.data.gift.id,reservedBy:'Invitado '+n})))
  assert.deepEqual(reserves.map(r=>r.status).sort(),[201,409])
  const key = randomUUID()
  const rsvp = {slug:event.slug,name:'Invitado',status:'confirmed',partySize:2,submissionKey:key}
  assert.equal((await call('/api/public/rsvp',rsvp)).status,201)
  assert.equal((await call('/api/public/rsvp',rsvp)).status,201)
  const [count] = await db`SELECT count(*)::int total FROM guests WHERE event_id = ${event.id}`
  assert.equal(count.total,1)
  assert.equal((await call('/api/public/rsvp',{...rsvp,submissionKey:randomUUID()})).status,409)
  const pendingGuest = await call('/api/guests',{event_id:event.id,name:'Otro invitado'},clientCookie)
  assert.equal(pendingGuest.status,201)
  await db`UPDATE guests SET party_size=2 WHERE id=${pendingGuest.data.guest.id}`
  assert.equal((await call('/api/guests/'+pendingGuest.data.guest.id,{rsvp_status:'confirmed'},clientCookie,'PATCH')).status,409)
  const other = await call('/api/auth/register',{email:'other-'+suffix+'@test.invalid',name:'Otro cliente',password})
  assert.equal(other.status,201)
  const [otherAccount] = await db`SELECT id FROM accounts WHERE email=${'other-'+suffix+'@test.invalid'}`
  users.push(otherAccount.id)
  await db`UPDATE accounts SET payment_status='approved',plan_id='full' WHERE id=${otherAccount.id}`
  assert.equal((await call('/api/gifts',{event_id:event.id,name:'Ajeno'},other.cookie)).status,404)
  assert.equal((await call('/api/gifts/'+gift.data.gift.id,{status:'delivered'},other.cookie,'PATCH')).status,404)
  assert.equal((await call('/api/guests',undefined,other.cookie,'GET')).data.guests.length,0)
  assert.equal((await call('/api/guests/'+pendingGuest.data.guest.id,{rsvp_status:'declined'},other.cookie,'PATCH')).status,409)
  const signout = await call('/api/auth/signout',{},other.cookie)
  assert.equal(signout.status,303); assert.equal(signout.cookie,'inv_session=')
  assert.equal((await fetch(base+'/api/auth/signout',{redirect:'manual'})).status,405)
  assert.equal((await call('/api/admin/clients/'+client.id,{payment_status:'suspended'},adminCookie,'PATCH')).status,200)
  assert.equal((await fetch(base+'/inv/'+event.slug)).status,404)
  assert.equal((await call('/api/gifts',{event_id:event.id,name:'No permitido'},clientCookie)).status,403)
  assert.equal((await call('/api/public/rsvp',{...rsvp,submissionKey:randomUUID()})).status,404)
  assert.equal((await call('/api/public/gifts?slug='+event.slug,undefined,'','GET')).data.gifts.length,0)
  await db`UPDATE accounts SET payment_status='approved',plan_id='whatsapp' WHERE id=${client.id}`
  assert.equal((await call('/api/gifts',{event_id:event.id,name:'No incluido'},clientCookie)).status,403)
  assert.equal((await call('/api/guests',undefined,clientCookie,'GET')).status,403)
  assert.equal((await call('/api/public/rsvp',{...rsvp,submissionKey:randomUUID()})).status,404)
  console.log('OK: registro, aislamiento entre clientes, cierre de sesión, precio de servidor, pago, aprobación, editor, HTML seguro, reserva concurrente, RSVP idempotente, capacidad, suspensión y planes.')
} finally {
  if (users.length) await db`DELETE FROM accounts WHERE id IN ${db(users)}`
  await db.end()
}
