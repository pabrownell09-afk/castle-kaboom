// Phones as controllers. The game computer waits at an address made from a random code (shown as a QR code);
// each phone connects straight to it (WebRTC, through PeerJS). phone.html is the other end.
{
const PREFIX='castle-kaboom-pad-v1-',MAX=8;
// on.data(link, message) and on.gone(link); a link is one phone's connection, with link.tell(message)
function open(code,on){let peer,over=false,tries=0;const links=new Set();
 // Moves travel on a second, fast lane that never waits for a lost message. Both ends open it under the same number
 const fast=(c,link)=>{try{const f=c.peerConnection.createDataChannel('fast',{negotiated:true,id:100,ordered:false,maxRetransmits:0});f.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(links.has(link)&&m&&typeof m==='object')on.data(link,m)}}catch{}};
 const start=()=>{if(over)return;peer=new Peer(PREFIX+code,window.PEER_OPTIONS||{});let up=false;
  peer.on('open',()=>{up=true;tries=0;on.ready()});
  peer.on('connection',c=>{const link={tell(m){try{if(c.open)c.send(m)}catch{}},close(){try{c.close()}catch{}}};
   c.on('open',()=>{if(links.size>=MAX)return c.close();links.add(link);fast(c,link)});c.on('data',m=>{if(links.has(link)&&m&&typeof m==='object')on.data(link,m)});
   const gone=()=>{if(links.delete(link)&&!over)on.gone(link)};c.on('close',gone);c.on('error',gone)});
  peer.on('disconnected',()=>setTimeout(()=>{if(!over&&up&&peer.disconnected&&!peer.destroyed)try{peer.reconnect()}catch{}},2000));
  peer.on('error',()=>{if(up||over)return;try{peer.destroy()}catch{}if(++tries<8)setTimeout(start,1500);else on.failed()})};
 addEventListener('pagehide',()=>{over=true;try{peer.destroy()}catch{}});start()}
if(window.Peer&&window.RTCPeerConnection&&window.qrcode)window.kaboomPhones={open};
}
