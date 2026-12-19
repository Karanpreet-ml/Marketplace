import {getDatabase} from '@netlify/database';
import {loginDecision,SESSION_MS} from './auth.mjs';
export function postgresStore(){
 const {pool}=getDatabase();
 const transaction=async fn=>{const client=await pool.connect();try{await client.query('BEGIN');const result=await fn(client);await client.query('COMMIT');return result;}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}};
 return {
  health:()=>pool.query('SELECT 1'),
  signup:(u,token,expires)=>transaction(async c=>{
   const {rows}=await c.query('INSERT INTO accounts(email,name,password_hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING email,name',[u.email,u.name,u.password_hash]);
   if(!rows.length)return null;
   await c.query('INSERT INTO sessions VALUES($1,$2,$3)',[token,u.email,expires]);return rows[0];
  }),
  login:(email,password,token,now)=>transaction(async c=>{
   const {rows}=await c.query('SELECT * FROM accounts WHERE email=$1 FOR UPDATE',[email]);
   const result=loginDecision(rows[0],password,now);
   if(result.failed!==undefined)await c.query('UPDATE accounts SET failed_attempts=$1,locked_until=$2 WHERE email=$3',[result.failed,result.locked,email]);
   if(result.status===200)await c.query('INSERT INTO sessions VALUES($1,$2,$3)',[token,email,now+SESSION_MS]);return result;
  }),
  async session(token,now){return (await pool.query('SELECT a.email,a.name FROM sessions s JOIN accounts a ON a.email=s.email WHERE token_hash=$1 AND expires_at>$2',[token,now])).rows[0]??null;},
  deleteSession:token=>pool.query('DELETE FROM sessions WHERE token_hash=$1',[token]),
  addOrder:(email,o)=>pool.query('INSERT INTO orders VALUES($1,$2,$3,$4)',[o.id,email,o.createdAt,JSON.stringify(o)]),
  async orders(email){return (await pool.query('SELECT payload FROM orders WHERE email=$1 ORDER BY created_at DESC',[email])).rows.map(r=>JSON.parse(r.payload));}
 };
}
