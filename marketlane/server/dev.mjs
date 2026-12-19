import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {sqliteStore} from './sqlite.mjs';
import {createAPI} from './api.mjs';
const api=createAPI(sqliteStore(process.env.DB_FILE||'marketlane.sqlite'),{secure:false});
const root=resolve('public'),port=Number(process.env.PORT||3000);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.webp':'image/webp'};
createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,'http://'+req.headers.host);
 if(url.pathname.startsWith('/api/')){
  const chunks=[];for await(const chunk of req)chunks.push(chunk);
  const body=Buffer.concat(chunks);const result=await api(new Request(url,{method:req.method,headers:req.headers,...(['GET','HEAD'].includes(req.method)?{}:{body})}));
  res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()));return;
 }
 const route= ['/', '/login','/register','/cart','/dashboard','/checkout'].includes(url.pathname)||url.pathname.startsWith('/product/'); const file=resolve(root,'.'+(route?'/index.html':url.pathname));if(!file.startsWith(root+'/')){res.writeHead(403);return res.end();}
 try{const data=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(data);}catch{res.writeHead(404);res.end('Not found');}
 }catch{res.writeHead(500);res.end('Server error');}
}).listen(port,'0.0.0.0',()=>console.log('Marketlane running on http://localhost:'+port));
