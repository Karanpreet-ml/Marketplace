import {randomBytes,scryptSync,timingSafeEqual,createHash} from 'node:crypto';
export const LOCK_AFTER=4, LOCK_MS=15*60*1000, SESSION_MS=24*60*60*1000;
export const normalizeEmail=e=>String(e??'').trim().toLowerCase();
export const validEmail=e=>e.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export function hashPassword(password,salt=randomBytes(16).toString('hex')){
 return salt+':'+scryptSync(password,salt,64).toString('hex');
}
export function matches(password,hash){
 const [salt,expected]=hash.split(':');
 return timingSafeEqual(Buffer.from(expected,'hex'),Buffer.from(hashPassword(password,salt).split(':')[1],'hex'));
}
export const tokenHash=t=>createHash('sha256').update(t).digest('hex');
export const newToken=()=>randomBytes(32).toString('hex');
const dummyHash=hashPassword('not-an-account','00000000000000000000000000000000');
export function loginDecision(account,password,now=Date.now()){
 if(!account){matches(password,dummyHash);return {status:401,body:{error:'Invalid email or password.'}};}
 if(Number(account.locked_until)>now)return {status:423,body:{error:'Account temporarily locked after 4 failed attempts. Try again in 15 minutes.',lockedUntil:Number(account.locked_until)}};
 const previous=Number(account.locked_until)>0?0:Number(account.failed_attempts);
 if(matches(password,account.password_hash))return {status:200,failed:0,locked:0,body:{user:{name:account.name,email:account.email}}};
 const failed=previous+1,locked=failed>=LOCK_AFTER?now+LOCK_MS:0;
 return {status:locked?423:401,failed,locked,body:{error:locked?'Account temporarily locked after 4 failed attempts. Try again in 15 minutes.':'Invalid email or password.',...(locked?{lockedUntil:locked}:{})}};
}
