import Capacitor
import WebKit

// stats8 (stats.8bitcat.io): JavaScript kan inte se om appen kommer från TestFlight eller App Store. Den här
// CAPBridgeViewController läser kvittot och sätter window.STATS8_KANAL innan spelet laddas, så att
// TestFlight-testare och App Review inte räknas som App Store-spelare. SceneDelegate använder den som rotvy.
class Stats8Brygga: CAPBridgeViewController {
    override func capacitorDidLoad() {
        let kanal = Bundle.main.appStoreReceiptURL?.lastPathComponent == "sandboxReceipt" ? "testflight" : "appstore"
        webView?.configuration.userContentController.addUserScript(WKUserScript(
            source: "window.STATS8_KANAL='\(kanal)';", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }
}
