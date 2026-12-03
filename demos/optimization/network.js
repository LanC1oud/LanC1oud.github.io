/* Lecture 8: Prim, Dijkstra and Floyd–Warshall on the original examples. */
(() => {
  'use strict';
  const G='#23816b', A='#b67435', M='#87998d';
  const copy=x=>x.map(r=>r.slice()),fmt=x=>Number.isFinite(x)?String(x):'∞';
  const text=(x,y,s,cls='graph-label',extra='')=>`<text x="${x}" y="${y}" class="${cls}" ${extra}>${s}</text>`;
  const metric=(label,value)=>({label,value:String(value)}),mark=(row,col,kind='pivot')=>({row,col,kind});
  const table=(headers,rows,caption,highlights=[])=>({headers,rows,caption,highlights});
  const key=(u,v)=>`${u}:${v}`;
  function network(pos,edges,{directed=false,selected=[],active=[],visited=[],labels=[],heading='',p=1}={}) {
    const sel=new Set(selected.map(e=>key(...e))),act=new Set(active.map(e=>key(...e)));
    let s=text(260,24,heading,'graph-title','text-anchor="middle"');
    edges.forEach(([i,j,w,at])=>{
      const [x,y]=pos[i],[u,v]=pos[j],d=Math.hypot(u-x,v-y),dx=(u-x)/d,dy=(v-y)/d;
      const selected=sel.has(key(i,j))||(!directed&&sel.has(key(j,i))),active=act.has(key(i,j))||(!directed&&act.has(key(j,i)));
      const color=active?A:selected?G:M, xx=u-23*dx, yy=v-23*dy;
      s+=`<line x1="${x+21*dx}" y1="${y+21*dy}" x2="${xx}" y2="${yy}" stroke="${color}" stroke-width="${selected||active?3.3:1.3}" opacity="${selected||active?1:.6}"/>`;
      if(directed)s+=`<path d="M${xx},${yy}l${-8*dx+4*dy},${-8*dy-4*dx}l${-8*dy},${8*dx}z" fill="${color}"/>`;
      const [lx,ly]=at||[(x+u)/2+dy*10,(y+v)/2-dx*10];
      s+=`<rect x="${lx-12}" y="${ly-12}" width="24" height="21" rx="5" fill="var(--panel)"/>`+text(lx,ly+4,w,'graph-label','text-anchor="middle"');
      if(active&&p<1)s+=`<circle cx="${x+(u-x)*p}" cy="${y+(v-y)*p}" r="5" fill="${A}"/>`;
    });
    pos.forEach(([x,y],i)=>{s+=`<circle cx="${x}" cy="${y}" r="20" fill="var(--panel)" stroke="${visited.includes(i)?G:M}" stroke-width="${visited.includes(i)?2.7:1.5}"/>`+text(x,y+4,i+1,'graph-label','text-anchor="middle"');if(labels[i]!==undefined)s+=text(x,y+37,labels[i],'graph-title','text-anchor="middle"');});
    if(labels.length)s+=text(260,313,'圆内为城市编号；圆外绿色数值为源点距离','graph-muted','text-anchor="middle"');
    return s;
  }
  const mstPos=[[42,160],[155,55],[265,160],[155,267],[453,80],[453,260]];
  const mstEdges=[[0,1,1,[86,94]],[0,2,5,[142,174]],[0,3,7,[88,228]],[0,4,9,[260,115]],[1,2,6,[225,96]],[1,3,4,[150,160]],[1,4,3,[300,49]],[2,3,5,[220,224]],[2,5,10,[363,195]],[3,4,8,[315,181]],[3,5,3,[308,279]]];
  const vertices=new Set([0]),tree=[],mstFrames=[];
  let total=0;
  mstFrames.push({label:'起点',title:'先连接一个顶点',description:'六个居民区的电缆铺设问题。已连集合 S={1}，树暂时没有边；每次只考虑一端在 S、一端在外的候选边。',formula:'候选边：u∈S，v∉S；选其中边权最小者',metrics:[metric('已连接','1 / 6'),metric('费用',0)],svg:()=>network(mstPos,mstEdges,{visited:[0],heading:'Prim：比较跨越当前集合边界的边'}),table:table(['边','长度'],mstEdges.map(([i,j,w])=>[`${i+1} — ${j+1}`,w]),'原图为连通无向图；不需要把所有边都铺设。')});
  while(vertices.size<6){
    const candidates=mstEdges.filter(([i,j])=>vertices.has(i)!==vertices.has(j)).sort((a,b)=>a[2]-b[2]||a[0]-b[0]||a[1]-b[1]);
    // The slide chooses 4—3 in the final tie; either 1—3 or 4—3 is valid.
    const chosen=vertices.size===5?candidates.find(e=>e[0]===2&&e[1]===3):candidates[0];
    const [i,j,w]=chosen;vertices.add(i);vertices.add(j);tree.push([i,j]);total+=w;
    const v=[...vertices],t=copy(tree),sum=total,step=tree.length;
    mstFrames.push({label:`选边 ${step}`,title:`加入 ${i+1} — ${j+1}，长度 ${w}`,description:step===5?'最后有两条长度为 5 的候选边；本演示按课件选 4—3。全部 6 点已连通，5 条边总长度为 16。':'对当前割上的边重新排序，选最短者，把外部顶点并入 S。不能只从上一个新加入的顶点继续找边。',formula:`当前边数 ${step}，已连接 ${v.length} 个顶点；长度和 ${sum}`,metrics:[metric('已连接',`${v.length} / 6`),metric('累计长度',sum)],svg:p=>network(mstPos,mstEdges,{selected:t,active:[[i,j]],visited:v,heading:'选最短的跨界边，连接一个新顶点',p}),table:table(['本轮候选边','权重','结果'],candidates.map(e=>[`${e[0]+1} — ${e[1]+1}`,e[2],e===chosen?'选中':'未选']),step===5?'两个最优生成树都可能成立；最小生成树不一定唯一。':'每次加入新顶点，因此不会形成圈。',[mark(candidates.indexOf(chosen),2)])});
  }
  const dijPos=[[35,158],[150,65],[150,250],[270,65],[270,250],[390,65],[390,250],[488,158]];
  const dijEdges=[[0,1,4,[79,96]],[0,2,6,[78,225]],[1,3,5,[210,44]],[1,4,4,[181,119]],[2,3,4,[239,121]],[2,4,7,[210,275]],[3,5,9,[330,44]],[3,6,7,[301,119]],[4,5,5,[359,121]],[4,6,6,[330,275]],[5,6,5,[410,158]],[5,7,4,[455,96]],[6,7,1,[455,225]]];
  const distance=Array(8).fill(Infinity),pred=Array(8).fill(-1),settled=new Set();distance[0]=0;
  const dijFrames=[];
  dijFrames.push({label:'初始化',title:'起点为 0，其余暂记为无穷',description:'这是有向图，边长全部非负。暂时标号记录目前找到的最短候选及前驱；只有全体暂时点中距离最小者，才转为永久标号。',formula:'d(1)=0；其他 d(v)=∞；p(v)=空',metrics:[metric('源点',1),metric('目标',8)],svg:()=>network(dijPos,dijEdges,{directed:true,labels:['0','∞','∞','∞','∞','∞','∞','∞'],heading:'Dijkstra：最小暂时标号 → 永久标号'}),table:table(['节点','初始 d','状态'],Array.from({length:8},(_,i)=>[i+1,i?'∞':0,'暂时']),'松弛时只改善候选值；不能立即把相邻点都设为永久标号。')});
  while(settled.size<8){
    let u=-1;for(let i=0;i<8;i++)if(!settled.has(i)&&(u<0||distance[i]<distance[u]))u=i;
    if(u<0||!Number.isFinite(distance[u]))break;
    settled.add(u);const changes=[];
    for(const [i,j,w] of dijEdges)if(i===u&&!settled.has(j)&&distance[u]+w<distance[j]){changes.push([i,j]);distance[j]=distance[u]+w;pred[j]=u;}
    const d=distance.slice(),pr=pred.slice(),done=[...settled],edge=copy(changes);
    const path=[];if(u===7)for(let at=7;pr[at]>=0;at=pr[at])path.unshift([pr[at],at]);
    const order=done.length;
    dijFrames.push({label:`永久 ${u+1}`,title:`节点 ${u+1} 的最短距离 ${d[u]} 已确定`,description:u===5?'确定节点 6 后，经 6 到 8 的候选距离是 17；目标节点还未永久标号，因此不能提前停止。':u===6?'经节点 7 到 8 只需 14+1=15，替换原候选 17，前驱由 6 改为 7。':u===7?'目标节点现在转为永久标号。沿前驱反查：8←7←5←2←1，得到最短路径 1→2→5→7→8，长度 15。':`从所有未确定节点中选择 d 最小的 ${u+1}，然后尝试通过它改善相邻点；已经永久标号的点不再改动。`,formula:'d(v) ← min{d(v), d(u)+w(u,v)}；改善时 p(v)←u',metrics:[metric('永久标号数',`${order} / 8`),metric('d(8)',fmt(d[7]))],svg:p=>network(dijPos,dijEdges,{directed:true,selected:path,active:u===7?path:edge,visited:done,labels:d.map(fmt),heading:u===7?'回溯得到长度 15 的最短路径':'绿色节点已确定；橙色边正在松弛',p}),table:table(['节点','距离 d','前驱','状态'],d.map((x,j)=>[j+1,fmt(x),pr[j]<0?'—':pr[j]+1,done.includes(j)?'永久':'暂时']),'暂时标号可能多次下降；目标转为永久标号后才可停止。',[mark(u,3)])});
  }
  const floydPos=[[65,165],[210,62],[210,264],[395,92],[440,250]];
  const floydEdges=[[0,1,3,[126,98]],[0,2,10,[130,234]],[1,3,5,[305,62]],[2,3,6,[300,163]],[2,4,15,[330,280]],[3,4,4,[438,165]]];
  const D=Array.from({length:5},(_,i)=>Array.from({length:5},(_,j)=>i===j?0:Infinity)),next=Array.from({length:5},()=>Array(5).fill(-1));
  floydEdges.forEach(([i,j,w])=>{D[i][j]=w;next[i][j]=j;if(!(i===2&&j===4)){D[j][i]=w;next[j][i]=i;}});
  const routeFor=(n,i,j)=>{const edges=[];if(n[i][j]<0)return edges;for(let guard=0;i!==j&&guard<10;guard++){const k=n[i][j];if(k<0)break;edges.push([i,k]);i=k;}return edges;};
  function floydGraph(d,n,k,p=1){
    const route=routeFor(n,0,4);let s=network(floydPos,floydEdges,{selected:route,active:route,visited:k<0?[]:[k],heading:k<0?'初始仅知道直接相连的边':`允许中转城市 1…${k+1} 后的距离`,p});
    // Only 3→5 is one-way. Mark its direction explicitly without turning all edges directed.
    s+=`<path d="M416,252l-8,-5l1,10z" fill="${M}"/>`;
    return s+text(260,313,`城市 1 → 5：${Number.isFinite(d[0][4])?'距离 '+d[0][4]:'尚不可达'}`,'graph-title','text-anchor="middle"');
  }
  const matrix=(d,caption,updates=[])=>table(['起点 / 终点','1','2','3','4','5'],d.map((r,i)=>[i+1,...r.map(fmt)]),caption,updates.map(([i,j])=>mark(i,j+1,'enter')));
  const initialD=copy(D),initialN=copy(next),floydFrames=[{label:'直接距离',title:'先建直接距离矩阵',description:'对角线为 0，不相连为 ∞。原图多数边双向，唯独 3→5 的 15 是单向；因此初始 d₃₅=15，而 d₅₃=∞。',formula:'D⁽⁰⁾ᵢᵢ=0；有边填边长，无边填 ∞',metrics:[metric('节点数',5),metric('d₁₅','∞')],svg:()=>floydGraph(initialD,initialN,-1),table:matrix(initialD,'行是起点、列是终点；按原图方向填写，不擅自对称化。')}];
  for(let k=0;k<5;k++){
    const old=copy(D),updates=[];
    for(let i=0;i<5;i++)for(let j=0;j<5;j++)if(old[i][k]+old[k][j]<old[i][j]){D[i][j]=old[i][k]+old[k][j];next[i][j]=next[i][k];updates.push([i,j]);}
    const d=copy(D),n=copy(next),pivot=k;
    floydFrames.push({label:`中转 ${k+1}`,title:`加入城市 ${k+1} 作为可选中转点`,description:k===3?'通过城市 4，1→5 的候选由 25 降至 8+4=12；同时改善 2↔3、2↔5、3↔5 等多对距离。':k===4?'没有新改善，全部中转点都检查完毕。最终最短距离矩阵对称，但这不能代替最初的有向边检查。':`检查所有点对 (i,j) 经 ${k+1} 中转是否更短；本轮共改善 ${updates.length} 个有序点对。注意 k 是最外层阶段。`,formula:`D⁽${k+1}⁾ᵢⱼ=min{D⁽${k}⁾ᵢⱼ, D⁽${k}⁾ᵢ,${k+1}+D⁽${k}⁾${k+1},ⱼ}`,metrics:[metric('本轮改善',updates.length),metric('d₁₅',fmt(d[0][4]))],svg:p=>floydGraph(d,n,pivot,p),table:matrix(d,'浅绿色格为本轮改进；同时保存路径信息以便最后还原。',updates)});
  }
  const finalD=copy(D),finalN=copy(next);
  floydFrames.push({label:'还原路线',title:'1→2→4→5，总距离为 12',description:'从路径记录中依次取得下一跳 2、4、5，边长相加为 3+5+4=12。不能把“中转矩阵”的分割点和“下一跳矩阵”混为一种恢复规则。',formula:'next(1,5)=2；next(2,5)=4；next(4,5)=5',metrics:[metric('最短路径','1 → 2 → 4 → 5'),metric('距离',12)],svg:p=>floydGraph(finalD,finalN,4,p),table:table(['当前点','到 5 的下一跳','该段边长'],[[1,2,3],[2,4,5],[4,5,4]],'本演示采用 next 下一跳记录；课件 S 表记录中转点，使用时应递归拆分。')});
  Object.assign(window.OPT_DEMOS ||= {}, {
    'network-mst':{title:'最小生成树：Prim 选边',formula:'连接所有节点，使所选边总权最小',variants:[{label:'六居民区',frames:mstFrames}]},
    'network-dijkstra':{title:'Dijkstra：从源点到各点',formula:'非负边权；最小暂时标号才转永久',variants:[{label:'城市 1 → 城市 8',frames:dijFrames}]},
    'network-floyd':{title:'Floyd：逐个开放中转点',formula:'所有点对；k 为最外层，保留下一跳',variants:[{label:'五城距离矩阵',frames:floydFrames}]}
  });
})();
