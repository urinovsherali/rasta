# Rasta

Oʻzbekcha eʼlonlar sayti. Node 22 dan boshqa kutubxona kerak emas, maʼlumotlar SQLite faylida, rasmlar `data/photos` papkasida turadi.

## Kompyuterda koʻrish

```bash
node server.mjs
```

Keyin http://localhost:3000 ni oching.

## Internetga chiqarish

Kerak: Docker oʻrnatilgan server (1 GB xotira yetadi) va A yozuvi shu serverga qaratilgan domen. 80 va 443-portlar ochiq boʻlsin.

1. Kodni serverga koʻchiring va shu papkaga kiring.
2. `.env.example` dan `.env` nusxa olib, domen, admin telefoni va parolini yozing.
3. Ishga tushiring. HTTPS sertifikatini Caddy oʻzi oladi.

```bash
docker compose up -d --build
```

Admin shu telefon va parol bilan saytga kiradi va istalgan eʼlonni oʻchira oladi, «Mening» sahifasidagi «Shikoyatlar» boʻlimida shikoyatlarni koʻradi va sotuvchini bloklaydi. Suhbatni faqat undan shikoyat tushganda va shikoyat yopilguncha oʻqiy oladi. Bloklangan sotuvchining eʼlonlari yashiriladi, blokdan chiqarilsa qaytadi. Parolni `.env` da oʻzgartirib, buyruqni qayta bering.

## SMS tasdiqlash

Hisob ochish va parolni tiklash SMS kodi bilan ishlaydi. Xizmat: [Eskiz.uz](https://eskiz.uz/sms).

1. Eskiz bilan shartnoma tuzing va hisobni toʻldiring.
2. Kabinetda shu matnni tasdiqqa yuboring, faqat tasdiqlangan matn yetib boradi:
   `Rasta saytida tasdiqlash kodi: 123456. Uni hech kimga aytmang.`
3. `.env` ga `ESKIZ_EMAIL` va `ESKIZ_PASSWORD` ni yozib, `docker compose up -d` ni qayta bering.

Matnni oʻzgartirsangiz, `server.mjs` dagi `sendCode` ichida ham oʻzgartiring. Kuniga koʻpi bilan 300 ta SMS ketadi, bu chegara ham oʻsha yerda.

Eskiz ulanmaguncha SMS ketmaydi, kodlar serverning jurnalida koʻrinadi:

```bash
docker compose logs app
```

## Zaxira nusxa

```bash
docker compose stop app && docker compose cp app:/data ./zaxira-$(date +%F) ; docker compose start app
```

## Sinovlar

```bash
node test-api.mjs
```

```bash
node test-ui.mjs
```

Ikkinchisiga Playwright kerak.

## Hali yoʻq

- Bloklangan odam boshqa raqam bilan yangi hisob ocha oladi.
- Toʻlov.
- Yangi xabar haqida SMS yoki telefon bildirishnomasi kelmaydi, u faqat sayt ochiq turganda koʻrinadi.
