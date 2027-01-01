<div align="center">

![Slack Keys: messages and status without switching windows](screenshots/slack-keys-social-banner.jpg)

# 💬 Slack Keys

**Unread Slack messages, people, channels, your status and a notification pause on Stream Dock keys and knobs**

Works with Ajazz AKP03E and Stream Dock. There are also versions for [Elgato Stream Deck](elgato) and, in beta, for [Ulanzi decks](ulanzi).

[![Download](https://img.shields.io/badge/⬇_Download-ZIP-2ecc71?style=for-the-badge)](https://github.com/cherry-terry/ajazz-slack-keys/releases/latest)
[![Live demo](https://img.shields.io/badge/▶_Live_demo-deck.k10pixel.com-f3fe39?style=for-the-badge)](https://deck.k10pixel.com/?app=slack-keys)
[![Downloads](https://img.shields.io/github/downloads/cherry-terry/ajazz-slack-keys/total?style=for-the-badge&label=downloads&color=2ecc71)](https://github.com/cherry-terry/ajazz-slack-keys/releases)
[![Report a problem](https://img.shields.io/badge/Report_a_problem-GitHub-ff6b5e?style=for-the-badge)](https://github.com/cherry-terry/ajazz-slack-keys/issues/new)

![Device](https://img.shields.io/badge/device-Ajazz_AKP03E_%7C_any_Stream_Dock-3ddc84)
![Platform](https://img.shields.io/badge/platform-Windows_10%2F11-0078d4)
![No admin](https://img.shields.io/badge/admin_rights-not_needed-3ddc84)
[![Elgato](https://img.shields.io/badge/Elgato_Stream_Deck-supported-3ddc84)](elgato)
[![Ulanzi](https://img.shields.io/badge/Ulanzi-beta-f3fe39)](ulanzi)
![License](https://img.shields.io/github/license/cherry-terry/ajazz-slack-keys)

<img src="screenshots/keys.png" alt="Keys in the white and black theme: DMs, a person, a channel, a status, a pause and an app" width="820">

</div>

---

## ✨ Features

- 💬 **Direct messages**: how many are unread and who wrote. Channels you choose can be added to the same key.
- 👤 **People**: photo, online or away, unread messages. Tap to open the chat.
- #️⃣ **Channels**: a red number for new messages from other people.
- 🧩 **Slack apps**: open the chat of Google Calendar, Google Drive or another app in your workspace.
- 🎧 **Status**: 20 ready statuses with emoji, your own text and a time to clear.
- 🔕 **Snooze**: pause notifications from a knob or a key.
- 🌗 **White and black theme** for all keys.

## 🖥️ Which devices work

| Device | Download | Status |
|---|---|---|
| Ajazz AKP03E | [SlackKeys-v1.0.1.zip](https://github.com/cherry-terry/ajazz-slack-keys/releases/latest/download/SlackKeys-v1.0.1.zip) | ✅ Tested |
| Other Ajazz, MiraBox and VSDinside devices with the Stream Dock app | [SlackKeys-v1.0.1.zip](https://github.com/cherry-terry/ajazz-slack-keys/releases/latest/download/SlackKeys-v1.0.1.zip) | 🟡 Should work, not tested |
| Fifine AmpliGame D6 with the fifine Control Deck app | [SlackKeys-v1.0.1.zip](https://github.com/cherry-terry/ajazz-slack-keys/releases/latest/download/SlackKeys-v1.0.1.zip) | 🟡 Should work, not tested |
| Elgato Stream Deck, Stream Deck + with its touch strip | [com.diy.chatkeys.streamDeckPlugin](https://github.com/cherry-terry/ajazz-slack-keys/releases/latest/download/com.diy.chatkeys.streamDeckPlugin) | ✅ Tested with Stream Deck Mobile |
| Ulanzi D200, D200H, D200X, Dial | [SlackKeys-Ulanzi-beta.zip](https://github.com/cherry-terry/ajazz-slack-keys/releases/latest/download/SlackKeys-Ulanzi-beta.zip) | 🧪 Beta, not tested on a device |

### No knobs on your device?

Everything works. Only **Snooze** uses a knob, and it has a key too: tap to start, hold for the next time, tap to pause.

## 📦 Install

### Ajazz, MiraBox, VSDinside and Fifine

> [!IMPORTANT]
> Quit Stream Dock completely, including the tray icon, before copying files. On a Fifine the app is called fifine Control Deck.

1. Download the ZIP from the [latest release](../../releases/latest) and unpack it.
2. Copy the `com.diy.chatkeys.sdPlugin` folder to
   `%APPDATA%\HotSpot\StreamDock\plugins\`
3. Start Stream Dock.
4. Drag actions from the **Slack Keys** category onto your keys and knobs, then [connect Slack](#-connect-slack).

### Elgato Stream Deck

1. Download [com.diy.chatkeys.streamDeckPlugin](https://github.com/cherry-terry/ajazz-slack-keys/releases/latest/download/com.diy.chatkeys.streamDeckPlugin).
2. Double-click the file and confirm the installation in the Stream Deck app.
3. Drag actions from the **Slack Keys** category onto your keys, or Snooze onto a dial of a Stream Deck +.

Needs Windows and the Stream Deck app 7.1 or newer.

<img src="screenshots/elgato-touch-strip.png" alt="Snooze on the touch strip of Stream Deck +" width="820">

### Ulanzi (beta)

1. Download [SlackKeys-Ulanzi-beta.zip](https://github.com/cherry-terry/ajazz-slack-keys/releases/latest/download/SlackKeys-Ulanzi-beta.zip) and unpack it.
2. Quit Ulanzi Studio completely.
3. Copy the `com.ulanzi.diychatkeys.ulanziPlugin` folder to
   `%APPDATA%\Ulanzi\UlanziDeck\Plugins\`
4. Start Ulanzi Studio and drag actions from the **Slack Keys** category onto your keys or dials.

The Ulanzi version was tested on a simulated device only. If something does not work, please [open an issue](https://github.com/cherry-terry/ajazz-slack-keys/issues/new).

## 🔑 Connect Slack

The plugin works through a small Slack app that you create for yourself. It takes a few clicks and is done once for all keys.

<img src="screenshots/settings.png" alt="Connection in the settings window" width="360" align="right">

1. Open the settings of any Slack Keys key and press **Create the Slack app**. A Slack page opens with everything filled in: choose your workspace and confirm.
2. In the app open **OAuth & Permissions** and press **Install**.
3. Copy **User OAuth Token**. It starts with `xoxp-`. No other key from that page is needed.
4. Paste it into the settings and press **Save and connect**.

Some workspaces allow new apps only after an administrator approves them. In that case Slack offers to send a request.

<br clear="right">

### What the plugin may do

| Permission | Why |
|---|---|
| `im:read` | Unread direct messages. Their texts are not read |
| `channels:read`, `groups:read` | The list of your channels |
| `channels:history`, `groups:history` | Counting new messages in the channels you put on keys. The texts are not kept or shown |
| `users:read` | Names, photos, online or away |
| `users.profile:read`, `users.profile:write` | Your status |
| `dnd:read`, `dnd:write` | The notification pause |

It cannot send or delete messages. Windows encrypts the token for your account, it is sent only to Slack, and it is never written to the log. To disconnect, remove the app in Slack.

## 🎮 Actions

| Action | Tap | Hold |
|---|---|---|
| **DMs** | Opens Slack, or the chat if only one is unread | Refresh |
| **Person** | Opens the chat | Refresh |
| **Open channel** | Opens the channel | Refresh |
| **App** | Opens the chat of the app. If it is not in your workspace yet, opens its Slack page, where you can add it | Refresh |
| **Status** | Sets the status, tap again to clear it | Refresh |
| **Snooze** | Starts choosing, then pauses. While paused: resume | While choosing: the next time |

**Snooze on a knob**: turn to choose the time, press to pause, press again to resume.

A hold is half a second. Keys refresh by themselves every 20 seconds; with many chats some counters take longer, because Slack limits how often a program may ask.

## ⚙️ Settings

| Setting | Where | Default |
|---|---|---|
| Theme, white or black | All keys | White |
| Open chats in the Slack app or the browser | All keys | Slack app, if installed |
| Pause times: 30 min, 1, 2, 4 hours, tomorrow 9:00, or 15, 30, 45 min, 1 hour | Snooze | The first set |
| Emoji: Google's set, as in Slack on Windows, or the one of your computer | Each Status key | Google's set |
| Count new messages | Each channel key | On |
| Channels to count together with direct messages | Each DMs key | None |

## 🛠️ Troubleshooting

- **Set up Slack** or **Check token** on the keys: open the settings and paste the User OAuth Token again.
- **A channel shows no number**: your Slack app has no `channels:history` and `groups:history`. Add them under **User Token Scopes**, press **Reinstall**, then **Save and connect** in the plugin.
- **A yellow dot in the corner**: Slack did not answer, the key shows the last known data and tries again.
- **The plugin is not in the list**: the folder must be `plugins\com.diy.chatkeys.sdPlugin` with `manifest.json` right inside.
- The log is in `com.diy.chatkeys.sdPlugin\plugin\log\plugin.log`. It holds no token, names or messages.

## 💻 Requirements

Windows 10 or 11, and Stream Dock 3.10 or newer, Stream Deck 7.1 or newer, or Ulanzi Studio. A Slack workspace where you may install apps, the free plan is enough. No admin rights.

## 🌐 More plugins

More free, open-source plugins for the same devices:

| Plugin | What it does |
|---|---|
| 📈 [**Metrics**](https://github.com/cherry-terry/ajazz-system-metrics) | CPU, RAM, GPU, disk, network, battery and FPS, live on your keys |
| 🎧 [**Audio Profiles**](https://github.com/cherry-terry/ajazz-audio-profiles) | Switch speakers, headphones and microphones, mix programs, push to talk |
| 🎥 [**OBS Deck**](https://github.com/cherry-terry/obs-deck-v1.0.0) | Control OBS Studio: scenes, recording, streaming and sound |
| 🎺 [**Soundboard**](https://github.com/cherry-terry/ajazz-soundboard) | Play short sounds into your microphone while you talk |
| 🍅 [**Pomodoro**](https://github.com/cherry-terry/ajazz-pomodoro) | Focus timer: work, take a break, repeat |
| 🚛 [**ETS2 Dash**](https://github.com/cherry-terry/ajazz-ets2-dash) | Live telemetry and truck controls for Euro Truck Simulator 2 and American Truck Simulator |
| 🎵 [**Now Playing**](https://github.com/cherry-terry/ajazz-now-playing) | Control your music player: cover, track, volume and VU meter |
| 📅 [**Meeting Deck**](https://github.com/cherry-terry/ajazz-meeting-deck) | Google Meet, Zoom and Teams: next meeting, one-tap join, mic, camera and hand |
| 🎨 [**Icon Packs**](https://github.com/cherry-terry/ajazz-icon-packs) | 111 app icons for your keys in three styles, PNG and SVG |

Try them in the browser at [deck.k10pixel.com](https://deck.k10pixel.com/).

Something does not work, or you have an idea? [Write to me on GitHub](https://github.com/cherry-terry/ajazz-slack-keys/issues/new): name your device, the plugin version and what happened. Do not post your token.

## 📄 License

[MIT](LICENSE). Text is drawn with [Lato](https://www.latofonts.com/), emoji are [Noto Color Emoji](https://github.com/googlefonts/noto-emoji), both under the SIL Open Font License 1.1.

This product is not created by, affiliated with, or supported by Slack Technologies, LLC. Slack is a trademark of Slack Technologies, LLC. Not affiliated with Ajazz, MiraBox, VSDinside, Fifine, Elgato, Ulanzi or Google.
