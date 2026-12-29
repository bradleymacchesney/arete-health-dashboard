'use client'
import React,{useState} from 'react'
import {clock,num} from './model'

const styles={
 DEEP:{label:'Deep',color:'#a997d2'},
 LIGHT:{label:'Light',color:'#a7bdd5'},
 REM:{label:'REM',color:'#95cabb'},
 AWAKE:{label:'Awake',color:'#e7c17b'}
}
const unknown={label:'Unclassified',color:'#8a8fa1'}
const info=k=>styles[k]||unknown
const minutes=m=>Math.round(m)+' min'

export default function SleepTimeline({night,record,total}){
 const segments=(record.stages||[]).filter(s=>Array.isArray(s)&&Number.isFinite(s[1])&&s[1]>0).map(([stage,m],i)=>({stage:styles[stage]?stage:'UNKNOWN',m,i}))
 const [selected,setSelected]=useState(null),[hover,setHover]=useState(null)
 const active=hover??selected
 const focused=typeof active==='number'?segments[active]:null
 const stage=focused?.stage||(typeof active==='string'?active:null)
 const keys=[...Object.keys(styles),...(segments.some(s=>s.stage==='UNKNOWN')?['UNKNOWN']:[])]
 const totals=Object.fromEntries(keys.map(k=>[k,num(record[k.toLowerCase()])?record[k.toLowerCase()]:segments.reduce((n,s)=>n+(s.stage===k?s.m:0),0)]))
 const toggle=value=>setSelected(old=>old===value?null:value)
 if(!segments.length)return <p>Sleep stages unavailable for this night.</p>
 return <div className="sleep-timeline">
   <div className="sleep-timeline-top"><p>Latest night · {night}</p><b className="sleep-night-total">{total} <span>total sleep</span></b></div>
   <div className="sleep-explore-hint">Hover or tap to explore</div>
   <div className="sleep-track" role="group" aria-label="Sleep stage timeline" onPointerLeave={()=>setHover(null)}>
     {segments.map(s=>{
       const highlighted=active===s.i||active===s.stage
       const dim=active!==null&&!highlighted
       return <button type="button" key={s.i} className={'sleep-segment'+(highlighted?' is-highlighted':'')+(dim?' is-dimmed':'')} style={{flex:s.m+' 1 0%',backgroundColor:info(s.stage).color}} aria-label={info(s.stage).label+(s.stage==='AWAKE'||s.stage==='UNKNOWN'?'': ' sleep')+', '+minutes(s.m)} aria-pressed={selected===s.i} onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(s.i)}} onFocus={()=>setHover(s.i)} onBlur={()=>setHover(null)} onClick={()=>{setHover(null);toggle(s.i)}} />
     })}
   </div>
   <div className="sleep-time-axis"><span>{num(record.bed)?clock(record.bed):'Start'}</span><span>{num(record.wake)?clock(record.wake):'End'}</span></div>
   <div className="sleep-readout" aria-live="polite">
     {stage?<><span className="sleep-dot" style={{background:info(stage).color}}/><b>{info(stage).label}{stage==='AWAKE'||stage==='UNKNOWN'?'':' sleep'}</b><span>{minutes(focused?focused.m:totals[stage])}{focused?' · this segment':' · total'}</span>{selected!==null&&<button type="button" className="sleep-clear" onClick={()=>{setSelected(null);setHover(null)}}>Clear</button>}</>:<span>Explore individual segments or highlight a stage below.</span>}
   </div>
   <div className="sleep-stage-legend" role="group" aria-label="Highlight a sleep stage">
    {keys.map(k=><button type="button" key={k} className={stage===k?'is-highlighted':''} style={{'--stage-color':info(k).color}} aria-pressed={selected===k} onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(k)}} onPointerLeave={()=>setHover(null)} onFocus={()=>setHover(k)} onBlur={()=>setHover(null)} onClick={()=>{setHover(null);toggle(k)}}><span className="sleep-dot" style={{background:info(k).color}}/><span>{info(k).label}</span><b>{minutes(totals[k])}</b></button>)}
   </div>
 </div>
}
