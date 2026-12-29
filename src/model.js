export const pad=n=>String(n).padStart(2,'0'),today=()=>new Date().toLocaleDateString('sv-SE'),shift=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),dateLabel=d=>new Date(d+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}),num=Number.isFinite
export const seq=(end,n)=>Array.from({length:n},(_,i)=>shift(end,1+i-n)),mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null
export const clock=h=>h===-1?'None':(Math.floor(h)%12||12)+(Math.round(h*60)%60?':'+pad(Math.round(h*60)%60):'')+(h<12?' am':' pm')
export const fields={
 sleep:['Sleep','h'],heart:['Resting HR','bpm'],hrv:['HRV','ms'],burn:['Calories burned','kcal'],steps:['Steps','steps'],weight:['Weight','lb'],Energy:['Energy','/10'],
 Mood:['Mood','/10'],Stress:['Stress','/10'],Anxiety:['Anxiety','/10'],Focus:['Focus','/10'],social:['Social connection','/10'],
 Workout:['Workout','yes/no'],strength:['Top set load','lb'],reps:['Top set reps','reps'],WorkoutMinutes:['Workout duration','min'],WorkoutCalories:['Workout calories','kcal'],WorkoutHour:['Workout time','time'],active:['Active minutes','min'],distance:['Distance','km'],
 coffee:['Last coffee','time'],cups:['Coffees','cups'],alcohol:['Alcohol','drinks'],weed:['Cannabis use','yes/no'],weedHour:['First cannabis use','time'],first:['First meal','time'],last:['Last meal','time'],
 deep:['Deep sleep','min'],rem:['REM sleep','min'],light:['Light sleep','min'],awake:['Awake','min'],bed:['Bedtime','time'],wake:['Wake time','time'],moderate:['Moderate zone','min'],vigorous:['Vigorous zone','min'],peak:['Peak zone','min'],recovery:['Recovery','/100'],legacy:['Caffeine after 2 pm','yes/no']}
export const fmt=(k,v,unit=true)=>{
 if(!num(v))return '—'
 let u=fields[k][1]
 if(u==='time')return clock(((Math.round(v*60)+1440)%1440)/60)
 if(u==='h')return Math.floor(Math.round(v*60)/60)+'h '+pad(Math.round(v*60)%60)+'m'
 if(u==='yes/no')return v===0?'No':v===1?'Yes':Math.round(100*v)+'%'
 return v.toLocaleString('en-CA',{maximumFractionDigits:['kcal','steps'].includes(u)?0:1})+(unit&&u!=='steps'?' '+u:'')
}
// WorkoutCalories is stored independently for check-in. Derive the daily
// display once, without ever modifying or accumulating the stored inputs.
export function burnInfo(r={}){
 const auto=r.auto||{},fitbit=num(auto.burn),manualBaseline=num(r.burn)
 const baseline=fitbit?auto.burn:manualBaseline?r.burn:null
 const manual=num(r.WorkoutCalories)?r.WorkoutCalories:null
 const synced=num(auto.WorkoutCalories)?auto.WorkoutCalories:null
 const recordedWorkout=auto.Workout===1||synced!==null||num(auto.WorkoutMinutes)||Boolean(auto.training?.length)
 if(baseline!==null){
  const add=manual!==null&&!recordedWorkout
  return {value:baseline+(add?manual:0),source:(fitbit?'Google Health':'Check-in')+(add?' + workout':''),partial:false}
 }
 const workout=synced??manual
 return {value:workout,source:workout===null?'No reading':synced!==null?'Google Health · workout only':'Check-in · workout only',partial:workout!==null}
}
// A display-only end-of-day estimate: use completed calendar days, rather
// than extrapolating an incomplete current-day total or counting workouts twice.
export function projectBurn(logs,current){
 const workout=r=>[r.auto?.WorkoutCalories,r.WorkoutCalories].find(v=>num(v)&&v>=0)??0
 const baseline=seq(shift(current,-1),30).flatMap(d=>{
  const r=logs[d]||{},actual=burnInfo(r)
  if(actual.partial||!num(actual.value)||actual.value<=0)return []
  const nonWorkout=actual.value-workout(r)
  return nonWorkout>0?[nonWorkout]:[]
 })
 if(!baseline.length)return null
 const r=logs[current]||{},actual=burnInfo(r).value
 return Math.max(Math.round(mean(baseline)+workout(r)),actual??0)
}
export function burnProjection(logs,days,current){
 if(days.at(-1)!==current)return null
 const value=projectBurn(logs,current)
 return num(value)?{index:days.length-1,value}:null
}
export const metricKey=k=>k==='WorkoutCalories'?'burn':k
export const metricKeys=Object.keys(fields).filter(k=>k!=='WorkoutCalories')
export const raw=(r={},k)=>k==='burn'?burnInfo(r).value:k==='sleep'&&num(r.fitbitMinutes)?r.fitbitMinutes/60:k==='legacy'?r['Caffeine after 2 pm']:k==='coffee'&&r.coffee<0?null:k==='bed'&&r.auto?.bed<12?r.auto.bed+24:r.auto?.[k]??r[k]
export function calculate(db){
 const data={}
 for(const [d,r] of Object.entries(db)){
 let row=data[d]={}
 for(let k of metricKeys){let v=raw(r,k);if(num(v))row[k]=v}
 if(r.coffee===-1)row.cups=0
 }
 for(const [d,r] of Object.entries(data)){
 const hist=seq(shift(d,-1),30),parts=[]
 for(let k of ['sleep','heart','hrv']){
 let sample=hist.map(x=>data[x]?.[k]).filter(num)
 if(num(r[k])&&sample.length>=7){
 let m=mean(sample),sd=Math.max(k==='sleep'?.5:k==='heart'?3:5,Math.sqrt(mean(sample.map(x=>(x-m)**2))))
 parts.push(Math.max(0,Math.min(100,50+20*(r[k]-m)/sd*(k==='heart'?-1:1))))
 }}
 if(parts.length===3)r.recovery=Math.round(mean(parts))
 }return data
}
export const values=(data,days,k)=>days.map(d=>data[d]?.[k]).filter(num)
export function pairs(data,days,x,y,lag){
 let end=days.at(-1)
 return days.flatMap(d=>{let e=shift(d,lag),a=data[d]?.[x],b=data[e]?.[y]
 return num(a)&&num(b)&&e<=end?[{a,b,d,e}]:[]})
}
export function corr(p){
 if(p.length<3)return null
 let a=mean(p.map(v=>v.a)),b=mean(p.map(v=>v.b)),xx=0,yy=0,xy=0
 for(let v of p){xx+=(v.a-a)**2;yy+=(v.b-b)**2;xy+=(v.a-a)*(v.b-b)}
 return xx*yy>0?xy/Math.sqrt(xx*yy):null
}
export function discoveries(data,days){
 let tests=[['coffee','sleep',1],['cups','deep',1],['alcohol','hrv',1],['weed','rem',1],['weedHour','sleep',1],['weedHour','rem',1],['sleep','Energy',0],['sleep','Anxiety',0],['sleep','Focus',0],['Workout','Mood',0],['Stress','heart',1],['social','Mood',0],['first','Energy',0],['last','sleep',1],['steps','Stress',0],['active','sleep',1],['Workout','Energy',1],['hrv','Energy',0],['Stress','sleep',1],['bed','sleep',0]]
 return tests.flatMap(([x,y,l])=>{
 let p=pairs(data,days,x,y,l),r=corr(p)
 if(!num(r)||p.length<14||Math.abs(r)<.35)return []
 let mid=mean(p.map(z=>z.a)),g=[false,true].map(b=>p.filter(z=>(z.a>mid)===b))
 if(g.some(a=>a.length<4))return []
 return [{x,y,l,p,r,mid,g,avg:g.map(a=>mean(a.map(z=>z.b)))}]
 }).sort((a,b)=>Math.abs(b.r)-Math.abs(a.r)).slice(0,4)
}

