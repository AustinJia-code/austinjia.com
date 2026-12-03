### Run locally with `./run`

### Adding a Home Page Model:
1. Prepare the GLB:
* STL to GLB: https://imagetostl.com/convert/file/stl/to/glb#convert
* STEP to GLB: https://imagetostl.com/convert/file/step/to/glb#convert
* Compress (Draco edgebreaker): https://gltf.report/
2. Preview, add decorations, etc: https://modelviewer.dev/editor/
3. Add to images and link in ```javascript/config.js```

### Video Compression CMD:
```
ffmpeg -i original_video.mp4 -vcodec libx264 -preset slow -crf 28 -vf "scale=-2:720" -r 30 -g 60 -pix_fmt yuv420p -movflags +faststart -acodec aac -b:a 96k output_web.mp4
```
