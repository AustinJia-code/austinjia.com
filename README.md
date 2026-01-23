# Run in root: ./run
### ctrl-f5 to reload after edit, use incognito\
### add MD, link it in index.html, add an image to pages.js\

Video compression:
```
ffmpeg -i original_video.mp4 -vcodec libx264 -preset slow -crf 28 -vf "scale=-2:720" -r 30 -g 60 -pix_fmt yuv420p -movflags +faststart -acodec aac -b:a 96k output_web.mp4
```

*Note: I am NOT a web developer - site was made through intense interrogation of Claude, Chat-GPT, and Deepseek.*