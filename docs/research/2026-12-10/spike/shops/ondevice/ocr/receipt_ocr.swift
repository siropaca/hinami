// Synthetic Japanese receipt OCR check.
// Renders fictional receipts, degrades them like phone photos of thermal paper,
// and checks whether Vision reads the shop name, address, phone and the
// invoice registration number (T + 13 digits).
import Foundation
import CoreGraphics
import CoreText
import CoreImage
import Vision
import DataDetection
import ImageIO
import UniformTypeIdentifiers

struct Receipt {
    let id: String
    let title: String          // shop name as printed (logo line)
    let titleFont: String
    let lines: [String]
    let expectName: String
    let expectAddress: String  // normalized (no spaces)
    let expectPhone: String    // digits only
    let expectRegNo: String
}

let receipts: [Receipt] = [
    Receipt(id: "ramen", title: "麺処 ひなた", titleFont: "HiraginoSans-W7",
            lines: ["恵比寿本店", "〒150-0021", "東京都渋谷区恵比寿西1丁目2-3", "TEL 03-1234-5678",
                    "登録番号 T1234567890123", "2026年12月10日(木) 12:34", "レジ01 責No.005",
                    "--------------------------------", "特製らーめん           ¥1,200", "味玉                     ¥150",
                    "--------------------------------", "小計                   ¥1,350", "(10%対象              ¥1,350)",
                    "(内消費税等              ¥122)", "合計                   ¥1,350", "お預り                 ¥2,000", "お釣り                   ¥650"],
            expectName: "麺処ひなた", expectAddress: "東京都渋谷区恵比寿西1丁目2-3", expectPhone: "0312345678", expectRegNo: "T1234567890123"),
    Receipt(id: "cafe", title: "CAFE LUMIÈRE", titleFont: "HiraMinProN-W6",
            lines: ["カフェ リュミエール", "東京都杉並区西荻北3-21-9", "西荻ハイツ2F", "TEL:03(5555)1234",
                    "登録番号:T9876543210987", "2026/12/10 15:02  #0231",
                    "--------------------------------", "ブレンド             ¥600", "季節のタルト          ¥750 軽",
                    "--------------------------------", "合計                 ¥1,350", "  8%対象 ¥750 税¥55", " 10%対象 ¥600 税¥54",
                    "PayPay               ¥1,350", "※軽は軽減税率対象商品です"],
            expectName: "CAFELUMIÈRE", expectAddress: "東京都杉並区西荻北3-21-9", expectPhone: "0355551234", expectRegNo: "T9876543210987"),
    Receipt(id: "chain", title: "やきとり大吉丸", titleFont: "HiraMinProN-W6",
            lines: ["金沢駅前店", "石川県金沢市本町二丁目15番1号", "ポルテ金沢B1F", "☎076-222-3344",
                    "株式会社ダイキチフーズ", "登録番号 T4567890123456",
                    "2026年12月 9日 21:47", "伝票No 4412  卓 12  人数 3",
                    "--------------------------------", "生ビール  3 @600     ¥1,800", "ねぎま    6 @180     ¥1,080",
                    "つくね    3 @220       ¥660", "日本酒 天狗舞 1合     ¥900", "--------------------------------",
                    "合計(税込)           ¥4,440", "クレジット           ¥4,440"],
            expectName: "やきとり大吉丸", expectAddress: "石川県金沢市本町二丁目15番1号", expectPhone: "0762223344", expectRegNo: "T4567890123456"),
]

