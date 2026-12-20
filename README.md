# Launchpad Library

[Open Launchpad Library](https://amdelaney95-ux.github.io/Launchpad-Library/) to read, listen or get the Android app. You’ll need the family code from the home computer and the [private family file](https://github.com/amdelaney95-ux/Launchpad-Family/raw/refs/heads/main/Launchpad-Family.bin). Sign in to GitHub to download the file or transfer a copy from the home computer. Keep the code private.

## Install on a computer

1. Open the link above in Chrome. Click **Choose family file**, select **Launchpad-Family.bin** and enter the family code. Select **Remember this reader on my device** only on a trusted computer. Click **Open library**.
2. Click the download arrow beside the theme button, then **Install on this device**. If the button is missing, use the install option in the browser menu.
3. Check for **Library saved for offline reading** in that same panel before going offline. Without a remembered key you’ll still need the family code to open saved books.
4. Follow the Wi-Fi steps below to receive new books. Use **Lock and forget this device** only to remove the local library, saved key and home connection.

## Connect to home Wi-Fi once

Already opened the library? Keep the existing family file. Reopen the reader online to get the update. If the Wi-Fi button is missing, refresh once more.

1. Keep the home PC awake and connect the reader to the same home network. In **Parent Studio → Tablets**, find the address under **Web reader sync**.
2. In the unlocked web reader, click the Wi-Fi button beside the download arrow. Enter the address, click **Connect to PC** and allow [local network access in Chrome](https://developer.chrome.com/blog/local-network-access). Use a current version of Chrome. Some browsers block connections to a home PC.
3. Wait for **Up to date**. Match the six characters shown in the Wi-Fi panel with the **Web reader** in **Parent Studio → Tablets**. Rename it and choose which books it should receive. You can also select it when approving a story.

The reader checks when you open it, return to it or reconnect, and every 30 seconds while visible. Downloads while closed depend on [browser support and scheduling](https://developer.mozilla.org/en-US/docs/Web/API/Web_Periodic_Background_Synchronization_API). A missed update is picked up on the next check. Books already saved stay available if the PC or network is offline.

If the PC address changes, enter the new address in the same panel and reconnect. **Sync now** checks immediately. **Pause automatic sync** keeps the current shelf until you resume. Avoid clearing site data or changing browser profiles if you want to keep the same reader ID.

## Install on Android

1. Open the link in Chrome. Use **Choose family file** to select **Launchpad-Family.bin**. Enter the family code and choose **Download Android APK**. If the library is already open, use the download arrow first.
2. Open **LaunchpadReader.apk** from Downloads. Choose **Update** for an existing installation or **Install** for a new tablet. Keep your existing app installed.
3. Open Launchpad while connected to the home Wi-Fi to sync approved books. The tablet keeps downloaded stories offline.

## What travels

The family file supplies the initial library and Android installer. After connection, the web reader gets assigned approvals, narration and pictures directly from the home PC over the local network. It saves a complete encrypted shelf before reporting success. New stories do not require another file import or GitHub upload.

The web reader and the Android download are encrypted separately. The code is processed on the device. The remembered reader key can open the books on this browser profile. It cannot unlock the APK. Only remember a key on a private, trusted device. Do not publish family codes, pairing information, raw voice recordings, personal data, decrypted files or access links in this repository or its issues. This project has no public account recovery service.
