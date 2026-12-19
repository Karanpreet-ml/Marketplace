import test from 'node:test';
import assert from 'node:assert/strict';
import {createAPI} from '../server/api.mjs';
import {sqliteStore} from '../server/sqlite.mjs';
import {loginDecision,hashPassword,LOCK_MS} from '../server/auth.mjs';
const store=sqliteStore(':memory:'),api=createAPI(store);
const req=async(path,body,cookie)=>{const response=await api(new Request('https://demo.example/api/'+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})}));return {status:response.status,data:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0],headers:response.headers};};
const signup=async email=>req('signup',{name:'QA User',email,password:'DemoPass!123'});
const login=(email,password='DemoPass!123')=>req('login',{email,password});
test('auth: validation, registration, failed counter, lock on exactly fourth attempt and account isolation',async()=>{
 const blank=await login('','');assert.equal(blank.status,400);assert.ok(blank.data.errors.email);assert.ok(blank.data.errors.password);
 assert.equal((await signup('not-an-email')).status,400);
 const valid=await signup('qa@example.test');assert.equal(valid.status,201);assert.match(valid.headers.get('set-cookie'),/HttpOnly/);assert.match(valid.headers.get('set-cookie'),/Secure/);
 assert.equal((await signup('QA@example.test')).status,409);
 assert.equal((await req('me',undefined,valid.cookie)).data.user.email,'qa@example.test');
 for(let i=1;i<=3;i++){const r=await login('qa@example.test','wrong');assert.equal(r.status,401);assert.equal(r.cookie,undefined);}
 const success=await login('qa@example.test');assert.equal(success.status,200);
 for(let i=1;i<=3;i++)assert.equal((await login('qa@example.test','wrong')).status,401);
 const locked=await login('QA@example.test','wrong');assert.equal(locked.status,423);assert.ok(locked.data.lockedUntil>Date.now());
 assert.equal((await login('qa@example.test')).status,423);
 assert.equal((await signup('other@example.test')).status,201);
 assert.equal((await login('other@example.test')).status,200);
 const unknown=await login('unknown@example.test','wrong');assert.equal(unknown.status,401);
});
test('expired lock permits login and resets counter',()=>{
 const now=1000000,account={name:'QA',email:'qa@example.test',password_hash:hashPassword('good'),failed_attempts:4,locked_until:now-1};
 const success=loginDecision(account,'good',now);assert.equal(success.status,200);assert.equal(success.failed,0);
 const next=loginDecision(account,'wrong',now);assert.equal(next.failed,1);assert.equal(next.locked,0);
 const fourth=loginDecision({...account,failed_attempts:3,locked_until:0},'wrong',now);assert.equal(fourth.locked,now+LOCK_MS);
});
test('catalog, coupons, protected checkout, server pricing, account order history, logout',async()=>{
 assert.equal((await req('health')).status,200);assert.equal((await req('products')).data.length,8);
 const u=await signup('shopper@example.test');
 assert.equal((await req('coupon',{code:'save10'})).data.percent,10);
 assert.equal((await req('coupon',{code:'EXPIRED10'})).status,400);
 assert.equal((await req('coupon',{code:'bad'})).status,400);
 assert.equal((await req('orders',{items:[{id:1,qty:1}],address:'demo'})).status,401);
 assert.equal((await req('orders',{items:[{id:8,qty:1}],address:'demo'},u.cookie)).status,400);
 const created=await req('orders',{items:[{id:4,qty:3,price:1}],coupon:'SAVE10',address:'demo address'},u.cookie);
 assert.equal(created.status,201);assert.equal(created.data.order.subtotal,1497);assert.equal(created.data.order.discount,150);assert.equal(created.data.order.total,1347);
 assert.equal((await req('orders',undefined,u.cookie)).data.orders.length,1);
 const other=await signup('isolated@example.test');assert.equal((await req('orders',undefined,other.cookie)).data.orders.length,0);
 assert.equal((await req('logout',{},u.cookie)).status,200);assert.equal((await req('me',undefined,u.cookie)).status,401);
});
test.after(()=>store.close());
