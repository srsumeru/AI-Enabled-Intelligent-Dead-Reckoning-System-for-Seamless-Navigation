# Android phone setup

## Initial localhost access by USB

1. Install official [Android SDK Platform Tools](https://developer.android.com/tools/releases/platform-tools) on your laptop. Add `adb` to PATH, or extract `platform-tools` into the V3 project folder. This is an optional one-time download; the binaries are not bundled.
2. Start `run.bat`; leave it running on port **8084**.
3. On your own Android phone, enable Developer options and USB debugging, connect a data-capable USB cable, unlock the phone and authorize your trusted laptop when Android asks. The project does not accept that prompt automatically or change device security settings for you.
4. Run `Connect-Android-USB.bat`. On macOS/Linux use `sh connect-android-usb.sh`.
5. The commands are `adb reverse tcp:8084 tcp:8084` and `adb shell am start -a android.intent.action.VIEW -d http://localhost:8084`.
6. The phone browser opens the application through its own localhost. Allow location only when you choose Use my real location or Start navigation. Enable motion separately if wanted.
7. Let the map load and wait for Offline shell saved. Import the regional maps you need into the phone browser. Its IndexedDB is separate from the laptop browser's storage.

Do not open `http://your-laptop-wifi-ip:8084` and expect motion/location to work: ordinary LAN HTTP is not a trustworthy browser context, and this server deliberately binds only to localhost. USB avoids needing a public site, self-signed certificate or weakened browser security.

After initial setup, the cached application may be added to the home screen using your browser's available menu. Test offline operation on your own phone. Browser install prompts, sensors, offline location providers, cache persistence and background behavior vary. This package is a browser prototype, not a signed Android APK, and physical-device operation was not field-tested here.

## Use Android as the laptop's sensor

1. Keep the local Java server and USB forwarding running.
2. On the laptop choose Paired Android phone over USB.
3. Click Create pairing session and copy the full `phone.html#...` address.
4. Open that address in the phone browser. The fragment contains a private, temporary pairing token; share it only with your own device.
5. On the phone click Start sharing real location. Grant location permission. Choose the same travel mode as on the laptop. For walking DR, also click Enable motion sensors and hold the device as described.
6. On the laptop plan a route and click Start navigation. A laptop marker cannot move until fresh phone measurements arrive.
7. Stop sharing on the phone and Disconnect on the laptop when finished. Pairing expires after 30 minutes.

The relay is local, in memory and token-protected. It does not save a GPS history to disk. A stale or disconnected phone feed causes a waiting status; it does not produce an artificial trip. USB is still necessary for this relay even when internet is off.

## Standalone phone with an existing Python 3 environment

Copy the extracted V3 folder to the phone. From a phone terminal that already provides Python 3, run:

```text
python3 scripts/phone_server.py
```

Open `http://localhost:8084` on the phone. Bundled/imported maps and local navigation use the same browser code. This optional static host does not implement Java's download or pairing APIs. It needs no running laptop. Do not open the HTML by a `file://` URL and assume geolocation, web workers, IndexedDB and service workers will behave as on localhost.

## Sensor requirements

GPS/location requires user permission and a functioning device provider. An initial accurate fix can take time without network assistance. Walking dead reckoning also needs accelerometer readings, a fresh absolute compass heading, and a recent usable GPS anchor. If those measurements are unavailable, the app reports that it is waiting instead of fabricating movement. Driving through lengthy GPS-denied areas needs additional vehicle-grade sensing and is outside this prototype.

References: [Android reverse port forwarding](https://developer.android.com/develop/ui/views/layout/webapps/access-local-server), [browser geolocation](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API), [device orientation and motion permissions](https://developer.mozilla.org/en-US/docs/Web/API/Device_orientation_events/Detecting_device_orientation).
