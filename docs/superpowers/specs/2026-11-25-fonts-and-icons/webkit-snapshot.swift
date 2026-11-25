// wk: loads a page in the system's WebKit, off screen, saves a picture of the whole page and prints what a script returns.
//   wk <url> <out.png> <width> <height> [script.js]
// It never becomes the active app and shows no window.
import AppKit
import WebKit

let args = CommandLine.arguments
guard args.count >= 5, let url = URL(string: args[1]), let width = Double(args[3]), let height = Double(args[4]) else {
  FileHandle.standardError.write("usage: wk <url> <out.png> <width> <height> [script.js]\n".data(using: .utf8)!)
  exit(2)
}
let out = URL(fileURLWithPath: args[2])
let script = args.count > 5 ? (try? String(contentsOfFile: args[5], encoding: .utf8)) : nil

final class Runner: NSObject, WKNavigationDelegate {
  let view: WKWebView
  init(width: Double, height: Double) {
    let config = WKWebViewConfiguration()
    config.websiteDataStore = .nonPersistent()
    view = WKWebView(frame: NSRect(x: 0, y: 0, width: width, height: height), configuration: config)
    super.init()
    view.navigationDelegate = self
  }
  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    let ready = "await document.fonts.ready; await new Promise((r) => setTimeout(r, 400)); return document.documentElement.scrollHeight;"
    webView.callAsyncJavaScript(ready, arguments: [:], in: nil, in: .page) { result in
      var full = webView.frame.height
      if case let .success(value) = result, let h = value as? Double { full = max(full, h) }
      webView.setFrameSize(NSSize(width: webView.frame.width, height: full))
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.probe() }
    }
  }
  func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { fail(error) }
  func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { fail(error) }
  func fail(_ error: Error) {
    FileHandle.standardError.write("load failed: \(error.localizedDescription)\n".data(using: .utf8)!)
    exit(1)
  }
  func probe() {
    guard let script else { return snap() }
    view.evaluateJavaScript(script) { value, error in
      if let error { print("script error: \(error.localizedDescription)") } else if let value { print(value) }
      self.snap()
    }
  }
  func snap() {
    let config = WKSnapshotConfiguration()
    config.rect = NSRect(origin: .zero, size: view.frame.size)
    view.takeSnapshot(with: config) { image, error in
      guard let image, let tiff = image.tiffRepresentation, let rep = NSBitmapImageRep(data: tiff), let png = rep.representation(using: .png, properties: [:]) else {
        FileHandle.standardError.write("no picture: \(error?.localizedDescription ?? "unknown")\n".data(using: .utf8)!)
        exit(1)
      }
      try? png.write(to: out)
      print("saved \(rep.pixelsWide)x\(rep.pixelsHigh)")
      exit(0)
    }
  }
}

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
let runner = Runner(width: width, height: height)
runner.view.load(URLRequest(url: url))
DispatchQueue.main.asyncAfter(deadline: .now() + 40) {
  FileHandle.standardError.write("timed out\n".data(using: .utf8)!)
  exit(3)
}
app.run()
