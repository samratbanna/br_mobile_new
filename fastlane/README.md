# Fastlane — white-label Business App

CoachUniverse Builder in lanes ko chalata hai. Manually chalana ho to pehle
`whitelabel/brand.json` aur `assets/brand/` me org ka data rakhein, phir
`npx expo prebuild --clean --platform <android|ios>` chalayein. Har lane ke
ENV variables `Fastfile` ke upar likhe hain.

```sh
bundle install

# Android APK / AAB
GRADLE_TASK=assemble bundle exec fastlane android build
GRADLE_TASK=bundle   bundle exec fastlane android build
# Play internal track
AAB_PATH=android/app/build/outputs/bundle/release/app-release.aab bundle exec fastlane android upload_play

# iOS IPA + TestFlight (sirf macOS)
bundle exec fastlane ios build_ipa
IPA_PATH=build-output/<Scheme>.ipa bundle exec fastlane ios upload_testflight
```

Signing ke passwords sirf ENV se aate hain. Gradle ko ye `-P` properties ki
tarah milte hain, isliye `android/` me signing config likhne ki zaroorat nahi
(`expo prebuild --clean` waise bhi use mita deta hai).
