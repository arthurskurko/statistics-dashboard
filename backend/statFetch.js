import axios from 'axios';

(async()=>{
  const url = 'https://andmed.stat.ee/api/v1/et/stat/?stat=KUTSP95&time=ALL&territory=EE';
  const sampleSeries = 'https://andmed.stat.ee/api/v1/et/stat/majandus/energeetika/energia-tarbimine-ja-tootmine/aastastatistika/KE0230.PX';
  const sampleSeriesData = sampleSeries + '/data?time=ALL';
  console.log('>>> fetching sample series (info)', sampleSeries);
  try {
    const r2 = await axios.get(sampleSeries);
    console.log('sample info status', r2.status);
    console.log('sample info keys', Object.keys(r2.data).slice(0,10));
    console.log('sample info preview', JSON.stringify(r2.data).slice(0,1000));
  } catch (e) {
    console.error('sample info error', e.message);
  }

  console.log('>>> fetching sample series (data)', sampleSeriesData);
  try {
    const r3 = await axios.get(sampleSeriesData);
    console.log('sample data status', r3.status);
    console.log('sample data keys', Object.keys(r3.data).slice(0,10));
    console.log('sample data preview', JSON.stringify(r3.data).slice(0,1000));
  } catch (e) {
    console.error('sample data error', e.message);
  }

  try {
    const r = await axios.get(url);
    console.log('status', r.status);
    console.log('keys', Object.keys(r.data).slice(0,10));
    console.log('preview', JSON.stringify(r.data).slice(0,1000));
  } catch (e) {
    console.error('fetch error', e.message);
  }
})();
