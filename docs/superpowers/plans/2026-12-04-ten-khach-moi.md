# Ghi tên khách mời — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Read the guest name from `?to=` in the link and show it on the cover, above the dashed line in the invitation, and prefilled in the RSVP form.

**Architecture:** One pure function `getGuestName(search)` in a new file `js/guest.js`. It is exported both to `window` (for the browser) and to `module.exports` (for Node tests). `js/main.js` calls it once at load and fills 3 places with `textContent`. CSS hides those places when there is no name.

**Tech Stack:** Vanilla HTML/CSS/JS, no build step. Tests use `node:test` (Node 16.20 is installed).

**Spec:** `docs/superpowers/specs/2026-12-04-ten-khach-moi-design.md`

## Global Constraints

- Query param name: `to`.
- Max name length: 60 characters, counted after trimming. Cut by code point so a Vietnamese character is never split.
- Insert the name with `textContent` only. Never use `innerHTML`.
- Cover line: "Kính gửi" in Montserrat, the name in Pinyon Script, white text with a shadow, centred above the envelope.
- Name in the invitation: Pinyon Script, directly above `.dash`.
- RSVP field `#f-name` is prefilled and stays editable.
- No name means the page looks exactly as it does now.
- Link format for the README: `="https://demo.tc626.workers.dev/?to="&ENCODEURL(A2)`
- `#noi-dung` must still work together with `?to=`.

## Review Focus

1. Name containing `&` or `+`, for example "Anh Minh & gia đình". It must decode to the literal `&`. A `+` sent by another encoder means a space. Test in Task 1.
2. Name with HTML such as `<img src=x onerror=alert(1)>`. It must show as plain text and run nothing. Test in Task 1 (returns the raw string) plus the browser check in Task 2.
3. Long name (over 60 chars) on a 375px phone. It must be cut to 60 and wrap, with no horizontal scroll. Test in Task 1 plus the browser check in Task 2.
4. `?to=` empty or only spaces. Must behave as no name. Test in Task 1.
5. Bad percent-encoding such as `?to=%E0%A4%A`. Must not throw; treat as no name. Test in Task 1.

---

### Task 1: `getGuestName` with tests

**Files:**
- Create: `js/guest.js`
- Create: `tests/guest.test.js`

**Interfaces:**
- Produces: `getGuestName(search: string) -> string`. Returns `""` when there is no usable name. Available as `window.getGuestName` in the browser and as `require('../js/guest.js').getGuestName` in Node.

- [ ] **Step 1: Write the failing tests** in `tests/guest.test.js` (use `node:test` and `assert/strict`):
  - `getGuestName("?to=Anh%20Minh%20%26%20gia%20%C4%91%C3%ACnh")` → `"Anh Minh & gia đình"`
  - `getGuestName("?to=Ch%E1%BB%8B+Lan")` → `"Chị Lan"`
  - `getGuestName("")` → `""`
  - `getGuestName("?to=")` → `""`
  - `getGuestName("?to=%20%20")` → `""`
  - `getGuestName("?to=%E0%A4%A")` → `""` (must not throw)
  - `getGuestName("?to=" + encodeURIComponent("<b>x</b>"))` → `"<b>x</b>"`
  - `getGuestName("?to=" + encodeURIComponent("ệ".repeat(70)))`: result has length 60 and equals `"ệ".repeat(60)`

- [ ] **Step 2: Run and confirm failure**

  Run: `node --test tests/`. Expected: FAIL, "Cannot find module '../js/guest.js'".

- [ ] **Step 3: Implement `getGuestName(search)` in `js/guest.js`**
  - Wrap the file in an IIFE.
  - Use `URLSearchParams` inside try/catch. It already decodes `+` as a space. On a malformed sequence, return `""`.
  - Trim, then cut with `Array.from(s).slice(0, 60).join("")`.
  - Assign to `window.getGuestName` if `window` exists, and to `module.exports` if `module` exists.
  - Note: `URLSearchParams` in Node 16 and browsers may replace a malformed sequence instead of throwing. If the `%E0%A4%A` test then returns a string containing `�`, treat a result containing `�` as `""`.

