import {randomUUID} from 'node:crypto';
import {normalizeEmail,validEmail,hashPassword,loginDecision,tokenHash,newToken,SESSION_MS} from './auth.mjs';
import {products,coupons,totals} from '../public/products.js';
const json=(body,status=200,extra={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
const cookie=(token,secure,age)=>'marketlane_session='+token+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+age+(secure?'; Secure':'');
const sessionToken=req=>(req.headers.get('cookie')||'').match(/(?:^|;\s*)marketlane_session=([a-f0-9]{64})(?:;|$)/)?.[1];
export function createAPI(store,{secure=true}={}){
 return async req=>{
  const path=new URL(req.url).pathname.replace(/^\/api\/?/,'').replace(/\/$/,'');
  const method=req.method;
  const origin=req.headers.get('origin');
  if(method==='POST'&&origin&&origin!==new URL(req.url).origin)return json({error:'Invalid origin.'},403);
  const token=sessionToken(req), session=()=>token?store.session(tokenHash(token),Date.now()):null;
  try{
   if(path==='products'&&method==='GET')return json(products);
   if(path==='health'&&method==='GET'){await store.health();return json({status:'ok'});}
   if(path==='me'&&method==='GET'){const user=await session();return user?json({user}):json({user:null},401);}
   if(path==='logout'&&method==='POST'){if(token)await store.deleteSession(tokenHash(token));return json({ok:true},200,{'Set-Cookie':cookie('',secure,0)});}
   if(method==='POST'){
    if(!req.headers.get('content-type')?.startsWith('application/json'))return json({error:'JSON body required.'},415);
    const raw=await req.text();if(raw.length>20000)return json({error:'Request too large.'},413);
    let data;try{data=JSON.parse(raw)}catch{return json({error:'Invalid JSON.'},400);}
    if(!data||typeof data!=='object'||Array.isArray(data))return json({error:'Invalid request.'},400);
    if(path==='signup'||path==='login'){
     const email=normalizeEmail(data.email),password=data.password,name=String(data.name??'').trim();
     const errors={};if(!email)errors.email='Email is required.';else if(!validEmail(email))errors.email='Enter a valid email address.';
     if(typeof password!=='string'||!password)errors.password='Password is required.';else if(password.length>128)errors.password='Password is too long.';
     if(path==='signup'){if(!name||name.length>80)errors.name='Enter your name (1–80 characters).';if(typeof password==='string'&&password.length<8)errors.password='Use at least 8 characters.';}
     if(Object.keys(errors).length)return json({error:'Please check the highlighted fields.',errors},400);
     const fresh=newToken(),hash=tokenHash(fresh);
     if(path==='signup'){
      const user=await store.signup({email,name,password_hash:hashPassword(password)},hash,Date.now()+SESSION_MS);
      if(!user)return json({error:'An account already exists for this email.'},409);
      return json({user},201,{'Set-Cookie':cookie(fresh,secure,SESSION_MS/1000)});
     }
     const result=await store.login(email,password,hash,Date.now());
     return json(result.body,result.status,result.status===200?{'Set-Cookie':cookie(fresh,secure,SESSION_MS/1000)}:{});
    }
    if(path==='coupon'){
     const code=String(data.code??'').trim().toUpperCase();
     if(code==='EXPIRED10')return json({error:'This coupon has expired.'},400);
     return Object.hasOwn(coupons,code)?json({code,percent:coupons[code]}):json({error:'Invalid coupon code.'},400);
    }
    if(path==='orders'){
     const user=await session();if(!user)return json({error:'Please sign in to checkout.'},401);
     if(!Array.isArray(data.items)||!data.items.length||data.items.length>products.length)return json({error:'Your cart is empty or invalid.'},400);
     const items=data.items.map(i=>({id:i?.id,qty:i?.qty}));const seen=new Set();
     for(const item of items){const p=products.find(p=>p.id===item.id);if(!p||seen.has(item.id)||!Number.isInteger(item.qty)||item.qty<1||item.qty>p.stock)return json({error:'An item is unavailable or has an invalid quantity.'},400);seen.add(item.id);}
     const coupon=String(data.coupon??'');if(coupon&&!Object.hasOwn(coupons,coupon))return json({error:'Invalid coupon.'},400);
     const address=String(data.address??'').trim();if(!address||address.length>300)return json({error:'Enter a delivery address (1–300 characters).'},400);
     const order={id:randomUUID(),createdAt:Date.now(),items:items.map(i=>({...i,name:products.find(p=>p.id===i.id).name,price:products.find(p=>p.id===i.id).price})),address,coupon,...totals(items,coupon),status:'Confirmed (demo)'};
     await store.addOrder(user.email,order);return json({order},201);
    }
   }
   if(path==='orders'&&method==='GET'){const user=await session();return user?json({orders:await store.orders(user.email)}):json({error:'Please sign in.'},401);}
   return json({error:'Not found.'},404);
  }catch(error){console.error('API error',error?.code??error?.name);return json({error:'Service unavailable. Please try again.'},503);}
 };
}