const trendSections = [
 ['Overview', ['sleep','weight','heart','hrv','steps','burn','recovery']],
 ['Wellbeing', ['Anxiety','Energy','Mood','Stress']],
 ['Sleep details', ['awake','bed','deep','light','rem','wake']],
 ['Activity', ['active','distance','Workout','WorkoutMinutes','WorkoutHour']],
 ['Heart rate zones', ['moderate','peak','vigorous']],
 ['Habits', ['alcohol','cups','weedHour','first','coffee','last']]
]
export function trendGroups(data,selected,explorer=false){
 selected=metricKey(selected)
 const recorded=new Set(Object.values(data).flatMap(row=>Object.keys(row)))
 const sections=explorer?trendSections.map(([title,keys])=>[
   title,title==='Habits'?[...keys,'weed','legacy']:title==='Wellbeing'?[...keys,'Focus','social']:keys
 ]):trendSections
 return sections.map(([title,keys],index)=>[
  title,index===0?keys:keys.filter(k=>k==='Energy'||k===selected||recorded.has(k))
   .sort((a,b)=>fields[a][0].localeCompare(fields[b][0],'en'))
 ]).filter(([,keys])=>keys.length)
}

// Missing values remain absent. Keep the original x index, bridging only between
// actual recorded values rather than creating artificial intermediate readings.
export function linePath(values,x,y){
 return values.flatMap((v,i)=>num(v)?[[x(i),y(v)]]:[]).map(([a,b],i)=>(i?'L':'M')+a+' '+b).join(' ')
}
export function workoutType(labels=[]){
 const types=labels.map(s=>String(s).toLowerCase())
 let weights=types.some(t=>/weight|strength|resistance|bodybuild|powerlift/.test(t))
 let cardio=types.some(t=>/cardio|aerobic|running|run|walk|cycl|bik|elliptical|treadmill|swim|rowing|stair|spin|dance|jog|hiit|hiking/.test(t))
 return weights&&cardio?'Both':weights?'Weights':cardio?'Cardio':''
}
export function timeValue(v){
 if(!num(v))return ''
 let m=Math.round(v*60);return pad(Math.floor(m/60)%24)+':'+pad(m%60)
}
