# AzTech MMC — ISO 27001 Demo: Deploy və Burp Suite təlimatı

## 1. GitHub-a yükləmək

```bash
cd iso-demo
git init
git add .
git commit -m "ISO 27001 demo"
```

GitHub-da yeni boş repo yarat (məs. `iso27001-demo`), sonra:

```bash
git remote add origin https://github.com/ISTIFADECI_ADIN/iso27001-demo.git
git branch -M main
git push -u origin main
```

## 2. Netlify-da deploy

1. https://app.netlify.com → **Add new site → Import an existing project**
2. **GitHub**-ı seç, `iso27001-demo` repo-nu tap və seç
3. Build ayarları avtomatik `netlify.toml`-dan oxunacaq:
   - Build command: `npm install`
   - Publish directory: `public`
   - Functions directory: `netlify/functions`
4. **Deploy site** düyməsinə bas
5. 1-2 dəqiqəyə saytın linki hazır olacaq (məs. `https://sening-adin.netlify.app`)

Heç bir əlavə API key və ya environment variable lazım deyil — **Netlify Blobs** avtomatik işləyir, çünki sayt Netlify-ın özündə deploy olunur.

## 3. Test (brauzerdə)

- Saytı aç → "Əvvəl — Zəif versiya" tabında `admin` / `admin123` ilə daxil ol → uğurlu
- Yanlış parol yaz, bir neçə dəfə təkrarla → heç bir məhdudiyyət olmayacaq, log paneldə hər cəhd görünəcək
- "Sonra — Güclü versiya" tabına keç, eyni şeyi et → 5 cəhddən sonra **429 "bloklanıb"** mesajı alacaqsan

## 4. Burp Suite ilə test

1. Burp Suite-i aç, Proxy-ni işə sal (default `127.0.0.1:8080`)
2. Brauzerin proxy ayarlarını Burp-a yönləndir (və ya Burp-un daxili brauzerindən istifadə et)
3. Saytın deploy olunmuş linkinə get, login formunu bir dəfə göndər
4. Burp-da **Proxy → HTTP history**-də `/.netlify/functions/login-weak` sorğusunu tap
5. Sağ-klik → **Send to Intruder**
6. Intruder-də `password` sahəsini **Payload position** kimi işarələ (`§`)
7. **Payloads** bölməsində sadə siyahı: `123456`, `parol`, `admin`, `admin123`, `qwerty` və s.
8. **Start attack** — görəcəksən ki, nə qədər cəhd etsən də sistem bloklamır (status 401, sonsuz davam edir)
9. Eyni addımları `login-strong` endpoint-i üçün təkrarla — 5-ci cəhddən sonra status **429** görəcəksən
10. **Response** sekmesinde `Set-Cookie` başlığına bax: zəif versiyada sadə `session=...`, güclü versiyada `Secure; HttpOnly; SameSite=Strict`

Bu fərqi ekran görüntüsü (screenshot) ilə təqdimata əlavə et — Burp-un Intruder cədvəlində status kodlarının sütunu (401 vs 429) çox effektli görünür.

## 5. Demo-nu sıfırlamaq

Hər iki versiyanın log və cəhd sayğaclarını sıfırlamaq üçün saytdakı **"Demo-nu sıfırla"** düyməsini bas (təqdimat zamanı təkrar göstərmək üçün faydalıdır).

## Qeyd

- İstifadəçi adı/parol: `admin` / `admin123` (yalnız demo məqsədli, real sistemdə belə sadə parol olmamalıdır — bu da əslində A.8.5-in əhəmiyyətini göstərir)
- Sayt HTTPS ilə avtomatik işləyir (Netlify defolt olaraq verir)
