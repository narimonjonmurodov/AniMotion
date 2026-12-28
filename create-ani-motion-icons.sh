#!/bin/bash
# Create AniMotion icon set for Windows application
# Uses ImageMagick (already installed: convert, identify)

set -e

WORKDIR="/home/hp/Desktop/cloude/storyforge"
cd "$WORKDIR"

echo "=== AniMotion Icon Creation ==="
echo ""

# 1. Create a simple abstract animation waveform "A" monogram using convert
# We'll use the existing icon.png as base and modify it, or create from scratch

# Create 256x256 base image (primary icon)
convert -size 256x256 xc:none \
  -fill "#667eea" \
  -draw "polygon 128,20 128,230 208,230 208,135 128,135" \
  -fill "#764ba2" \
  -draw "polygon 128,20 128,230 128+80,230 128+80,135 128,135" \
  -fill "#f59e0b" \
  -draw "bezier 128,100 80,100 80,150 128,150 Bezier 128,150 176,150 176,100" \
  -alpha off +matte \
  -channel RGBA -blur 0x5 \
  icon_ani_256.png

echo "Created icon_ani_256.png"

# Create 128x128
convert icon_ani_256.png -resize 128x128 icon_ani_128.png

echo "Created icon_ani_128.png"

# Create 64x64
convert icon_ani_256.png -resize 64x64 icon_ani_64.png

echo "Created icon_ani_64.png"

# Create 48x48
convert icon_ani_256.png -resize 48x48 icon_ani_48.png

echo "Created icon_ani_48.png"

# Create 32x32
convert icon_ani_256.png -resize 32x32 icon_ani_32.png

echo "Created icon_ani_32.png"

# Create 16x16
convert icon_ani_256.png -resize 16x16 icon_ani_16.png

echo "Created icon_ani_16.png"

# Create Windows .ico file (supports multiple sizes)
convert icon_ani_16.png icon_ani_32.png icon_ani_48.png icon_ani_256.png -colors 0 icon_ani.ico

echo "Created icon_ani.ico"

# Create high-res PNG for macOS and general use
convert -size 512x512 xc:none \
  -fill "#667eea" \
  -draw "polygon 256,40 256,470 72,470 72,255 256,255" \
  -fill "#764ba2" \
  -draw "polygon 256,40 256,470 256+128,470 256+128,255 256,255" \
  -fill "#f59e0b" \
  -draw "bezier 256,350 200,350 200,400 256,400 Bezier 256,400 312,400 312,350" \
  -alpha off +matte \
  -channel RGBA -blur 0x8 \
  icon_ani_512.png

echo "Created icon_ani_512.png (512x512)"

# Create Square tiles for Windows Start Menu
convert -size 310x310 xc:none \
  -fill "#667eea" \
  -draw "rectangle 20,20 290,290" \
  -fill "#764ba2" \
  -draw "rectangle 40,40 270,270" \
  -fill "#f59e0b" \
  -draw "text 155,155 'A' \
    font 'DejaVu-Sans' \
    point-size 200 \
    gravity center" \
  -alpha off +matte \
  icon_ani_square310.png

echo "Created icon_ani_square310.png (310x310)"

convert -size 71x71 xc:none \
  -fill "#667eea" \
  -draw "rectangle 5,5 65,65" \
  -fill "#764ba2" \
  -draw "rectangle 10,10 60,60" \
  -fill "#f59e0b" \
  -draw "text 35,50 'A' \
    font 'DejaVu-Sans' \
    point-size 40 \
    gravity center" \
  -alpha off +matte \
  icon_ani_square71.png

echo "Created icon_ani_square71.png (71x71)"

convert -size 44x44 xc:none \
  -fill "#667eea" \
  -draw "rectangle 4,4 39,39" \
  -fill "#764ba2" \
  -draw "rectangle 8,8 35,35" \
  -fill "#f59e0b" \
  -draw "text 22,22 'A' \
    font 'DejaVu-Sans' \
    point-size 20 \
    gravity center" \
  -alpha off +matte \
  icon_ani_square44.png

echo "Created icon_ani_square44.png (44x44)"

# Copy files to the src-tauri/icons directory
cp icon_ani.ico src-tauri/icons/icon.ico
cp icon_ani_512.png src-tauri/icons/icon.png
cp icon_ani_256.png src-tauri/icons/icon@2x.png
cp icon_ani_square310.png src-tauri/icons/Square310x310Logo.png
cp icon_ani_square71.png src-tauri/icons/Square71x71Logo.png
cp icon_ani_square44.png src-tauri/icons/Square44x44Logo.png

echo ""
echo "=== All AniMotion icons installed to src-tauri/icons/ ==="
echo ""
echo "Files copied:"
echo "  - src-tauri/icons/icon.ico (Windows .ico)"
echo "  - src-tauri/icons/icon.png (512x512 ad high-res)"
echo "  - src-tauri/icons/icon@2x.png (256x256 retina)"
echo "  - src-tauri/icons/Square310x310Logo.png (Start menu tile)"
echo "  - src-tauri/icons/Square71x71Logo.png (small tile)"
echo "  - src-tauri/icons/Square44x44Logo.png (compact tile)"
echo ""
echo "=== Icon Design Concept ==="
echo "Visual: Abstract animation waveform forming 'A' monogram"
echo "Colors: #667eea (indigo) → #764ba2 (purple) → #f59e0b (amber)"
echo "Meaning: Anime + Motion + AI-powered video creation"

# Clean up temp files
rm -f icon_ani_*.png icon_ani.ico icon_ani_512.png icon_ani_square310.png icon_ani_square71.png icon_ani_square44.png
