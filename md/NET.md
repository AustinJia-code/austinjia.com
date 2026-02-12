# UDP Pacer</br>
UDP-based transport and network emulator for studying reliability and efficiency. </br>

***Repository**: <a href="https://github.com/AustinJia-code/Pacer" target="_blank">https://github.com/AustinJia-code/Pacer</a>*
<hr>

### About
Pacer is a UDP reliable transport protocol with a pluggable network emulator.
It runs a sender, emulator, and receiver on localhost, which communicate over
UDP sockets. The emulator sits in the middle and applies configurable hazards
(loss, jitter, buffer overflow) to forwarded traffic. The sender implements a
sliding window with retransmission for reliability, and an optional token bucket
pacer for traffic shaping. All three processes render live telemetry to their
own tmux pane.

Example topology:
```
Sender :9000 ──data──> Emulator :9001/:9002 ──data──> Receiver :9003
             <──ack──                       <──ack──
```

### Reliable Transport
**Packet Format** : Two packet types share a common header:
```cpp
struct PacketHeader
{
    PacketType type;
    id_t id;
};
```
`DataPacket` adds a `byte_count` and a 2KB payload array. `AckPacket` is
header-only. A `UnionPacket` overlays both for the emulator, which forwards
without caring about payload. All multi-byte fields are converted to network
byte order (`htonl`/`ntohl`) on the wire.

`send_data()` only sends `header + byte_count + byte_count` bytes rather than
the full 2KB struct, so small packets don't waste bandwidth.

### Sliding window
The sender maintains a fixed-size window of 10 slots. Each slot tracks the
`DataPacket`, whether it's been acked, and how many times it's been transmitted.

The main loop does the following:
1. **Ack**: `receive_all_acks()` blocks up to 50ms (`poll`), then drains the
socket with `MSG_DONTWAIT`. All received ack IDs are marked in the window.
2. **Shift**: `try_shift()` slides the window forward past contiguous acked
slots at the front, opening room for new packets.
3. **Fill**: New packets are appended until the window is full.
4. **Send**: All unacked slots are transmitted (retransmits and first sends).

The receiver buffers out-of-order packets in a `std::set<DataPacket>` (ordered
by ID) and delivers them in-order by walking contiguous IDs from the front.
Every received packet gets an immediate ack regardless of ordering.

### Retransmission
There's no explicit retransmit timer. Instead, the 100ms loop sleep + 50ms ack
timeout means that any packet not acked within ~150ms gets retransmitted on the
next iteration. The `transmissions` counter distinguishes first sends from
retransmits in telemetry.

### Network Emulator
The emulator binds two sockets: one for the data path (sender -> receiver), and
one for the ack path (receiver -> sender), and multiplexes them with `poll()`.
Each received packet is passed through a hazard profile that returns an
`Effects` struct:
```cpp
struct Effects
{
    bool drop;
    ms_t delay;
};
```

For example, ```RandomLoss : HazardProfile``` implements the following:
```cpp
Effects get_effects (PacketType type, id_t id) override
{
    return Effects
    {
        .drop  = drop_dist (rng),
        .delay = ms_t {0}
    };
}
```

Delayed packets go into a min-heap priority queue keyed by release time. Each
poll iteration flushes all packets whose release time has passed.

### More on Hazard Profiles
All hazards implement a `HazardProfile` base class with a single virtual method:
`get_effects(PacketType, id_t) -> Effects`. The emulator stores the active
hazard as an `std::variant` and dispatches via `std::visit`.

**RandomLoss**: Bernoulli trial per packet, default 5% drop. Stateless.

**BurstLoss**: Two-phase model. A background Bernoulli process accumulates a
`drop_count`. A separate low-probability trigger starts a burst: once triggered,
consecutive packets are dropped until the counter is exhausted. Creates
realistic correlated loss patterns.

**RandomJitter**: Samples delay from a normal distribution (mean 100ms,
std 80ms, clamped to 0). Exercises the priority queue and the receiver's
reorder buffer.

**ShallowBuffer**: Simulates a router with a small packet queue (default
capacity 5). An `occupied` counter increments on each accepted packet and drains
at a fixed rate (60 pkt/s) based on elapsed wall time. When full, packets are
tail-dropped. Acks bypass the buffer (separate reverse path). This hazard
specifically punishes bursty senders. A burst of 10 into a 5-slot buffer drops
half.

### Token Bucket Pacing
The `TokenBucket` class has two parameters: `rate` (tokens/sec) and `capacity`
(max tokens / max burst). Tokens accumulate continuously via wall-clock time.
`try_consume()` refills, then returns false if fewer than 1 token is available.

