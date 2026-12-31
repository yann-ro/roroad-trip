# Résume tous les GPX dans assets/json/tracks.json : tracé simplifié + statistiques.
# La carte charge ce petit fichier au lieu de tous les GPX bruts.
# Usage : make tracks (lancé aussi par make up)
require "json"
require "nokogiri"
require "time"

Encoding.default_external = Encoding::UTF_8

ROOT = File.expand_path("..", __dir__)
OUTPUT = File.join(ROOT, "assets/json/tracks.json")
MEDIA_EXT = { "kite" => ".jpeg" }.freeze # les autres dossiers utilisent .mp4
TOLERANCE_M = 4.0
PROFILE_SIZE = 80
EARTH_RADIUS_M = 6_371_000
RAD = Math::PI / 180

def distance(a, b)
  d_lat = (b[0] - a[0]) * RAD
  d_lon = (b[1] - a[1]) * RAD
  h = Math.sin(d_lat / 2)**2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin(d_lon / 2)**2
  2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
end

# Douglas-Peucker, sur des coordonnées projetées en mètres
def simplify(points)
  k = Math.cos(points[0][0] * RAD)
  xy = points.map { |lat, lon| [lon * RAD * EARTH_RADIUS_M * k, lat * RAD * EARTH_RADIUS_M] }
  keep = Array.new(points.size, false)
  keep[0] = keep[-1] = true
  stack = [[0, points.size - 1]]
  until stack.empty?
    first, last = stack.pop
    ax, ay = xy[first]
    dx = xy[last][0] - ax
    dy = xy[last][1] - ay
    len2 = dx * dx + dy * dy
    max = 0
    index = nil
    (first + 1...last).each do |i|
      px = xy[i][0] - ax
      py = xy[i][1] - ay
      t = len2.zero? ? 0 : ((px * dx + py * dy) / len2).clamp(0, 1)
      d = Math.hypot(px - t * dx, py - t * dy)
      max, index = d, i if d > max
    end
    next unless index && max > TOLERANCE_M

    keep[index] = true
    stack << [first, index] << [index, last]
  end
  points.select.with_index { |_, i| keep[i] }
end

# Altitude moyenne sur PROFILE_SIZE tronçons de même longueur
def elevation_profile(points)
  travelled = 0
  steps = [0] + points.each_cons(2).map { |a, b| travelled += distance(a, b) }
  return if travelled.zero?

  buckets = Array.new(PROFILE_SIZE) { [] }
  points.zip(steps).each do |point, step|
    buckets[[(step / travelled * PROFILE_SIZE).floor, PROFILE_SIZE - 1].min] << point[2] if point[2]
  end
  return if buckets[0].empty?

  last = nil
  buckets.map { |values| last = values.empty? ? last : (values.sum / values.size).round }
end

def summarize(path)
  doc = Nokogiri::XML(File.read(path)).remove_namespaces!
  points = doc.xpath("//trkpt | //rtept").map do |pt|
    ele = pt.at_xpath("ele")&.text
    [pt["lat"].to_f, pt["lon"].to_f, ele && ele.to_f, pt.at_xpath("time")&.text]
  end
  return if points.size < 2

  meters = gain = loss = 0
  points.each_cons(2) do |a, b|
    meters += distance(a, b)
    next unless a[2] && b[2]

    diff = b[2] - a[2]
    diff.positive? ? gain += diff : loss -= diff
  end
  elevations = points.map { |p| p[2] }.compact
  finish = points.reverse.find { |p| p[3] }
  seconds = points[0][3] && finish ? (Time.parse(finish[3]) - Time.parse(points[0][3])).round : nil

  name = doc.at_xpath("//trk/name | //rte/name | /gpx/name")&.text&.strip
  media = path.sub(/\.gpx\z/, MEDIA_EXT.fetch(File.basename(File.dirname(path)), ".mp4"))

  {
    title: name.nil? || name.empty? ? File.basename(path, ".gpx") : name,
    media: File.exist?(media) ? media.delete_prefix("#{ROOT}/") : nil,
    sourceBytes: File.size(path),
    stats: {
      distanceM: meters.round, elevationGainM: gain.round, elevationLossM: loss.round,
      durationS: seconds, maxAltitudeM: elevations.max&.round, minAltitudeM: elevations.min&.round
    },
    profile: path.include?("/kite/") ? nil : elevation_profile(points),
    coordinates: simplify(points.map { |p| p.first(2) }).map { |lat, lon| [lat.round(5), lon.round(5)] }
  }.compact
end

if $PROGRAM_NAME == __FILE__
  tracks = Dir[File.join(ROOT, "assets/gpx/*/*.gpx")].sort.each_with_object({}) do |path, all|
    summary = summarize(path)
    all[path.delete_prefix("#{ROOT}/")] = summary if summary
  end
  # Une trace par ligne, pour des diffs git lisibles
  json = "{\n#{tracks.map { |url, track| "#{url.to_json}: #{track.to_json}" }.join(",\n")}\n}\n"
  File.write(OUTPUT, json) unless File.exist?(OUTPUT) && File.read(OUTPUT) == json
  puts "#{tracks.size} traces, #{json.bytesize / 1024} Ko"
end
