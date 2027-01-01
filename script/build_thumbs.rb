# Crée une miniature légère (.webp) pour chaque photo utilisée dans les JSON.
# Elles servent à la galerie et s'affichent dans les popups pendant le chargement de l'original.
# Les objets de la valise (PNG détourés) deviennent des autocollants à contour blanc.
# Usage : make thumbs (lancé aussi par make up). Pour refaire une miniature, supprimer son fichier.
require "fileutils"
require "json"

Encoding.default_external = Encoding::UTF_8
Dir.chdir(File.expand_path("..", __dir__))

unless system("command -v magick > /dev/null")
  puts "ImageMagick absent (brew install imagemagick) : miniatures non mises à jour"
  exit
end

photos = Dir["assets/json/{journey,point_of_interest}/*.json"].flat_map do |file|
  JSON.parse(File.read(file)).flat_map { |item| [item["image"], item["transport_image"]] }
end
photos = photos.compact.uniq.select { |path| File.file?(path) }
photos += Dir["assets/images/valise/*.png"]
thumbs = photos.to_h { |path| [path.sub("assets/images/", "assets/thumbs/") + ".webp", path] }

PHOTO = %w[-auto-orient -resize 480x480> -strip -quality 70]
STICKER = %w[-trim +repage -resize 440x440 -bordercolor none -border 12
             ( +clone -alpha extract -morphology Dilate Disk:8 -blur 0x1 -background white -alpha shape )
             +swap -composite -strip -quality 82]

todo = thumbs.reject { |thumb, _| File.exist?(thumb) }.to_a
todo.map { |thumb, _| File.dirname(thumb) }.uniq.each { |dir| FileUtils.mkdir_p(dir) }
Array.new(4) do
  Thread.new do
    while (thumb, photo = todo.shift)
      options = photo.start_with?("assets/images/valise/") ? STICKER : PHOTO
      system("magick", "#{photo}[0]", *options, thumb) || warn("échec : #{photo}")
    end
  end
end.each(&:join)

# Supprime les miniatures dont la photo n'est plus utilisée
(Dir["assets/thumbs/**/*.webp"] - thumbs.keys).each { |path| File.delete(path) }
puts "#{thumbs.size} miniatures"
