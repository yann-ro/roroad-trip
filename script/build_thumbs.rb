# Crée une miniature légère (.webp) pour chaque photo utilisée dans les JSON.
# Elles servent à la galerie et s'affichent dans les popups pendant le chargement de l'original.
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
thumbs = photos.to_h { |path| [path.sub("assets/images/", "assets/thumbs/") + ".webp", path] }

todo = thumbs.reject { |thumb, _| File.exist?(thumb) }.to_a
todo.map { |thumb, _| File.dirname(thumb) }.uniq.each { |dir| FileUtils.mkdir_p(dir) }
Array.new(4) do
  Thread.new do
    while (thumb, photo = todo.shift)
      system("magick", "#{photo}[0]", "-auto-orient", "-resize", "480x480>", "-strip", "-quality", "70", thumb) || warn("échec : #{photo}")
    end
  end
end.each(&:join)

# Supprime les miniatures dont la photo n'est plus utilisée
(Dir["assets/thumbs/**/*.webp"] - thumbs.keys).each { |path| File.delete(path) }
puts "#{thumbs.size} miniatures"
