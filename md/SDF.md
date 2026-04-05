# Signed Distance Fields</br>
Generating STLs with Signed Distance Fields  </br>

***Repository**: <a href="https://github.com/AustinJia-code/SDF2" target="_blank">https://github.com/AustinJia-code/SDF2</a>*
<hr>

<center>
<model-viewer src="../images/SDF/superblob.glb" style="width: 100%; height: 500px;"  ar ar-modes="webxr scene-viewer quick-look" camera-controls tone-mapping="agx" poster="poster.webp" shadow-intensity="0" exposure="0.35" shadow-softness="1" auto-rotate camera-target="8m 7m -9.929m" camera-orbit="1557deg 81.37deg 198.9m" field-of-view="26.26deg">
    <div class="progress-bar hide" slot="progress-bar">
        <div class="update-bar"></div>
    </div>
</model-viewer>
</center>

### About
I love CAD, and I have always wanted to build some sort of modeling engine. SDFs
are an interesting and digestable avenue to doing that, with a few downfalls I
will talk about later.

The form above was generated in its entirety with [src/scripts/superblob.cpp](https://github.com/AustinJia-code/SDF2/blob/main/src/scripts/superblob.cpp):
```cpp
#include "tools/script.hpp"

int main (int argc, char* argv[])
{
    return run_script (argc, argv, "superblob", [] ()
    {
        auto sphere =   add_translation (
                            make_sphere (28),
                            gu::vec3_t (15, 15, 15));
        auto box =      add_rotation (
                            make_box (40, 40, 40),
                            Z_AXIS, 10);
        auto cylinder = add_rotation (
                            add_rotation (
                                make_cylinder (10, 80),
                                Y_AXIS, 90),
                            Z_AXIS, 45);

        return build_difference (
                   build_union (
                       sphere,
                       box,
                       gu::dist_t {5}),
                   cylinder,
                   gu::dist_t {5});
    });
}
```

### Forms
Forms are the core of how SDF2 works, and are the representation of any model.
Each form is a tree, with each node being one of the following:

&emsp;`primitive` &mdash; basic volumes, such as a `cylinder` or `box`

&emsp;`boolean` &mdash; one of `[intersection | difference | union]`

&emsp;`complex` &mdash; only circular `pattern` for now
relations

&emsp;`transform` &mdash; one of `[rotation | translation]`

Each form has a "signed-distance function" that takes in an arbitrary point
in 3D and reports the distance to the outside of the form. The value is
negative if the point is inside the form.

For example, the sphere SDF is simply:
```cpp
gu::dist_t dist (const gu::vec3_t& p) const override
{
    return gu::mag (p) - r;
}
```

Each form also has a bounding box which will come in handy later. Again for the
sphere:
```cpp
BoundingBox bbox () const override
{
    return {{-r, -r, -r},
            {r, r, r}};
}
```

The beauty in this representation comes when combining objects. To illustrate,
consider `union`. A `union` form has a pointer to two or more subforms, and its
SDF wraps the sub-SDFs with a `min` function. Now the subforms will be related
via a single function, which correctly tells you how far you are from the
combination of the two or if you are inside it!

Furthermore, you can apply a smooth union by considering the relative distances
to subforms. Intuitively, if you are close to both forms in a union, a smooth
union SDF should report a larger distance than either of the subforms. If on
the surface of one subform and far from the other, you can report 0.

I don't want to fill this writeup with implementations, so if you are interested
in that, take a look at [src/code/form](https://github.com/AustinJia-code/SDF2/tree/main/src/core/form). The code is very digestible.

Credits to [Inigo Quilez](https://iquilezles.org/articles/distfunctions/) for
many of the SDFs.

### Marching Cubes
To convert forms to trimeshes, I used the Marching Cubes algorithm. Simply put,
you split the bounding box occupied by the form into a bunch of tiny cubes and 
sample their vertices. You can then build triangles in each cube on a
case-by-case basis. [Ben Anderson](https://www.cs.carleton.edu/cs_comps/0405/shape/marching_cubes.html) made a helpful visual.

Initially I did this naively, truly stepping through each cube and sampling
the form's SDF at each vertex. This was extremely slow, considering I was
working with 0.2mm grids on a 40mm+ form. So, I moved to vertex caching via
plane-by-plane evaluation. Basically, I sample one entire 2D grid and it's
neighbor into two buffers, then go through each cube defined by that sandwich
and fill in the values. Then, you can swap buffer references, and sample a third
plane into the second buffer. This decreases SDF calls by 8x, which becomes
critical as the forms grow and the trees get taller. Combined with
multithreading, I was able to speed up the naive implementation by ~30x.

At first, when building triangles, I did not interpolate triangle positions
relative to strengths of the vertex SDFs, which resulted in this fun output:
<center>
<model-viewer src="../images/SDF/naive_interp_superblob.glb" style="width: 100%; height: 500px;" ar ar-modes="webxr scene-viewer quick-look" camera-controls tone-mapping="neutral" poster="poster.webp" shadow-intensity="0" exposure="0.4" shadow-softness="1" camera-target="33m 23m -33.1m" environment-image="https://modelviewer.dev/shared-assets/environments/moon_1k.hdr">
    <div class="progress-bar hide" slot="progress-bar">
        <div class="update-bar"></div>
    </div>
</model-viewer>
</center>

### STL
I won't say too much here other than the obvious: working with C buffers and
binary is so much faster than `std::strings`. Using smarter buffer filling I was
able to improve my initial trimesh to STL conversion speed from 2700ms to 27ms
on a simple cube.

You can represent STLs in plain ascii or binary, and the binary version is ~4x
smaller, which is also a nice win.

### Coalescing
On a tangent, I spent some time attempting to coalesce coplanar triangles
in an effort to reduce file size. To illustrate the problem, take a look at
the raw STL output of my Superblob, where edges are in white:

<center><img src="/images/SDF/superblob121236tris.png" width="600" style="height: auto;"></center>
<center><i>Superblob Raw STL</i></center></br>

The raw STL is overwhelmingly dense due to marching cubes, and I thought there
was a lot wasted from coplanar surfaces creating multiple triangles in each cube.

The first attempt to fix this was by grouping vertices by their normal.
If adjacent, two vertices with equal normals were placed into the same plane.
Then, I counted edge occurences. Theoretically, any edge on the outside of a 
plane contour would only appear once, while all others would appear at least 
twice. These defining edges are then filled in using a fan-fill, which draws
a vertex in the center of the contour and makes triangles with the outer edges.

This sucks for multiple reasons, but the primary one is that cube marching
does not create nice edges. Zooming in you can see non-axis-aligned edges
have a stairstep effect, which is non-avoidable:
<center><img src="/images/SDF/edge.png" width="600" style="height: auto;"></center>
<center><i>Edge Stepping</i></center></br>

This really hurts the savings as you need many triangles to represent this face
as opposed to my naive assumption of two. Furthermore, floating point inaccuracy
means each vertex needs to be quantized onto a grid before any processing,
otherwise you get really goofy outputs like this:

<center><img src="/images/SDF/missing_superblob.png" width="600" style="height: auto;"></center>
<center><i>Superblob Missing Faces</i></center></br>

Also hurting fan-fill is the fact that if you have a plane with non-convex
geometry and follow the edge chain in order, you get normals going in the wrong
direction and incorrect triangles.

I ended up implementing a semi-working ear-clipping algorithm, but to be honest
it is quite boring and the BambuLab decimation algorithm is way better.

Here is the BambuLab decimation output, which takes the cube from 57.8MB and
121k triangles to 857KB and 17k triangles:

<center><img src="/images/SDF/superblob17564tris.png" width="600" style="height: auto;"></center>
<center><i>Superblob Decimated STL</i></center></br>

### Scripting
I shrunk and adapted my [Bit-C Compiler](https://austinjia.vercel.app/#compiler)
to cross-compile files into essentially what the `run_script` function does.
This lets you edit scripts without having to recompile, turning the superblob
snippet into:
```c++
# superblob.sdf - mirrors superblob.cpp

sphere   = translate(sphere(28), 15, 15, 15)
box      = rotate(box(40, 40, 40), Z, 10)
cylinder = rotate(rotate(cylinder(10, 80), Y, 90), Z, 45)

out      = difference(union(sphere, box, 5), cylinder, 5)
```

The out form is then turned into an STL.

### Further Thoughts
In its current state, SDF2 is no good for engineering. This is for a multitude
of reasons, the primary ones being marching cubes inherent inaccuracy, output
size blowing up, and unintuitive controls (smooth union has a few quirks that
makes it suboptimal as a fillet).

However, it does accomplish the goal of being a fun tool to represent 3D forms
in a cool way.

Not the worst outcome : )