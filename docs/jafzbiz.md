# Doctors from JafzBiz

The website's doctors come from JafzBiz, the clinic's booking system, through its read-only Website API. The website keeps no doctor records: add and change doctors in JafzBiz only.

## Switching it on

In JafzBiz:

1. The Website API add-on is on for the clinic. The doctors are set up in Doctor Schedule, with **Show on website** on in Doctor Profile.
2. **Settings > Online Appointment > Website API**: switch it on and create a key (shown once). At most two keys work at a time.
3. For appointment requests: online booking is on (Settings > Online Appointment), and **Platform Admin > Domains** lists the website's address, for example `http://localhost:3000` or the live address. A saved list replaces the usual one, so keep the addresses already there.

On the website, **Content > Doctors**:

1. Paste the API address (ends `/api/public/v1`) and the key, then **Test connection**.
2. Tick **Show doctors on the website** and **Save**. No redeploy is needed.
3. **Take appointment requests on this website** adds the request form. Without it doctors show only the call button.
4. **Ask search engines not to list the doctor pages** is on at first. Untick it when the doctors are checked and the website is linked to the live JafzBiz.

While the JafzBiz in use is a test system (it says so itself), the request and status pages say **Test only: this does not book an appointment**.

The settings are kept in the website database (table `jafzbiz_settings`), the key encrypted with `NEXTAUTH_SECRET`. If that secret changes, paste the key again. On Vercel, Preview and Production use the same database, so they share these settings.

## What visitors get

- Find a Doctor with search and the clinic's body finder, the home page teaser and the chat helper, with visiting days, times and rooms as JafzBiz has them.
- A page for each doctor (`/doctors/<name>`) and specialty (`/specialties/<name>`), with search engine data.
- **Book appointment** or **Request appointment** (`/doctors/<name>/book`), as the doctor is set in JafzBiz. The visitor's browser sends straight to JafzBiz; patient details never pass through the website.
  - The button under the form follows the chosen session: **Book and get serial** (booked at once, the serial is shown) or **Send request** (the clinic desk books it there). A doctor set to instant can have a session that is request only (**Instant places full · Request**). The website sends `instant: true` only with the first button. If JafzBiz answers `instant_unavailable`, nothing was saved and the visitor must press **Send request** themselves.
  - A session whose online booking has closed says **Call us**.
  - **More** in Find a Doctor has an **Instant booking** filter when any doctor has it.
  - JafzBiz's "are you a person" check is shown when JafzBiz asks for it. Before it is switched on there, the Cloudflare key must allow this website's addresses.
- `/doctors/request-status`: a request or booking is looked up with its reference and mobile number. **On hold** means the clinic cancelled that session.
- A JafzBiz that does not have instant booking yet sends no `bookingMode`: every doctor is then request only.
- The old address `/doctors/book?doctor=<number>` goes to Find a Doctor.

## When JafzBiz does not answer

Answers are reused for 5 minutes (**Get latest now** asks at once). If a new check fails, the last good answer is used for up to a day, and JafzBiz is asked again after a minute. If the key is refused (revoked, or the API switched off) it is dropped at once. The answer is held in the server's memory only, so a newly started server has none until its first good answer. With nothing usable, or with the connection off, the doctor pages say **Our doctor list is not available just now** with the number to call, and the home page leaves the doctors out.

## The old doctor data

The tables `doctors`, `doctor_specialties` and `doctor_appointments`, the photos in `public/images/doctors` and `scripts/import-doctors.js` are no longer used by the site. They have not been deleted. The admin pages for them are gone, so look for unanswered rows in `doctor_appointments` before the new code goes live.

## Code

| File | Does |
|---|---|
| `lib/jafzbiz.js` | calls the API (server only), holds the last answer in memory |
| `lib/jafzbizRules.js`, `lib/jafzbizSettings.js`, `lib/secretBox.js` | the connection settings and the encrypted key |
| `lib/jafzbizMap.js`, `lib/doctorSearch.js` | the doctor rows, the body finder and the search |
| `lib/doctorDirectory.js` | what the public pages get |
| `lib/bookingBrowser.js`, `lib/bookingChoice.js`, `components/BookingRequestForm.js`, `components/BotCheckBox.js`, `components/RequestStatusForm.js` | bookings and requests, sent from the visitor's browser |
| `app/admin/(protected)/doctors`, `components/DoctorsApiForm.js`, `lib/jafzbizBookingCheck.js` | Content > Doctors |

Tests: `node --test scripts/jafzbiz-map.test.mjs scripts/jafzbiz-cache.test.mjs scripts/booking-choice.test.mjs`
