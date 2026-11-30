// SERVER ONLY. The doctors the public pages show. They come from JafzBiz and from nowhere else.
//
// status: "ready"        - doctors, specialties and the body finder are filled in;
//         "off"          - not connected yet (Content > Doctors in the admin);
//         "unavailable"  - connected, but JafzBiz is not answering and nothing recent is held.
//
// Every doctor row has `page_url` (the doctor's own page) and `book_url` (the request form; null = call button only).

import { cache } from "react";
import { getJafzbizConnection } from "@/lib/jafzbizSettings";
import { jafzbizDirectory } from "@/lib/jafzbiz";
import { toBodyFinder, toDoctorRows, toSpecialtyRows } from "@/lib/jafzbizMap";
import { bookingApiBase, isTestSystem } from "@/lib/jafzbizRules";

function todayInDhaka() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());
}

const NOTHING = { doctors: [], specialties: [], finder: { areas: [], problems: [] }, clinic: null, bookingBase: null, takeRequests: false, testMode: false };

// `cache` makes one page render (its metadata and its content) read the same answer.
export const getDoctorDirectory = cache(async () => {
  const connection = await getJafzbizConnection();
  const { hideFromSearch } = connection;
  if (!connection.enabled) return { ...NOTHING, status: "off", hideFromSearch, problem: null };

  const { data, problem } = await jafzbizDirectory(connection, { refreshAfter: connection.refreshAfter });
  if (!data) return { ...NOTHING, status: "unavailable", hideFromSearch, problem };

  const bookingBase = bookingApiBase(connection.url, data.clinic);
  const takeRequests = connection.takeRequests && Boolean(bookingBase);
  const specialties = toSpecialtyRows(data.specialties);
  const doctors = toDoctorRows(data.doctors, specialties, todayInDhaka(), { takeRequests });
  return {
    status: "ready",
    problem,
    hideFromSearch,
    clinic: data.clinic,
    doctors,
    specialties,
    finder: toBodyFinder(data.finder, specialties),
    // Where a visitor's browser sends and checks requests: null while JafzBiz online booking is off.
    bookingBase,
    takeRequests,
    testMode: isTestSystem(data.environment),
    checkedAt: data.at,
  };
});

// The number to offer when a doctor has none of their own: the website's appointment line, else the clinic's in JafzBiz.
export const hotlineFor = (directory, checkupPage) => checkupPage?.hotline || directory.clinic?.bookingPhone || "";

// What the pages send to the browser: the rows without what only the server needs.
export function toPublicDirectory({ doctors, specialties, finder }) {
  return {
    // Only the days and times of the sessions and leave go along, for the day filter (lib/visitingDays.js).
    doctors: doctors.map(({ sessions, away, jafzbiz_url, updated_at, ...doctor }) => ({
      ...doctor,
      visiting: {
        sessions: sessions.map(({ day, start, end }) => ({ day, start, end })),
        away: away.map(({ from, to }) => ({ from, to })),
      },
    })),
    specialties,
    finder,
  };
}
