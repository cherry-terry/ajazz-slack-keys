# Slack Keys on Ulanzi decks (beta)

**Not tested on a real Ulanzi deck yet.** It was tested on a simulated Ulanzi Studio only. If something does not work, please [open an issue](https://github.com/cherry-terry/ajazz-slack-keys/issues/new) and name your model.

## Install

1. Download [SlackKeys-Ulanzi-beta.zip](https://github.com/cherry-terry/ajazz-slack-keys/releases/latest/download/SlackKeys-Ulanzi-beta.zip) and unpack it.
2. Quit Ulanzi Studio completely.
3. Copy the `com.ulanzi.diychatkeys.ulanziPlugin` folder to
   `%APPDATA%\Ulanzi\UlanziDeck\Plugins\`
4. Start Ulanzi Studio and drag actions from the **Slack Keys** category onto your keys or dials.
5. [Connect Slack](../README.md#-connect-slack).

Needs Windows 10 or 11 and Ulanzi Studio. Made for the D200, D200H, D200X and Dial. With Snooze on a dial, turn to choose the time and press to pause notifications or resume them.

Shared settings and the token, encrypted by Windows, are kept in `.chatkeys-ulanzi.json` in your user folder. `com.ulanzi.diychatkeys.ulanziPlugin` here is the source of the same plugin.
