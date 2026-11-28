# Hálózatok – Diploma munka prototípus

A diplomamunka prototípus weboldala, a Figma „D_Teszt” terv alapján.

Next.js (App Router) + TypeScript, sima CSS modulokkal. Adatbázis és bejelentkezés egyelőre nincs.

## Helyi futtatás

```bash
npm install
npm run dev
```

Utána nyisd meg: http://localhost:3000

## Publikálás Vercelen

1. Lépj be a [vercel.com](https://vercel.com) oldalra a GitHub-fiókoddal.
2. **Add New… → Project**, és válaszd ki a `Diploma_munka` repót.
3. A Vercel felismeri, hogy Next.js projekt, semmit nem kell átállítani: **Deploy**.

Ezután minden `main` ágra feltöltött módosítás automatikusan újra publikálódik.
