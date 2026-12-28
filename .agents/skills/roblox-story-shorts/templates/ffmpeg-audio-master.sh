#!/usr/bin/env bash
set -euo pipefail

# Audio Tightening & Two-Pass Mastering for Roblox Story Shorts
# Usage:
#   Phase 1 (ALWAYS run BEFORE Whisper/transcribe so timestamps match audio 1:1):
#     ./ffmpeg-audio-master.sh <baseplate|wuiby_colossal|wuiby_folklore|wuiby> --tighten-only raw_vo.wav vo_tight.wav
#
#   Phase 2 (Mix tightened VO + BGM + beat-locked SFX -> Two-Pass Loudnorm AAC):
#     ./ffmpeg-audio-master.sh <baseplate|wuiby_colossal|wuiby_folklore|wuiby> vo_tight.wav <bgm.wav|none> <sfx.wav|none> master.m4a

usage() {
  echo "Usage:"
  echo "  Phase 1: $0 <mode> --tighten-only <raw_vo.wav> <vo_tight.wav>"
  echo "  Phase 2: $0 <mode> <vo_tight.wav> <bgm.wav|none> <sfx.wav|none> <master.m4a>"
  echo "Modes: baseplate (-14.1 LUFS, gap<=0.38s) | wuiby_colossal (-10.8 LUFS, gap<=0.46s) | wuiby_folklore (-12.6 LUFS, gap<=0.38s) | wuiby (-11.8 LUFS)"
  exit 1
}

[ "$#" -lt 4 ] && usage

MODE="$1"
case "$MODE" in
  baseplate)
    MAX_GAP="0.38"
    TARGET_LUFS="-14.1"
    TARGET_LRA="2.0"
    BGM_VOL="0.16"
    SFX_VOL="0.55"
    SUB_BOOST_DB="2"
    ;;
  wuiby_colossal)
    MAX_GAP="0.46"
    TARGET_LUFS="-10.8"
    TARGET_LRA="3.8"
    BGM_VOL="0.24"
    SFX_VOL="0.85"
    SUB_BOOST_DB="7"
    ;;
  wuiby_folklore)
    MAX_GAP="0.38"
    TARGET_LUFS="-12.6"
    TARGET_LRA="2.4"
    BGM_VOL="0.20"
    SFX_VOL="0.72"
    SUB_BOOST_DB="5"
    ;;
  wuiby)
    MAX_GAP="0.46"
    TARGET_LUFS="-11.8"
    TARGET_LRA="3.0"
    BGM_VOL="0.22"
    SFX_VOL="0.80"
    SUB_BOOST_DB="6"
    ;;
  *)
    echo "Unknown mode: $MODE" >&2
    usage
    ;;
esac

if [ "$2" = "--tighten-only" ]; then
  [ "$#" -ne 4 ] && usage
  VO_IN="$3"
  VO_OUT="$4"
  # Strip leading dead air (start_periods=1) AND clamp internal gaps > MAX_GAP so frame 0.00s pops immediately
  ffmpeg -y -v error -i "$VO_IN" \
    -af "highpass=f=85,silenceremove=start_periods=1:start_duration=0:start_threshold=-42dB:stop_periods=-1:stop_duration=${MAX_GAP}:stop_threshold=-42dB,equalizer=f=2200:width_type=q:width=1.2:g=2.5,acompressor=threshold=-16dB:ratio=3.5:attack=4:release=60" \
    -ar 44100 -ac 2 "$VO_OUT"
  echo "Tightened VO [$MODE] -> $VO_OUT (now run transcribe on $VO_OUT before locking SFX/captions)"
  exit 0
fi

[ "$#" -ne 5 ] && usage
VO_TIGHT="$2"
BGM_IN="$3"
SFX_IN="$4"
OUT="$5"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

VO_DUR="$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$VO_TIGHT")"

# Build mix graph cleanly around vo_tight.wav (preserving exact timeline sync)
INPUTS=(-i "$VO_TIGHT")
MIX_LABELS="[vo]"
MIX_COUNT=1
IDX=1

if [ "$BGM_IN" != "none" ] && [ -f "$BGM_IN" ]; then
  FILTER="[0:a]aresample=44100,aformat=channel_layouts=stereo,asplit=2[vo_sc][vo];"
  INPUTS+=(-stream_loop -1 -i "$BGM_IN")
  FILTER+="[${IDX}:a]atrim=0:${VO_DUR},asetpts=PTS-STARTPTS,volume=${BGM_VOL}[bgm_raw];"
  FILTER+="[bgm_raw][vo_sc]sidechaincompress=threshold=0.03:ratio=4:attack=15:release=220[bgm_duck];"
  MIX_LABELS+="[bgm_duck]"
  MIX_COUNT=$((MIX_COUNT + 1))
  IDX=$((IDX + 1))
else
  FILTER="[0:a]aresample=44100,aformat=channel_layouts=stereo[vo];"
fi

if [ "$SFX_IN" != "none" ] && [ -f "$SFX_IN" ]; then
  INPUTS+=(-i "$SFX_IN")
  FILTER+="[${IDX}:a]atrim=0:${VO_DUR},asetpts=PTS-STARTPTS,equalizer=f=60:width_type=q:width=0.9:g=${SUB_BOOST_DB},volume=${SFX_VOL}[sfx_eq];"
  MIX_LABELS+="[sfx_eq]"
  MIX_COUNT=$((MIX_COUNT + 1))
  IDX=$((IDX + 1))
fi

FILTER+="${MIX_LABELS}amix=inputs=${MIX_COUNT}:normalize=0[premix]"

ffmpeg -y -v error "${INPUTS[@]}" -filter_complex "$FILTER" -map "[premix]" -c:a pcm_f32le -ar 44100 "$TMP_DIR/premix.wav"

# Two-pass loudnorm (linear=true) so LRA & integrated LUFS hit target cleanly without transient pumping
LOUD_JSON="$(ffmpeg -y -i "$TMP_DIR/premix.wav" \
  -af "loudnorm=I=${TARGET_LUFS}:TP=-0.5:LRA=${TARGET_LRA}:print_format=json" \
  -f null - 2>&1 | sed -n '/^{/,/^}/p')"

read -r M_I M_TP M_LRA M_THRESH M_OFFSET <<< "$(python3 - "$LOUD_JSON" <<'PY'
import json, sys
d = json.loads(sys.argv[1])
print(d["input_i"], d["input_tp"], d["input_lra"], d["input_thresh"], d["target_offset"])
PY
)"

ffmpeg -y -v warning -i "$TMP_DIR/premix.wav" \
  -af "loudnorm=I=${TARGET_LUFS}:TP=-0.5:LRA=${TARGET_LRA}:measured_I=${M_I}:measured_TP=${M_TP}:measured_LRA=${M_LRA}:measured_thresh=${M_THRESH}:offset=${M_OFFSET}:linear=true,aresample=44100" \
  -c:a aac -b:a 160k -ar 44100 -ac 2 "$OUT"

echo "Mastered [$MODE] -> $OUT (dur=${VO_DUR}s, target=${TARGET_LUFS} LUFS, LRA=${TARGET_LRA}, two-pass linear)"
