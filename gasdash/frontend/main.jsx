
import React,{useEffect,useState} from "react"
import {createRoot} from "react-dom/client"
import {Line} from "react-chartjs-2"
import {Chart,LineElement,PointElement,LinearScale,CategoryScale,Legend} from "chart.js"
Chart.register(LineElement,PointElement,LinearScale,CategoryScale,Legend)

function App(){
 const [d,setD]=useState([])
 useEffect(()=>{fetch("http://localhost:3001/api/data").then(r=>r.json()).then(setD)},[])
 const data={labels:d.map(x=>x.week),
 datasets:[{label:"Brent",data:d.map(x=>x.brent)},{label:"Gasoline",data:d.map(x=>x.gasoline)}]}
 return <div style={{width:900,margin:"40px auto"}}>
 <h2>Estonia Gasoline vs Brent</h2>
 {d.length>0 && <Line data={data}/>}
 </div>
}

createRoot(document.getElementById("root")).render(<App/>)
