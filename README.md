<p align="center"><img src="assets/icon.png" width="120" alt="হিসাবী app icon"></p>

<h1 align="center">হিসাবী (Hishabi)</h1>

<p align="center">A simple Bangla app for tracking income, expenses, loans and monthly instalments. Works offline on Android.</p>

<p align="center"><a href="https://github.com/m0akib/hishabi/releases/latest"><b>⬇️ APK ডাউনলোড করুন / Download APK</b></a></p>

## বাংলা

**হিসাবী** দিয়ে আয়, খরচ, কর্য আর বাবাকে দেওয়া মাসিক কিস্তির হিসাব রাখা যায়। ইন্টারনেট বা অ্যাকাউন্ট লাগে না।

### যা যা করা যায়

- হাতে কত টাকা আছে, এ মাসে কত আয় ও খরচ হলো, এক নজরে দেখা
- কোন উৎস থেকে টাকা পাওয়া গেছে আর কোনটা বাকি, তা দেখা
- বাবাকে কোন মাসের কিস্তির কত টাকা কবে দেওয়া হলো, আর কত বাকি
- কার কাছে কত কর্য আছে, কত শোধ হলো
- কিস্তির হিসাব PDF বানিয়ে পাঠানো
- ব্যাকআপ রাখা ও ফিরিয়ে আনা

### ইনস্টল করার নিয়ম

1. [এখান থেকে](https://github.com/m0akib/hishabi/releases/latest) APK ফাইলটি ফোনে ডাউনলোড করুন।
2. ফাইলটিতে চাপ দিন। ফোন অনুমতি চাইলে “Install unknown apps” চালু করুন।
3. **Install** চাপুন।

Android 7 বা তার পরের যেকোনো ভার্সন লাগবে।

> **মনে রাখবেন:** সব হিসাব শুধু আপনার ফোনেই থাকে। মাঝে মাঝে **সেটিংস → ব্যাকআপ নিন** থেকে ব্যাকআপ রাখুন।

## English

### Features

- Cash in hand and monthly totals at a glance
- Income sources paid weekly, monthly or quarterly, showing what has arrived
- Instalments recorded against the month they pay for, so late and partial payments count correctly
- Loans tracked per person, with repayments
- Yearly instalment report, shareable as a PDF
- Searchable history with editing
- JSON backup and restore
- Accepts both Bangla and English digits

Income sources and amounts are only starting values. Change them in **সেটিংস** (Settings).

### Privacy

There is no account, server or analytics. Records are stored on the phone and leave it only when you share a backup or PDF.

### Development

Built with Expo SDK 58, React Native and TypeScript. Android only.

```bash
npm install
npm start          # open in Expo Go (SDK 58)
npm test           # calculation tests (needs Node 22.18 or newer)
npm run typecheck
```

Build an APK (needs JDK 17 and the Android SDK, with `JAVA_HOME` and `ANDROID_HOME` set):

```bash
npx expo prebuild --platform android
cd android && ./gradlew :app:assembleRelease
```

The APK is written to `android/app/build/outputs/apk/release/`. It is signed with the debug key from the Expo template, which is fine for direct installs but not for the Play Store.

### Project structure

| Path | Purpose |
| --- | --- |
| `App.tsx` | App shell, tabs and back button |
| `src/logic.ts` | Calculations, Bangla formatting, backup parsing |
| `src/logic.test.ts` | Tests for the above |
| `src/store.ts` | Saving and loading on the device |
| `src/Home.tsx`, `History.tsx`, `Father.tsx`, `Settings.tsx` | The four screens |
| `src/EntryForm.tsx` | Add and edit form |
| `src/ui.tsx` | Shared colours and components |
