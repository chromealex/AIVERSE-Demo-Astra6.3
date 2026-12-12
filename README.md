# Depot 07

[Explore the WebGL demo on GitHub Pages](https://chromealex.github.io/AIVERSE-Demo-Astra6.3/)

A first-person walk through an abandoned 20 × 48 m warehouse on the edge of a dry industrial plain. Follow the old crane rails to the collapsed eastern wall. Beyond the access road, the skyline starts about 1.8 km away.

![Morning light on the wet warehouse floor](screens/morning.jpg)

## Run the web build

The repository includes a ready-to-serve build. From its root, run

```sh
python3 -m http.server 8077 --bind 127.0.0.1 --directory web
```

Open [Depot 07](http://127.0.0.1:8077/) in a desktop browser with WebGL 2. Click the scene to capture the mouse.

| Input | Action |
| --- | --- |
| WASD · Mouse | Walk · Look |
| Shift · Esc | Run · Release mouse and pause |
| 1 · 2 · 3 · 4 | Morning · Day · Evening · Night |

Use the buttons while paused or the number keys while walking. Each change blends over 2.35 seconds. The yard is scenery, with movement limited to the warehouse.

![Terrain beyond the collapsed wall](screens/outskirts.jpg)

## Rendering

- AIVERSE supplies ECS, InputFlow, procedural mesh construction, camera math and GI acceleration structures. The demo has its own WebGL 2 renderer. C++ gameplay and geometry generation run in WebAssembly.
- All geometry and materials are generated from source in this repository. Four original materials use 4096 × 4096 color, normal/roughness and height maps. Smaller copies appear first. The desktop build streams the full maps in the background. The texture arrays alone use about 768 MiB once loaded.
- The sun uses a 4096² base depth map and a virtual grid of 32 × 32 shadow pages. An atlas holds 64 nearby pages. A moving sun uses the base map during transitions. Contact shadows use the camera depth buffer.
- The hybrid lighting path uses AIVERSE GiGpuBvh for a static indirect-light bake with 64 rays per sample. The four modes tint this shared bake. When the light moves, the loading bays also receive an approximate diffuse contribution from the side windows and the sunlit floor. A small irradiance atlas integrates floor visibility from the shadow map. Nearby smooth metal uses real-time software ray queries against a simplified 7,116-triangle BVH. Rough loading doors use direct specular lighting. Puddles use a separate full-resolution mirrored view.
- The WebGL host uses AIVERSE’s PhysicalSky shader body, optical helpers and celestial evaluation directly from the SDK via WebAssembly. The far-depth pass renders the atmosphere, clouds, stars and moon for both camera views. The yard uses a 128-sample strip of PhysicalSky horizon radiance for distance haze. Scene alpha keeps the warehouse mist off the terrain and trees. Sunlight and the 14 hanging lights scatter through the air up to the visible surface. The light presets are artistic and do not simulate a calendar or latitude.

![Warehouse at night](screens/night.jpg)

![Moon and stars above the trees](screens/moon.jpg)

## Rebuild

The checked-in web build works without the source SDK. To rebuild, point AIVERSE_ROOT at an AIVERSE checkout. The development build used revision `327ec678e2`, Clang with C++20 and Emscripten 3.1.74. Activate emsdk first or set EMSDK_DIR. The material generator used Python 3.10, NumPy 2.2.6 and Pillow 12.3.0.

```sh
python3 paint.py
bash bake.sh
bash build.sh
```

Regenerate the lighting data and WebAssembly together after changing geometry. The lightmap coordinates depend on vertex order. For static hosting, serve everything inside `web/` with the correct MIME type for WebAssembly. No CDN is required.

See the [AIVERSE MIT license](web/AIVERSE-LICENSE.txt).

## Development session

The first build, art revisions and browser checks took **47 min 5 s** of elapsed session time before publication. This includes build and test waits and iterative review.

| Session counter | Tokens |
| --- | ---: |
| Input, including repeated context | 16,852,682 |
| Cached portion of input | 16,706,816 |
| Uncached input | 145,866 |
| Generated output | 70,916 |
| Total including cached input | **16,923,598** |

Counters are cumulative through the final pre-publication check on 12 December 2026. Cached input is a subset of input. The total includes context reused across turns.

Local verification in Chrome at 1600 × 900 covered first and repeat loads, entering during texture streaming, pointer capture, walking, looking, pause and all four lighting modes. A 60-frame sample averaged about 60 fps on the development machine. Performance depends on hardware and resolution.

In the PhysicalSky update, a separate local Chrome check facing the loading doors at 2266 × 1168 averaged 17.9 fps before the material and visibility optimizations and 60.3 fps afterwards. Both runs used Day lighting and the same camera path.
