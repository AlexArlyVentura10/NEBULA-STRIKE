(() => {
  "use strict";
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const $ = (id) => document.getElementById(id);
  const W = canvas.width, H = canvas.height;
  const overlay = $("overlay");
  const startBtn = $("start-btn");
  const keys = Object.create(null);
  let state = "ready", score = 0, lives = 3, wave = 1, frame = 0;
  let player, bullets, enemies, enemyShots, particles, stars, best = Number(localStorage.getItem("nebulaBest") || 0);
  let lastShot = 0, enemyDirection = 1, spawnTick = 0;
  $("best").textContent = $("side-best").textContent = String(best).padStart(6,"0");

  const palette = {cyan:"#4deaff",pink:"#ff5ab8",yellow:"#ffe66d",purple:"#9b76ff",white:"#f3f7ff",red:"#ff526f"};
  const sprites = {
    player:["00000100000","00011111000","00111111100","01110101110","11111111111","00110101100","01100100110","11000000011"],
    enemy:["001000100","000111000","001111100","011101110","111111111","101000101","001000100"],
    fast:["000101000","001111100","011111110","110110011","001000100","010000010"],
    boss:["0011000000001100","0111100000011110","1111110011111111","1101111111111011","0011110110111100","0110010000100110"]
  };
  function drawSprite(pattern, x, y, pixel, color) {
    ctx.fillStyle = color;
    for (let r=0;r<pattern.length;r++) for(let c=0;c<pattern[r].length;c++) if(pattern[r][c]==="1") ctx.fillRect(Math.round(x+c*pixel),Math.round(y+r*pixel),pixel,pixel);
  }
  function makeStars() {
    stars = Array.from({length:115},()=>({x:Math.random()*W,y:Math.random()*H,s:Math.random()<.15?3:1+Math.random()*1.5,v:.35+Math.random()*1.5,a:.25+Math.random()*.7}));
  }
  function reset() {
    score=0;lives=3;wave=1;frame=0;lastShot=0;spawnTick=0;enemyDirection=1;
    player={x:W/2-22,y:H-92,w:44,h:34,speed:6,invuln:0};
    bullets=[];enemies=[];enemyShots=[];particles=[];
    makeStars();updateHud();$("mission-state").textContent="EN CURSO";
  }
  function updateHud(){
    $("score").textContent=String(score).padStart(6,"0");
    $("lives").textContent=lives>0?"♥ ".repeat(lives).trim():"—";
    $("wave").textContent=String(wave).padStart(2,"0");
    $("best").textContent=String(best).padStart(6,"0");
    $("side-best").textContent=String(best).padStart(6,"0");
  }
  function spawnWave(){
    const rows=Math.min(2+Math.floor(wave/2),4), cols=Math.min(7+Math.floor(wave/3),10);
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const fast=(r===0 && wave>1 && Math.random()<.3);
      enemies.push({x:125+c*76,y:95+r*54,w:fast?36:38,h:fast?27:30,hp:1,type:fast?"fast":"normal",phase:Math.random()*6});
    }
  }
  function shoot(){
    if(frame-lastShot<12)return;
    bullets.push({x:player.x+player.w/2-3,y:player.y-10,w:6,h:17,v:10});
    lastShot=frame;
    for(let i=0;i<3;i++)particles.push({x:player.x+player.w/2,y:player.y-5,vx:(Math.random()-.5)*2,vy:-Math.random()*3-1,life:12,color:palette.cyan});
  }
  function burst(x,y,color,count=9){
    for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=1+Math.random()*3;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:18+Math.random()*16,color});}
  }
  function hitPlayer(){
    if(player.invuln>0)return;
    lives--;player.invuln=95;burst(player.x+player.w/2,player.y+player.h/2,palette.pink,22);updateHud();
    if(lives<=0)endGame();
  }
  function endGame(){
    state="over";$("mission-state").textContent="FINALIZADA";
    if(score>best){best=score;localStorage.setItem("nebulaBest",String(best));}
    updateHud();$("overlay-title").innerHTML="MISSION<br><span>FAILED</span>";
    $("overlay-text").textContent=`Puntuación final: ${String(score).padStart(6,"0")}. La galaxia recuerda tu valentía. ¿Intentamos otra vez?`;
    startBtn.innerHTML='REINTENTAR <span>↻</span>';overlay.classList.remove("hidden");
  }
  function drawBackground(){
    ctx.fillStyle="#070b1c";ctx.fillRect(0,0,W,H);
    ctx.strokeStyle="#182448";ctx.globalAlpha=.22;ctx.lineWidth=1;
    for(let x=0;x<W;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
    for(let y=0;y<H;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    ctx.globalAlpha=1;
    stars.forEach(s=>{ctx.globalAlpha=s.a;ctx.fillStyle="#b9eaff";ctx.fillRect(s.x,s.y,s.s,s.s);if(state==="playing")s.y+=s.v;if(s.y>H){s.y=0;s.x=Math.random()*W;}});
    ctx.globalAlpha=1;
    ctx.fillStyle="#1b2a55";ctx.fillRect(0,H-24,W,1);
  }
  function drawPlayer(){
    if(!player)return;
    if(player.invuln>0 && Math.floor(frame/5)%2===0)return;
    drawSprite(sprites.player,player.x,player.y,4,palette.cyan);
    ctx.fillStyle="#ff9cda";ctx.fillRect(player.x+19,player.y+28,6,10);
    ctx.fillStyle="#fff";ctx.fillRect(player.x+20,player.y+4,4,4);
  }
  function drawEnemies(){
    enemies.forEach(e=>{
      const pattern=e.type==="fast"?sprites.fast:sprites.enemy;
      drawSprite(pattern,e.x,e.y,4,e.type==="fast"?palette.pink:palette.purple);
      ctx.fillStyle="#fff";ctx.fillRect(e.x+10,e.y+12,4,4);ctx.fillRect(e.x+24,e.y+12,4,4);
    });
  }
  function update(){
    frame++;
    if(keys.ArrowLeft||keys.a||keys.A)player.x-=player.speed;
    if(keys.ArrowRight||keys.d||keys.D)player.x+=player.speed;
    player.x=Math.max(12,Math.min(W-player.w-12,player.x));
    if(keys.Space||keys[" "])shoot();
    if(player.invuln>0)player.invuln--;
    bullets.forEach(b=>b.y-=b.v);bullets=bullets.filter(b=>b.y>-25);
    let edge=false;
    enemies.forEach(e=>{e.x+=enemyDirection*(.55+wave*.12);e.phase+=.04;if(e.x<15||e.x+e.w>W-15)edge=true;});
    if(edge){enemyDirection*=-1;enemies.forEach(e=>e.y+=15);}
    spawnTick++;
    if(spawnTick>Math.max(30,95-wave*5) && enemies.length){
      const shooter=enemies[Math.floor(Math.random()*enemies.length)];
      enemyShots.push({x:shooter.x+shooter.w/2-3,y:shooter.y+shooter.h,w:6,h:13,v:3+wave*.35});spawnTick=0;
    }
    enemyShots.forEach(b=>b.y+=b.v);enemyShots=enemyShots.filter(b=>b.y<H+20);
    bullets.forEach(b=>{
      enemies.forEach(e=>{if(!e.dead&&b.x<e.x+e.w&&b.x+b.w>e.x&&b.y<e.y+e.h&&b.y+b.h>e.y){e.dead=true;b.dead=true;score+=e.type==="fast"?20:10;burst(e.x+e.w/2,e.y+e.h/2,e.type==="fast"?palette.pink:palette.purple,10);}});
    });
    bullets=bullets.filter(b=>!b.dead);enemies=enemies.filter(e=>!e.dead);
    enemyShots.forEach(b=>{if(b.x<player.x+player.w&&b.x+b.w>player.x&&b.y<player.y+player.h&&b.y+b.h>player.y)b.dead=true,hitPlayer();});
    enemyShots=enemyShots.filter(b=>!b.dead);
    enemies.forEach(e=>{if(e.y+e.h>=player.y-8)endGame();});
    if(enemies.length===0){wave++;spawnWave();burst(W/2,130,palette.cyan,28);}
    particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.035;p.life--;});particles=particles.filter(p=>p.life>0);
    updateHud();
  }
  function draw(){
    drawBackground();
    bullets.forEach(b=>{ctx.fillStyle=palette.cyan;ctx.fillRect(b.x,b.y,b.w,b.h);ctx.fillStyle="#d9ffff";ctx.fillRect(b.x+2,b.y,2,7);});
    enemyShots.forEach(b=>{ctx.fillStyle=palette.pink;ctx.fillRect(b.x,b.y,b.w,b.h);ctx.fillStyle="#ffd6ef";ctx.fillRect(b.x+2,b.y,2,4);});
    drawEnemies();drawPlayer();
    particles.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life/30);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,3,3);});ctx.globalAlpha=1;
    if(state==="paused"){ctx.fillStyle="#05081799";ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff";ctx.font="24px 'Press Start 2P'";ctx.textAlign="center";ctx.fillText("PAUSED",W/2,H/2);}
  }
  function loop(){if(state==="playing")update();draw();requestAnimationFrame(loop);}
  function start(){reset();state="playing";overlay.classList.add("hidden");$("mission-state").textContent="EN CURSO";spawnWave();}
  function pause(){if(state==="playing"){state="paused";$("mission-state").textContent="PAUSADA";}else if(state==="paused"){state="playing";$("mission-state").textContent="EN CURSO";}}
  document.addEventListener("keydown",e=>{
    if(["ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();
    keys[e.key]=true;keys[e.code]=true;
    if(e.key.toLowerCase()==="p"&&["playing","paused"].includes(state))pause();
    if(e.key==="Enter"&&state!=="playing")start();
  });
  document.addEventListener("keyup",e=>{keys[e.key]=false;keys[e.code]=false;});
  function bindHold(id,key){const el=$(id);if(!el)return;const on=ev=>{ev.preventDefault();keys[key]=true;};const off=ev=>{ev.preventDefault();keys[key]=false;};el.addEventListener("pointerdown",on);["pointerup","pointerleave","pointercancel"].forEach(t=>el.addEventListener(t,off));}
  bindHold("left-btn","ArrowLeft");bindHold("right-btn","ArrowRight");bindHold("fire-btn","Space");
  startBtn.addEventListener("click",start);
  makeStars();player={x:W/2-22,y:H-92,w:44,h:34,speed:6,invuln:0};bullets=[];enemies=[];enemyShots=[];particles=[];
  loop();
})();