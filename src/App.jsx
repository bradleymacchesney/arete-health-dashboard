'use client'
import React,{useState as state,useEffect as effect,useMemo as memo,useRef as ref} from 'react'
import SleepTimeline from './SleepTimeline'
import TrainingPanel from './TrainingPanel'
import {Share2,Activity,LayoutGrid,HeartPulse,Moon,Footprints,Flame,Scale,Zap,Brain,Dumbbell,Orbit,ChartNoAxesCombined,Sparkles,ChevronLeft,ChevronRight,Cloud,Plus,RefreshCw,ArrowUp,ArrowDown,PanelLeft,SlidersHorizontal,X,Download,Watch,Timer,Mountain,Info,Heart,Check,ArrowRight,ChartScatter} from 'lucide-react'
import {trendGroups,today,seq,shift,mean,calculate,pairs,corr,discoveries,fields,clock,num,values,fmt,dateLabel,pad,linePath,workoutType,timeValue,burnInfo,metricKey,metricKeys,burnProjection} from './model'
import {createDemoData} from './demoData.js'
import {loadDemo,storeDemo,resetDemo} from './demoStore.js'
const hues=['#e7c17b','#e79b89','#95cabb','#e8aa6a','#a7bdd5','#d3bddc','#c6ce94']
const snap=['sleep','heart','hrv','burn','steps','weight','Energy'],icons=[Moon,Heart,Activity,Flame,Footprints,Scale,Zap],feel=['Mood','Energy','Anxiety','Stress']
const panels=['Sleep','Heart','Activity','Mind','Physique','Training'],glyphs=[Moon,HeartPulse,Footprints,Brain,Scale,Dumbbell],periods={'1D':1,'7D':7,'30D':30,'90D':90,'1Y':365,All:0}
const color=k=>hues[Math.max(0,snap.indexOf(k))]
function Modal({close,title,children}){
 let el=ref()
 effect(()=>{let d=el.current;d.showModal();return()=>d.close()},[])
 return <dialog ref={el} onCancel={close} onClick={e=>{if(e.target===el.current)close()}}><div className="inner"><div className="row"><h2>{title}</h2><button aria-label="Close" onClick={close}><X size={17}/></button></div>{children}</div></dialog>
}
function verticalScale(k,lo,hi,small=false){
 if(!num(lo)||!num(hi))return {ticks:[],at:()=>50}
 const unit=fields[k][1],span=hi-lo,pad=small?19:14
 const at=v=>span?pad+(100-2*pad)*(v-lo)/span:50
 const values=[lo]
 if(span>0){
  if(!small&&unit!=='yes/no'){
   const minimum=unit==='h'||unit==='time'?1/60:['steps','kcal','/10','bpm','cups','reps'].includes(unit)?1:0.1
   const count=span>=minimum*3?3:2
   const base=10**Math.floor(Math.log10(span/5))
   const step=unit==='h'||unit==='time'?[1,0.5,0.25,1/12,minimum].find(n=>n<=span/5)||minimum:Math.max(minimum,base*(span/base>=25?5:span/base>=10?2:1))
   for(let j=1;j<count;j++){
    const tick=Math.round((lo+span*j/count)/step)*step
    if(tick>lo&&tick<hi&&at(tick)-at(values.at(-1))>=16&&at(hi)-at(tick)>=16)values.push(tick)
   }
  }
  values.push(hi)
 }
 const label=v=>unit==='h'?Math.floor(Math.round(v*60)/60)+':'+String(Math.round(v*60)%60).padStart(2,'0'):unit==='time'||unit==='yes/no'?fmt(k,v):v.toLocaleString('en-CA',{maximumFractionDigits:span<.1?3:span<1?2:1})
 const ticks=values.map(v=>({pos:at(v),label:label(v)}))
 return {at,ticks}
}
function YPlot({axis,children}){
 return <div className="yPlot"><div className="yLabels">
 {axis.ticks.map(({pos,label})=><div key={pos} style={{bottom:pos+'%'}}>{label}</div>)}
 </div><div className="yContent">{children}</div></div>
}
function Line({series,labels=[],small=false,scale,desc='Trend',projection=null}){
 let [hover,set]=state(null),numbers=series.flatMap(s=>s.a.filter(num)),len=series[0].a.length
 if(projection)numbers.push(projection.value)
 const prior=projection?series[0].a.findLastIndex((v,j)=>j<projection.index&&num(v)):-1
 let lo=scale?.[0]??Math.min(...numbers),hi=scale?.[1]??Math.max(...numbers)
 let W=small?155:620,H=small?38:136,x=i=>len===1?W/2:6+i*(W-12)/(len-1)
 if(!numbers.length)return small?<div className="dash"/>:<div className="empty">No readings in this range</div>
 let axis=verticalScale(series[0].k,lo,hi,small),y=v=>H*(1-axis.at(v)/100)
 let i=hover!==null&&hover<len?hover:len-1
 return <div className={small?'spark':'line'}>
 {!small&&<div className="legend"><span>{labels[i]}</span>{series.map(s=><span key={s.k} style={{color:s.c}}>{desc==='Hourly heart rate'?'Hourly HR':fields[s.k][0]} {fmt(s.k,s.a[i])}</span>)}{projection&&<span style={{color:'#A2C2DF'}}>Today projected {fmt('burn',projection.value)}</span>}</div>}
 <YPlot axis={axis}><svg viewBox={'0 0 '+W+' '+H} role="img" aria-label={desc} preserveAspectRatio="none" onPointerMove={e=>{if(!small){let b=e.currentTarget.getBoundingClientRect();set(Math.round(Math.max(0,Math.min(1,(e.clientX-b.left)/b.width))*(len-1)))}}} onPointerLeave={()=>set(null)}>
 {axis.ticks.map(({pos})=><path key={pos} d={'M0 '+(H*(1-pos/100))+'h'+W} stroke="#ffffff13" strokeDasharray="4 5"/>)}
 {series.map(({a,c,k})=><g key={k} fill={c}>
 <path d={linePath(a,x,y)} fill="none" stroke={c} strokeWidth={small?1.7:2.3} strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
 {a.map((v,j)=>num(v)&&(len<35||(!num(a[j+1])&&!num(a[j-1]))||i===j)?<circle key={j} cx={x(j)} cy={y(v)} r={small?1.4:i===j?4:2}/>:null)}</g>)}
 {projection&&<g fill="#A2C2DF" opacity={0.8}>
 <title>{'Projected end of day · '+fmt('burn',projection.value)}</title>
 {prior>=0&&<path d={'M'+x(prior)+' '+y(series[0].a[prior])+' L'+x(projection.index)+' '+y(projection.value)} stroke="#A2C2DF" strokeWidth={small?1.5:1.8} strokeDasharray={small?'3 2':'6 4'} strokeLinecap="round" vectorEffect="non-scaling-stroke" fill="none"/>}
 <circle cx={x(projection.index)} cy={y(projection.value)} r={small?1.8:3.2}/></g>}
 {!small&&hover!==null&&<path d={'M'+x(i)+' 0v'+H} stroke="#eee6" />}</svg></YPlot>
 {!small&&<div className="axis"><span>{labels[0]}</span><span>{fmt(series[0].k,lo)} – {fmt(series[0].k,hi)}</span><span>{len>1?labels.at(-1):''}</span></div>}</div>
}
const mindColors={Mood:'#65AEFF',Energy:'#5DD991',Anxiety:'#FFA547',Stress:'#FF616B'}
function Graph({data,days,keys,scale,palette,projection=null}){
 return <Line labels={days.map(dateLabel)} projection={projection} scale={scale} series={keys.map((k,i)=>({a:days.map(d=>data[d]?.[k]),k,c:palette?.[k]??(keys.length===1?color(k):hues[i])}))}/>
}
function MetricOptions({data,selected,explorer=false}){
 return <>{trendGroups(data,selected,explorer).map(([title,keys])=><optgroup key={title} label={title}>{keys.map(k=><option key={k} value={k}>{fields[k][0]}</option>)}</optgroup>)}</>
}
function Explorer({data,days,choice,setChoice}){
 let [x,y,lag]=choice.map((k,i)=>i<2?metricKey(k):k),p=pairs(data,days,x,y,lag),r=corr(p),[tip,setTip]=state(null)
 let ax=p.map(v=>v.a),ay=p.map(v=>v.b),lx=Math.min(...ax),hx=Math.max(...ax),ly=Math.min(...ay),hy=Math.max(...ay)
 let axis=verticalScale(y,ly,hy)
 let pos=(v,l,h)=>h===l?50:3+94*(v-l)/(h-l)
 return <article id="explore"><h2><ChartScatter/>Correlation explorer</h2><div className="choices">
 {[x,y].map((key,i)=><label key={i}>{i?'Outcome':'Compare'}<select value={key} onChange={e=>{setTip(null);setChoice(i?[x,e.target.value,lag]:[e.target.value,y,lag])}}><MetricOptions data={data} selected={key} explorer/></select></label>)}
 <label>Outcome timing<select value={lag} onChange={e=>{setTip(null);setChoice([x,y,+e.target.value])}}>{[0,1,2,3,7,14,30].map(n=><option key={n} value={n}>{n===0?'Same day':n===1?'Next day':n+' days later'}</option>)}</select></label></div>
 <div className="scatterwrap"><div><div className="legend">{p.includes(tip)?dateLabel(tip.d)+' · '+fmt(x,tip.a)+' → '+dateLabel(tip.e)+' · '+fmt(y,tip.b):fields[y][0]+' ↑'}</div>
 <YPlot axis={axis}><div className="scatter">{axis.ticks.map(({pos})=><i key={pos} className="yGuide" style={{bottom:pos+'%'}}/>)}{!p.length?'No paired readings in this period':p.map(o=><button className="point" onFocus={()=>setTip(o)} onMouseEnter={()=>setTip(o)} onClick={()=>setTip(o)} key={o.d} title={o.d+' · '+fmt(x,o.a)+' → '+fmt(y,o.b)} style={{left:pos(o.a,lx,hx)+'%',bottom:axis.at(o.b)+'%'}}/>)}</div></YPlot>
 <div className="axis">{fmt(x,lx)}<span>{fields[x][0]} →</span>{fmt(x,hx)}</div></div>
 <div><small>PEARSON r</small><h1>{num(r)?r.toFixed(2):'—'}</h1><strong>{p.length} paired days</strong><p>{!num(r)?'Needs at least three pairs with variation in both measures.':p.length<7?'Too few days for a useful interpretation.':Math.abs(r)<.2?'Little linear relationship in these entries.':'Higher '+fields[x][0].toLowerCase()+' values tend to coincide with '+(r>0?'higher ':'lower ')+fields[y][0].toLowerCase()+' values.'}</p></div></div>
 <p>Only recorded pairs in this period count. Sleep is dated by wake-up day. Use next day for coffee before sleep. No-coffee days count as zero cups and have no last-cup time. Yes = 1, no = 0. Associations don’t establish cause.</p></article>
}
function Editor({db,start,done,close}){
 let [day,D]=state(start),[base,B]=state(db[start]||{}),[v,V]=state(base),[message,M]=state(''),[busy,Z]=state(false)
 function change(k,value){V(prev=>({...prev,[k]:value,...(k==='Workout'&&value!==1?{Lift:null,strength:null,reps:null,WorkoutMinutes:null,WorkoutCalories:null,WorkoutHour:null,'Muscle groups':null,'Workout type':null}:{}),...(k==='coffee'&&value===-1?{cups:0}:k==='coffee'&&value>=0&&value!==null&&!prev.cups?{cups:1}:k==='cups'&&value===0?{coffee:-1}:k==='cups'&&value>0&&prev.coffee===-1?{coffee:null}:{})}))}
 function input(k,max=9999,step=1){return <label>{fields[k][0]} · {fields[k][1]}<input type="number" inputMode={step===1?'numeric':'decimal'} min="0" max={max} step={step} disabled={num(v.auto?.[k])} value={v.auto?.[k]??v[k]??''} onChange={e=>change(k,e.target.value===''?null:+e.target.value)}/></label>}
 function choose(k,items){return <div className="group"><label>{fields[k][0]}</label><div className="score">{items.map(([value,title])=><button key={value} type="button" aria-pressed={v[k]===value} onClick={()=>change(k,v[k]===value?null:value)}>{title}</button>)}</div></div>}
 function time(k){return <label>{fields[k][0]}<select value={k==='weedHour'&&v.weed===1&&!num(v.weedHour)?'unknown':v[k]??''} onChange={e=>{let t=e.target.value;if(k==='weedHour')V(prev=>({...prev,weed:t===''?0:1,weedHour:t===''||t==='unknown'?null:+t}));else change(k,t===''?null:+t)}}><option value="">{k==='weedHour'?'None':'Skip'}</option>{k==='weedHour'&&base.weed===1&&!num(base.weedHour)&&<option value="unknown">Used · time unknown</option>}{k==='coffee'&&<option value="-1">No coffee</option>}{Array.from({length:24},(_,h)=><option key={h} value={h}>{clock(h)}</option>)}</select></label>}
 async function submit(e){e.preventDefault();Z(true);try{await done({[day]:{...v,weed:num(v.weedHour)?1:v.weed??0}},'edit',base);close()}catch(e){M(e.message);Z(false)}}
 return <Modal close={close} title="Daily check-in"><form onSubmit={submit}>
 <input aria-label="Entry date" type="date" required max={today()} value={day} onChange={e=>{let d=e.target.value;if(d&&d<=today()){if(JSON.stringify(v)!==JSON.stringify(base)&&!confirm('Discard unsaved edits to change the date?'))return;D(d);B(db[d]||{});V(db[d]||{})}}}/>
 <p>1 = low · 10 = high. Skip anything you didn’t track.</p>
 {feel.map(k=><React.Fragment key={k}>{choose(k,Array.from({length:10},(_,i)=>[i+1,i+1]))}</React.Fragment>)}
 <div className="formgrid">{time('coffee')}{input('cups',40)}{input('alcohol',99,.5)}{time('weedHour')}{time('first')}{time('last')}</div>
 {num(v['Caffeine after 2 pm'])&&<p>Previous log · Caffeine after 2 pm {v['Caffeine after 2 pm']?'yes':'no'}</p>}
 {v.auto?.Workout===1?<p>Sample wearable workout · {v.auto.training?.join(', ')||'Fitbit'}</p>:choose('Workout',[[0,'Rest'],[1,'Trained']])}
 {(v.Workout===1||v.auto?.Workout===1)&&<>
 <div className="group"><label>Workout type</label><div className="score">{['Weights','Cardio','Both'].map(kind=><button key={kind} type="button" aria-pressed={(v['Workout type']||workoutType(v.auto?.training))===kind} onClick={()=>change('Workout type',kind)}>{kind}</button>)}</div></div>
 <div className="formgrid">
 {input('WorkoutCalories',10000)}
 <label>Workout time<input aria-label="Workout time" type="time" value={timeValue(v.auto?.WorkoutHour??v.WorkoutHour)} disabled={num(v.auto?.WorkoutHour)} onChange={e=>{let [h,m]=e.target.value.split(':').map(Number);change('WorkoutHour',e.target.value?h+m/60:null)}}/></label>
 </div>
 {num(v.auto?.WorkoutCalories)&&<p>Workout calories from the simulated wearable.</p>}
 </>}
 <hr/>{num(v.fitbitMinutes)?<p>Sample wearable sleep · {fmt('sleep',v.fitbitMinutes/60)}</p>:<details open={num(base.sleep)}><summary>Estimate sleep if you missed a night</summary><div className="formgrid"><label>Hours<input type="number" min="0" max="23" inputMode="numeric" value={num(v.sleep)?Math.floor(Math.round(v.sleep*60)/60):''} onChange={e=>change('sleep',e.target.value===''?null:+e.target.value+(Math.round((v.sleep||0)*60)%60)/60)}/></label><label>Minutes<input type="number" min="0" max="59" inputMode="numeric" value={num(v.sleep)?Math.round(v.sleep*60)%60:''} onChange={e=>change('sleep',Math.floor(v.sleep||0)+Number(e.target.value)/60)}/></label></div><p>Use the date you woke up.</p><button type="button" onClick={()=>change('sleep',null)}>Clear estimate</button></details>}
 <details><summary>Weight & manual readings</summary><div className="formgrid">{input('weight',2000,.1)}{input('heart',300)}{input('hrv',2000,.1)}{input('steps',300000)}{input('burn',30000)}{input('distance',1000,.01)}{input('active',1440)}</div><p>Synced values take priority. Enter manual daily calories before any separately logged untracked workout.</p></details>
 <label>Notes<textarea maxLength={1200} value={v.notes||''} onChange={e=>change('notes',e.target.value)}/></label>
 <div className="sticky">{message&&<p role="alert">{message}</p>}<button disabled={busy} className="primary">{busy?'Saving…':'Save check-in'}</button></div>
 </form></Modal>
}
function Importer({close,done}){
 let [n,N]=state(30),[message,M]=state('')
 async function simulate(){
  await done(createDemoData(today(),n),'auto')
  M('Loaded '+n+' days of fictional wearable readings into this browser.')
 }
 return <Modal title="Simulated wearable import" close={close}>
  <p>This portfolio demo uses synthetic Fitbit-style readings. No account is connected, and this action makes no network requests.</p>
  <label>Import range<select value={n} onChange={e=>N(+e.target.value)}>{[7,30,90].map(z=><option key={z} value={z}>Last {z} days</option>)}</select></label>
  <button className="primary" onClick={simulate}>Load sample readings</button><p role="status">{message}</p>
 </Modal>
}
function Sample({children}){return <div className="empty">{children}</div>}
const defaultOrder=[0,1,2,3,4,5]
export default function App(){
 let [db,setDB]=state(loadDemo),[status,S]=state('Demo data'),[period,P]=state('7D'),[current,T]=state(''),[picked,pick]=state(''),previousRange=ref('7D'),[modal,M]=state(null),[narrow,A]=state(false),[menu,U]=state(false),[order,O]=state(defaultOrder),[choice,C]=state(['coffee','sleep',1]),[savedMetric,K]=state('sleep')
 const metric=metricKey(savedMetric)
 function reload(){setDB(loadDemo());S('Demo data')}
 effect(()=>{T(today())
 try{let saved=JSON.parse(localStorage.getItem('arete-demo-panel-order'));if(saved?.slice().sort().join()==='0,1,2,3,4,5')O(saved)}catch{}
 },[])
 async function done(updates,mode){
  const next={...db}
  for(const [day,value] of Object.entries(updates)){
   next[day]=mode==='auto'?{...next[day],...value,auto:{...next[day]?.auto,...value.auto}}:value
  }
  setDB(storeDemo(next));S('Saved locally')
 }
 let logs=db,data=memo(()=>calculate(logs),[logs])
 const now=picked&&picked<current?picked:current,past=now!==current
 function chooseDay(d){
 if(!d||d>current||d<'1900-01-01')return
 if(d===current){if(past)P(previousRange.current);pick('')}
 else{if(!past){previousRange.current=period;P('1D')}pick(d)}
 }
 if(!now)return <main>Opening ARETE…</main>
 const hist=Object.keys(logs).sort(),len=periods[period]||Math.max(1,Math.floor((Date.parse(now)-Date.parse(hist[0]||now))/86400000)+1),days=seq(now,len),prior=seq(shift(now,-1),30),v=(k,d=now)=>data[d]?.[k],vs=(k,ds=days)=>values(data,ds,k),avg=k=>mean(vs(k)),trends=discoveries(data,days)
 function jump(id){U(false);document.getElementById(id)?.scrollIntoView({behavior:'smooth'})}
 function openMetric(k){K(metricKey(k));M('detail')}
 function move(i,step){let a=order.slice();[a[i],a[i+step]]=[a[i+step],a[i]];O(a);try{localStorage.setItem('arete-demo-panel-order',JSON.stringify(a))}catch{}}
 function delta(k){let av=mean(vs(k,prior)),value=v(k)
 if(!num(value))return past?'No reading':'No reading today'
 if(!num(av))return 'Building baseline'
 let diff=value-av
 return (diff>=0?'+':'−')+fmt(k,Math.abs(diff))+' vs 30d'}
 function stats(ks){return <div className="stats">{ks.map(k=><button key={k} onClick={()=>openMetric(k)}><span>{fields[k][0]}</span><b>{fmt(k,avg(k))}</b></button>)}</div>}
 const projection=burnProjection(logs,days,current)
 function graph(...keys){return <Graph {...{data,days,keys}} projection={keys.length===1&&keys[0]==='burn'?projection:null}/>}
 let latest=key=>days.findLast(d=>logs[d]?.auto?.[key]?.length),night=latest('stages'),hours=latest('hourly'),weights=vs('weight')
 let beds=vs('bed'),sleepNight=night??days.findLast(d=>num(v('sleep',d)))
 function section(i){
 switch(i){
 case 0:return <><div className="sleep-average-heading">Range averages <span>· {period}</span></div>{stats(['sleep','bed','wake'])}
 <p className="sleep-bed-variation">Bedtime variation {beds.length>1?Math.round(Math.sqrt(mean(beds.map(x=>(x-mean(beds))**2)))*60)+' min':'—'}</p>
 {night?<SleepTimeline key={night} night={dateLabel(night)} record={logs[night].auto} total={fmt('sleep',v('sleep',night))}/>:<>{sleepNight&&<div className="sleep-timeline sleep-no-stages"><div className="sleep-timeline-top"><p>Latest night · {dateLabel(sleepNight)}</p><b className="sleep-night-total">{fmt('sleep',v('sleep',sleepNight))} <span>total sleep</span></b></div></div>}<Sample>Load sample sleep to see the stages.</Sample></>}</>
 case 1:return <>{stats(['heart','hrv'])}{hours?<Line labels={Array.from({length:24},(_,i)=>dateLabel(hours)+' · '+clock(i))} series={[{k:'heart',c:hues[1],a:logs[hours].auto.hourly}]} desc="Hourly heart rate"/>:graph('heart')}{stats(['moderate','vigorous','peak'])}</>
 case 2:return <>{stats(['steps','distance','active'])}{graph('burn')}<p>Average burn · {fmt('burn',avg('burn'))} per recorded day</p>{days.some(d=>burnInfo(logs[d]).partial)&&<p>Days without a daily total show recorded workout calories only.</p>}</>
 case 3:return <><Graph data={data} days={days} keys={feel} palette={mindColors} scale={[1,10]}/>{stats(['Mood','Stress','Energy'])}</>
 case 4:return <>{graph('weight')}<div className="stats"><div>7-day mean<b>{fmt('weight',mean(vs('weight',seq(now,7))))}</b></div><div>Range change<b>{weights.length>1?fmt('weight',weights.at(-1)-weights[0]):'—'}</b></div><div>Per week<b>{(()=>{let ds=days.filter(d=>num(v('weight',d))),n=(Date.parse(ds.at(-1))-Date.parse(ds[0]))/86400000;return n>=7?fmt('weight',(weights.at(-1)-weights[0])*7/n):'—'})()}</b></div></div></>
 case 5:return <TrainingPanel {...{days,data,logs}}/>
 }}
 let report=[['overview','Overview',LayoutGrid],['metrics','Health panels',HeartPulse],['explore','Correlations',ChartNoAxesCombined],['findings','Discoveries',Sparkles]]
 let exportData=()=>{let ks=metricKeys,safe=x=>JSON.stringify(x??'').replaceAll('"','""'),csv=[['date',...ks,'entry JSON'],...hist.map(d=>[d,...ks.map(k=>v(k,d)??''),'"'+safe(logs[d])+'"'])].map(a=>a.join(',')).join('\n'),a=document.createElement('a');a.download='arete-'+current+'.csv';a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
 let score=v('recovery')

 return <div className={'app '+(narrow?'compact ':'')+(menu?'menu':'')}>
 {menu&&<div className="shade" onClick={()=>U(false)}/>}
 <aside><div className="brand"><span>ARETE</span></div>
 <nav>{report.map(([id,title,Icon])=><button key={id} title={title} onClick={()=>jump(id)}><Icon/><span>{title}</span></button>)}</nav>
 <div className="spacer"/><nav><button onClick={()=>M('order')} title="Arrange panels"><SlidersHorizontal/><span>Arrange panels</span></button>
 <button onClick={exportData} title="Export CSV"><Download/><span>Export CSV</span></button><button onClick={()=>{if(confirm('Reset local demo edits and restore fictional data?')){setDB(resetDemo());S('Demo data')}U(false)}} title="Reset sample data"><Orbit/><span>Reset demo</span></button></nav>
 <div className="profile"><b>A</b><span>Demo profile<br/><small>FICTIONAL DATA</small></span></div></aside>
 <main id="overview"><div className="top row"><div className="row"><button aria-label="Toggle sidebar" onClick={()=>window.innerWidth<=850?U(!menu):A(!narrow)}><PanelLeft/></button><button className="quiet" onClick={reload}><Cloud/>{status}</button></div>
 <div className="row"><button onClick={()=>M('sync')}><Watch/>Sample import</button><button className="primary" onClick={()=>M('edit')}><Plus/>{past?'Log '+dateLabel(now):'Check in'}</button></div></div>

 <div className="hero"><div className="mobilemark">ARETE</div><small>{new Date(now+'T12:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'}).toUpperCase()}</small>
 <h1>Health overview</h1>
 <span className="motto" lang="la">Memento mori</span>
 <p>Portfolio demo · All readings are fictional. Edits stay in this browser.</p>
 </div>
 <div className="row heading snapshot"><div><h2 aria-live="polite">{!past?'Today’s snapshot':now===shift(current,-1)?'Yesterday’s snapshot':'Snapshot · '+dateLabel(now)}</h2><span>vs. previous 30 days</span></div>
 <div className="daynav"><button aria-label="Previous day" disabled={now==='1900-01-01'} onClick={()=>chooseDay(shift(now,-1))}><ChevronLeft/></button>
 <input aria-label="Snapshot date" type="date" min="1900-01-01" max={current} value={now} onChange={e=>chooseDay(e.target.value)}/>
 <button aria-label="Next day" disabled={!past} onClick={()=>chooseDay(shift(now,1))}><ChevronRight/></button>
 <button disabled={!past} onClick={()=>chooseDay(current)}>Today</button></div></div>
 <div className="tiles">{snap.map((k,i)=>{let Icon=icons[i];return <button key={k} onClick={()=>openMetric(k)} style={{'--accent':hues[i]}}><div><Icon/>{fields[k][0]}</div><b>{fmt(k,v(k))}</b>
 <Line small series={[{k,c:hues[i],a:seq(now,14).map(d=>v(k,d))}]} projection={k==='burn'?burnProjection(logs,seq(now,14),current):null}/><span>{delta(k)}</span>{k==='burn'&&projection&&<span style={{display:'block',color:'#A2C2DF'}}>Projected {fmt('burn',projection.value)}</span>}</button>})}</div>
 <div className="row heading" id="metrics"><h2>Health panels</h2><div className="tabs">{Object.keys(periods).map(p=><button key={p} aria-pressed={period===p} onClick={()=>P(p)}>{p}</button>)}</div></div>
 <p className="range">{len===1?dateLabel(now)+' · Showing one day. Choose a longer range for trends and correlations.':dateLabel(days[0])+' – '+dateLabel(now)+' · Averages use recorded days only. Range applies to panels and correlations.'}</p>
 <div className="big"><article><div className="row"><h2><Activity/>Trend</h2><select aria-label="Trend metric" value={metric} onChange={e=>K(e.target.value)}><MetricOptions data={data} selected={metric}/></select></div>
 {(vs(metric).length||metric==='burn'&&projection)?graph(metric):<Sample>{'No readings for this metric.'}</Sample>}</article>
 <article className="recovery"><h2><Orbit/>Recovery {past?dateLabel(now):'today'}</h2><div className="ring" style={{background:'conic-gradient(#e4b964 '+(score??0)+'%,#373532 0)'}}><div>{score??'—'}<small>OUT OF 100</small></div></div>
 <p>{num(score)?score>60?'Above your usual baseline':score<40?'Below your usual baseline':'Near your usual baseline':'Needs sleep, resting HR and HRV plus 7 prior readings of each in 30 days.'}</p>
 <details><summary>How it works</summary><p>Personal trend only. Each measure starts at 50. A standard deviation adds 20 points for higher sleep or HRV, or lower resting HR. Minimum spreads are 30 min, 5 ms and 3 bpm. Each is capped at 0–100, then averaged. This isn’t a clinical or Fitbit score.</p></details></article></div>
 <div className="panels">{order.map(i=>{let Icon=glyphs[i];return <article key={i} className={i===5?'training-panel':undefined} style={{'--panel':hues[i]}}><h2><Icon/>{panels[i]}</h2>{section(i)}</article>})}</div>
 <Explorer {...{data,days,choice,setChoice:C}}/>
 <article id="findings"><h2><Sparkles/>Automatic discoveries</h2><p>Strongest observed patterns across {period}. Each needs 14 paired days, 4 observations per group and |r| ≥ 0.35. Multiple comparisons can surface coincidences.</p>
 {trends.length?trends.map(({x,y,l,r,p,g,mid,avg})=><button className="finding" key={x+y+l} onClick={()=>{C([x,y,l]);jump('explore')}}><span><b>{fields[x][0]} → {l?'next-day ':''}{fields[y][0].toLowerCase()}</b>
 <p>{fields[x][1]==='yes/no'?'Yes':'Above '+fmt(x,mid)} · {fmt(y,avg[1])} ({g[1].length} days) vs {fields[x][1]==='yes/no'?'no':'at or below'} · {fmt(y,avg[0])} ({g[0].length} days)</p>
 <small>{p.length<30?'EARLY SIGNAL':'EXPLORATORY'} · {p.length} PAIRS · r {r.toFixed(2)}</small></span><ChevronRight/></button>):<Sample>{len<14?<button onClick={()=>P('30D')}>Use a 30-day window <ChevronRight/></button>:'No qualifying patterns in this period yet.'}</Sample>}</article>
 <footer>ARETE portfolio demo · Synthetic data only · No account or external API connection.</footer>
 </main>
 {modal==='edit'&&<Editor db={db} start={now} done={done} close={()=>M(null)}/>}
 {modal==='sync'&&<Importer done={done} close={()=>M(null)}/>}
 {modal==='order'&&<Modal title="Arrange panels" close={()=>M(null)}>{order.map((i,j)=><div className="row arrangement" key={i}>{panels[i]}<div className="row"><button disabled={!j} onClick={()=>move(j,-1)} aria-label="Move up"><ArrowUp/></button><button disabled={j===5} onClick={()=>move(j,1)} aria-label="Move down"><ArrowDown/></button></div></div>)}</Modal>}
 {modal==='detail'&&<Modal title={fields[metric][0]} close={()=>M(null)}><div className="tabs">{Object.keys(periods).map(p=><button key={p} aria-pressed={period===p} onClick={()=>P(p)}>{p}</button>)}</div>{graph(metric)}<p>Average · {fmt(metric,avg(metric))} · {vs(metric).length} readings</p><p>Previous 30 days · {fmt(metric,mean(vs(metric,prior)))}</p>{days.slice().reverse().filter(d=>num(v(metric,d))).map(d=><div key={d} className="row arrangement"><span>{d}</span><span>{metric==='recovery'?'Calculated':metric==='burn'?burnInfo(logs[d]).source:num(logs[d]?.auto?.[metric])||metric==='sleep'&&num(logs[d]?.fitbitMinutes)?'Google Health':metric==='sleep'?'Estimate':'Check-in'}</span><b>{fmt(metric,v(metric,d))}</b></div>)}</Modal>}
 </div>
}

