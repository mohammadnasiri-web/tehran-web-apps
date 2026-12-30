// Cache Storage scoped to this install. Never send a chosen file over HTTP.
(() => {
  const el=id=>document.getElementById(id);
  const fa=document.documentElement.lang==='fa';
  const tr=(a,b)=>fa?a:b;
  const input=el('mapFile'),remove=el('removeMap'),toggle=el('toggleMap');
  const note=el('fileStatus'),preview=el('personalMap'),hero=el('journey');
  const key=new URL('user-reference',location.href).href;
  const cache=()=>caches.open('metro-private-map');
  let url='',serial=0;
  function display(on){
    hero.classList.toggle('personal',on);
    preview.hidden=!on;
    el('refMapTitle').textContent=on?tr('تصویر شخصی','My image'):tr('نقشهٔ شماتیک','Schematic map');
    toggle.textContent=on?tr('نمایش نقشهٔ برداری','Show vector map'):tr('نمایش تصویر من','Show my image');
    document.dispatchEvent(new Event('mapstylechange'));
  }
  async function load(file,save,id){
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>16000000)throw Error();
    const src=URL.createObjectURL(file);
    const img=new Image();img.src=src;
    try{
      await img.decode();
      if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>32000000)throw Error();
    }catch(e){URL.revokeObjectURL(src);throw e}
    if(id!==serial){URL.revokeObjectURL(src);return}
    if(url)URL.revokeObjectURL(url);
    url=src;preview.src=url;
    toggle.hidden=remove.hidden=false;
    display(true);
    note.textContent=img.naturalWidth<1800?tr('وضوح این تصویر برای زوم کم است. نقشهٔ برداری را هم می‌توانید ببینید.','Low-resolution image. Use the vector map for sharper zoom.'):'';
    if(save)try{
      await (await cache()).put(key,new Response(file));
    }catch{
      note.textContent=tr('ذخیره ممکن نشد. تصویر فقط در این صفحه دیده می‌شود.','Storage unavailable. Image shown for this session only.');
    }
  }
  input.onchange=async()=>{
    const file=input.files[0];input.value='';
    if(!file)return;
    try{await load(file,true,++serial)}
    catch{note.textContent=tr('تصویر سالم JPG، PNG یا WebP تا ۱۶ مگابایت و ۳۲ مگاپیکسل انتخاب کنید.','Choose a valid JPG, PNG or WebP up to 16 MB and 32 MP.')}
  };
  toggle.onclick=()=>display(preview.hidden);
  remove.onclick=async()=>{
    ++serial;
    try{await (await cache()).delete(key)}
    catch{note.textContent=tr('پاک کردن از حافظه ممکن نشد.','Could not remove the saved file.');return}
    display(false);preview.removeAttribute('src');URL.revokeObjectURL(url);url='';
    toggle.hidden=remove.hidden=true;note.textContent='';
  };
  cache().then(c=>c.match(key)).then(async r=>{if(r&&!serial)await load(await r.blob(),false,0)}).catch(()=>{});
})();
