// Check whether the on-device Foundation Models can pull shop fields from receipt OCR text.
import Foundation
import FoundationModels

@Generable
struct ShopOnReceipt {
    @Guide(description: "店名。支店名は含めない。会社名ではなく、客に見せる店の名前")
    var shopName: String
    @Guide(description: "支店名 (例: 恵比寿本店)。なければ空")
    var branch: String
    @Guide(description: "店の住所。建物名と階を含める")
    var address: String
    @Guide(description: "電話番号。数字とハイフンのみ")
    var phone: String
    @Guide(description: "適格請求書の登録番号。T と 13 桁の数字。なければ空")
    var registrationNumber: String
}

@main
struct Main {
    static func main() async throws {
        let model = SystemLanguageModel.default
        print("availability:", model.availability)
        guard case .available = model.availability else { return }
        print("supports ja:", model.supportsLocale(Locale(identifier: "ja_JP")))
        for path in CommandLine.arguments.dropFirst() {
            let text = try String(contentsOfFile: path, encoding: .utf8)
            let session = LanguageModelSession(instructions: "レシートの文字起こしから、店の情報を取り出す。文字起こしにないことは書かない。")
            let t0 = Date()
            let r = try await session.respond(to: "次はレシートの文字起こし:\n\(text)", generating: ShopOnReceipt.self)
            print(path.split(separator: "/").last!, String(format: "%.1fs", Date().timeIntervalSince(t0)), r.content)
        }
    }
}
