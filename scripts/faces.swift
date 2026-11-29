// Лица на снимках через Apple Vision (только macOS).
//   swift scripts/faces.swift a.jpg b.jpg …
// По строке JSON на файл: {"file":"a.jpg","w":W,"h":H,"faces":[[x,y,w,h],…]}
// в пикселях снимка, повёрнутого по EXIF; начало координат — левый верхний угол.
import Foundation
import ImageIO
import Vision

for path in CommandLine.arguments.dropFirst() {
    var out: [String: Any] = ["file": path, "faces": [[Double]]()]
    if let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil),
       let img = CGImageSourceCreateImageAtIndex(src, 0, nil) {
        let props = CGImageSourceCopyPropertiesAtIndex(src, 0, nil) as? [CFString: Any]
        let raw = (props?[kCGImagePropertyOrientation] as? UInt32) ?? 1
        let swap = (5...8).contains(raw)
        let w = Double(swap ? img.height : img.width)
        let h = Double(swap ? img.width : img.height)
        let req = VNDetectFaceRectanglesRequest()
        let orientation = CGImagePropertyOrientation(rawValue: raw) ?? .up
        try? VNImageRequestHandler(cgImage: img, orientation: orientation).perform([req])
        out["w"] = w
        out["h"] = h
        out["faces"] = (req.results ?? []).map { f -> [Double] in
            let b = f.boundingBox
            return [b.minX * w, (1 - b.maxY) * h, b.width * w, b.height * h]
        }
    }
    let data = try! JSONSerialization.data(withJSONObject: out)
    print(String(data: data, encoding: .utf8)!)
}
