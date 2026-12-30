(()=>{'use strict';
const tag=document.currentScript,app=tag?.dataset.app||'metro',lang=tag?.dataset.language||'fa',en=lang==='en',openBtn=document.getElementById('moreOpen');
if(!openBtn)return;
const copy=app==='calendar'?{
 title:'بیشتر',sub:'تنظیمات برنامه، راهنمای استفاده و اطلاعات تقویم',settings:'تنظیمات برنامه',guide:'راهنمای استفاده',install:'راهنمای نصب وب‌اپ',about:'درباره برنامه',why:'چرا این برنامه ساخته شد؟',
 whyP:['خیلی وقت‌ها برای برنامه‌ریزی کار، قرارها و تعطیلی‌ها باید هم‌زمان تاریخ شمسی و میلادی را بدانیم.','جست‌وجوی چندباره تاریخ‌ها یا شمردن روزهای تعطیل بین تقویم‌های مختلف، وقت زیادی می‌گیرد و احتمال خطا را بیشتر می‌کند.','گاه ساخته شد تا تاریخ شمسی و میلادی کنار هم، مناسبت‌ها، تبدیل تاریخ و آمار تعطیلات رسمی در یک صفحه روشن و قابل فهم باشند.','هدف، تقویمی ساده، سریع، بی‌نیاز از حساب کاربری و قابل استفاده برای تصمیم‌های روزمره است.'],
 privacy:'تنظیمات نمایشی روی همین مرورگر ذخیره می‌شوند. برنامه حساب کاربری یا همگام‌سازی ابری ندارد. اطلاعات مناسبت‌ها از منابع درج‌شده در برنامه دریافت و کامل بودن تعطیلات قمری فقط برای سال مستند ۱۴۰۵ اعلام شده است.',
 usage:['با ماه و سال شمسی میان روزها جابه‌جا شو و روی هر روز بزن تا تاریخ میلادی و مناسبت‌ها را ببینی.','فیلتر تعطیلی‌ها، تبدیل تاریخ شمسی و میلادی و آمار تعطیلات سال در صفحه اصلی قابل استفاده‌اند.','تعطیلی‌های موردی یا تغییرات جدید رسمی باید از منبع معتبر روز بررسی شوند.']
}:en?{
 title:'More',sub:'App settings, help and information',settings:'App settings',guide:'How to use',install:'Install the web app',about:'About the app',why:'Why was this app built?',
 whyP:['Getting around Tehran often means switching between metro, buses and taxis, especially when you only know a neighborhood or street name.','Searching several separate maps and guessing the closest station can waste time and make an unfamiliar trip harder.','This app brings the metro network, station order, bus and taxi stop lookup, neighborhood search and device location into one bilingual tool.','Our goal is a clear, fast, free-to-use app without a required account. Distances are approximate straight-line estimates, not walking routes or live transit schedules.'],
 privacy:'Your location is requested only when you use GPS. The calculation of nearby stations runs in the browser. App display preferences are saved on this browser; no account or cloud synchronization is provided. Map assets and public geographic data have separate sources and licenses.',
 usage:['Choose a metro line on the map to see its complete station order. Tap a station to select it.','Use Nearest station and choose metro, bus (including BRT), or taxi. Enter a place name or grant location permission.','The metro route planner uses active boarding stops and transfers, not live service times. Check the operator before travelling.']
}:{
 title:'بیشتر',sub:'تنظیمات برنامه، راهنمای استفاده و اطلاعات حمل‌ونقل',settings:'تنظیمات برنامه',guide:'راهنمای استفاده',install:'راهنمای نصب وب‌اپ',about:'درباره برنامه',why:'چرا این برنامه ساخته شد؟',
 whyP:['همه ما هنگام رفت‌وآمد در تهران گاهی فقط اسم یک محله یا خیابان را می‌دانیم و می‌خواهیم نزدیک‌ترین ایستگاه حمل‌ونقل را پیدا کنیم.','جست‌وجو در چند نقشه جداگانه، حدس زدن نزدیک‌ترین ایستگاه و یافتن ترتیب ایستگاه‌های مترو وقت‌گیر است؛ مخصوصاً در مسیرهای ناآشنا.','این برنامه ساخته شد تا نقشه مترو، ترتیب ایستگاه‌ها، مسیریابی، جست‌وجوی محله‌ها و ایستگاه‌های اتوبوس و تاکسی را در یک ابزار دوزبانه داشته باشیم.','هدف، برنامه‌ای ساده، سریع، رایگان و بدون نیاز به ثبت‌نام است. فاصله‌ها مستقیم و حدودی‌اند؛ برنامه زمان لحظه‌ای حرکت یا مسیر پیاده را نشان نمی‌دهد.'],
 privacy:'موقعیت فقط وقتی دکمه GPS را می‌زنی با اجازه تو خوانده می‌شود و محاسبه نزدیک‌ترین ایستگاه در مرورگر انجام می‌گیرد. تنظیمات ظاهری/نمایش روی همین مرورگر ذخیره می‌شوند؛ حساب کاربری و همگام‌سازی ابری وجود ندارد. نقشه‌ها و داده‌های بیرونی منابع و مجوزهای جدا دارند.',
 usage:['در نقشه خط مورد نظر را انتخاب کن تا ترتیب کامل ایستگاه‌ها را ببینی. روی ایستگاه بزن تا انتخاب شود.','در نزدیک‌ترین ایستگاه نوع مترو، اتوبوس (شامل تندرو) یا تاکسی را انتخاب کن؛ نام محله را وارد کن یا اجازه موقعیت بده.','مسیریابی مترو بر اساس امکان سوارشدن در ایستگاه‌های فعال و تعویض مسیر است، نه ساعت حرکت. برنامه سفر را با وضعیت روز شبکه تطبیق بده.']
};
const dialog=document.createElement('dialog');dialog.id='moreDialog';dialog.className='more-dialog';dialog.setAttribute('aria-labelledby','moreTitle');
const details=(title,body,opened=false)=>'<details class="more-group"'+(opened?' open':'')+'><summary>'+title+'</summary><div class="more-content">'+body+'</div></details>';
const settings=app==='calendar'?'<label for="moreCalendarFilter">نمایش پیش‌فرض مناسبت‌ها</label><select id="moreCalendarFilter"><option value="all">همه مناسبت‌ها</option><option value="off">فقط تعطیلات رسمی</option></select>':
 '<label for="moreStartTab">'+(en?'Start screen':'صفحه شروع برنامه')+'</label><select id="moreStartTab"><option value="map">'+(en?'Map':'نقشه')+'</option><option value="near">'+(en?'Nearest station':'نزدیک‌ترین ایستگاه')+'</option><option value="route">'+(en?'Route planner':'مسیریابی')+'</option><option value="stations">'+(en?'All stations':'همه ایستگاه‌ها')+'</option></select><p><a id="moreLanguage" href="'+(en?'metro.html':'metro-en.html')+'">'+(en?'نسخه فارسی':'English version')+'</a></p><p>'+(en?'Location permission can be managed in your browser’s site settings.':'دسترسی موقعیت مکانی را از تنظیمات سایت در مرورگر مدیریت کن.')+'</p>';
const install=en?'<p>On iPhone, use Safari → Share → Add to Home Screen. In supported Chrome or Edge, open the browser menu and choose Install app or Add to Home screen, if available.</p>':'<p>در آیفون، برنامه را در Safari باز کن، دکمه اشتراک‌گذاری و سپس Add to Home Screen را بزن. در Chrome یا Edge در صورت پشتیبانی مرورگر از منو گزینه Install app یا افزودن به صفحه اصلی را انتخاب کن.</p>';
const copyright=en?'Copyright © 2026 Mohammad Nasiri. All rights reserved for the original app; third-party data retain their licenses.':'حق نشر © ۲۰۲۶ محمد نصیری. تمامی حقوق محفوظ است. حقوق داده‌ها و نقشه‌های شخص ثالث تابع مجوزهای خودشان است.';
dialog.innerHTML='<header class="more-head"><div><h2 id="moreTitle">'+copy.title+'</h2><p>'+copy.sub+'</p></div><button class="more-close" id="moreClose" aria-label="'+(en?'Close':'بستن')+'">×</button></header><div class="more-body">'+
 details(copy.settings,settings+'<p class="more-status" id="moreStatus" aria-live="polite"></p>',true)+
 details(copy.guide,'<ul>'+copy.usage.map(x=>'<li>'+x+'</li>').join('')+'</ul>')+
 details(copy.install,install)+
 details(copy.about,'<h3>'+copy.why+'</h3>'+copy.whyP.map((p,i)=>'<p'+(i===copy.whyP.length-1?' class="more-accent"':'')+'>'+p+'</p>').join('')+
 '<h3>'+(en?'Privacy and data':'حریم خصوصی و داده‌ها')+'</h3><p>'+copy.privacy+'</p><div class="more-team"><h3>'+(en?'Design team':'تیم طراحی')+'</h3><p><a href="https://www.rankfa.net/" target="_blank" rel="noopener noreferrer">'+(en?'Powered by Rankfa Design Team':'قدرت گرفته از تیم طراحی رنکفا')+'</a></p><p>'+copyright+'</p></div>')+'</div>';
document.body.append(dialog);
if(app==='metro'){
 const source=document.getElementById('mapSourceDetails'), trigger=document.getElementById('mapSourcesOpen');
 if(source&&trigger){
  const section=document.createElement('details');section.className='more-group';section.id='metroSourceGroup';
  const summary=document.createElement('summary');summary.textContent=en?'Sources and licenses':'منابع و مجوزها';section.append(summary);
  source.hidden=false;source.className='more-content map-source-details';section.append(source);dialog.querySelector('.more-body').append(section);
  trigger.addEventListener('click',()=>{if(!dialog.open)dialog.showModal();section.open=true;section.scrollIntoView({block:'start'});summary.focus()});
 }
}
const save=(key,v)=>{try{localStorage.setItem(key,v);return true}catch{return false}},load=key=>{try{return localStorage.getItem(key)}catch{return null}};
const msg=ok=>document.getElementById('moreStatus').textContent=ok?(en?'Saved on this browser.':'تنظیم در همین مرورگر ذخیره شد.'):(en?'Browser could not store this setting.':'مرورگر اجازه ذخیره تنظیم را نداد.');
if(app==='calendar'){let field=document.getElementById('filter'), pref=document.getElementById('moreCalendarFilter');let stored=load('tehran-calendar-filter');if(field&&['all','off'].includes(stored)){field.value=stored;field.dispatchEvent(new Event('change'))}if(field){pref.value=field.value;pref.addEventListener('change',()=>{field.value=pref.value;field.dispatchEvent(new Event('change'));msg(save('tehran-calendar-filter',pref.value))});field.addEventListener('change',()=>{pref.value=field.value;save('tehran-calendar-filter',field.value)})}}
else{let field=document.getElementById('moreStartTab'),v=load('tehran-metro-start-tab');if(['map','near','route','stations'].includes(v))field.value=v;field.addEventListener('change',()=>msg(save('tehran-metro-start-tab',field.value)));document.getElementById('moreLanguage').addEventListener('click',e=>{let a=document.querySelector('.lang-switch');if(a){e.preventDefault();a.click()}})}
openBtn.addEventListener('click',()=>{if(!dialog.open){dialog.showModal();document.getElementById('moreClose').focus()}});
document.getElementById('moreClose').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
dialog.addEventListener('close',()=>openBtn.focus());
})();
