# Raytracer
Whitted-style raytracer with Phong interpolation, cubemapping, textures, and kd-trees.</br>
<hr>

Repository: Private

Languages: C++

### General
- Rays are shot through each screen pixel and intersected with geometry in the scene
- Landing spot determines color
- Recursive rays are shot to determine reflection and refraction, modifying color
- Secondary rays are shot to determine shadow, occlusion, etc.
- Super-sampled anti-aliasing
- Vertex, normal, and material interpolation

### KD-Trees
- Over 100x speed increase
- Use [SAH](https://en.wikipedia.org/wiki/Bounding_interval_hierarchy#:~:text=Surface%20area%20heuristic%3A%20calculate%20the,be%20fulfilled%20in%20real%20life.) to build a KD-tree, splitting geometry (triangles) along axes, separating them into many nodes
- As we intersect, traverse through this tree instead of intersecting with all geometry

### Showcase
#### OBJ Log
<center><img src="/images/RAY/log.bmp" width="600" style="height: auto;"></center>

#### Dragon - 10000 faces, 5 recursive calls - 180s raw, 0.3s with multithreading and KD-trees
<center><img src="/images/RAY/dragon.bmp" width="600" style="height: auto;"></center>

#### Trimesh scene (debugging world view on left) - soft shadows
<center><img src="/images/RAY/easy3a.bmp" width="600" style="height: auto;"></center>

#### Refraction Circle - Without/With Anti-Aliasing
<center>
<img src="/images/RAY/ray-alias.jpg" width="600" style="height: auto;">
</center>