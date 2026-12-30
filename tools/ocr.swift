// OCR images with macOS Vision. Prints JSON: {file: [[text, x, y, w, h], ...]} (normalised, origin top-left)
import Foundation
import Vision
import AppKit

var out: [String: [[Any]]] = [:]
for path in CommandLine.arguments.dropFirst() {
    guard let img = NSImage(contentsOfFile: path),
          let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { continue }
    let req = VNRecognizeTextRequest()
    req.recognitionLevel = .accurate
    req.usesLanguageCorrection = false
    try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([req])
    var rows: [[Any]] = []
    for o in req.results ?? [] {
        guard let t = o.topCandidates(1).first?.string else { continue }
        let b = o.boundingBox
        rows.append([t, b.minX, 1 - b.maxY, b.width, b.height])
    }
    out[(path as NSString).lastPathComponent] = rows
}
let data = try JSONSerialization.data(withJSONObject: out)
FileHandle.standardOutput.write(data)
