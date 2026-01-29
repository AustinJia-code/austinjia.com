# N-Body Simulation
A weekend toy simulator exploring CUDA.

***Repository**: <a href="https://github.com/AustinJia-code/N-Body" target="_blank">https://github.com/AustinJia-code/N-Body</a>*
<hr>

### About
Compares the simulation speed of an N-Body scene with CPU, parallel CPU, and GPU
kernels.

### Scene
Scenes are represented as vectors of Particles:
```cpp
struct Particle
{
    float x, y, z;
    float vx, vy, vz;
    float mass;
    std::byte scratch;  // Maps to color palette for this repo
};
```
I added the scratch byte to have the structs fit nicely into 32 bytes. Some
uses for it are IDs, color mappings, etc. Looking back, there was no reason
to not make it a full four byte int.

The demo scene is a two-galaxy collision.

### N-Body
The simulation problem is fairly simple: for each particle, apply gravitation
effects from all other particles, and adjust position/velocity accordingly.
This is $O(n^2)$ with the naive algorithm, which I stuck with for a fair
comparison across all implementations. 

This can be further optimized with the Barnes-Hut algorithm by treating groups
of particles as one, but I was more interested in the parallelization than
actual performance. It is important to remember that algorithm choice
is the most important part of writing fast programs :).

### Comparison
All tests were run with 5000 particles over ~10 seconds with no limit on step
speed besides significant display and memory overhead:

<div style = "display: flex; align-items: center; gap: 16px;">
    <img src = "/images/GPU/CPU.gif" width = "320" style = "height: auto;">
    <div>
        <div><strong>CPU Simulation</strong></div>
        <div>Steps: 31</div>
        <div>Steps/Sec: 3.02646</div>
    </div>
</div>
<br>
<div style = "display: flex; align-items: center; gap: 16px;">
    <img src = "/images/GPU/CPUPLL.gif" width = "320" style = "height: auto;">
    <div>
        <div><strong>CPU Simulation, OMP</strong></div>
        <div>Steps: 149</div>
        <div>Steps/Sec: 14.8881</div>
    </div>
</div>
<br>
<div style = "display: flex; align-items: center; gap: 16px;">
    <img src = "/images/GPU/GPU.gif" width = "320" style = "height: auto;">
    <div>
        <div><strong>GPU Simulation</strong></div>
        <div>Steps: 542</div>
        <div>Steps/Sec: 54.1946</div>
    </div>
</div>


### GPU Implementation
The GPU version uses a tiled CUDA kernel to reduce global memory traffic and
expose as much parallelism as possible while keeping the algorithm identical to
the CPU versions. It is still the naive $O(n^2)$ algorithm described above.

Each CUDA thread is responsible for updating one particle. Threads are grouped
into blocks of size 256, so each block cooperatively processes the entire
particle set in tiles of 256 particles at a time.

**Tiling and Shared Memory**\
Rather than reading every interacting particle directly from global memory
(shared GPU memory), the kernel stages particles into shared memory (on-chip
cache):
- Each iteration of the outer loop loads a contiguous chunk of particles into
  ```shared_tile```.
- Every thread in the block loads one particle into shared memory.

```__syncthreads()``` ensures the entire tile is available before computation
begins.

This converts what would be repeated global loads into fast, on-chip shared
memory accesses. Each particle loaded into shared memory is reused by all 256
threads in the block, drastically improving memory efficiency.

**Compute**\
Once a tile is loaded:
- Each thread computes the gravitational contribution from every particle in the
  tile.
- Acceleration is accumulated in registers to avoid unnecessary memory traffic.
- The inverse distance is computed using rsqrtf, which maps to fast hardware
  instructions and is sufficiently accurate for this simulation.
- A small epsilon is added to the squared distance to prevent numerical
  instability and division-by-zero when particles get very close.
- The inner loop is explicitly unrolled with ```#pragma unroll```, encouraging
  the compiler to reduce loop overhead and maximize instruction throughput.

**Synchronization**\
Two synchronizations are required per tile:
1. After loading shared memory, to ensure all particles are visible.
2. After computation, before the next tile overwrites shared memory.

**Final Thoughts**\
While more advanced methods (Barnes–Hut, spatial partitioning, multi-kernel
pipelines) could further improve asymptotic performance, this implementation
helped me build a stronger mental model on the advantages and strengths of GPU parallelism over both single/multi-threaded CPU implementations.