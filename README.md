# Workout Log

A local Next.js app for logging multiple exercises per day and comparing sessions by exercise. Each set records reps and weight in kilograms.

## Run locally

1. Start MongoDB Community Server on localhost, or set `MONGODB_URI` in `.env.local` to point to your MongoDB instance. The app defaults to `mongodb://127.0.0.1:27017` and the database `workout_log`. See `.env.example` for the connection settings.
2. Run `npm ci` and `npm run dev`.
3. Open [localhost:3000](http://localhost:3000).

If you already use Docker, run this to start a local MongoDB instance with durable storage:

```sh
docker run -d --name workout-log-mongo -p 127.0.0.1:27017:27017 -v workout-log-mongo:/data/db mongo:8.0
```

Use **Daily log** to choose a date and add, edit, or remove exercises. Use **Progress** to pick an exercise and view both its chart and the full set history. The chart shows one point per day for that exercise. If several sets use the same heaviest weight, the chart shows the one with the most reps.

## Install on iPhone or Android

Keep the Mac and phone on the same trusted Wi-Fi network. The phone needs to reach the Mac over trusted HTTPS. Keep the app running on the Mac while using it on the phone.

1. Find your Mac's Wi-Fi IP address in **System Settings → Wi-Fi → Details → TCP/IP**. Install [mkcert](https://github.com/FiloSottile/mkcert#installation) with `brew install mkcert` if needed. From the project folder, replace the example IP below and run these commands.

   ```sh
   WORKOUT_LAN_IP=192.168.1.42
   mkdir -p certificates
   CAROOT="$PWD/certificates" mkcert \
     -cert-file certificates/workout-log.pem \
     -key-file certificates/workout-log-key.pem \
     "$WORKOUT_LAN_IP"
   npm run dev:phone -- --hostname "$WORKOUT_LAN_IP"
   ```

2. Transfer only `certificates/rootCA.pem` to each phone, using the `.cer` extension for the copy if needed. Install the file as a CA certificate. On iPhone, install the downloaded profile in Settings, then enable full trust in **Settings → General → About → Certificate Trust Settings**. On Android, search Settings for **Install a certificate** and choose **CA certificate**. Keep both private key files on the Mac. [mkcert mobile device setup](https://github.com/FiloSottile/mkcert#mobile-devices) · [Apple certificate trust settings](https://support.apple.com/en-us/102390)
3. Open `https://192.168.1.42:3000` on the phone, substituting your actual IP.
   - **iPhone (Safari)** · Tap **Share → Add to Home Screen**, turn on **Open as Web App** if shown, then tap **Add**. [Apple instructions](https://support.apple.com/en-az/guide/iphone/iphea86e5236/26/ios/26)
   - **Android (Chrome)** · Tap **⋮ → Install and create shortcut → Install**. Chrome may show **Install app** or **Add to Home screen**, depending on its version. [Google instructions](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid)

The installed app uses the same MongoDB data as the Mac. Viewing and saving workouts requires a connection to the server. Keep the same local IP to preserve the installed app's address.