/// Renders a receipt at the given pixel width (thermal printers: 384 or 576 dots).
func render(_ r: Receipt, width: Int) -> CGImage {
    let scale = CGFloat(width) / 576.0
    let bodySize = 22.0 * scale
    let lineH = bodySize * 1.45
    let height = Int(CGFloat(r.lines.count + 5) * lineH + 60 * scale)
    let cs = CGColorSpaceCreateDeviceGray()
    let ctx = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
                        space: cs, bitmapInfo: CGImageAlphaInfo.none.rawValue)!
    ctx.setFillColor(gray: 1, alpha: 1)
    ctx.fill(CGRect(x: 0, y: 0, width: width, height: height))
    ctx.setShouldAntialias(width >= 576)
    func draw(_ s: String, font: String, size: CGFloat, y: CGFloat, center: Bool) {
        let f = CTFontCreateWithName(font as CFString, size, nil)
        let attr = NSAttributedString(string: s, attributes: [
            NSAttributedString.Key(kCTFontAttributeName as String): f,
            NSAttributedString.Key(kCTForegroundColorAttributeName as String): CGColor(gray: 0, alpha: 1)])
        let line = CTLineCreateWithAttributedString(attr)
        let w = CTLineGetTypographicBounds(line, nil, nil, nil)
        let x = center ? (CGFloat(width) - CGFloat(w)) / 2 : 24 * scale
        ctx.textPosition = CGPoint(x: x, y: CGFloat(height) - y)
        CTLineDraw(line, ctx)
    }
    var y = 30 * scale + bodySize * 2
    draw(r.title, font: r.titleFont, size: bodySize * 2, y: y, center: true)
    y += lineH * 1.6
    for (i, l) in r.lines.enumerated() {
        draw(l, font: "Osaka-Mono", size: bodySize, y: y, center: i < 2)
        y += lineH
    }
    return ctx.makeImage()!
}

let ciCtx = CIContext()

/// Applies a named degradation to mimic a phone photo of a receipt.
func degrade(_ img: CGImage, _ kind: String) -> CGImage {
    var ci = CIImage(cgImage: img)
    switch kind {
    case "clean": break
    case "thermal384x3":
        ci = ci.transformed(by: CGAffineTransform(scaleX: 3, y: 3))
            .applyingFilter("CIGaussianBlur", parameters: ["inputRadius": 1.5])
    case "rotate5":
        ci = ci.transformed(by: CGAffineTransform(rotationAngle: 5 * .pi / 180))
    case "blur2":
        ci = ci.applyingFilter("CIGaussianBlur", parameters: ["inputRadius": 2.0])
    case "faded":
        ci = ci.applyingFilter("CIColorControls", parameters: ["inputContrast": 0.35, "inputBrightness": 0.25])
            .applyingFilter("CIGaussianBlur", parameters: ["inputRadius": 1.0])
    case "perspective":
        let e = ci.extent
        ci = ci.applyingFilter("CIPerspectiveTransform", parameters: [
            "inputTopLeft": CIVector(x: e.minX + e.width * 0.08, y: e.maxY),
            "inputTopRight": CIVector(x: e.maxX - e.width * 0.08, y: e.maxY - e.height * 0.03),
            "inputBottomLeft": CIVector(x: e.minX, y: e.minY),
            "inputBottomRight": CIVector(x: e.maxX, y: e.minY + e.height * 0.02)])
    case "small":
        ci = ci.transformed(by: CGAffineTransform(scaleX: 0.45, y: 0.45))
    default: break
    }
    // put on a gray background like a table
    let bg = CIImage(color: CIColor(red: 0.55, green: 0.5, blue: 0.45)).cropped(to: ci.extent.insetBy(dx: -80, dy: -80))
    ci = ci.composited(over: bg)
    return ciCtx.createCGImage(ci, from: ci.extent)!
}

func norm(_ s: String) -> String {
    let n = s.applyingTransform(.fullwidthToHalfwidth, reverse: false) ?? s
    return n.replacingOccurrences(of: " ", with: "").replacingOccurrences(of: "　", with: "")
}
func digits(_ s: String) -> String { s.filter { $0.isASCII && $0.isNumber } }

