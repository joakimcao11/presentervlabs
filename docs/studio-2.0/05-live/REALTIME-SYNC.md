# Synkroniseringsalgoritm
Pseudokod:
```
receive(s):
  if s.sessionId != currentSession: return
  if BigInt(s.seq) <= lastSeq: return
  if lastSeq != -1 && BigInt(s.seq) > lastSeq + 1: refetchSnapshot(); return
  render(s, animate = isConsecutiveForward(s) && !reducedMotion)
  lastSeq = BigInt(s.seq)
join(): subscribe(); snapshot = GET(); applyHighest(snapshot, bufferedEvents)
reconnect(): show reconnecting; join(); hide banner only after ack
hostNext(): compute next position; PATCH expectedSeq; use committed response; 409 -> fetch, show conflict
```
Snapshot fetch must be independently authorized each time. Avoid infinite loops on gap: snapshot accepted if newer irrespective of gap; buffer live events during fetch. Test duplicate, reordered, skipped, slow and simultaneous host inputs, expired session, tab background and sleeping device. Do not broadcast notes, private IDs for hidden scenes, raw audience PII or access token. For cross-device latency record client monotonic time at receive and server commit; clock offsets documented.
