
import express from 'express'
import cors from 'cors'
import { getSeriesForPeriod } from './services/dataService.js';

const app=express()
app.use(cors())

app.get('/api/health',(req,res)=>res.json({status:'ok'}))

app.get('/api/data', async (req, res) => {
 const period = req.query.period || 'week'; // week, day, hour, month
 const sourceHint = req.query.source || 'auto'; // 'stat','excel','auto'
 const force = req.query.force === 'true';
 try {
   const { series, source } = await getSeriesForPeriod(period, { sourceHint, force });
   res.json({ source, data: series });
 } catch (err) {
   console.error('data error', err);
   res.status(500).json({ error: err.message });
 }
});

app.listen(3001,()=>console.log('API 3001'))
