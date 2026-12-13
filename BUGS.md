# Myster bugs and rejected experiments

| Scope | Observation | Follow-up |
| --- | --- | --- |
| Live main | The owner says resume works satisfactorily. Screen lock can stop playback and reset the round. | Preserve the satisfactory resume. Investigate restoring the round and bookmark after lock and unlock. |
| Live main | Start latency after the face-down flip can be noticeable. Earlier timings varied by revision. | Instrument sensor detection, player initialization, ready and playing events before tuning. |
| PR #2 preview | Resume took about 3.5 seconds and stuttered. No improvement in lock recovery or noticeable benefit from the wake-lock change was reported. | Closed without merging. Keep the branch for reference and avoid rerunning the same patch as a proposed fix. |
| Earlier motion prototypes | Some builds started while face up or kept playing after pickup. | Retest both directions and zero while face up for every playback change. |
| QRSong flow | A tested QR led to the QRSong card-maker page. Spotify playback can expose the playing card when Android locks. | Verify the exact working QR payload and test screen-awake behavior on the playback phone. |

[PR #2](https://github.com/balinttel/music-card-game/pull/2) added a persistent bookmark sampled every second with a 30-minute expiry, a screen wake lock, and a 140 ms pickup debounce. It still recreated the YouTube iframe on resume. The device test did not establish which change caused the regression. Use timed observations from the same device and deploy origin before attributing delays.
