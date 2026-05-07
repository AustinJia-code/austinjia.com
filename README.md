# Run in root: ./run

### Adding a Page:
1. Write the ```.md``` in ```/md```
2. Add the url extension to ```hashToFile``` in ```/javascript/pages.js```
3. Add the TOC link in ```index.html``` under ```<!-- TOC -->```

### Adding a Home Page Model:
1. Follow instructions in [Model Viewing](#Model-Viewing)
2. Link in ```javascript/config.js```

### Run:
1. ./run
2. ctrl-f5 to reload after edit, use incognito

### Video Compression CMD:
```
ffmpeg -i original_video.mp4 -vcodec libx264 -preset slow -crf 28 -vf "scale=-2:720" -r 30 -g 60 -pix_fmt yuv420p -movflags +faststart -acodec aac -b:a 96k output_web.mp4
```

*Note: I am NOT a web developer - site was made through intense interrogation of Claude, Chat-GPT, and Deepseek.*

### Model Viewing
1. STL to GLB: https://imagetostl.com/convert/file/stl/to/glb#convert
    * STEP to GLB: https://imagetostl.com/convert/file/step/to/glb#convert
2. Compress w/ Draco edgebreaker: https://gltf.report/
3. Add decorations and html export: https://modelviewer.dev/editor/
