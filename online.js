// Online play without any account. The host's browser runs the game; friends' browsers connect
// straight to it (WebRTC, through PeerJS). The join code is part of the host's address.
{
const PREFIX='castle-kaboom-v1-',MAX=12,STALE=8000,opts=window.PEER_OPTIONS||{};
const hex=()=>'k'+[...crypto.getRandomValues(new Uint8Array(8))].map(b=>b.toString(16).padStart(2,'0')).join('');
const fail=code=>Object.assign(new Error(code),{code});
function join(name,asHost){return new Promise((yes,no)=>{
 const me=hex(),people=new Map(),listeners=[],conns=new Set(),peer=asHost?new Peer(PREFIX+name,opts):new Peer(opts);
 let mine={},hub=null,snap=[],timer=0,told=0,sent=0,open=false,over=false;
 const wrap=(id,presence)=>Object.freeze({peer:id,by:null,isMe:id===me,sameTab:id===me,kind:'viewer',guest:false,presence,updatedAt:Date.now()});
 const changed=()=>{snap=[...people.values()].map(v=>v.who);if(!told)told=setTimeout(()=>{told=0;if(!over)listeners.forEach(f=>f({peers:snap}))},60)};
 const put=(id,p)=>{people.set(id,{who:wrap(id,p),at:Date.now()});changed()};
 const good=m=>m&&typeof m==='object'&&typeof m.id==='string'&&/^k[0-9a-f]{16}$/.test(m.id)&&m.id!==me&&m.p&&typeof m.p==='object'&&JSON.stringify(m.p).length<6000;
 const tell=(c,m)=>{try{if(c.open)c.send(m)}catch{}},spread=(m,skip)=>asHost?conns.forEach(c=>c!==skip&&tell(c,m)):hub&&tell(hub,m);
 const flush=()=>{timer=0;sent=Date.now();spread({id:me,p:mine})};
 const drop=id=>{if(people.delete(id)){changed();if(asHost)spread({bye:id})}};
 const stop=()=>{if(over)return;over=true;clearInterval(beat);clearTimeout(late);clearTimeout(timer);try{peer.destroy()}catch{}};
 const alone=()=>{for(const id of [...people.keys()])if(id!==me)people.delete(id);changed()}; // the game sees the host is gone
 const beat=setInterval(()=>{const now=Date.now();if(now-sent>1000)flush();people.forEach((v,id)=>id!==me&&now-v.at>STALE&&drop(id))},500);
 const late=setTimeout(()=>{if(!open){stop();no(fail('timeout'))}},15000);
 const room={name,peers:()=>snap,onPeers(f){listeners.push(f);changed();return()=>listeners.splice(listeners.indexOf(f),1)},async leave(){removeEventListener('pagehide',stop);stop()},
  async presence(patch){mine={...mine,...patch};for(const k in mine)if(mine[k]===null)delete mine[k];put(me,mine);if(!timer&&!over)timer=setTimeout(flush,33)}};
 const done=()=>{if(!open){open=true;clearTimeout(late);yes(room)}};
 addEventListener('pagehide',stop);put(me,mine);
 peer.on('error',e=>{if(!open){stop();no(fail(e.type==='peer-unavailable'?'not_found':e.type==='unavailable-id'?'taken':'offline'))}});
 if(asHost){peer.on('open',done);
  peer.on('connection',c=>{c.on('open',()=>{if(conns.size>=MAX){c.close();return}conns.add(c);people.forEach((v,id)=>tell(c,{id,p:v.who.presence}))});
   c.on('data',m=>{if(!conns.has(c)||!good(m)||(c.who?c.who!==m.id:people.has(m.id)))return;c.who=m.id;put(m.id,m.p);spread(m,c)});
   const gone=()=>{conns.delete(c);if(c.who&&!over)drop(c.who)};c.on('close',gone);c.on('error',gone)});
  // If the matchmaking service blips, current players stay connected; reconnect so new ones can join
  peer.on('disconnected',()=>setTimeout(()=>{if(!over&&peer.disconnected&&!peer.destroyed)try{peer.reconnect()}catch{}},2000))}
 else peer.on('open',()=>{const c=peer.connect(PREFIX+name,{reliable:true,serialization:'json'});
  c.on('open',()=>{hub=c;flush();done()});c.on('close',alone);c.on('error',alone);
  c.on('data',m=>{if(typeof m?.bye==='string'){if(m.bye!==me)drop(m.bye)}else if(good(m))put(m.id,m.p)})});
})}
if(window.Peer&&window.RTCPeerConnection)window.kaboomNet={join};
}
