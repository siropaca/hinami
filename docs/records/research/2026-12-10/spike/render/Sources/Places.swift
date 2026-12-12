import CoreLocation
import UIKit

/// A place with meals, as a pin.
struct Place: Identifiable {
    let id: String
    let title: String
    let coordinate: CLLocationCoordinate2D
    /// Number of meals there.
    let count: Int
    /// A tone standing in for the newest photo (the spike has no photos).
    let tone: UInt32
    var home = false
}

/// The mock's shops (apps/mobile/src/mock/days.ts, fictional shops near real stations), and
/// three spike-only shops near Ebisu so the street view has more than one pin.
enum SamplePlaces {
    static let all: [Place] = [
        Place(id: "yuge", title: "喫茶 ゆげ", coordinate: .init(latitude: 35.7049, longitude: 139.5982), count: 6, tone: 0x8A5A3B),
        Place(id: "mugi", title: "ベーカリー むぎ", coordinate: .init(latitude: 35.7023, longitude: 139.6008), count: 3, tone: 0xC08A4E),
        Place(id: "maison", title: "メゾン", coordinate: .init(latitude: 35.7012, longitude: 139.5966), count: 2, tone: 0x7A2E35),
        Place(id: "home", title: "家", coordinate: .init(latitude: 35.7083, longitude: 139.5928), count: 12, tone: 0xD8B98C, home: true),
        Place(id: "hikari", title: "ひかり", coordinate: .init(latitude: 35.7058, longitude: 139.6218), count: 1, tone: 0xB9763A),
        Place(id: "udonmugi", title: "うどん むぎ", coordinate: .init(latitude: 35.7032, longitude: 139.6181), count: 2, tone: 0xD9C7A0),
        Place(id: "luciel", title: "ルシエル", coordinate: .init(latitude: 35.7046, longitude: 139.5768), count: 1, tone: 0xA0524A),
        Place(id: "torikichi", title: "とり吉", coordinate: .init(latitude: 35.7024, longitude: 139.5818), count: 2, tone: 0x9A6232),
        Place(id: "horai", title: "蓬莱", coordinate: .init(latitude: 35.706, longitude: 139.6368), count: 1, tone: 0xC2703C),
        Place(id: "sawa", title: "沢", coordinate: .init(latitude: 35.7044, longitude: 139.6508), count: 1, tone: 0x6E7A55),
        Place(id: "aoba", title: "青葉", coordinate: .init(latitude: 35.7071, longitude: 139.6652), count: 1, tone: 0xC9A15C),
        Place(id: "nagi", title: "凪", coordinate: .init(latitude: 35.6924, longitude: 139.7021), count: 2, tone: 0xB34A2F),
        Place(id: "roast11", title: "ロースト11", coordinate: .init(latitude: 35.6603, longitude: 139.7008), count: 3, tone: 0x5B3A29),
        Place(id: "vin", title: "ビストロ ヴァン", coordinate: .init(latitude: 35.6459, longitude: 139.7112), count: 4, tone: 0x6D2531),
        Place(id: "ebisu-a", title: "焼鳥 えび", coordinate: .init(latitude: 35.6478, longitude: 139.7086), count: 2, tone: 0xA8642E),
        Place(id: "ebisu-b", title: "珈琲 南口", coordinate: .init(latitude: 35.6449, longitude: 139.7131), count: 1, tone: 0x704A31),
        Place(id: "ebisu-c", title: "そば 恵比寿", coordinate: .init(latitude: 35.6483, longitude: 139.7140), count: 1, tone: 0xC8B07C),
        Place(id: "tamaki", title: "たまき", coordinate: .init(latitude: 35.7291, longitude: 139.7122), count: 1, tone: 0xB88A50),
        Place(id: "kuraya", title: "くらや", coordinate: .init(latitude: 35.7024, longitude: 139.7394), count: 1, tone: 0x8C3B2C),
        Place(id: "tsuki", title: "月", coordinate: .init(latitude: 35.6709, longitude: 139.7641), count: 1, tone: 0xD3B48A),
        Place(id: "nagisa", title: "なぎさ", coordinate: .init(latitude: 35.3082, longitude: 139.5498), count: 1, tone: 0x5F8296),
    ]

    /// The pin drawn as chosen (its mount turns gold).
    static let selectedID = "vin"

    /// The places of an album page's small map (行った土地).
    static let album: [Place] = all.filter { ["yuge", "nagi", "vin", "tamaki", "nagisa", "roast11"].contains($0.id) }
}
