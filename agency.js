const $ = selector => document.querySelector(selector)
const all = selector => Array.from(document.querySelectorAll(selector))
const menu = $('#menu'), trigger = $('#toggle')
const links = all('[data-nav]')
const modal = $('#consult')
function setMenu(open) {
  trigger.setAttribute('aria-expanded',String(open))
  trigger.setAttribute('aria-label',open ? 'Đóng menu':'Mở menu')
  menu.classList.toggle('open', open)
}
trigger.addEventListener('click',()=>{
  const expanded = !menu.classList.contains('open')
  setMenu(expanded)
  if(expanded) links[0].focus({preventScroll:true})
})
const drops=all('.drop')
function hideDrops(except){ drops.forEach(d=>{ if(d!==except) d.open=false }) }
drops.forEach(d=>{
  d.addEventListener('toggle',()=>{ if(d.open) hideDrops(d) })
})
document.addEventListener('click',e=>{
  const owner=e.target.closest('.drop')
  if(!owner||e.target.closest('a')) hideDrops()
  if(!trigger.contains(e.target)&&(!menu.contains(e.target)||e.target.closest('a')))setMenu(false)
})
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return
  const opened=drops.find(d=>d.open)
  if(opened){hideDrops();opened.querySelector('summary').focus()}
  else if(menu.classList.contains('open')){setMenu(false);trigger.focus()}
})
$('header').addEventListener('focusout',e=>{
  if(e.relatedTarget && !$('header').contains(e.relatedTarget)){ setMenu(false); hideDrops() }
})
const sections = [['home','#trang-chu'],['service','#dich-vu'],['solution','#giai-phap'],['clients','#khach-hang'],['projects','#du-an'],['resources','.budget-link'],['about','#ve-phuoc'],['contact','#lien-he']].map(([name,id])=>[name,$(id)]).filter(([,el])=>el)
function active(){
  const offset = $('header').offsetHeight + 95
  const end=window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-6
  const section=end?'contact':sections.filter(([,el])=>el.getBoundingClientRect().top<=offset).pop()?.[0]||document.body.dataset.section
  links.forEach(a=>{
    if(a.dataset.nav===section) a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  })
}
window.addEventListener('scroll',active,{passive:true})
window.addEventListener('resize',active)
window.addEventListener('load',active)
active()
all('[data-contact]').forEach(a=>a.addEventListener('click',e=>{
  if(!modal.showModal || e.metaKey || e.ctrlKey || e.shiftKey) return
  e.preventDefault()
  $('#copied').textContent=''
  modal.showModal()
}))
$('#consult .close').addEventListener('click',()=>modal.close())
modal.addEventListener('click',e=>{
  if(e.target!==modal) return
  const b=modal.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom) modal.close()
})
all('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{
  try{
    await navigator.clipboard.writeText(b.dataset.copy)
    $('#copied').textContent=b.dataset.copy.includes('@')?'Đã sao chép email.':'Đã sao chép số điện thoại.'
  }catch{
    const range=document.createRange()
    range.selectNodeContents(b.parentElement.querySelector('a'))
    const selection=window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    $('#copied').textContent='Chọn Sao chép để lưu thông tin đã đánh dấu.'
  }
}))
function switcher(group,action) {
  const items=all(group)
  items.forEach(button=>button.addEventListener('click',()=>{
    items.forEach(item=>item.setAttribute('aria-pressed',String(item===button)))
    action(button)
  }))
}
switcher('.thumbnails button',b=>{
  const next=b.querySelector('img'),image=$('.main-photo img')
  image.src=next.src
  image.alt=next.alt
})
if($('.filters')){
  $('.filters').hidden=false
  switcher('[data-filter]',b=>{
    const value=b.dataset.filter
    const rows=all('[data-filtered]')
    rows.forEach(row=>row.hidden=value!=='all' && !row.dataset.filtered.split(' ').includes(value))
    $('#match').textContent=rows.filter(row=>!row.hidden).length+' thương hiệu'
  })
}
document.documentElement.classList.add('enhanced')
const lookup = $('#lookup'), search = $('#query')
function normalized(value){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').trim()}
const resultList=$('.matches')
const searchPages=all('.matches a').map(link=>({
  link,
  title:normalized(link.lastElementChild.textContent),
  text:normalized(link.firstElementChild.textContent+' '+link.lastElementChild.textContent+' '+link.dataset.term)
}))
function filterPages(){
  const query=normalized(search.value).replace(/\s+/g,' ')
  const terms=query.split(' ')
  const results=searchPages.filter(page=>terms.every(term=>page.text.includes(term)))
  const rank=page=>page.title===query?3:page.title.includes(query)?2:terms.every(term=>page.title.includes(term))?1:0
  results.sort((a,b)=>rank(b)-rank(a))
  resultList.replaceChildren(...results.map(page=>page.link))
  const total=results.length
  $('#found').textContent=total ? total+' kết quả' : 'Chưa tìm thấy. Thử “Shopee”, “nhà hàng” hoặc “chi phí”.'
  resultList.scrollTop=0
}
$('#find').addEventListener('click',()=>{
  search.value=''
  lookup.showModal()
  filterPages()
  search.focus()
})
$('#lookup .close').addEventListener('click',()=>lookup.close())
lookup.addEventListener('click',e=>{
  if(e.target.closest('a'))lookup.close()
  if(e.target===lookup){
    const r=lookup.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)lookup.close()
  }
})
search.addEventListener('input',filterPages)
search.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing)$('.matches a:not([hidden])')?.click()})
if($('.sectors')){
  for(const panel of all('.sectors')) panel.hidden=false
  for(const selector of ['.sectors button[aria-controls]']){
    const buttons=all(selector)
    const choose=button=>{
      buttons.forEach(b=>{
        b.setAttribute('aria-pressed',String(b===button))
        $('#'+b.getAttribute('aria-controls')).hidden=b!==button
      })
    }
    if(buttons.length) choose(buttons[0])
    buttons.forEach(b=>{
      b.addEventListener('click',()=>choose(b))
      b.addEventListener('keydown',e=>{
        if(!['ArrowLeft','ArrowRight'].includes(e.key))return
        const current=buttons.indexOf(b), delta=e.key==='ArrowLeft'?-1:1
        const next=buttons[(current+delta+buttons.length)%buttons.length]
        next.focus({preventScroll:true});choose(next)
      })
    })
  }
  switcher('[data-sector]',b=>{
    const matches=all('.partners>a')
    matches.forEach(a=>a.hidden=b.dataset.sector!=='all'&&a.dataset.group!==b.dataset.sector)
    $('#client-count').textContent=matches.filter(a=>!a.hidden).length+' thương hiệu'
  })
}
if($('#calculator')){
  const form=$('#calculator')
  const fmt=new Intl.NumberFormat('vi-VN')
  function calculate(){
    const sales=$('#orders').valueAsNumber, percent=$('#conversion').valueAsNumber, price=$('#cpc').valueAsNumber
    const valid=all('#calculator input').every(f=>f.validity.valid)
    const chats=Math.ceil((sales*10000)/Math.round(percent*100))
    const budget=chats*price
    const ok=valid && Number.isSafeInteger(budget)
    const money=x=>fmt.format(Math.round(x))+' ₫'
    $('#monthly').textContent=ok?money(budget):'—'
    $('#talks').textContent=ok?fmt.format(chats):'—'
    $('#day').textContent=ok?money(budget/30):'—'
    $('#per-sale').textContent=ok?money(budget/sales):'—'
    $('#caution').textContent=!valid?'Nhập số đơn và chi phí nguyên dương, tỷ lệ chốt từ 0,01% đến 100%.':!ok?'Số dự toán quá lớn. Hãy giảm số đơn hoặc chi phí.':sales===100 &&percent===10&&price===30000?'Các số nhập sẵn chỉ là ví dụ minh họa.':'Ước tính theo số liệu bạn nhập, chưa gồm phí dịch vụ và sản xuất.'
  }
  form.addEventListener('submit',e=>{e.preventDefault();calculate()})
  form.addEventListener('input',calculate)
  form.addEventListener('reset',()=>requestAnimationFrame(calculate))
  calculate()
}

const rail=document.querySelector('.industry-rail');if(rail){document.querySelectorAll('[data-rail]').forEach(b=>b.addEventListener('click',()=>rail.scrollBy({left:Number(b.dataset.rail)*(rail.firstElementChild.offsetWidth+20),behavior:'smooth'})));}
