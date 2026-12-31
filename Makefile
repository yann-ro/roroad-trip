.PHONY: up tracks thumbs check compress

up: tracks thumbs
	bundle exec jekyll serve --baseurl /roroad-trip

tracks:
	bundle exec ruby script/build_tracks.rb

thumbs:
	ruby script/build_thumbs.rb

check:
	bundle exec ruby script/check.rb

compress:
	$(if $(FILE),,$(error Please specify a file: make compress FILE=path/to/video.mov))
	ffmpeg -i "$(FILE)" -vcodec libx265 -crf 21 -pix_fmt yuv420p -tag:v hvc1 "$$(dirname "$(FILE)")/$$(basename "$(FILE)" | cut -f 1 -d '.').mp4"
