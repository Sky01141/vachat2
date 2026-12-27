import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {WebSocketServer} from 'ws';
const {PORT=8000,GOOGLE_CLIENT_ID='',TURN_URL,TURN_USERNAME,TURN_CREDENTIAL}=process.env;
const ice=[{urls:'stun:stun.l.google.com:19302'}];
if(TURN_URL)ice.push({urls:TURN_URL,username:TURN_USERNAME,credential:TURN_CREDENTIAL});
const files={'/':['index.html','text/html'],'/net.js':['net.js','text/javascript']};
const json=(res,code,data)=>res.writeHead(code,{'content-type':'application/json'}).end(JSON.stringify(data));
const server=http.createServer(async(req,res)=>{
  try{
    const path=req.url.split('?')[0];
    if(path==='/config')return json(res,200,{googleClientId:GOOGLE_CLIENT_ID,ice});
    if(path==='/auth'&&req.method==='POST'){
      let body='';for await(const c of req){body+=c;if(body.length>5000)return json(res,413,{})}
      const r=await fetch('https://oauth2.googleapis.com/tokeninfo?id_token='+encodeURIComponent(body));
      const t=await r.json();
      if(!r.ok||!GOOGLE_CLIENT_ID||t.aud!==GOOGLE_CLIENT_ID)return json(res,401,{});
      return json(res,200,{name:t.name});
    }
    const f=files[path];if(!f)return res.writeHead(404).end();
    res.writeHead(200,{'content-type':f[1]+';charset=utf-8'}).end(await readFile(new URL('./public/'+f[0],import.meta.url)));
  }catch(e){console.error(e.message);if(!res.headersSent)json(res,500,{})}
});
const rooms=new Map(), send=(ws,m)=>ws.readyState===1&&ws.send(JSON.stringify(m));
new WebSocketServer({server,maxPayload:64*1024}).on('connection',ws=>{
  let code=null,count=0;ws.alive=true;
  const timer=setInterval(()=>count=0,10000);
  ws.on('pong',()=>ws.alive=true);ws.on('error',()=>{});
  ws.on('message',data=>{
    if(++count>200)return ws.close(1008);
    let m;try{m=JSON.parse(data)}catch{return}
    if(m?.type==='join'&&!code){
      if(!/^[A-Z2-9]{6}$/.test(m.room))return send(ws,{type:'error',text:'ルームコードが正しくありません'});
      const room=rooms.get(m.room)??new Set();
      if(room.size>=2)return send(ws,{type:'error',text:'ルームが満員です'});
      const other=[...room][0];room.add(ws);rooms.set(m.room,room);code=m.room;
      if(other){send(other,{type:'peer',initiator:false});send(ws,{type:'peer',initiator:true})}
    }else if(m?.type==='signal'&&code)for(const p of rooms.get(code))if(p!==ws)send(p,m);
  });
  ws.on('close',()=>{
    clearInterval(timer);const room=rooms.get(code);if(!room)return;
    room.delete(ws);for(const p of room)send(p,{type:'left'});
    if(!room.size)rooms.delete(code);
  });
  ws.beat=()=>{if(!ws.alive)return ws.terminate();ws.alive=false;ws.ping()};
}).on('connection',function(){if(!this.timer)this.timer=setInterval(()=>this.clients.forEach(c=>c.beat()),30000)});
server.listen(PORT,()=>console.log('http://localhost:'+PORT));
