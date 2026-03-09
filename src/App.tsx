import { useState, useRef } from "react";
import jsQR from "jsqr";
import { OpenID4VPVerification } from "@mosip/react-inji-verify-sdk";

const HIDDEN_STYLE: React.CSSProperties = {
  position: "absolute",
  left: "-9999px",
  top: 0,
  width: 1,
  height: 1,
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  pointerEvents: "none",
};

function App() {
  const [deepLink, setDeepLink] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const hiddenContainerRef = useRef<HTMLDivElement>(null);

  const handleSuccess = (result: unknown) => {
    console.log("Verification result:", result);
  };
  const handleError = (error: unknown) => {
    console.log("Error:", error);
  };

  const waitForQR = (container: HTMLElement | null) => {
    return new Promise<string | null>((resolve) => {
      let attempts = 0;
      const interval = setInterval(() => {
        attempts++;
        const root = container ?? document;
        const canvas = root.querySelector("canvas") as HTMLCanvasElement | null;
        const img = root.querySelector("img") as HTMLImageElement | null;

        if (canvas) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const decoded = jsQR(imageData.data, canvas.width, canvas.height);
            if (decoded) {
              clearInterval(interval);
              resolve(decoded.data);
              return;
            }
          }
        }
        if (img && img.complete && img.naturalWidth > 0) {
          const tempCanvas = document.createElement("canvas");
          const ctx = tempCanvas.getContext("2d");
          tempCanvas.width = img.naturalWidth;
          tempCanvas.height = img.naturalHeight;
          ctx?.drawImage(img, 0, 0);
          const imageData = ctx?.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
          if (imageData) {
            const decoded = jsQR(imageData.data, tempCanvas.width, tempCanvas.height);
            if (decoded) {
              clearInterval(interval);
              resolve(decoded.data);
              return;
            }
          }
        }
        if (attempts > 50) {
          clearInterval(interval);
          resolve(null);
        }
      }, 100);
    });
  };

  const openWallet = async () => {
    triggerRef.current?.click();
    const link = await waitForQR(hiddenContainerRef.current);
    if (!link) {
      alert("QR could not be generated. Please try again.");
      return;
    }
    console.log("Extracted deep link:", link);
    setDeepLink(link);
    // Small delay so the UI can render the extracted link before navigation
    setTimeout(() => {
      window.location.href = link;
    }, 500);
  };

  return (
    <div style={{ padding: "40px", fontFamily: "Arial" }}>
      <h2>INJI Verify Demo</h2>

      {/* Visible Generate QR button + QR for manual flow */}
      <OpenID4VPVerification
        verifyServiceUrl="http://localhost:8080/v1/verify"
        presentationDefinitionId="c4822b58-7fb4-454e-b827-f8758fe27f9a"
        clientId="did:web:injiverify.collab.mosip.net:v1:verify"
        onVPProcessed={handleSuccess}
        onQrCodeExpired={() => alert("QR expired")}
        onError={handleError}
        triggerElement={<button type="button">Generate QR Code</button>}
      />

      <br />
      <br />

      {/* Hidden instance used only for Open Wallet auto-flow */}
      <div ref={hiddenContainerRef} style={HIDDEN_STYLE} aria-hidden="true">
        <OpenID4VPVerification
          verifyServiceUrl="http://localhost:8080/v1/verify"
          presentationDefinitionId="c4822b58-7fb4-454e-b827-f8758fe27f9a"
          clientId="did:web:injiverify.collab.mosip.net:v1:verify"
          onVPProcessed={handleSuccess}
          onQrCodeExpired={() => alert("QR expired")}
          onError={handleError}
          triggerElement={<button ref={triggerRef} type="button">Generate QR Code</button>}
        />
      </div>

      <button type="button" onClick={openWallet}>
        Open Wallet
      </button>

      <br /><br />
      <div>
        <b>Extracted Deep Link:</b>
        <div>{deepLink ?? "—"}</div>
      </div>
    </div>
  );
}
export default App;