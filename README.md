# austinjia.com

A small static portfolio site.

## Local development

Run `./run` and open http://localhost:8000.

## Home page models

Add optimized GLB files to `media/models/` and configure them in
`javascript/config.js`. Use [glTF Report](https://gltf.report/) to inspect
and compress models, then preview them with
[model-viewer](https://modelviewer.dev/editor/).

## Video compression

```sh
ffmpeg -i input.mp4 -vcodec libx264 -preset slow -crf 28 \
  -vf "scale=-2:720" -r 30 -g 60 -pix_fmt yuv420p \
  -movflags +faststart -acodec aac -b:a 96k output.mp4
```
