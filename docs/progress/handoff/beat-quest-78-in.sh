: ${S:?作業フォルダ}
for c in d05 d01 t01 d02; do e=$(ffprobe -v error -show_entries format=duration -of csv=p=0 in-$c.mp4); ffmpeg -y -loglevel error -ss $(echo "$e-3.4"|bc) -i in-$c.mp4 -vf "fps=5/3,scale=350:-1,tile=4x1:padding=3" -frames:v 1 ie-$c.jpg; done; ffmpeg -y -loglevel error -i ie-d05.jpg -i ie-d01.jpg -i ie-t01.jpg -i ie-d02.jpg -filter_complex vstack=4 in.jpg
