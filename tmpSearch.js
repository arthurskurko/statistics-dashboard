import axios from 'axios';

const base='https://andmed.stat.ee/api/v1/et/stat';

async function walk(path=''){
  const url=path?`${base}/${path}`:base;
  let res;
  try {
    res = await axios.get(url);
  } catch (e) {
    console.error('fetch error', url, e.message);
    return;
  }
  let arr = [];
  if (Array.isArray(res.data)) arr = res.data;
  else if (res.data && res.data.value) arr = res.data.value;
  else { console.error('unexpected', url, res.data); return; }
  for(const item of arr){
    if(item.text && /(kütus|bensiin|diisel|fuel|gas)/i.test(item.text)){
      console.log('MATCH',path,item.id,item.text);
    }
    if(item.type==='l'){
      await walk(path?`${path}/${item.id}`:item.id);
    }
  }
}

walk().catch(e=>console.error('err',e.message));
