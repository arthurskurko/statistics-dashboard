
import React,{useEffect,useState} from "react"
import {createRoot} from "react-dom/client"
import {Line} from "react-chartjs-2"
import {Chart,LineElement,PointElement,LinearScale,CategoryScale,Legend} from "chart.js"
Chart.register(LineElement,PointElement,LinearScale,CategoryScale,Legend)

function App(){
 const [d,setD]=useState([])
 const [period,setPeriod]=useState('week')
 useEffect(()=>{
   fetch(`http://localhost:3001/api/data?period=${period}`)
     .then(r=>r.json())
     .then(setD)
 },[period])
 // use generic label property returned by server
 const labels = d.map(x=>x.label)
 const brentData = {labels,datasets:[{label:"Brent (USD/barrel)",data:d.map(x=>x.brent),borderColor:'blue',backgroundColor:'rgba(0,0,255,0.1)'}]}
 const gasData = {labels,datasets:[{label:"Gasoline (€/L)",data:d.map(x=>x.gasoline),borderColor:'green',backgroundColor:'rgba(0,255,0,0.1)'}]}
 return <div style={{width:900,margin:"40px auto"}}>
 <h2>Estonia Gasoline vs Brent</h2>
 <div style={{margin:'20px 0'}}>
   <label>
     Period:&nbsp;
     <select value={period} onChange={e=>setPeriod(e.target.value)}>
       <option value="hour">Hourly</option>
       <option value="day">Daily</option>
       <option value="week">Weekly</option>
       <option value="month">Monthly</option>
     </select>
   </label>
 </div>
 {d.length>0 && <>
   <div style={{marginBottom:40}}>
     <h3>Brent Crude Price</h3>
     <Line data={brentData}/>
   </div>
   <div>
     <h3>Gasoline Pump Price</h3>
     <Line data={gasData}/>
   </div>
 </>}
 </div>
}

createRoot(document.getElementById("root")).render(<App/>)
