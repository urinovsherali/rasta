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

Admin shu telefon va parol bilan saytga kiradi va istalgan eʼlonni oʻchira oladi, «Mening» sahifasidagi «Shikoyatlar» boʻlimida shikoyatlarni koʻradi va sotuvchini bloklaydi. Bloklangan sotuvchining eʼlonlari yashiriladi, blokdan chiqarilsa qaytadi. Parolni `.env` da oʻzgartirib, buyruqni qayta bering.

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

- Telefon raqami SMS bilan tasdiqlanmaydi, unutilgan parolni tiklab boʻlmaydi.
- Bloklangan odam boshqa raqam bilan yangi hisob ocha oladi, buni ham SMS tasdiqlash cheklaydi.
- Chat, toʻlov.