func findRegNo(_ text: String) -> String? {
    let t = norm(text).replacingOccurrences(of: "-", with: "")
    let re = try! NSRegularExpression(pattern: "[TＴ][0-9]{13}")
    if let m = re.firstMatch(in: t, range: NSRange(t.startIndex..., in: t)) {
        return String(t[Range(m.range, in: t)!])
    }
    return nil
}
func findPhones(_ text: String) -> [String] {
    let t = norm(text)
    let re = try! NSRegularExpression(pattern: "0[0-9]{1,4}[-()（）\\s]?[0-9]{1,4}[-()（）\\s]?[0-9]{3,4}")
    return re.matches(in: t, range: NSRange(t.startIndex..., in: t)).map { digits(String(t[Range($0.range, in: t)!])) }
}

@main
struct Main {
    static func main() async throws {
        let out = URL(fileURLWithPath: CommandLine.arguments[1])
        let kinds = ["clean", "thermal384x3", "rotate5", "blur2", "faded", "perspective", "small"]
        var rows: [String] = ["receipt\tvariant\trequest\tname\taddress\tphone_regex\tphone_dd\taddr_dd\tregno"]
        for r in receipts {
            for k in kinds {
                let base = render(r, width: k == "thermal384x3" ? 384 : 576)
                let img = degrade(base, k)
                // save for eyeballing
                let url = out.appendingPathComponent("\(r.id)-\(k).png")
                let dst = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil)!
                CGImageDestinationAddImage(dst, img, nil); CGImageDestinationFinalize(dst)

                // 1) RecognizeTextRequest
                var tr = RecognizeTextRequest()
                tr.recognitionLevel = .accurate
                tr.recognitionLanguages = [Locale.Language(identifier: "ja-JP"), Locale.Language(identifier: "en-US")]
                tr.usesLanguageCorrection = true
                let obs = try await tr.perform(on: img)
                let text1 = obs.compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n")

                // 2) RecognizeDocumentsRequest (+ data detection)
                var dr = RecognizeDocumentsRequest()
                dr.textRecognitionOptions.recognitionLanguages = [Locale.Language(identifier: "ja-JP"), Locale.Language(identifier: "en-US")]
                dr.textRecognitionOptions.useLanguageCorrection = true
                let docs = try await dr.perform(on: img)
                let text2 = docs.map { $0.document.text.transcript }.joined(separator: "\n")
                var ddPhones: [String] = []
                var ddAddr: [String] = []
                for d in docs {
                    for m in d.document.text.detectedData {
                        switch m.match.details {
                        case .phoneNumber(let p): ddPhones.append(digits(p.phoneNumber))
                        case .postalAddress(let a): ddAddr.append(norm(a.fullAddress))
                        default: break
                        }
                    }
                }
                for (label, text) in [("text", text1), ("document", text2)] {
                    let n = norm(text)
                    let nameOK = n.contains(norm(r.expectName)) ? "ok" : "miss"
                    let addrOK = n.contains(norm(r.expectAddress)) ? "ok" : "miss"
                    let phoneOK = findPhones(text).contains(r.expectPhone) ? "ok" : "miss"
                    let regOK = findRegNo(text) == r.expectRegNo ? "ok" : (findRegNo(text).map { "wrong:\($0)" } ?? "miss")
                    let ddP = label == "document" ? (ddPhones.contains(r.expectPhone) ? "ok" : "miss(\(ddPhones.joined(separator: ",")))") : "-"
                    let ddA = label == "document" ? (ddAddr.isEmpty ? "none" : ddAddr.joined(separator: "|")) : "-"
                    rows.append("\(r.id)\t\(k)\t\(label)\t\(nameOK)\t\(addrOK)\t\(phoneOK)\t\(ddP)\t\(ddA)\t\(regOK)")
                    try text.write(to: out.appendingPathComponent("\(r.id)-\(k)-\(label).txt"), atomically: true, encoding: .utf8)
                }
            }
        }
        print(rows.joined(separator: "\n"))
    }
}
