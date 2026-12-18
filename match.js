"use strict";
const $=id=>document.getElementById(id), board=$("board"), msg=$("msg"), help=msg.textContent;
const colors=["#ffc446","#56caff","#82e581","#ff796c","#cf96ff"];
const cells=Array.from({length:64},(_,i)=>{
  const el=document.createElement("div");
  el.className="tile"; el.dataset.i=i; board.append(el);return el;
});
let grid=[], selected=-1, busy=true, points=0, record=0, start=null;
try{record=Number(localStorage.getItem("photoMatch.best"))||0}catch{}
$("best").textContent=record;
function draw(){
  grid.forEach((v,i)=>{
    const el=cells[i];
    el.className="tile";
    el.style.setProperty("--c",colors[v]);
    el.dataset.photo=v;
  });
}
function matches(){
  const set=new Set();
  for(let i=0;i<64;i++)for(const d of [1,8]){
    if(d===1?i%8>5:i>=48)continue;
    if(grid[i]===grid[i+d]&&grid[i]===grid[i+2*d]){
      set.add(i);set.add(i+d);set.add(i+2*d);
    }
  }
  return [...set];
}
function swap(a,b){[grid[a],grid[b]]=[grid[b],grid[a]]}
function move(){
  for(let i=0;i<64;i++)for(const d of [1,8]){
    if(d===1?i%8===7:i>=56)continue;
    swap(i,i+d);const ok=matches().length;swap(i,i+d);
    if(ok)return [i,i+d];
  }
}
function fresh(){
  do{
    grid=[];
    for(let i=0;i<64;i++){
      let v;
      do{v=Math.floor(Math.random()*5)}while(
        (i%8>1&&grid[i-1]===v&&grid[i-2]===v)||
        (i>=16&&grid[i-8]===v&&grid[i-16]===v));
      grid.push(v);
    }
  }while(!move());
  selected=-1;draw();
}
function reset(){
  points=0;$("score").textContent=0;msg.textContent=help;fresh();
}
function lock(v){busy=v;$("restart").disabled=$("hint").disabled=v}
function animate(i,frames,ms){
  return cells[i].animate(frames,{duration:ms,easing:"ease-in-out"}).finished;
}
async function slide(a,b){
  await Promise.all([a,b].map((i,j)=>{
    const el=cells[i],other=cells[j?a:b];
    return animate(i,[{}, {transform:"translate("+(other.offsetLeft-el.offsetLeft)+"px,"+(other.offsetTop-el.offsetTop)+"px)"}],145);
  }));
  swap(a,b);draw();
}
async function play(a,b){
  lock(true);selected=-1;draw();
  try{
    await slide(a,b);
    let hit=matches(),chain=0;
    if(!hit.length){await slide(a,b);msg.textContent="没连成三张，换一组试试";return}
    while(hit.length){
      chain++;points+=hit.length;
      $("score").textContent=points;
      msg.textContent=(chain>1?chain+" 连消！":"消除成功！")+"  +"+hit.length+" 分";
      if(points>record){
        $("best").textContent=record=points;
        try{localStorage.setItem("photoMatch.best",record)}catch{}
      }
      await Promise.all(hit.map(i=>animate(i,[{},{transform:"scale(1.1)"},{transform:"scale(0)",opacity:0}],210)));
      hit.forEach(i=>grid[i]=-1);
      const drops=[];
      for(let x=0;x<8;x++){
        let n=0;
        for(let i=56+x;i>=0;i-=8){
          if(grid[i]===-1)n++;
          else if(n){grid[i+n*8]=grid[i];drops.push([i+n*8,n])}
        }
        for(let y=0;y<n;y++){grid[x+y*8]=Math.floor(Math.random()*5);drops.push([x+y*8,n])}
      }
      draw();
      const step=cells[8].offsetTop-cells[0].offsetTop;
      await Promise.all(drops.map(([i,n])=>animate(i,[{transform:"translateY("+(-n*step)+"px)"},{transform:"none"}],190+n*36)));
      hit=matches();
    }
    if(!move()){fresh();msg.textContent="没有可交换的组合，已自动重排，得分保留"}
  }finally{lock(false)}
}
board.onpointerdown=e=>{
  if(busy||!e.isPrimary||e.button!==0||!e.target.dataset.i)return;
  board.setPointerCapture(e.pointerId);draw();
  start=[+e.target.dataset.i,e.clientX,e.clientY];
};
board.onpointercancel=()=>start=null;
board.onpointerup=e=>{
  if(!start||busy||!e.isPrimary)return;
  const [i,x,y]=start;start=null;
  const dx=e.clientX-x,dy=e.clientY-y;
  if(Math.max(Math.abs(dx),Math.abs(dy))>cells[0].clientWidth*.27){
    const j=i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):8*Math.sign(dy));
    if(j>=0&&j<64&&Math.abs(j%8-i%8)<=1)play(i,j);
    else selected=-1;
  }else if(selected>=0&&Math.abs(selected%8-i%8)+Math.abs((selected>>3)-(i>>3))===1)play(selected,i);
  else{selected=selected===i?-1:i;if(selected>=0)cells[selected].classList.add("sel")}
};
$("hint").onclick=()=>{selected=-1;draw();move().forEach(i=>cells[i].classList.add("tip"));msg.textContent="交换闪动的两张照片"};
$("restart").onclick=reset;
lock(true);
reset();
lock(false);
// Keep every tile playable even if a CDN request fails.
function loadPhoto(key, index, attempt=0){
  const img=new Image();
  const url="./res/photos/"+key+".jpg"+(attempt?"?retry="+attempt:"");
  img.onload=()=>board.style.setProperty("--photo"+index,'url("'+url+'")');
  img.onerror=()=>{
    if(attempt<3)setTimeout(()=>loadPhoto(key,index,attempt+1),1000*2**attempt);
  };
  img.src=url;
}
[..."obgrp"].forEach((key,index)=>loadPhoto(key,index));
