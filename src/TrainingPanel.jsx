'use client'
import React from 'react'
import {dateLabel,fmt,num,workoutType} from './model'

export default function TrainingPanel({days,data,logs}){
 const status=d=>data[d]?.Workout===1?'trained':data[d]?.Workout===0?'rested':'unlogged'
 const trained=days.filter(d=>status(d)==='trained'),rested=days.filter(d=>status(d)==='rested')
 const recent=days.slice(-14),latest=trained.at(-1),row=latest?logs[latest]:null
 const typeFor=r=>r?.['Workout type']||workoutType(r?.auto?.training)||'Workout'
 const type=row?typeFor(row):''
 const mix=Object.entries(trained.reduce((counts,d)=>{const type=typeFor(logs[d]);counts[type]=(counts[type]||0)+1;return counts},{}))
 const label=type==='Both'?'Weights + cardio':type
 const time=latest?data[latest]?.WorkoutHour:null,duration=latest?data[latest]?.WorkoutMinutes:null
 return <div className="training-content">
   <div className="training-summary" aria-label="Training days in selected range">
     <div><b>{trained.length}</b><span>Trained</span></div>
     <div><b>{rested.length}</b><span>Rested</span></div>
     <div><b>{days.length-trained.length-rested.length}</b><span>Unlogged</span></div>
   </div>
   <div className="training-strip-heading">{days.length>14?'Last 14 days in range':'Days in range'}</div>
   <div className="training-strip" style={{gridTemplateColumns:'repeat('+recent.length+', minmax(0,1fr))'}} role="group" aria-label="Training history">
     {recent.map(d=><div key={d} className={'training-day '+status(d)} title={dateLabel(d)+' · '+status(d)} aria-label={dateLabel(d)+' · '+status(d)}><span>{new Date(d+'T12:00').getDate()}</span><i aria-hidden="true"/></div>)}
   </div>
   {mix.length>0&&<div className="training-mix"><span>Workout mix</span>{mix.map(([kind,count])=><b key={kind}>{count} {kind==='Both'?'weights + cardio':kind==='Workout'?'unspecified':kind.toLowerCase()}</b>)}</div>}
   <div className="training-footer">{latest?<div className="training-latest"><div className="training-latest-heading">Last workout · {dateLabel(latest)}</div><b>{label}</b>{(num(time)||num(duration)&&duration>0)&&<span>{[num(time)?fmt('WorkoutHour',time):null,num(duration)&&duration>0?fmt('WorkoutMinutes',duration):null].filter(Boolean).join(' · ')}</span>}</div>:<p className="training-empty">{rested.length?'No training days in this range.':'Log trained or rested to build your history.'}</p>}</div>
 </div>
}
