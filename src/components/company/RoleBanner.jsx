import React from 'react';
export default function RoleBanner({role}){
 if(role==='Super Admin') return <div className="card" style={{background:'#dcfce7'}}><b>You are Super Admin — you can change the rate per student and save.</b></div>;
 return <div className="card" style={{background:'#fef9c3'}}><b>View only — {role}. Only Super Admin can change the rate. Save is locked.</b></div>;
}