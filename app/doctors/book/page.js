import { redirect } from "next/navigation";

// The old request form's address (/doctors/book?doctor=<number>), still in shared links and search results. Its numbers
// belonged to this website's own doctor list, so they lead to Find a Doctor.
export default function OldBookingAddress() {
  redirect("/doctors");
}
