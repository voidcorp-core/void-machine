---
name: void-install-prompt-ux
description: Offer installation when it helps the user. Detect browser capability, respect dismissal, handle prompt failures and distinguish installation from standalone-window detection.
---

# install-prompt-ux

Use when offering installation for an application with a concrete user benefit. Choose timing and placement from the user's task, not universal visit counts or delays.

Detect the installation capability actually available. beforeinstallprompt is not universal; manual installation and a programmable prompt are different surfaces. A service-worker readiness promise is not a universal prerequisite for showing installation help.

If the browser supplies a prompt event, retain that instance and invoke prompt only from a user action. Consume each instance once. Prevent overlapping requests and handle rejection and the reported choice. A product cooldown does not force the browser to issue another event.

Respect dismissal and unavailable storage. Do not equate an accepted prompt with navigation to a standalone window. Standalone display detection describes the current window, not every installation on the device.

Verify the affected UI states with the project's tests, and check the actual supported browser when installation behavior matters. A simulated prompt event proves only the component's handling, not browser installability. Do not make natural prompt emission a deterministic CI gate or use the retired Lighthouse PWA audit.

Compose with `void-accessibility` for the control and `void-manifest-checklist` for served metadata. Keep browser-specific help current instead of copying another prompt component here.

Source provenance and version limits: see `.source`.
