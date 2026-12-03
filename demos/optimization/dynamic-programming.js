/* Lecture 7. All decision tables are computed from the slide data. */
(() => {
  'use strict';
  const G='#23816b', A='#b67435', L='#a5b4aa';
  const fmt=x=>!Number.isFinite(x)?'∞':String(Math.round(x*100)/100);
  const text=(x,y,s,cls='graph-label',extra='')=>`<text x="${x}" y="${y}" class="${cls}" ${extra}>${s}</text>`;
  const metric=(label,value)=>({label,value:String(value)});
  const table=(headers,rows,caption,highlights=[])=>({headers,rows,caption,highlights});
  const mark=(row,col,kind='pivot')=>({row,col,kind});
  const clone=x=>x.map(r=>r.slice());
  const pathPos=[[42,160],[180,55],[180,160],[180,265],[345,105],[345,230],[480,160]];
  const pathEdges=[[0,1,7],[0,2,8],[0,3,5],[1,4,12],[2,4,8],[2,5,9],[3,4,7],[3,5,13],[4,6,9],[5,6,6]];
  function graph(values,known,active=[],p=1) {
    const selected=new Set(active.map(e=>e.join(':')));
    let s=text(260,24,'同一个分层网络：前向汇总，后向预估','graph-title','text-anchor="middle"');
    for(const [i,j,w] of pathEdges){
      const [x,y]=pathPos[i],[u,v]=pathPos[j],is=selected.has(`${i}:${j}`),d=Math.hypot(u-x,v-y),dx=(u-x)/d,dy=(v-y)/d;
      s+=`<line x1="${x+21*dx}" y1="${y+21*dy}" x2="${u-23*dx}" y2="${v-23*dy}" stroke="${is?G:L}" stroke-width="${is?3.5:1.4}"/>`;
      const xx=u-23*dx,yy=v-23*dy;
      s+=`<path d="M${xx},${yy}l${-8*dx+4*dy},${-8*dy-4*dx}l${-8*dy},${8*dx}z" fill="${is?G:L}"/>`;
      s+=`<rect x="${(x+u)/2-11}" y="${(y+v)/2-11}" width="22" height="20" rx="5" fill="var(--panel)"/>`+text((x+u)/2,(y+v)/2+4,w,'graph-muted','text-anchor="middle"');
      if(is&&p<1)s+=`<circle cx="${x+(u-x)*p}" cy="${y+(v-y)*p}" r="4" fill="${A}"/>`;
    }
    pathPos.forEach(([x,y],i)=>{s+=`<circle cx="${x}" cy="${y}" r="20" fill="var(--panel)" stroke="${known.includes(i)?G:L}" stroke-width="2"/>`+text(x,y+4,i+1,'graph-label','text-anchor="middle"')+text(x,y+37,known.includes(i)?fmt(values[i]):'待算','graph-title','text-anchor="middle"');});
    return s;
  }
  const forward=Array(7).fill(Infinity);forward[0]=0;
  const forwardPred=Array(7).fill(-1),forwardFrames=[];
  forwardFrames.push({label:'边界',title:'先把起点距离设为 0',description:'阶段由左到右推进。状态是本阶段所在城市；只保存到该城市的最短距离与前驱，不必保留每条历史路线。',formula:'F(1)=0；其余状态暂为 ∞',metrics:[metric('起点',1),metric('F(1)',0)],svg:()=>graph(forward.slice(),[0]),table:table(['阶段','城市','边界'],[['0','1','F(1)=0'],['1','2、3、4','由城市 1 到达'],['2','5、6','比较所有前驱'],['3','7','汇总到终点']],'边权来自课件第 6 页。')});
  const known=[0];
  for(const [step,nodes] of [[1,[1,2,3]],[2,[4,5]],[3,[6]]]){
    const choices=[];
    for(const j of nodes){
      const incoming=pathEdges.filter(e=>e[1]===j);
      for(const [i,,w] of incoming){const value=forward[i]+w;choices.push([String(j+1),`${i+1} → ${j+1}`,`${forward[i]} + ${w}`,fmt(value)]);if(value<forward[j]){forward[j]=value;forwardPred[j]=i;}}
      known.push(j);
    }
    const snapshot=forward.slice(),k=known.slice(),active=nodes.map(j=>[forwardPred[j],j]);
    forwardFrames.push({label:`阶段 ${step}`,title:`算出阶段 ${step} 的最优值`,description:step===2?'到城市 5 比较 19、16、12，选城市 4；到城市 6 比较 17、18，选城市 3。每个状态独立保留最小值。':step===3?'到城市 7 比较 12+9 和 17+6，最小值为 21。计算结束后还要回溯前驱，才能得到路线。':'从起点分别到达城市 2、3、4，最短距离就是三条边权 7、8、5。',formula:'F(v)=min{F(u)+d(u,v)}；u 遍历 v 的可行前驱',metrics:nodes.map(j=>metric(`F(${j+1})`,snapshot[j])),svg:p=>graph(snapshot,k,active,p),table:table(['到达','候选边','计算','候选距离'],choices,'只比较能够到达当前城市的边。')});
  }
  const route=[[0,3],[3,4],[4,6]];
  forwardFrames.push({label:'回溯',title:'最优值与最优路径要一起保存',description:'从终点 7 沿前驱回到 5、4、1，再反转顺序。最短路径为 1→4→5→7，总长度 21。',formula:'7 ← 5 ← 4 ← 1；5 + 7 + 9 = 21',metrics:[metric('最短距离',21),metric('最短路径','1 → 4 → 5 → 7')],svg:p=>graph(forward.slice(),[0,1,2,3,4,5,6],route,p),table:table(['城市','前驱','F'],[1,2,3,4,5,6].map(j=>[j+1,forwardPred[j]+1,forward[j]]),'保存前驱是把最优值还原成实际决策的关键。')});
  const backward=Array(7).fill(Infinity);backward[6]=0;
  const backwardNext=Array(7).fill(-1),backwardFrames=[];
  backwardFrames.push({label:'终点边界',title:'后向递推从终点出发',description:'这里的值函数改成从当前城市到终点的最短剩余距离，与前向值函数的含义不同。终点之后无需再走，故值为 0。',formula:'V(7)=0；V(v)=min{d(v,u)+V(u)}',metrics:[metric('终点',7),metric('V(7)',0)],svg:()=>graph([Infinity,Infinity,Infinity,Infinity,Infinity,Infinity,0],[6]),table:table(['值函数','含义'],[['F(v)','从起点走到 v 的最短距离'],['V(v)','从 v 走到终点的最短距离']],'两种递推方向使用不同的边界和状态值含义。')});
  const knownBack=[6];
  for(const [step,nodes] of [[3,[4,5]],[2,[1,2,3]],[1,[0]]]){
    const rows=[];
    for(const i of nodes){for(const [,j,w] of pathEdges.filter(e=>e[0]===i)){const v=w+backward[j];rows.push([i+1,`${i+1} → ${j+1}`,`${w} + ${backward[j]}`,v]);if(v<backward[i]){backward[i]=v;backwardNext[i]=j;}}knownBack.push(i);}
    const b=backward.slice(),k=knownBack.slice(),active=nodes.map(i=>[i,backwardNext[i]]);
    backwardFrames.push({label:`阶段 ${step}`,title:`向后解出阶段 ${step}`,description:step===3?'城市 5、6 都只连接终点，剩余距离分别为 9、6。':step===2?'城市 2 的最优后继为 5，城市 3 的最优后继为 6，城市 4 的最优后继为 5。':'从起点比较 7+21、8+15、5+16，选城市 4。按后继依次走，仍得到长度 21 的同一条路径。',formula:'V(v)=min{d(v,u)+V(u)}；记录使最小值成立的后继',metrics:nodes.map(j=>metric(`V(${j+1})`,b[j])),svg:p=>graph(b,k,step===1?route:active,p),table:table(['当前城','后继选择','边长 + 后续','总长'],rows,'最优后续必须与进入该状态之前的历史无关；否则需要扩充状态。')});
  }
  // The first frame must retain its original boundary, rather than a later array.
  forwardFrames[0].svg=()=>graph([0,Infinity,Infinity,Infinity,Infinity,Infinity,Infinity],[0]);

  const weights=[2,3,1],profits=[31,47,14],W=4;
  const K=Array.from({length:4},()=>Array(W+1).fill(0)),decisions=Array.from({length:3},()=>Array(W+1).fill(0));
  for(let i=2;i>=0;i--)for(let c=0;c<=W;c++)for(let m=0;m<=Math.floor(c/weights[i]);m++){
    const v=profits[i]*m+K[i+1][c-weights[i]*m];if(v>K[i][c]){K[i][c]=v;decisions[i][c]=m;}
  }
  function capacityGraphic(cargo,active=0,p=1){
    let s=text(260,27,'4 吨容量：同类货物可装多件','graph-title','text-anchor="middle"');
    const colors=[G,A,'#4b6f9a'];let cell=0;
    cargo.forEach((m,i)=>{for(let n=0;n<m;n++){
      const width=weights[i]*94-8,x=72+cell*94,center=x+width/2;
      s+=`<rect x="${x}" y="85" width="${width}" height="92" rx="8" fill="${colors[i]}" fill-opacity="${i===active?.1+.12*p:.18}" stroke="${colors[i]}"/>`+text(center,123,`货物 ${i+1}`,'graph-label','text-anchor="middle"')+text(center,148,`${weights[i]} 吨 · 1 件`,'graph-muted','text-anchor="middle"');
      cell+=weights[i];
    }});
    for(let j=cell;j<4;j++)s+=`<rect x="${72+j*94}" y="85" width="86" height="92" rx="8" fill="none" stroke="${L}" stroke-dasharray="5 5"/>`+text(115+j*94,135,'空余','graph-muted','text-anchor="middle"');
    s+=text(260,220,`装载量 ${cargo.reduce((v,m,i)=>v+m*weights[i],0)} 吨；收益 ${cargo.reduce((v,m,i)=>v+m*profits[i],0)} 万元`,'graph-title','text-anchor="middle"');
    return s+text(260,267,'比较同一剩余容量下的决策，而非只按单件收益排序','graph-muted','text-anchor="middle"');
  }
  const knapsackFrames=[{label:'定义状态',title:'阶段是货物种类，状态是剩余容量',description:'这次允许同一种货物重复装载。货物 1、2、3 的重量为 2、3、1 吨，收益为 31、47、14 万元。',formula:'Vᵢ(c)=max₀≤m≤⌊c/wᵢ⌋{rᵢm+Vᵢ₊₁(c−wᵢm)}；V₄(c)=0',metrics:[metric('总容量','4 吨'),metric('种类',3)],svg:()=>capacityGraphic([0,0,0]),table:table(['货物','单件重量','单件收益'],weights.map((w,i)=>[i+1,w,profits[i]]),'注意上界是当前容量 c / wᵢ，不能固定用总容量 W。')}];
  for(let i=2;i>=0;i--){
    const cargo=[0,0,0];let cap=W;for(let j=i;j<3;j++){cargo[j]=decisions[j][cap];cap-=weights[j]*cargo[j];}
    const rows=[];for(let m=0;m<=Math.floor(W/weights[i]);m++)rows.push([m,profits[i]*m,`${W}−${weights[i]}×${m}=${W-weights[i]*m}`,K[i+1][W-weights[i]*m],profits[i]*m+K[i+1][W-weights[i]*m]]);
    knapsackFrames.push({label:`货物 ${i+1}`,title:`计算 V${i+1}(c)，容量从 0 到 4`,description:`本行值为 (${K[i].join(', ')})。容量 4 时，比较当前货物的所有可行件数，加上后续最优收益。`,formula:`V${i+1}(4) = max{${rows.map(r=>r[4]).join(', ')}} = ${K[i][W]}`,metrics:[metric(`V${i+1}(4)`,K[i][W]),metric(`此阶段货物 ${i+1} 件数`,decisions[i][W])],svg:p=>capacityGraphic(cargo,i,p),table:table(['件数 m','本项收益','剩余容量','后续收益','合计'],rows,'表中展示容量 4 的候选；其他容量用同一递推式计算。',rows.map((r,j)=>r[4]===K[i][W]?mark(j,4):null).filter(Boolean))});
  }
  knapsackFrames.push({label:'还原装载',title:'两件货物 1，收益为 62 万元',description:'从 V₁(4) 的最优决策开始，装两件货物 1 后容量为 0。与货物 2、3 各一件的 61 万元比较，后者略差。',formula:'(m₁,m₂,m₃)=(2,0,0)；2×2=4 吨，2×31=62 万元',metrics:[metric('最优装载','(2, 0, 0)'),metric('最优收益','62 万元')],svg:p=>capacityGraphic([2,0,0],0,p),table:table(['装载方案','重量','收益'],[['货物 1 ×2',4,62],['货物 2 + 货物 3',4,61],['货物 3 ×4',4,56]],'逐种类、逐容量计算，可证明结论不只是局部贪心。',[mark(0,2)])});

  const demand=[5,7,8,4,6],hire=(x,prev)=>x>prev?4+2*(x-prev):0;
  const labor=Array.from({length:6},()=>Array(9).fill(0)),policy=Array.from({length:5},()=>Array(9).fill(0));
  for(let i=4;i>=0;i--)for(let prev=0;prev<=8;prev++){
    labor[i][prev]=Infinity;for(let x=demand[i];x<=8;x++){const cost=3*(x-demand[i])+hire(x,prev)+labor[i+1][x];if(cost<labor[i][prev]){labor[i][prev]=cost;policy[i][prev]=x;}}
  }
  const workforce=[];let prev=0;for(let i=0;i<5;i++){workforce.push(policy[i][prev]);prev=workforce[i];}
  function laborGraphic(chosen,count,p=1){
    let s=text(260,27,'高需求前提前招聘，低需求周比较留人和再招','graph-title','text-anchor="middle"');
    for(let i=0;i<5;i++){const x=63+i*91;const val=i<count-1?chosen[i]:i===count-1?chosen[i]*p:0;
      s+=`<rect x="${x}" y="${255-demand[i]*23}" width="56" height="${demand[i]*23}" fill="none" stroke="${L}" stroke-width="2" stroke-dasharray="4 4"/>`;
      s+=`<rect x="${x+8}" y="${255-val*23}" width="40" height="${val*23}" fill="${G}" opacity=".78"/>`;
      s+=text(x+28,281,`周 ${i+1}`,'graph-label','text-anchor="middle"')+text(x+28,52,`需求 ${demand[i]}`,'graph-muted','text-anchor="middle"');
      if(i<count)s+=text(x+28,243-val*23,chosen[i],'graph-title','text-anchor="middle"');
    }return s;
  }
  const laborFrames=[{label:'建模',title:'状态要记住上一周的人数',description:'每周最低需求为 5、7、8、4、6 人，初始为 0。沿用课件计算式：超需求人员每人每周 300 元；增员支付固定 400 元，加每新增一人 200 元；不增员时招聘费为 0。',formula:'Vᵢ(s)=minₓ≥bᵢ{3(x−bᵢ)+H(x−s)+Vᵢ₊₁(x)}；费用单位：百元',metrics:[metric('初始人数',0),metric('规划期','5 周')],svg:()=>laborGraphic(workforce,0),table:table(['成本','计算（百元）'],[['超需求人员','3(x−bᵢ)'],['增员 x>s','4+2(x−s)'],['不增员 x≤s','0'],['期末边界','V₆(s)=0']],'课件文字写作解雇费用，但表中 C₁ 按超需求人数每周计费；动画按计算表的口径。')}];
  for(const i of [4,3,2,1,0]){
    const prevAt=i===0?0:workforce[i-1],rows=[];
    for(let x=demand[i];x<=8;x++)rows.push([x,3*(x-demand[i]),hire(x,prevAt),labor[i+1][x],3*(x-demand[i])+hire(x,prevAt)+labor[i+1][x]]);
    laborFrames.push({label:`倒推周 ${i+1}`,title:`第 ${i+1} 周：已有 ${prevAt} 人，选 ${policy[i][prevAt]} 人`,description:i===3?'需求暂降到 4 人。裁到 4 人后下一周再招聘需 800 元；保留 6 人的超需求成本仅 600 元，所以选择保留 6 人。':`倒推到该周时，后续最优费用已经算好。当前人数决定招聘费，比较所有满足需求的人数后记录最小值。`,formula:`V${i+1}(${prevAt})=${labor[i][prevAt]} 百元；最优本周人数 ${policy[i][prevAt]}`,metrics:[metric('当前最优费用',`${labor[i][prevAt]} 百元`),metric('所需人数',demand[i])],svg:p=>laborGraphic(workforce,i+1,p),table:table(['本周人数','超需费','招聘费','后续费','合计'],rows,'枚举 0–8 个状态；本例不会受益于人数超过最大需求 8。',rows.map((r,j)=>r[4]===labor[i][prevAt]?mark(j,4):null).filter(Boolean))});
  }
  laborFrames.push({label:'执行策略',title:'按记录的策略前向执行',description:'从 0 人开始，最优人数序列为 5、8、8、6、6。招聘发生在第 1、2 周；第 2 周多留 1 人，第 4 周多留 2 人，总费用 3300 元。',formula:'费用（百元）=14 + (3+10) + 0 + 6 + 0 = 33',metrics:[metric('人数','5 → 8 → 8 → 6 → 6'),metric('总费用','3300 元')],svg:p=>laborGraphic(workforce,5,p),table:table(['周','需求','选人数','当周费用（百元）'],demand.map((b,i)=>[i+1,b,workforce[i],3*(workforce[i]-b)+hire(workforce[i],i?workforce[i-1]:0)]),'值函数向后算，实际安排沿策略向前走。')});

  const revenue=[20,19,18.5,17.2,15.5,14,12.2],running=[.2,.6,1.2,1.5,1.7,1.8,2.2],salvage=[0,80,60,50,30,10,5],purchase=100;
  const E=Array.from({length:5},()=>Array(7).fill(0)),plans=Array.from({length:4},()=>Array.from({length:7},()=>[]));
  E[4]=salvage.slice();
  for(let i=3;i>=0;i--)for(let t=1;t<=6;t++){
    const keep=t<6?revenue[t]-running[t]+E[i+1][t+1]:-Infinity;
    const replace=revenue[0]-running[0]+salvage[t]-purchase+E[i+1][1];
    E[i][t]=Math.max(keep,replace);if(Math.abs(keep-E[i][t])<1e-8)plans[i][t].push('K');if(Math.abs(replace-E[i][t])<1e-8)plans[i][t].push('R');
  }
  const ages=[3,1,2,3,1],actions=['R','K','K','R'];
  function equipmentGraphic(n,p=1){
    let s=text(260,27,'年初决定保留 K / 更新 R，期末兑现残值','graph-title','text-anchor="middle"');
    for(let i=0;i<5;i++){const x=58+i*100,y=245-ages[i]*35;s+=`<circle cx="${x}" cy="${y}" r="19" fill="var(--panel)" stroke="${G}" stroke-width="2"/>`+text(x,y+4,ages[i],'graph-label','text-anchor="middle"')+text(x,281,i===4?'期末':`年 ${i+1}`,'graph-muted','text-anchor="middle"');if(i<4){const y2=245-ages[i+1]*35,is=i<n,progress=i===n-1?p:1;s+=`<line x1="${x+21}" y1="${y}" x2="${x+21+58*progress}" y2="${y+(y2-y)*progress}" stroke="${is?G:L}" stroke-width="${is?3:1}"/>`+text(x+50,(y+y2)/2-13,actions[i],'graph-title','text-anchor="middle"');}}
    return s+text(260,313,'圆内为设备年龄；R 后下一年年龄为 1','graph-muted','text-anchor="middle"');
  }
  const equipFrames=[{label:'边界残值',title:'四年后仍有残值，边界不能设成 0',description:'初始机龄 3 年，规划未来 4 年，新机价格 10 万元；机龄 6 年必须更新。费用表用千元表示，期末按当时机龄折价出售。',formula:'V₅(t)=s(t)；K: t→t+1；R: t→1',metrics:[metric('初始机龄','3 年'),metric('购新价','100 千元')],svg:()=>equipmentGraphic(0),table:table(['机龄 t','收入 r','运行费 c','残值 s'],revenue.map((r,t)=>[t,r,running[t],t?salvage[t]:'本例不使用']),'全部单位为千元。状态是年初的已使用年数。')}];
  for(const [i,states] of [[3,[1,2,3,6]],[2,[1,2,5]],[1,[1,4]],[0,[3]]]){
    const rows=states.map(t=>[t,t<6?fmt(revenue[t]-running[t]+E[i+1][t+1]):'必须更新',fmt(revenue[0]-running[0]+salvage[t]-purchase+E[i+1][1]),fmt(E[i][t]),plans[i][t].join(' / ')]);
    equipFrames.push({label:`倒推年 ${i+1}`,title:`第 ${i+1} 年：比较 K 与 R 的总净收益`,description:i===1?'机龄 1 年时，保留或更新都可得到 85.5 千元的未来收益，因此这里存在并列最优策略。':i===0?'初始机龄 3 年：继续使用可得 51.2 千元；立即更新可得 55.3 千元，所以第一年选 R。':'先加当年净现金流，再加对应下一状态的最优值。年龄 6 年不再允许继续使用。',formula:'K=r(t)−c(t)+Vᵢ₊₁(t+1)；R=r(0)−c(0)+s(t)−100+Vᵢ₊₁(1)',metrics:[metric('递推年度',i+1),metric('初始最优（最终）','55.3 千元')],svg:p=>equipmentGraphic(4-i,p),table:table(['机龄','K 总收益','R 总收益','V 最优值','决策'],rows,'后续收益是加上去；部分课件表头误写减号，应以递推式和算式为准。')});
  }
  equipFrames.push({label:'还原策略',title:'两种策略同样最优：RKKR 或 RRKK',description:'选 RKKR 时，四年净现金流为 −30.2、18.4、17.3、−30.2 千元，期末新机龄为 1，残值 80 千元；合计 55.3 千元。',formula:'−30.2 + 18.4 + 17.3 − 30.2 + 80 = 55.3 千元',metrics:[metric('一条最优策略','R → K → K → R'),metric('净收益','55300 元')],svg:p=>equipmentGraphic(4,p),table:table(['策略','年初机龄','四年 + 期末净收益'],[['RKKR','3 → 1 → 2 → 3 → 1','55.3 千元'],['RRKK','3 → 1 → 1 → 2 → 3','55.3 千元']],'两条策略的初始状态相同；期末残值各按实际机龄计算。')});
  Object.assign(window.OPT_DEMOS ||= {}, {
    'dp-path':{title:'动态规划：前向与后向递推',formula:'状态汇总最优子结构，策略还原实际路径',variants:[{label:'前向递推',frames:forwardFrames},{label:'后向递推',frames:backwardFrames}]},
    'dp-knapsack':{title:'动态规划：可重复装载背包',formula:'容量 4；重量 (2,3,1)，收益 (31,47,14)，件数为非负整数',variants:[{label:'容量分配',frames:knapsackFrames}]},
    'dp-planning':{title:'动态规划：劳动力与设备安排',formula:'先倒推值函数，再前向执行策略',variants:[{label:'劳动力规模',frames:laborFrames},{label:'设备更新',frames:equipFrames}]}
  });
})();
