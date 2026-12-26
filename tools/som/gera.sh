#!/bin/bash
# Gera docs/som/<carro>.mp3, docs/som/todos.mp3 e docs/som/espectros.jpg com o código do jogo. Não abre navegador.
set -e
cd "$(dirname "$0")/../.."
node tools/som/toca.mjs puxadas temp/som
mkdir -p docs/som
ordem="s shibuya touge perua rali80 cunha central sedan_rali viatura"
: > temp/som/lista.txt
ffmpeg -v error -y -f lavfi -i anullsrc=r=48000:cl=stereo -t 0.6 temp/som/pausa.wav
for i in $ordem; do
  ffmpeg -v error -y -i temp/som/$i.wav -af "afade=t=out:st=11.7:d=0.3" temp/som/$i.f.wav
  ffmpeg -v error -y -i temp/som/$i.f.wav -b:a 160k -map_metadata -1 docs/som/$i.mp3
  echo "file '$i.f.wav'" >> temp/som/lista.txt; echo "file 'pausa.wav'" >> temp/som/lista.txt
done
ffmpeg -v error -y -f concat -i temp/som/lista.txt -b:a 160k -map_metadata -1 docs/som/todos.mp3
python3 tools/som/quadro.py temp/som docs/som/espectros.jpg
ls -la docs/som | awk '{print $5,$9}'
