// Mounted by the combined web and native build. Phaser listens on window.
const slug=document.body.dataset.game;
const move=['A','W','S','D'];
const layouts={
 'graveyard-roguelike':[...move,'Space'],
 'graveyard-horror':[...move,'Shift','E'],
 'graveyard-shooter':move,
 'graveyard-platformer':['A','D','Space'],
 'graveyard-runner':['S','Space'],
 'zombie-quarantine':[...move,'Q','Shift','Space'],
};
const labels={A:'←',W:'↑',S:'↓',D:'→',Space:'Action',Shift:'Shift',Q:'Q',E:'Hide'};
const pad=document.querySelector('nav');
const pressed=new Map();
function send(name,down){
 const keyCode={Space:32,Shift:16}[name]||name.charCodeAt(0);
 window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{
 key:name==='Space'?' ':name.toLowerCase(),code:name==='Shift'?'ShiftLeft':name==='Space'?name:'Key'+name,keyCode,which:keyCode,bubbles:true,cancelable:true}));
}
function release(id){
 const name=pressed.get(id);
 if(!name)return;
 pressed.delete(id);
 if(![...pressed.values()].includes(name))send(name,false);
}
for(const name of layouts[slug]||[]){
 const key=document.createElement('button');
 key.textContent=labels[name];
 key.onpointerdown=e=>{
 e.preventDefault();
 key.setPointerCapture(e.pointerId);
 pressed.set(e.pointerId,name);
 send(name,true);
 };
 key.onlostpointercapture=key.onpointerup=key.onpointercancel=e=>release(e.pointerId);
 pad.append(key);
}
window.addEventListener('blur',()=>[...pressed.keys()].forEach(release));
window.addEventListener('resize',()=>requestAnimationFrame(()=>window.playforge?.scale.refresh()));
document.addEventListener('visibilitychange',()=>{
 if(document.hidden) [...pressed.keys()].forEach(release);
});
