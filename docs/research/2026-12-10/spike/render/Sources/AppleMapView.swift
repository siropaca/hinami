import MapKit
import SwiftUI

/// Option A with UIKit: Apple's map in the muted style without points of interest, HINAMI's pins
/// on top, and MapKit's own clustering (clusteringIdentifier). SwiftUI's Map has no clustering,
/// so a production map that gathers pins needs MKMapView (or a hand-made clustering).
struct AppleMapView: UIViewRepresentable {
    let scale: Scale
    let palette: Palette
    var bottomInset: Double = 0

    func makeCoordinator() -> Coordinator { Coordinator(palette: palette) }

    func makeUIView(context: Context) -> FramingMapView {
        let map = FramingMapView()
        let config = MKStandardMapConfiguration(elevationStyle: .flat, emphasisStyle: .muted)
        config.pointOfInterestFilter = .excludingAll
        config.showsTraffic = false
        map.preferredConfiguration = config
        map.showsCompass = false
        map.showsScale = false
        map.isPitchEnabled = false
        map.delegate = context.coordinator
        map.register(MKAnnotationView.self, forAnnotationViewWithReuseIdentifier: "place")
        map.register(MKAnnotationView.self, forAnnotationViewWithReuseIdentifier: MKMapViewDefaultClusterAnnotationViewReuseIdentifier)
        map.addAnnotations(SamplePlaces.all.map(PlaceAnnotation.init))
        map.framing = (scale.center, scale.kmWide)
        // The Apple logo and the Legal link follow the map's layout margins.
        map.layoutMargins = UIEdgeInsets(top: 0, left: 0, bottom: bottomInset, right: 0)
        return map
    }

    func updateUIView(_ uiView: FramingMapView, context: Context) {}

    final class Coordinator: NSObject, MKMapViewDelegate {
        let palette: Palette
        init(palette: Palette) { self.palette = palette }

        func mapView(_ mapView: MKMapView, viewFor annotation: MKAnnotation) -> MKAnnotationView? {
            let offset = CGPoint(x: 0, y: -(PinArt.size.height / 2 - PinArt.dotFromBottom))
            if let cluster = annotation as? MKClusterAnnotation {
                let view = mapView.dequeueReusableAnnotationView(
                    withIdentifier: MKMapViewDefaultClusterAnnotationViewReuseIdentifier, for: annotation)
                let places = cluster.memberAnnotations.compactMap { ($0 as? PlaceAnnotation)?.place }
                // The same tone as option B's piles, so the two are compared on the map alone.
                view.image = PinImages.pile(count: places.reduce(0) { $0 + $1.count }, tone: 0x8A5A3B, palette: palette)
                view.centerOffset = offset
                view.collisionMode = .rectangle
                return view
            }
            guard let a = annotation as? PlaceAnnotation else { return nil }
            let view = mapView.dequeueReusableAnnotationView(withIdentifier: "place", for: annotation)
            let selected = a.place.id == SamplePlaces.selectedID
            view.image = PinImages.single(a.place, palette: palette, selected: selected)
            view.centerOffset = offset
            // The chosen pin stays out of the piles, as in option B at this distance.
            view.clusteringIdentifier = selected ? nil : "place"
            view.collisionMode = .rectangle
            view.displayPriority = .required
            return view
        }
    }
}

/// An MKMapView that frames a given width across the screen once it has a size.
final class FramingMapView: MKMapView {
    var framing: (CLLocationCoordinate2D, Double)?

    override func layoutSubviews() {
        super.layoutSubviews()
        guard let (center, kmWide) = framing, bounds.width > 0 else { return }
        framing = nil
        // Both maps are Web Mercator: the same width in map points frames the same area.
        let perMeter = MKMapPointsPerMeterAtLatitude(center.latitude)
        let w = kmWide * 1000 * perMeter
        let h = w * Double(bounds.height / bounds.width)
        let c = MKMapPoint(center)
        setVisibleMapRect(MKMapRect(x: c.x - w / 2, y: c.y - h / 2, width: w, height: h), animated: false)
    }
}

/// A place as an MKAnnotation.
final class PlaceAnnotation: NSObject, MKAnnotation {
    let place: Place
    init(_ place: Place) { self.place = place }
    var coordinate: CLLocationCoordinate2D { place.coordinate }
    var title: String? { place.title }
}

/// Option A with SwiftUI's Map: the same muted style. Pins are SwiftUI views; there is no clustering.
struct SwiftUIAppleMap: View {
    let scale: Scale
    let palette: Palette
    let bottomInset: Double
    @State private var position: MapCameraPosition

    init(scale: Scale, palette: Palette, bottomInset: Double = 0) {
        self.scale = scale
        self.palette = palette
        self.bottomInset = bottomInset
        let meters = scale.kmWide * 1000
        // Height of the region for a 402 x 874 pt screen; MapKit fits the region into the view.
        _position = State(initialValue: .region(MKCoordinateRegion(
            center: scale.center, latitudinalMeters: meters * 874 / 402, longitudinalMeters: meters)))
    }

    var body: some View {
        Map(position: $position) {
            ForEach(SamplePlaces.all) { place in
                Annotation(place.title, coordinate: place.coordinate, anchor: .bottom) {
                    PinArt(count: place.count, tone: place.tone, pile: false,
                           selected: place.id == SamplePlaces.selectedID, home: place.home, palette: palette)
                        .offset(y: PinArt.dotFromBottom)
                }
                .annotationTitles(.hidden)
            }
        }
        .mapStyle(.standard(elevation: .flat, emphasis: .muted, pointsOfInterest: .excludingAll, showsTraffic: false))
        .mapControls {}
        // The Apple logo and the Legal link move with the safe area.
        .safeAreaPadding(.bottom, bottomInset)
    }
}
