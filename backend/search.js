import axios from 'axios';

const base='https://andmed.stat.ee/api/v1/et/stat';

// when searching for the correct series id we look for words that might
// appear in the name; we also print every candidate id so we can inspect
// manually if necessary.
const pattern = /(kütus|bensiin|diisel|fuel|gas|hind|95|auto|super)/i;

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
    // print everything that matches the pattern or is a leaf (type 'd' or 's').
    if(item.text && pattern.test(item.text)){
      console.log('MATCH',path,item.id,item.text);
    }
    // always log leaf nodes so we can see them if needed
    if(item.type === 'd' || item.type==='s'){
      console.log('LEAF',path,item.id,item.text);
    }
    if(item.type==='l'){
      await walk(path?`${path}/${item.id}`:item.id);
    }
  }
}

walk().catch(e=>console.error('err',e.message));
