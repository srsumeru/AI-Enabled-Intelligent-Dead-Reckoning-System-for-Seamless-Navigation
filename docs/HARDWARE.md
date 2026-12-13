# Phone hardware and compatibility

The browser, not Tailscale or ADB, requests device measurements. A website cannot activate missing hardware, silently grant permission or guarantee accuracy.

| Component | V3 usage | Main limitation |
| --- | --- | --- |
| GPS/location provider | Position, reported accuracy and a usable anchor | Internet being off is different from GPS being unavailable; indoor or obstructed reception can fail |
| Accelerometer | Gravity-adjusted acceleration peaks detect steps | Carrying position and non-walking motion can affect step detection |
| Absolute compass/orientation | Heading for walking propagation | Magnetic interference, device alignment and stale data |
| Gyroscope | No dedicated rotation-rate integration/fusion in this version | Do not claim all phone sensors are used |
| Browser storage | Cached shell/maps and local ratings | Can be cleared or evicted |

Walking DR requires a recent usable GPS anchor, actual steps and a fresh absolute heading. It stops after the 60-second anchor limit; it does not provide indefinite navigation without GPS. Vehicle/cycling gap estimation uses last velocity for no more than eight seconds. DR cannot confirm arrival. Read the actual cutoff conditions in `web/tracker.js` before changing the presentation or report.

## Android

Use the HTTPS main site or Android localhost over the optional USB bridge. Allow location; separately press Enable phone motion sensors. In Brave check Settings > Site settings > Motion sensors. Keep the page visible. Permission and browser API support do not prove that usable sensor samples are arriving.

## iPhone / iPad

Use a valid HTTPS page in a supported browser. Allow location and respond to motion/orientation requests initiated by the app's motion button where offered. OS, browser and hardware support vary; test on the actual device. The Android ADB launcher does not support iOS.

## Windows

Java 17+ hosts the app. A browser can plan routes and render maps offline. Many laptops have no GNSS receiver, compass or accelerometer; a Windows location estimate may come from another provider. For a laptop display with phone measurements, use the optional Android pairing flow.

## What to measure

Before claiming accuracy, compare known walking distances and positions against an independent reference. Record the phone model, OS/browser, permissions, carrying position, weather/obstruction, tested distance, GPS gap and observed error. Repeat the walk. V3 does not include the later final prototype's accuracy recorder or dashboard; use an external test log. Avoid publishing identifiable personal route traces.
