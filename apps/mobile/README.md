# Android app

The Android app shows the web app of your own server, and adds what a browser can't do: push notifications through Firebase, saving files, and the back button of the phone. It is built with [Capacitor](https://capacitorjs.com) and works on Android 10 and newer.

One app works with every server. The first time it opens, it asks for the address, which has to be the same as the `APP_URL` of the server. Plain `http://` only works when you type it, or for addresses inside your own network.

## Building it

You need the Android SDK (it comes with Android Studio) and JDK 21.

```sh
pnpm --filter @devidian/mobile sync
cd apps/mobile/android
./gradlew assembleDebug
```

The app is then in `app/build/outputs/apk/debug`. Install it with `adb install`, or open `apps/mobile/android` in Android Studio and press Run.

Without Android Studio you can also take the APK from the **Android** workflow on GitHub, or from a release.

## Push notifications

Google only delivers messages for a Firebase project, so every server needs one. It is free.

1. Create a project at <https://console.firebase.google.com>. You can leave Analytics off.
2. Add an Android app to it with the package name `nl.devidian.app`, and download `google-services.json`.
3. Under **Project settings > Service accounts**, generate a new private key. That downloads another JSON file.
4. Put both in the `.env` of the server, in base64, and start it again:

```sh
echo "FIREBASE_ANDROID_CONFIG=$(base64 -w0 google-services.json)" >> .env
echo "FIREBASE_SERVICE_ACCOUNT=$(base64 -w0 service-account.json)" >> .env
```

The app gets what it needs from the server, so it doesn't have to be built again. Never commit the service account or share it: whoever has it can send notifications to your users.

After that, everyone turns push on in the app under **Settings > Notifications**. The text of a notification goes through Google, which can read it. In browsers it is encrypted.

## Signing releases

A release gets an APK when the repository has these secrets. Android only updates an app that is signed with the same key, so keep a copy of the keystore somewhere safe.

```sh
keytool -genkeypair -keystore devidian.jks -alias devidian -keyalg RSA -keysize 4096 -validity 10000
```

- `ANDROID_KEYSTORE_BASE64`: the output of `base64 -w0 devidian.jks`
- `ANDROID_KEYSTORE_PASSWORD`: the password you chose
