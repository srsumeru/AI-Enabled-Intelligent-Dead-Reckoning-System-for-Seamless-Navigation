# Hosting and stopping IntelliNav

## Local use

Extract or clone the full project. Start `run.bat` or `sh run.sh`, open http://localhost:8084 and leave that terminal running. Stop it with **Ctrl+C**. Closing a browser tab does not stop Java. Do not kill unrelated Java processes.

## Private Tailscale access

Install Tailscale from its official distribution and sign in to your own account. Keep IntelliNav running on localhost:8084. In Windows PowerShell run each command separately:

```powershell
& "C:\Program Files\Tailscale\tailscale.exe" up
& "C:\Program Files\Tailscale\tailscale.exe" serve --bg http://127.0.0.1:8084
& "C:\Program Files\Tailscale\tailscale.exe" serve status
```

Serve is for users permitted in your tailnet. Follow Tailscale's account and device access settings. This does not make the website public.

## Optional public Tailscale Funnel

Funnel makes the application reachable by anyone with the public address. Enable it only when you intend to publish the app. The host, internet connection and Java server must stay on. Funnel eligibility and enablement are controlled by Tailscale; follow the prompt or account policy if required.

```powershell
& "C:\Program Files\Tailscale\tailscale.exe" funnel --bg http://127.0.0.1:8084
& "C:\Program Files\Tailscale\tailscale.exe" funnel status
```

Use the printed HTTPS address on the phone. Do not assume an old device-specific URL belongs to a new installation. Each friend should use the main page and This device's GPS/location. A network tunnel does not enable sensors or share their hardware readings automatically.

## Stop public hosting

```powershell
& "C:\Program Files\Tailscale\tailscale.exe" funnel --https=443 off
& "C:\Program Files\Tailscale\tailscale.exe" funnel status
```

`No serve config` indicates no configured proxy. If you configured private Serve separately, stop that with:

```powershell
& "C:\Program Files\Tailscale\tailscale.exe" serve --https=443 off
```

Then stop Java with Ctrl+C in its terminal. To disconnect the entire Tailscale device as well, run the full executable path followed by `down`; that can also disconnect SSH and other tailnet work. It is not required merely to stop Funnel.

## Troubleshooting commands

PowerShell requires the leading `&` before a quoted executable path. Do not repeat `tailscale` after that path and do not paste two commands onto the same line.

```powershell
Test-Path "C:\Program Files\Tailscale\tailscale.exe"
Invoke-RestMethod http://127.0.0.1:8084/api/health
```

If localhost health fails, fix the Java host first. HTTPS is needed for phone browser sensor access outside localhost. Opening plain HTTP on a laptop LAN IP is not equivalent.

This repository is code hosting; GitHub Pages cannot run the Java pairing or map-download backend. No workflow in this repository starts public hosting automatically.