- [ ] **Step 4: Run and confirm pass**

  Run: `node --test tests/`. Expected: all 8 pass.

- [ ] **Step 5: Commit** (only if the user asks; this project commits on request)

### Task 2: Show the name on the page, plus README

**Files:**
- Modify: `index.html`
  - Cover `<section id="cover">` (lines 24–30).
  - S2 `.when` block, between `.invite` and `.dash`.
  - Script tags at lines 166–167: add `js/guest.js` before `main.js`.
- Modify: `css/style.css`
  - Cover area near `.env-btn`.
  - S2 rules near `.invite` / `.dash` (lines 177–182).
- Modify: `js/main.js`, near the top, after `cfg`.
- Modify: `README.md`, new section "Link riêng cho từng khách".

**Interfaces:**
- Consumes: `window.getGuestName(location.search)` from Task 1.
- Produces these DOM hooks:
  - `#coverGuest`: a `<p class="cover-guest" hidden>` holding `<span class="cg-label">Kính gửi</span>` and `<span class="cg-name"></span>`.
  - `#inviteGuest`: a `<p class="ft f-script rv guest-name" hidden>` inside `.when`, placed right before `.dash`.

- [ ] **Step 1: Markup**

  Add the two elements above. In the cover, place `#coverGuest` after `#openBtn`, so the button stays the first focus target.

- [ ] **Step 2: CSS**
  - `.cover-guest`:
    - Absolute, centred horizontally, bottom edge just above the envelope top (`top: calc(50cqh - 311.3*var(--s))`).
    - White text with `text-shadow: 0 1px 8px rgba(0,0,0,.45)`.
    - `max-width: 90cqw`.
    - `.cg-label`: Montserrat, uppercase, `letter-spacing: .2em`, about 13px.
    - `.cg-name`: Pinyon Script, `clamp(26px, 4cqw, 44px)`.
  - `.guest-name`:
    - `--fs: 38; --min: 28px;`
    - `margin-top: calc(18 * var(--uf))`, `line-height: 1.25`, `overflow-wrap: anywhere`.
  - `.when.has-guest .dash`: `margin-top: calc(8 * var(--uf))`.
  - Hide `.cover-guest` together with the cover when `#cover.leaving` fades out (it is inside `#cover`, so this already happens; just verify).

- [ ] **Step 3: JS in `main.js`**
  - `var guest = window.getGuestName ? window.getGuestName(location.search) : "";`
  - If `guest` is set:
    - Set `textContent` of `.cg-name` and `#inviteGuest`.
    - Remove `hidden` from both elements.
    - Add `has-guest` to `.when`.
    - Set `nameEl.value = guest` inside the RSVP block.
  - After a successful RSVP submit, `form.reset()` clears the name. That is fine.

- [ ] **Step 4: Browser check** with preview `wedding` (port 5173):
  - `/?to=Anh%20Minh%20%26%20gia%20%C4%91%C3%ACnh` at 1440×900:
    - The cover shows "KÍNH GỬI / Anh Minh & gia đình" above the envelope.
    - After opening, the name sits above the dashed line and `#f-name` has the value.
    - No console errors.
  - Same link at 375×812:
    - Name readable and not overlapping the envelope.
    - `document.documentElement.scrollWidth === innerWidth`.
  - `/?to=` followed by 70 × "ệ" at 375×812: the name wraps, with no horizontal scroll.
  - `/?to=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E`:
    - The literal text shows.
    - `document.querySelectorAll('#inviteGuest img').length === 0`.
  - `/` with no param: neither element is visible, and the dash spacing is unchanged (`getComputedStyle(.dash).marginTop` same as before).
  - `/?to=Lan#noi-dung`: content opens directly and the name shows.

- [ ] **Step 5: README**

  Add a section "Link riêng cho từng khách" covering:
  - The Google Sheet layout: column A is the name, column B uses the formula.
  - The formula itself.
  - A note that the Zalo/Facebook preview image is the same for every link.

- [ ] **Step 6: Commit** (only if the user asks)
