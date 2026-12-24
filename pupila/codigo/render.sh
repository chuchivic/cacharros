#!/bin/bash
# Rehace el corto entero. Desde la carpeta de trabajo: bash ruta/a/codigo/render.sh   (unas dos horas en 4 núcleos)
set -e
C=$(cd "$(dirname "$0")"; pwd); export CORTO=${CORTO:-$PWD}; cd "$CORTO"
mkdir -p seq/{boy,eye,moon,iss,hubble,voy,rock} out film pal
boy(){ [ -f "$4" ] || python3 "$C/boy.py" "$1" "$2" "$3" "$4" 1 short01 "$5"; }
python3 "$C/maps.py"
# El niño y su ojo
for i in 0 1 2; do boy wide 1 14 seq/boy/open_$i.png "{\"blink\":$(python3 -c "print($i/2)")}"; done
for i in $(seq 0 47); do boy wide .8 10 seq/boy/lift_$(printf %02d $i).png "{\"lift\":$(python3 -c "t=$i/47;print(round(t*t*(3-2*t),4))")}"; done
for i in 1 2; do boy wide .8 10 seq/boy/up_$i.png "{\"lift\":1,\"blink\":$(python3 -c "print($i/2)")}"; done
for i in 0 1 2 3 4 5; do boy eye 1 14 seq/eye/bl_$i.png "{\"blink\":$(python3 -c "print($i/5)")}"; done
boy eye 1.25 10 seq/eye/z4b.png '{"zoom":4}'
# La Luna, las naves y las rocas
python3 "$C/moonfly.py" 0 262 1 .667 6 2000 1300
python3 "$C/craft.py" iss_d iss 0 146 1 .667 8
python3 "$C/craft.py" hubble_d hubble 0 126 1 .667 8
python3 "$C/craft.py" voyb_d voy 0 142 1 .667 8
python3 "$C/rock.py"
# Los 3.600 fotogramas, en cuatro procesos
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NUMBA_NUM_THREADS=1
for k in 0 1 2 3; do python3 "$C/film.py" m $k 4 & done; wait   # muestras para la paleta única del viaje
(cd "$C"; python3 -c "import film; [film.pal(n) for n,a,b in film.TL if n!='negro']")
for k in 0 1 2 3; do python3 "$C/film.py" $k 3600 4 & done; wait
# Música, limitador y montaje
python3 "$C/music.py"
ffmpeg -y -v error -i out/music.wav -af "volume=-1dB,aresample=192000,alimiter=limit=0.62:attack=4:release=80:level=false,aresample=48000" -t 150 out/master.wav
V="-c:v libx264 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -vf scale=out_color_matrix=bt709:out_range=tv -b:v 1450k"
ffmpeg -y -v error -framerate 24 -i film/%05d.jpg $V -pass 1 -passlogfile out/p -an -f null /dev/null
ffmpeg -y -v error -framerate 24 -i film/%05d.jpg -i out/master.wav $V -preset slow -maxrate 5M -bufsize 10M -pass 2 -passlogfile out/p -c:a aac -b:a 160k -t 150 -movflags +faststart out/pupila.mp4
