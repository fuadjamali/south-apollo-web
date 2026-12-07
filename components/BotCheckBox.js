"use client";

import { useEffect, useRef } from "react";

// Cloudflare Turnstile ("are you a person"). JafzBiz says whether it wants it and gives the public key. Its script is
// loaded only on the booking form and only then. The key must also allow this website's address in Cloudflare.
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

// Give it a new `key` to ask again (a token can be used once). onToken(null) = there is no usable token.
export default function BotCheckBox({ siteKey, onToken }) {
  const box = useRef(null);

  useEffect(() => {
    let id;
    let gone = false;
    const draw = () => {
      const turnstile = window.turnstile;
      if (gone || !turnstile || !box.current || id !== undefined) return;
      id = turnstile.render(box.current, {
        sitekey: siteKey,
        callback: onToken,
        "expired-callback": () => onToken(null),
        "error-callback": () => onToken(null),
      });
    };
    let script = document.querySelector(`script[src="${SCRIPT}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = SCRIPT;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", draw);
    draw();
    return () => {
      gone = true;
      script.removeEventListener("load", draw);
      if (id !== undefined) window.turnstile?.remove(id);
    };
  }, [siteKey, onToken]);

  return <div ref={box} />;
}