The sender enables it with `--paced`. Before each `send_data()` in the send
loop, `try_consume()` is checked. If denied, the loop breaks and remaining
packets wait for the next iteration.

### Unshaped vs. Paced
With the `shallow-buffer` hazard, the paced sender (burst 5) fits exactly in the
buffer, achieving ~100% send efficiency. The unshaped sender (burst 10)
overflows, dropping ~50% and wasting bandwidth on retransmits. Both deliver the
same unique packets per second to the receiver — the buffer capacity is the
bottleneck either way. Pacing's benefit here is **efficiency**, not raw
throughput. In multi-flow networks, the wasted retransmits would congest the
shared link.

An interesting discovery: the sliding window already provides natural
self-pacing. In an earlier version where the send loop ran before the fill, only
unacked retransmits (~5 packets) were in the window at send time, small enough
to fit the buffer. The system self-corrected after one bad initial burst. The
loop was reordered to fill-before-send so the window is always full at send
time, making the burst cap meaningful.

An earlier design also included inter-packet spacing (minimum ms between sends).
This was incompatible with the synchronous loop, as the send loop executes in
microseconds, so a 10ms spacing check blocked everything after the first packet,
collapsing throughput to ~10 pkt/s. Removed in favor of the token bucket alone.

### Results
```
./run.sh shallow-buffer            # unshaped
./run.sh shallow-buffer --paced    # paced
```

### Unshaped
```bash
--- Sender ---
  [Unshaped]  Burst: 10  |  Rate: 98 pkt/s  |  Efficiency: 51%  | 
  Sent: 400/790  |  In Flight: 10/10

Recent:
  Retransmit ID 390
  Retransmit ID 391
  Retransmit ID 392
  Retransmit ID 393
  Retransmit ID 394
  Transmit   ID 395
  Transmit   ID 396
  Transmit   ID 397
  Transmit   ID 398
  Transmit   ID 399

────────────────────────────────────────────────────────────────────────────────
--- Emulator (shallow-buffer) ---
  Fwd Data: 395  |  Fwd Ack: 395  |  Dropped: 395  |  Queued: 0

Recent:
  Dropped  ID 395 (data)
  Dropped  ID 396 (data)
  Dropped  ID 397 (data)
  Dropped  ID 398 (data)
  Dropped  ID 399 (data)
  Fwd Ack  ID 390
  Fwd Ack  ID 391
  Fwd Ack  ID 392
  Fwd Ack  ID 393
  Fwd Ack  ID 394

────────────────────────────────────────────────────────────────────────────────
--- Receiver ---
  Rate: 49 pkt/s  |  Received: 395/395  |  KB: 395.0  |  Buffered: 0

Recent:
  Received  ID 390
  Delivered ID 390
  Received  ID 391
  Delivered ID 391
  Received  ID 392
  Delivered ID 392
  Received  ID 393
  Delivered ID 393
  Received  ID 394
  Delivered ID 394

```

### Paced
```bash
--- Sender ---
  [Paced]  Burst: 5  |  Rate: 49 pkt/s  |  Efficiency: 100%  | 
  Sent: 245/245  |  In Flight: 10/10

Recent:
  Acked      ID 235
  Acked      ID 236
  Acked      ID 237
  Acked      ID 238
  Acked      ID 239
  Transmit   ID 240
  Transmit   ID 241
  Transmit   ID 242
  Transmit   ID 243
  Transmit   ID 244

────────────────────────────────────────────────────────────────────────────────
--- Emulator (shallow-buffer) ---
  Fwd Data: 245  |  Fwd Ack: 245  |  Dropped: 0  |  Queued: 0

Recent:
  Fwd Data ID 240
  Fwd Data ID 241
  Fwd Data ID 242
  Fwd Data ID 243
  Fwd Data ID 244
  Fwd Ack  ID 240
  Fwd Ack  ID 241
  Fwd Ack  ID 242
  Fwd Ack  ID 243
  Fwd Ack  ID 244

────────────────────────────────────────────────────────────────────────────────
--- Receiver ---
  Rate: 49 pkt/s  |  Received: 245/245  |  KB: 245.0  |  Buffered: 0

Recent:
  Received  ID 240
  Delivered ID 240
  Received  ID 241
  Delivered ID 241
  Received  ID 242
  Delivered ID 242
  Received  ID 243
  Delivered ID 243
  Received  ID 244
  Delivered ID 244
```

### Further Thoughts
Networks are pretty fun! For a separate weekend project, check out
[AustinJia-code/CSMA](https://github.com/AustinJia-code/CSMA), where I
implemented 802.11a-esque CSMA. This solves multi-access readers and writers
trying to communicate in shared airspace at the link layer. 

### Future Work
* Variable congestion management
* Bit-flipping hazard + checksums