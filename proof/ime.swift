import Carbon
import Foundation
func src(_ id: String) -> TISInputSource? {
  let f = [kTISPropertyInputSourceID as String: id] as CFDictionary
  return (TISCreateInputSourceList(f, true)?.takeRetainedValue() as? [TISInputSource])?.first
}
func cur() -> String { let s = TISCopyCurrentKeyboardInputSource().takeRetainedValue(); return Unmanaged<CFString>.fromOpaque(TISGetInputSourceProperty(s, kTISPropertyInputSourceID)).takeUnretainedValue() as String }
let codes: [String: CGKeyCode] = ["a":0,"s":1,"d":2,"f":3,"h":4,"g":5,"z":6,"x":7,"c":8,"v":9,"b":11,"q":12,"w":13,"e":14,"r":15,"y":16,"t":17,"o":31,"u":32,"i":34,"p":35,"l":37,"j":38,"k":40,"n":45,"m":46,"return":36,"space":49,"delete":51,"escape":53]
let a = Array(CommandLine.arguments.dropFirst())
switch a[0] {
case "trust": print("ax", AXIsProcessTrusted(), "post", CGPreflightPostEventAccess(), "screen", CGPreflightScreenCaptureAccess())
case "list":
  for s in (TISCreateInputSourceList(nil, true)?.takeRetainedValue() as? [TISInputSource]) ?? [] { let i = Unmanaged<CFString>.fromOpaque(TISGetInputSourceProperty(s, kTISPropertyInputSourceID)).takeUnretainedValue() as String; if i.contains("inputmethod") || i.hasSuffix(".ABC") || i.hasSuffix(".US") { print(i) } }
case "enable": for i in a.dropFirst() { if let s = src(i) { print(i, TISEnableInputSource(s)) } else { print(i, "missing") } }
case "select": if let s = src(a[1]) { let r = TISSelectInputSource(s); RunLoop.current.run(until: Date(timeIntervalSinceNow: 0.6)); print(r, cur()) } else { print("missing"); exit(1) }
case "current": print(cur())
case "keys":
  let es = CGEventSource(stateID: .hidSystemState)
  for k in a.dropFirst() {
    var parts = k.split(separator: "+").map(String.init); let key = parts.removeLast(); var fl: CGEventFlags = []
    for m in parts { fl.insert(m == "shift" ? .maskShift : m == "cmd" ? .maskCommand : .maskControl) }
    for down in [true, false] { let e = CGEvent(keyboardEventSource: es, virtualKey: codes[key]!, keyDown: down)!; e.flags = fl; e.post(tap: .cghidEventTap); usleep(35000) }
    usleep(60000)
  }
default: exit(2)
}
