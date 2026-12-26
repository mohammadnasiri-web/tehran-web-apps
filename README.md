# Tehran Web Apps

دو وب‌اپ فارسی مستقل: نقشه و مسیریاب تعاملی مترو تهران (فارسی و انگلیسی) و تقویم شمسی/میلادی ایران. بدون API پولی، بدون ارسال موقعیت به سرور و با فونت وزیرمتن.

- [مترو فارسی](metro.html) · [Metro English](metro-en.html)
- [تقویم ایران](calendar.html)

Metro data: [Metto Data](https://github.com/aliinreallife/metto-data) (dataset 2026.10.22; [ODbL](DATA-LICENSE.txt)), derived from [Tehran Metro Data](https://github.com/mostafa-kheibary/tehran-metro-data). The approximate centers of 369 named neighborhoods were calculated from [Tehran district reference boundaries](https://github.com/sadegh-khan/tehran-map-geojson); the boundary geometry is not included. Straight-line distance is not a walking route. Network and schedule status are not live. Geolocation is local and requires browser permission. Calendar holidays include official 1405 and selected fixed occasions in other years; lunar occasions in other years are not asserted. Font: [Vazirmatn](https://github.com/rastikerdar/vazirmatn), [SIL OFL](FONT-LICENSE.txt).

QA: route connectivity and paths checked across 10,440 station pairs; Persian and English route controls, neighborhood search, state preservation, and mobile layouts tested in Chromium preview. Calendar verified with conversion, leap-year, holiday and range tests. Live GPS and actual iPhone Safari require user-device permission and testing.

Update: the Metro home opens on a dedicated Map tab; calendar shows annual official holiday totals, weekday distribution, and separate ordinary Fridays.
