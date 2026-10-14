import assert from 'node:assert/strict'
import postgres from 'postgres'
import { randomUUID, randomBytes, createHash } from 'node:crypto'
const url = process.env.DATABASE_URL
assert(new URL(url).pathname.endsWith('_test'), 'Usá una base separada con nombre terminado en _test')
const db = postgres(url, { ssl: process.env.DATABASE_SSL === 'false' ? false : 'require', max: 1 })
const base = process.env.TEST_APP_URL || 'http://localhost:3000'
const suffix = randomUUID().slice(0,8)
const password = randomBytes(18).toString('base64url')
const users = []
// Los límites de frecuencia persisten entre ejecuciones: se limpian para que la prueba parta de cero (solo en la base _test).
await db`DELETE FROM auth_throttle`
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
  assert.equal((await call('/api/admin/settings',{whatsapp:'1000',panel:'2000',full:'3000',holder:'PRUEBA',bank:'',alias:'TEST.NO.TRANSFERIR',cbu:'',contact_whatsapp:'123'},adminCookie)).status,400,'WhatsApp de contacto inválido')
  assert.equal((await call('/api/admin/settings',{whatsapp:'1000',panel:'2000',full:'3000',holder:'PRUEBA',bank:'PRUEBA',alias:'TEST.NO.TRANSFERIR',cbu:'',contact_whatsapp:'+54 9 11 2345-6789'},adminCookie)).status,200)
  assert.equal((await db`SELECT contact_whatsapp FROM business_settings WHERE id = true`)[0].contact_whatsapp,'5491123456789')
  const registration = await call('/api/auth/register',{email:'client-'+suffix+'@test.invalid',name:'Cliente de prueba',terms:true,password,role:'admin',payment_status:'approved',
    heard:'proveedor',origin:{source:'Aliado',medium:'qr',campaign:'salon-prueba',referrer:'instagram.com',landing:'https://otro.sitio/'}})
  assert.equal(registration.status,201)
  const clientCookie = registration.cookie
  const [client] = await db`SELECT * FROM accounts WHERE email = ${'client-'+suffix+'@test.invalid'}`
  users.push(client.id)
  assert.equal(client.role,'client'); assert.equal(client.payment_status,'draft')
  assert.equal(client.signup_source,'aliado'); assert.equal(client.signup_campaign,'salon-prueba'); assert.equal(client.signup_heard,'proveedor')
  assert.equal(client.signup_landing,null,'solo se guardan rutas del propio sitio')
  assert.equal((await call('/api/admin/settings',{},clientCookie)).status,403)
  // Borrador: antes de pagar ya se puede armar la invitación (editor y subida de fotos), pero no se publica ni hay invitados ni regalos.
  assert.equal((await call('/api/dashboard/invitation',{},clientCookie,'PUT')).status,400)
  const draftView = await fetch(base+'/dashboard/editar',{headers:{Cookie:clientCookie},redirect:'manual'})
  assert.equal(draftView.status,200); assert((await draftView.text()).includes('Es un borrador'))
  const [draftEvent] = await db`SELECT id, slug FROM events WHERE client_id = ${client.id}`
  assert(draftEvent, 'abrir el editor crea el borrador')
  const draftPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
  assert.equal((await fetch(base+'/api/dashboard/media?kind=photo',{method:'POST',headers:{Cookie:clientCookie,'Content-Type':'image/png'},body:draftPng})).status,201)
  const draftSave = await call('/api/dashboard/invitation',{event_name:'Borrador de prueba',event_date:'2027-11-07',venue:'Salón',template_id:'moderno',primary_color:'#d6b978',secondary_color:'#d6b978',max_capacity:'',content:{opening_style:'curtain'}},clientCookie,'PUT')
  assert.equal(draftSave.status,200)
  assert.equal((await fetch(base+'/'+draftEvent.slug)).status,404,'el borrador no se publica')
  assert.equal((await call('/api/guests',undefined,clientCookie,'GET')).status,403)
  assert.equal((await call('/api/gifts',{event_id:draftEvent.id,name:'Antes de pagar'},clientCookie)).status,403)
  assert.equal((await call('/api/checkout',{plan:'full',theme:'boho',opening:'inventada'},clientCookie)).status,400)
  const checkout = await call('/api/checkout',{plan:'full',theme:'boho',opening:'curtain',price:1,payment_status:'approved'},clientCookie)
  assert.equal(checkout.status,200)
  const [ordered] = await db`SELECT quoted_price,payment_status FROM accounts WHERE id = ${client.id}`
  assert.equal(Number(ordered.quoted_price),3000); assert.equal(ordered.payment_status,'pending')
  const [event] = await db`SELECT * FROM events WHERE client_id = ${client.id}`
  assert.equal(event.content.opening_style,'curtain')
  assert.equal(event.id,draftEvent.id,'el pedido usa el borrador existente')
  assert.equal(event.template_id,'boho')
  assert.equal((await fetch(base+'/inv/'+event.slug)).status,404)
  assert.equal((await call('/api/checkout',{reference:'Transferencia de prueba'},clientCookie,'PATCH')).status,200)
  assert.equal((await call('/api/admin/clients/'+client.id,{payment_status:'approved'},adminCookie,'PATCH')).status,200)
  const value = {event_name:'<script>alert(1)</script> & Celebración',event_date:'2027-11-07',venue:'Salón de prueba',template_id:'boho',primary_color:'#647648',secondary_color:'#9a7070',max_capacity:3,content:{opening_style:'stars',message:'Texto <img src=x onerror=alert(1)>',whatsapp:'5491112345678'}}
  assert.equal((await call('/api/dashboard/invitation',value,clientCookie,'PUT')).status,200)
  for (const [path, heading] of [['/dashboard','Editar invitación'], ['/dashboard/editar','Personalizá tu invitación']]) {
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
  const other = await call('/api/auth/register',{email:'other-'+suffix+'@test.invalid',name:'Otro cliente',terms:true,password})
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
  // --- Archivos subidos: validación por contenido, servicio público y uso en la invitación ---
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
  const upload = await fetch(base+'/api/dashboard/media?kind=photo',{method:'POST',headers:{Cookie:clientCookie,'Content-Type':'image/png'},body:png})
  assert.equal(upload.status,201); const uploaded = (await upload.json()).url
  assert(/^\/api\/media\/[0-9a-f-]{36}$/.test(uploaded))
  const served = await fetch(base+uploaded); assert.equal(served.status,200); assert.equal(served.headers.get('content-type'),'image/png')
  const fake = await fetch(base+'/api/dashboard/media?kind=photo',{method:'POST',headers:{Cookie:clientCookie,'Content-Type':'image/png'},body:Buffer.from('<script>alert(1)</script>')})
  assert.equal(fake.status,415)
  assert.equal((await fetch(base+'/api/dashboard/media?kind=photo',{method:'POST',body:png})).status,401)
  assert.equal((await call('/api/dashboard/invitation',{...value,content:{...value.content,photo_url:uploaded}},clientCookie,'PUT')).status,200)
  const og = await fetch(base+'/'+event.slug+'/opengraph-image'); assert.equal(og.status,200); assert.equal(og.headers.get('content-type'),'image/png')

  // --- Seguimiento: la vista de un invitado se cuenta; las vistas previas de WhatsApp no ---
  const personal = '/'+event.slug+'/otro-invitado-'+pendingGuest.data.guest.id.replace(/-/g,'').slice(0,10)
  assert.equal((await fetch(base+personal,{headers:{'User-Agent':'WhatsApp/2.23 A'}})).status,200)
  assert.equal((await fetch(base+personal,{headers:{'User-Agent':'Mozilla/5.0 (iPhone) Safari/604'}})).status,200)
  await new Promise(resolve => setTimeout(resolve, 800))
  const [viewed] = await db`SELECT view_count FROM guests WHERE id = ${pendingGuest.data.guest.id}`
  assert.equal(viewed.view_count,1)
  assert.equal((await call('/api/guests/'+pendingGuest.data.guest.id,{mark:'sent'},clientCookie,'PATCH')).status,200)

  // --- Fecha límite de confirmación ---
  await db`UPDATE events SET content = jsonb_set(content, '{deadline}', '"2000-01-01"') WHERE id = ${event.id}`
  assert.equal((await call('/api/public/rsvp',{...rsvp,submissionKey:randomUUID()})).status,409)
  await db`UPDATE events SET content = content - 'deadline' WHERE id = ${event.id}`

  // --- Recuperación de contraseña y verificación de email ---
  const reset = await call('/api/auth/register',{email:'reset-'+suffix+'@test.invalid',name:'Cliente reset',terms:true,password})
  assert.equal(reset.status,201)
  const [resetAccount] = await db`SELECT id FROM accounts WHERE email = ${'reset-'+suffix+'@test.invalid'}`
  users.push(resetAccount.id)
  const rawToken = randomBytes(24).toString('base64url')
  await db`INSERT INTO auth_tokens(token_hash, account_id, purpose, expires_at) VALUES (${createHash('sha256').update(rawToken).digest('hex')}, ${resetAccount.id}, 'reset', now() + interval '1 hour')`
  assert.equal((await call('/api/auth/forgot',{email:'nadie-'+suffix+'@test.invalid'})).status,200)
  assert.equal((await call('/api/auth/reset',{token:'x'.repeat(30),password:'otraclave123'})).status,400)
  await new Promise(resolve => setTimeout(resolve, 20))
  const changed = await call('/api/auth/reset',{token:rawToken,password:'otraclave123'})
  assert.equal(changed.status,200); assert(changed.cookie?.includes('inv_session'))
  assert.equal((await call('/api/auth/reset',{token:rawToken,password:'otraclave456'})).status,400)
  assert.equal((await call('/api/checkout',{plan:'full',theme:'boho',opening:'envelope'},reset.cookie)).status,401)
  assert.equal((await call('/api/auth/login',{email:'reset-'+suffix+'@test.invalid',password})).status,401)
  assert.equal((await call('/api/auth/login',{email:'reset-'+suffix+'@test.invalid',password:'otraclave123'})).status,200)
  const verifyToken = randomBytes(24).toString('base64url')
  await db`INSERT INTO auth_tokens(token_hash, account_id, purpose, expires_at) VALUES (${createHash('sha256').update(verifyToken).digest('hex')}, ${otherAccount.id}, 'verify', now() + interval '1 hour')`
  const verified = await fetch(base+'/api/auth/verify?token='+verifyToken,{redirect:'manual'}); assert.equal(verified.status,303)
  const [otherRow] = await db`SELECT email_verified_at FROM accounts WHERE id = ${otherAccount.id}`
  assert(otherRow.email_verified_at)

  // --- Límite de intentos: los fallos bloquean la cuenta (no los aciertos) ---
  const victim = 'bloqueo-'+suffix+'@test.invalid'
  let last = 0
  for (let i = 0; i < 10; i++) last = (await call('/api/auth/login',{email:victim,password:'incorrecta'+i})).status
  assert.equal(last,429)

  // --- Ciclo de vida: a los 30 días del evento la invitación se elimina ---
  const secret = process.env.CRON_SECRET
  if (secret) {
    assert.equal((await fetch(base+'/api/cron/lifecycle')).status,401)
    await db`INSERT INTO events(client_id, slug, event_name, event_type, event_date) VALUES (${otherAccount.id}, ${'vencido-'+suffix}, 'Vencido', 'invitation', current_date - 45)`
    const cron = await fetch(base+'/api/cron/lifecycle',{headers:{Authorization:'Bearer '+secret}})
    assert.equal(cron.status,200)
    assert.equal((await db`SELECT id FROM events WHERE client_id = ${otherAccount.id}`).length,0)
    const [reset2] = await db`SELECT payment_status, plan_id FROM accounts WHERE id = ${otherAccount.id}`
    assert.equal(reset2.payment_status,'draft'); assert.equal(reset2.plan_id,null)
  } else console.warn('CRON_SECRET no definido: se omite la prueba del ciclo de vida.')

  // --- Términos obligatorios al registrarse ---
  assert.equal((await call('/api/auth/register',{email:'sin-terminos-'+suffix+'@test.invalid',name:'Sin términos',password})).status,400)
  const [accepted] = await db`SELECT terms_accepted_at FROM accounts WHERE id = ${resetAccount.id}`
  assert(accepted.terms_accepted_at)

  // --- Galería: cantidad, estilo y direcciones válidas ---
  const gallery = [uploaded, uploaded].join('\n')
  assert.equal((await call('/api/dashboard/invitation',{...value,content:{...value.content,gallery,gallery_style:'mosaic',gallery_title:'Antes del gran día'}},clientCookie,'PUT')).status,200)
  const thirteen = Array.from({length:13},(_,i)=>'https://example.com/foto'+i+'.jpg').join('\n')
  assert.equal((await call('/api/dashboard/invitation',{...value,content:{...value.content,gallery:thirteen}},clientCookie,'PUT')).status,400)
  assert.equal((await call('/api/dashboard/invitation',{...value,content:{...value.content,gallery,gallery_style:'inventado'}},clientCookie,'PUT')).status,400)
  assert.equal((await call('/api/dashboard/invitation',{...value,content:{...value.content,gallery:'javascript:alert(1)'}},clientCookie,'PUT')).status,400)

  // --- Foto propia para la apertura Polaroid ---
  assert.equal((await call('/api/dashboard/invitation',{...value,content:{...value.content,opening_style:'polaroid',opening_photo_url:uploaded}},clientCookie,'PUT')).status,200)
  assert.equal((await call('/api/dashboard/invitation',{...value,content:{...value.content,opening_style:'polaroid',opening_photo_url:'javascript:alert(1)'}},clientCookie,'PUT')).status,400)

  // --- Flujo nuevo: se arma la invitación primero y el pedido solo elige el plan ---
  const fresh = await call('/api/auth/register',{email:'fresh-'+suffix+'@test.invalid',name:'Cliente nuevo',terms:true,password})
  assert.equal(fresh.status,201)
  const [freshAccount] = await db`SELECT id FROM accounts WHERE email = ${'fresh-'+suffix+'@test.invalid'}`
  users.push(freshAccount.id)
  assert.equal((await fetch(base+'/dashboard/editar?tema=artdeco&apertura=stars',{headers:{Cookie:fresh.cookie},redirect:'manual'})).status,200)
  const freshSave = await call('/api/dashboard/invitation',{event_name:'Armada antes de pagar',event_date:'2027-12-01',venue:'Quinta',template_id:'moderno',primary_color:'#d6b978',secondary_color:'#d6b978',max_capacity:'',content:{opening_style:'doors'}},fresh.cookie,'PUT')
  assert.equal(freshSave.status,200)
  assert.equal((await call('/api/checkout',{plan:'panel'},fresh.cookie)).status,200)
  const [freshEvent] = await db`SELECT template_id, event_name, event_type, content FROM events WHERE client_id = ${freshAccount.id}`
  assert.equal(freshEvent.template_id,'moderno'); assert.equal(freshEvent.event_name,'Armada antes de pagar')
  assert.equal(freshEvent.event_type,'invitation'); assert.equal(freshEvent.content.opening_style,'doors')
  assert.equal((await db`SELECT count(*)::int AS n FROM events WHERE client_id = ${freshAccount.id}`)[0].n,1)

  // --- Mejora de plan: solo hacia arriba, abonando la diferencia y con aprobación del administrador ---
  await db`UPDATE accounts SET payment_status='approved', plan_id='whatsapp', quoted_price=1000 WHERE id = ${resetAccount.id}`
  const upCookie = (await call('/api/auth/login',{email:'reset-'+suffix+'@test.invalid',password:'otraclave123'})).cookie
  assert(upCookie)
  assert.equal((await call('/api/dashboard/plan',{plan:'whatsapp'},upCookie)).status,409)
  assert.equal((await call('/api/dashboard/plan',{plan:'inventado'},upCookie)).status,400)
  const upgradeRequest = await call('/api/dashboard/plan',{plan:'full'},upCookie)
  assert.equal(upgradeRequest.status,200)
  const [pendingUpgrade] = await db`SELECT upgrade_plan_id, upgrade_price, plan_id FROM accounts WHERE id = ${resetAccount.id}`
  assert.equal(pendingUpgrade.upgrade_plan_id,'full'); assert.equal(Number(pendingUpgrade.upgrade_price),2000); assert.equal(pendingUpgrade.plan_id,'whatsapp')
  assert.equal((await call('/api/dashboard/plan',{reference:'x'},upCookie,'PATCH')).status,400)
  assert.equal((await call('/api/dashboard/plan',{reference:'Transferencia de prueba 123'},upCookie,'PATCH')).status,200)
  assert.equal((await call('/api/dashboard/plan',undefined,upCookie,'DELETE')).status,409)
  assert.equal((await call('/api/admin/clients/'+resetAccount.id+'/upgrade',{action:'approve'},upCookie,'PATCH')).status,403)
  assert.equal((await call('/api/admin/clients/'+resetAccount.id+'/upgrade',{action:'approve'},adminCookie,'PATCH')).status,200)
  const [upgraded] = await db`SELECT plan_id, quoted_price, upgrade_plan_id FROM accounts WHERE id = ${resetAccount.id}`
  assert.equal(upgraded.plan_id,'full'); assert.equal(Number(upgraded.quoted_price),3000); assert.equal(upgraded.upgrade_plan_id,null)
  assert.equal((await call('/api/dashboard/plan',{plan:'panel'},upCookie)).status,409)

  assert.equal((await call('/api/admin/clients/'+client.id,{payment_status:'suspended'},adminCookie,'PATCH')).status,200)
  assert.equal((await fetch(base+'/inv/'+event.slug)).status,404)
  assert.equal((await call('/api/gifts',{event_id:event.id,name:'No permitido'},clientCookie)).status,403)
  assert.equal((await call('/api/public/rsvp',{...rsvp,submissionKey:randomUUID()})).status,404)
  assert.equal((await call('/api/public/gifts?slug='+event.slug,undefined,'','GET')).data.gifts.length,0)
  await db`UPDATE accounts SET payment_status='approved',plan_id='whatsapp' WHERE id=${client.id}`
  assert.equal((await call('/api/gifts',{event_id:event.id,name:'No incluido'},clientCookie)).status,403)
  assert.equal((await call('/api/guests',undefined,clientCookie,'GET')).status,403)
  assert.equal((await call('/api/public/rsvp',{...rsvp,submissionKey:randomUUID()})).status,404)
  console.log('OK: términos, galería, mejora de plan, archivos subidos, seguimiento de invitados, fecha límite, recuperación de contraseña, verificación de email, límite de intentos, ciclo de vida, registro, aislamiento entre clientes, cierre de sesión, precio de servidor, pago, aprobación, editor, HTML seguro, reserva concurrente, RSVP idempotente, capacidad, suspensión y planes.')
} finally {
  if (users.length) await db`DELETE FROM accounts WHERE id IN ${db(users)}`
  await db.end()
}
