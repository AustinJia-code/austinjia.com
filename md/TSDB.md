# Timeseries Database
A database implementation for timeseries data.

***Repository**: <a href="https://github.com/AustinJia-code/TimeseriesDB" target="_blank">https://github.com/AustinJia-code/TimeseriesDB</a>*

***Language**: C++*
<hr>

### About
Receives and stores timeseries data (logs, sensors, etc.) over http.

Multithreaded to handle many input feeds, robust to crashes using a write-ahead-log, and memory-friendly using periodic writes from memory to disk (Gorilla compression, as good as ~15% ratio).

Queries returns data from RAM. Long-term reads work as well, but until I add time-based
querying, it is very slow, so it is disabled for now.

### Load Generator
To simulate sensors, the load generator launches a thread with a generator function lambda:
```cpp
void add_stream (tag_t device_tag, time_t rate_ms,
                 std::function<data_t (time_t)> generator_func)
{
    sensor_threads.emplace_back ([this, device_tag,
                                  rate_ms, generator_func] ()
    {
        start_worker (device_tag, rate_ms, generator_func);
    });
}
```

This allows for intuitive simulator-esque modules, for example:
```cpp
lg.add_stream
(
    tag_t {"temp"},
    time_t {1},
    [&](time_t t)
    {
        return lg.get_sine_wave
               (
                    data_t {25.0},      // Base
                    data_t {5.0},       // Amplitude
                    time_t {60000},     // Period
                    t                   // Current Time
               );
    }
);
```

The current generator functions are sine wave (emulates sensors, temperatures, etc), and sawtooth (emulates counters, encoders, etc). There is also a random noise module.

These are all posted to the server.

### Server
The server receives data from sensors, then parses it into Data structs:
```cpp
struct Data
{
    time_t time_ms;
    data_t value;

    void print (std::ostream& os = std::cout) const
    {
        os << "Time: " << time_ms << "\n"
           << "Value: " << value << std::endl;
    }
};
```

These are then saved to a write-locked memory table addressed by tag (sensor
name). A separate flush thread monitors the number of entries into the memory 
table and writes it to a disk once it reaches ~1MB. To do this efficiently, the
memory table is moved to a separate object and the now clean original reference 
continues to store data the server receives while the new object is transferred
to disk.

A writeahead log is maintained with every additional piece of data and is
recovered on cold boot.

### Compression
When flushed, the memory table data is compressed using Gorilla encoding.

Timestamps are stored as delta-of-delta which is extremely efficient when data
is ingested at a near-constant rate. For example, if your timestamps are:
`[122, 123, 124, 126, 127]`, all you need to encode is `[122, 1, 0, 1, -1]`.
An indicator bit is used to indicate when data is stored as a DOD or true value,
which you would do if the DOD is longer than some bit length (I used 7, for a 
DOD range of [-63, 64]).

Values are stored using XOR encoding. Sensor/timeseries data tends to be
very similar value-by-value, so when stored as a double that causes the exponent
and many of the mantissa bits to be the same:
```java
a = 0000 0011 1110 1000   (1000)
b = 0000 0011 1110 1001   (1001)
```
You can store the number of leading and trailing zeros in the XOR as well as the
"useful" digits for massive space savings.
```java
a^b = 0000 0000 0000 0001

lz = 15
tz = 0
meaningful bits = 1
```
To illustrate the best-case scenario, assume `lz` and `tz` are unchanged from
the previous encoding. We can simply write:
```java
101

1: XOR not 0
0: reused previous lz/tz
1: payload
```

This can likely be further compressed with something like a Huffman Tree or
Zip encoding, but there are diminishing returns and those are boring.

Gorilla encoding saw ~10-30% storage to verbose bit length ratio on the
simulated data explained above.

### Polling
Currently very barebones, with a simple ```read``` of a device ```tag```.
This returns all of the device's readings (from RAM and disk) as a json. There
is lots of room for improvement here, mainly in expanded parameters and search 
efficiency.

Request sample:
```bash
curl -s "http://localhost:9090/read?tag=device_1" | python3 -m json.tool
```
Response sample:
```bash
[
    {
        "ts": 1767199623405,
        "val": 26.75
    },
    {
        "ts": 1767199623406,
        "val": 26.75
    }
]
```

### Dashboard
I had Cursor write me a front end that polls the server for active (in-memory) tags
to display their data:
<center><img src="images/TSDB/dash.png" width="600" height=auto></img></center>

### Possible Future Work:
* More benchmarking
* Compacting
* Bloom filter
* More comprehensive API
* Further optimization

### Acknowledgments
I used [httplib.h](https://github.com/yhirose/cpp-httplib/blob/master/httplib.h)
to handle networking.