(()=>{const R=document.querySelector('.cl-tool'),$=s=>R.querySelector(s),A=s=>[...R.querySelectorAll(s)];
const nod=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d'),K='cau-lenh-luu-3';
const gs=A('.cl-group'),ids=gs.map(x=>x.dataset.g),h=decodeURIComponent(location.hash.slice(1));
let g=ids.includes(h)?h:ids[0],fav=new Set;try{fav=new Set(JSON.parse(localStorage.getItem(K)||'[]'))}catch{}
const text=(c,fill)=>[...c.querySelector('.cl-text').childNodes].map(n=>{if(n.nodeType===3)return n.data;if(n.tagName==='SPAN')return '\n\n';const v=(fill&&n.value.trim())||'['+n.placeholder+']';return n.className==='cl-mid'?v.replace(/\s+/g,' '):n.tagName==='TEXTAREA'?'\n\n'+v+'\n\n':v}).join('').replace(/ *\n{2,} */g,'\n\n').trim();
const cards=A('.cl-card').map(c=>({c,n:c.dataset.n,g:c.closest('.cl-group').dataset.g,s:nod(c.querySelector('.cl-t').textContent+' '+text(c)+' '+c.closest('.cl-group').querySelector('h2').textContent)}));
const mark=()=>{cards.forEach(({c,n})=>{const b=c.querySelector('.cl-save'),y=fav.has(n);b.setAttribute('aria-pressed',y);b.textContent=y?'Đã lưu':'Lưu'});$('#cl-c').textContent=cards.filter(x=>fav.has(x.n)).length};
const show=()=>{const q=nod($('#cl-q').value.trim());let t=0;cards.forEach(x=>{const y=q?x.s.includes(q):g==='all'||(g==='fav'?fav.has(x.n):x.g===g);x.c.hidden=!y;t+=y});gs.forEach(s=>s.classList.toggle('on',!!s.querySelector('.cl-card:not([hidden])')));A('.cl-nav button').forEach(b=>b.setAttribute('aria-pressed',!q&&b.dataset.g===g));$('#cl-g').value=g;const e=$('.cl-empty');e.hidden=t>0&&!q;e.textContent=q?(t?'Tìm thấy '+t+' câu trong tất cả các nhóm.':'Không có câu nào khớp. Thử từ ngắn hơn.'):'Chưa lưu câu nào. Mở một câu rồi bấm Lưu.'};
const pick=x=>{g=x;$('#cl-q').value='';show();try{history.replaceState(null,'',ids.includes(g)?'#'+g:location.pathname)}catch{}const y=$('.cl-cols').getBoundingClientRect().top;if(y<0)scrollTo({top:scrollY+y-70})};
const copy=async s=>{try{await navigator.clipboard.writeText(s);return true}catch{const t=document.createElement('textarea');t.value=s;t.style.cssText='position:fixed;top:0;opacity:0';document.body.append(t);t.select();let y=false;try{y=document.execCommand('copy')}catch{}t.remove();return y}};
$('#cl-q').addEventListener('input',show);$('#cl-g').addEventListener('change',e=>pick(e.target.value));
$('.cl-nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b)pick(b.dataset.g)});
addEventListener('hashchange',()=>{const x=decodeURIComponent(location.hash.slice(1));if(ids.includes(x)&&x!==g)pick(x)});
$('.cl-list').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const c=b.closest('.cl-card'),n=c.dataset.n;
if(b.matches('.cl-save')){fav.has(n)?fav.delete(n):fav.add(n);try{localStorage.setItem(K,JSON.stringify([...fav]))}catch{}mark();if(g==='fav')show();return}
const y=await copy(text(c,true));b.textContent=y?'Đã chép':'Không chép được';b.classList.toggle('ok',y);setTimeout(()=>{b.textContent='Chép câu lệnh';b.classList.remove('ok')},1800)});
mark();show()})();