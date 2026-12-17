import {createServer} from 'node:http';
import site from './dist/server/index.js';
createServer(async(req,res)=>{
 const response=await site.fetch(new Request("http://127.0.0.1:8185"+req.url,{method:req.method}));
 res.writeHead(response.status,Object.fromEntries(response.headers));
 res.end(Buffer.from(await response.arrayBuffer()))
}).listen(8185,'127.0.0.1',()=>console.log('http://127.0.0.1:8185/'));
