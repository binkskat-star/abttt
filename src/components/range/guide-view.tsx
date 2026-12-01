import { useContext, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { InstallContext } from "@/components/range/install-context";
import { PageHeader } from "@/components/range/parts";

export function GuideView() {
  const install = useContext(InstallContext);
  return (
    <div className="mt-4 flex flex-col gap-4">
      <PageHeader title="Guide" subtitle="What this phone can actually do" />
      <section className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-base font-medium">Install on Android</h2>
        <p className="mt-2 text-sm text-muted">
          Range installs from Chrome onto your home screen. It is not a separate APK. A sideloaded file
          cannot add a marine radio the phone does not have, and Chrome is what can ask for Bluetooth, the
          microphone, and NFC.
        </p>
        <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-sm text-fg">
          <li>Open Range in Chrome on the phone.</li>
          <li>Use the browser menu, then Install app or Add to Home screen.</li>
          <li>Open it from the home screen. It runs full screen.</li>
          <li>Allow Bluetooth to add a real device, the mic for 25–33 kHz, and NFC to present a key.</li>
        </ol>
        {install.standalone ? (
          <p className="mt-3 text-sm text-ok">This copy is already installed.</p>
        ) : (
          <Button
            className="mt-4 h-12 w-full rounded-md"
            variant="primary"
            disabled={!install.prompt}
            onClick={() => void install.install()}
          >
            {install.prompt ? "Install" : "Install from the Chrome menu"}
          </Button>
        )}
      </section>

      <section className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-base font-medium">Bands</h2>
        <dl className="mt-3 flex flex-col gap-3 text-sm">
          <div>
            <dt className="font-medium">2.402–2.480 GHz · Bluetooth</dt>
            <dd className="text-muted">
              Real Bluetooth and BLE. Android Chrome can open a device chooser and connect. RSSI becomes
              distance with path loss, exponent 2.2, −59 dBm at one meter.
            </dd>
          </div>
          <div>
            <dt className="font-medium">25–33 kHz · ultrasonic</dt>
            <dd className="text-muted">
              Not a Bluetooth band. The mic meter watches 18–24 kHz, which is as high as a normal 48 kHz
              recording can go. 25–33 kHz is metered only if the stream is 96 kHz.
            </dd>
          </div>
          <div>
            <dt className="font-medium">156–162 MHz · marine VHF</dt>
            <dd className="text-muted">
              Channel 16 is 156.800 MHz, the distress and calling channel. This phone cannot receive it.
              The chart is a reference. Range does not transmit, and it will not place a distress call.
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-base font-medium">Hands-free unlock</h2>
        <p className="mt-2 text-sm text-muted">
          Save a device, then turn on hands-free. Bluetooth finds it. Two readings inside about 2 m unlock
          it. Three readings past about 8 m lock it again. A car key does the same approach over Bluetooth,
          then measures the exact distance with ultra-wideband. A website cannot open that radio, so Range
          uses the Bluetooth reading for the distance check. Add the device from Scan once, in Chrome on
          Android, or the phone cannot hear it from your pocket.
        </p>
      </section>

      <section className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-base font-medium">Locate, connect, lock</h2>
        <p className="mt-2 text-sm text-muted">
          Closer to the radar center means a stronger reading. Tap a dot or the icon on a card to connect.
          Lock and Unlock mark your key state on this phone. They do not remotely bolt a phone or speaker
          unless that device accepts your key. Saved keeps a locator bar and a short history.
        </p>
      </section>

      <section className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-base font-medium">Digital keys</h2>
        <p className="mt-2 text-sm text-muted">
          Issuing a key draws 256 random bits and seals them with AES-GCM under a wrapping key that is
          not extractable and stays in this browser. The screen shows a public id, the first eight bytes
          of a SHA-256 fingerprint. Bluetooth and NFC only carry that id. Ultra-wideband ranging is not
          available to a website, so hands-free distance comes from Bluetooth. NFC can write the public id
          to a tag in Android Chrome.
        </p>
      </section>

      <Details title="Pairing and bonding">
        <p>
          BLE pairing is how two devices create shared secret keys. The Security Manager Protocol does it
          after a connection exists.
        </p>
        <p className="mt-2">
          Pairing encrypts the current link. Bonding stores the keys, especially the long-term key and
          the identity resolving key, so the next connection can encrypt without the full ceremony. Every
          bond was paired. Not every pairing becomes a bond.
        </p>
      </Details>

      <Details title="Legacy pairing and LE Secure Connections">
        <p>Devices negotiate with the SC bit. If both sides support Secure Connections, that is used.</p>
        <div className="mt-3 grid gap-2">
          <Compare
            title="LE Legacy · Bluetooth 4.0 / 4.1"
            lines={[
              "Temporary key becomes a short-term key",
              "Weak against a passive listener, especially Just Works",
              "One side generates the long-term key and sends it",
              "No numeric comparison",
              "Tops out at security level 3",
            ]}
          />
          <Compare
            title="LE Secure Connections · Bluetooth 4.2+"
            lines={[
              "P-256 elliptic-curve Diffie-Hellman",
              "Both sides compute the long-term key; it is not sent",
              "Passive eavesdropping is not practical",
              "Numeric comparison is available",
              "Level 4 when the method also authenticates",
            ]}
          />
        </div>
      </Details>

      <Details title="Three phases">
        <ol className="flex list-decimal flex-col gap-2 pl-5">
          <li>
            Feature exchange, still in the clear. I/O capability, bonding, man-in-the-middle protection,
            Secure Connections, out-of-band data, key size (usually 16 bytes), and which keys to
            distribute.
          </li>
          <li>
            Authentication and key generation with the association method the capabilities picked. The
            link is then encrypted.
          </li>
          <li>
            Optional key distribution on the encrypted link. Identity key for private addresses, signing
            key, and on legacy pairing the long-term key. Stored if bonding was requested.
          </li>
        </ol>
      </Details>

      <Details title="Association methods">
        <ul className="flex flex-col gap-2">
          <li>
            <span className="font-medium text-fg">Just Works.</span> No real check of the peer. The link
            is encrypted. Secure Connections still uses elliptic-curve agreement, so a passive listener
            learns less, but an active attacker in the middle is not stopped.
          </li>
          <li>
            <span className="font-medium text-fg">Passkey entry.</span> A 6-digit number is shown on one
            side and typed on the other. Authenticated. Only about 20 bits. Stronger under Secure
            Connections than under legacy pairing.
          </li>
          <li>
            <span className="font-medium text-fg">Numeric comparison.</span> Secure Connections only. Both
            sides show a 6-digit number and you confirm they match. An active attacker cannot force both
            screens to agree.
          </li>
          <li>
            <span className="font-medium text-fg">Out of band.</span> The secret moves on a second path,
            such as NFC or a QR code. Only as strong as that path.
          </li>
        </ul>
      </Details>

      <Details title="Security levels">
        <ul className="flex flex-col gap-2">
          <li>Level 1 · no encryption and no authentication.</li>
          <li>Level 2 · encrypted, not authenticated. Typical of Just Works.</li>
          <li>Level 3 · authenticated legacy pairing with encryption.</li>
          <li>Level 4 · authenticated LE Secure Connections with encryption.</li>
        </ul>
        <p className="mt-2">
          A protected characteristic can demand a minimum level. Reading it is often what starts pairing.
          On Android the system shows the prompts and stores the bond. Resolvable private addresses depend
          on the identity key from bonding.
        </p>
      </Details>

      <Details title="What to avoid">
        <ul className="flex list-disc flex-col gap-2 pl-5">
          <li>Staying on legacy pairing when both sides can do Secure Connections.</li>
          <li>A passkey printed on the device or stuck at 000000.</li>
          <li>Just Works for anything you would mind an impostor reading.</li>
          <li>Treating this app’s Lock button as a remote deadbolt. It marks your key.</li>
        </ul>
      </Details>
    </div>
  );
}

function Details({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted">
      <summary className="cursor-pointer text-base font-medium text-fg">{title}</summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

function Compare({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="rounded-lg bg-bg px-3 py-3">
      <h3 className="text-sm font-medium text-fg">{title}</h3>
      <ul className="mt-2 flex flex-col gap-1">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
