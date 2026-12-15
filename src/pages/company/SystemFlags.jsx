import React,{useEffect,useState} from 'react';
import { getSystemFlags, getSystemStatus, setSystemFlag } from '../../services/companyService';
export default function SystemFlags(){
 const [flags,setFlags]=useState([{k:'Communication module',on:true},{k:'Academics analytics (CBE)',on:true},{k:'Timetable (beta)',on:true},{k:'WhatsApp Business API',on:false}]);
 const [status,setStatus]=useState({web:'Operational',db:'Operational',storage:'Operational'});
 useEffect(()=>{
  getSystemFlags().then(rows=>{if(rows?.length)setFlags(rows.map(x=>({k:x.key||x.k,on:x.enabled??x.on})))}).catch(()=>{});
  getSystemStatus().then(setStatus).catch(()=>{});
 },[]);
 const toggle=async(i)=>{
  const next=!flags[i].on;
  setFlags(prev=>prev.map((x,xi)=>xi===i?{...x,on:next}:x));
  try{await setSystemFlag(flags[i].k,next)}catch(e){setFlags(prev=>prev.map((x,xi)=>xi===i?{...x,on:!next}:x));alert(e.message||'Could not update flag');}
 };
 return <div><h2>System & Flags</h2><div className="card">{flags.map((f,i)=><div key={f.k} className="flex-between" style={{padding:'12px 0',borderBottom:'1px solid #eef6f0'}}><span>{f.k}</span><button type="button" aria-label={`Toggle ${f.k}`} className={`btn ghost small`} onClick={()=>toggle(i)}>{f.on?'Enabled':'Disabled'}</button></div>)}</div>
 <div className="card"><h3>Status panel</h3><p>🟢 Web app — {status.web||'Operational'}</p><p>🟢 Database — {status.db||'Operational'}</p><p>🟢 File storage — {status.storage||'Operational'}</p></div></div>;
}