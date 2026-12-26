# White-label branding

Ye app har organization ke liye alag naam, icon, colors aur bundle ID ke saath
banti hai. Code ek hi hai; org ka data build ke waqt in files me aata hai:

| File | Kya hai |
|---|---|
| `whitelabel/brand.json` | Naam, IDs, version, colors, API URL, org slug |
| `assets/brand/icon.png` | App icon, 1024×1024, bina transparency |
| `assets/brand/adaptive-icon.png` | Android launcher icon, 1024×1024. `icon.png` hi, par chhota karke: poora logo beech ke 626px diameter circle (safe zone) me ho, warna launcher kaat deta hai. `icon.png` badle to ise bhi dobara banayein |
| `assets/brand/splash.png` | Splash image |
| `assets/brand/logo.png` | Login / drawer logo |
| `assets/brand/notification-icon.png` | (optional) Android notification icon, transparent pe safed |
| `assets/brand/google-services.json` | Firebase Android (package match hona chahiye) |
| `assets/brand/GoogleService-Info.plist` | Firebase iOS (bundle ID match hona chahiye) |

Repo me **Brain Recoding (BR)** ki values committed hain, isliye bina kuch
badle `npx expo prebuild --clean` BR ki app banata hai.

CoachUniverse Builder (desktop) har build pe:

1. repo ko apne workspace me fresh checkout karta hai,
2. backend ka `GET /platform/business-apps/:orgId/builds/:buildId/config` se
   `appConfig` lekar `whitelabel/brand.json` me likhta hai aur assets download
   karke `assets/brand/` me rakhta hai,
3. `WHITELABEL_BUILD=1 npx expo prebuild --clean --platform <android|ios>`,
4. `bundle exec fastlane <lane>` (dekhein `fastlane/README.md`).

`brand.json` ka shape backend ka `buildBusinessAppConfigJson` banata hai
(`brainrecoding_backend/src/modules/business-app/business-app-rules.ts`).
Shape badle to dono jagah `schemaVersion` badhayein.

`android/` aur `ios/` git me nahi hain. Ye `expo prebuild` se banti hain, kyunki
package name aur project folder org ke hisaab se badalte hain.
