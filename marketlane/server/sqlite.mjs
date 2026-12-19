import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {loginDecision,SESSION_MS} from './auth.mjs';
export function sqliteStore(file='marketlane.sqlite'){
 const db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
 db.exec(readFileSync(new URL('../netlify/database/migrations/20261219000100_store.sql',import.meta.url),'utf8').replaceAll('CREATE TABLE ','CREATE TABLE IF NOT EXISTS '));
 const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}};
 return {
  health:()=>db.prepare('SELECT 1').get(),
  signup:(u,t,expires)=>tx(()=>{const r=db.prepare('INSERT OR IGNORE INTO accounts(email,name,password_hash) VALUES(?,?,?)').run(u.email,u.name,u.password_hash);if(!r.changes)return null;db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(t,u.email,expires);return {email:u.email,name:u.name};}),
  login:(email,password,token,now)=>tx(()=>{const account=db.prepare('SELECT * FROM accounts WHERE email=?').get(email);const r=loginDecision(account,password,now);if(r.failed!==undefined)db.prepare('UPDATE accounts SET failed_attempts=?,locked_until=? WHERE email=?').run(r.failed,r.locked,email);if(r.status===200)db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(token,email,now+SESSION_MS);return r;}),
  session:(t,now)=>db.prepare('SELECT a.email,a.name FROM sessions s JOIN accounts a ON a.email=s.email WHERE token_hash=? AND expires_at>?').get(t,now)||null,
  deleteSession:t=>db.prepare('DELETE FROM sessions WHERE token_hash=?').run(t),
  addOrder:(email,o)=>db.prepare('INSERT INTO orders VALUES(?,?,?,?)').run(o.id,email,o.createdAt,JSON.stringify(o)),
  orders:email=>db.prepare('SELECT payload FROM orders WHERE email=? ORDER BY created_at DESC').all(email).map(r=>JSON.parse(r.payload)),
  close:()=>db.close()
 };
}
