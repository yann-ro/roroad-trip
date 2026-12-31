# Vérifie le contenu avant de publier : JSON valide, photos et pages existantes,
# traductions présentes, traces GPX à jour.
# Usage : make check
require "json"

Encoding.default_external = Encoding::UTF_8

Dir.chdir(File.expand_path("..", __dir__))
TRANSPORTS = File.read("assets/js/journey.js")[/TRANSPORT_ICONS = \{(.*?)\}/m, 1].scan(/(\w+):/).flatten
errors = []
warnings = []

# Dir.entries respecte la casse, comme GitHub Pages (contrairement au disque du Mac)
exists = lambda do |path|
  dir, base = File.split(path)
  File.directory?(dir) && Dir.children(dir).include?(base)
end

Dir["assets/json/{journey,point_of_interest}/*.json"].sort.each do |file|
  begin
    items = JSON.parse(File.read(file))
  rescue JSON::ParserError => e
    errors << "#{file} : JSON invalide (#{e.message.lines.first.strip})"
    next
  end

  items.each_with_index do |item, i|
    name = item["name"].is_a?(Hash) ? item["name"]["fr"] : item["name"]
    where = "#{file} n°#{i + 1} (#{name})"

    coords = item["coords"]
    valid = coords.is_a?(Array) && coords.size == 2 && coords.all?(Numeric) && coords[0].abs <= 90 && coords[1].abs <= 180
    errors << "#{where} : coordonnées invalides" unless valid

    %w[image transport_image].each do |key|
      path = item[key].to_s
      errors << "#{where} : photo introuvable #{path}" unless path.empty? || exists.call(path)
    end
    path = item["subpage_path"].to_s
    errors << "#{where} : page introuvable #{path}" unless path.empty? || exists.call("#{path}.md")

    transport = item["transport"].to_s
    errors << "#{where} : transport inconnu #{transport}" unless transport.empty? || TRANSPORTS.include?(transport)

    %w[name description transport_description].each do |key|
      text = item[key]
      next unless text.is_a?(Hash) && !text["fr"].to_s.empty?

      missing = %w[en es].select { |lang| text[lang].to_s.strip.empty? }
      warnings << "#{where} : #{key} non traduit (#{missing.join(", ")})" if missing.any?
    end
  end
end

Dir["assets/subpages/*.md"].sort.each do |file|
  content = File.read(file).gsub(/\{% comment %\}.*?\{% endcomment %\}/m, "")
  images = content.scan(%r{/roroad-trip/(assets/images/[^"')\s]+)}).flatten
  images += content.scan(/^banner: *(\S+)/).flatten
  images.uniq.each { |path| errors << "#{file} : photo introuvable #{path}" unless exists.call(path) }
end

tracks = JSON.parse(File.read("assets/json/tracks.json"))
listed = File.read("assets/js/main.js").scan(%r{'(assets/gpx/[^']+)'}).flatten
listed.each { |gpx| errors << "main.js : GPX introuvable #{gpx}" unless exists.call(gpx) }
Dir["assets/gpx/*/*.gpx"].sort.each do |gpx|
  warnings << "#{gpx} : pas affiché sur la carte (absent de main.js)" unless listed.include?(gpx)
  errors << "#{gpx} : trace pas à jour, lancer make tracks" unless tracks.dig(gpx, "sourceBytes") == File.size(gpx)
end

warnings.each { |message| puts "⚠️  #{message}" }
errors.each { |message| puts "❌ #{message}" }
puts "✅ Tout est bon" if errors.empty?
exit(errors.empty? ? 0 : 1)
