
import express from 'express'
import cors from 'cors'
const app=express()
app.use(cors())

app.get('/api/health',(req,res)=>res.json({status:'ok'}))

app.get('/api/data',(req,res)=>{
 const out=[]
 let brent=80,fuel=1.7
 for(let i=0;i<52;i++){
  brent+= (Math.random()-0.5)*4
  fuel+= (Math.random()-0.5)*0.05
  out.push({week:i,brent:+brent.toFixed(2),gasoline:+fuel.toFixed(3)})
 }
 res.json(out)
})

app.listen(3001,()=>console.log('API 3001'))
