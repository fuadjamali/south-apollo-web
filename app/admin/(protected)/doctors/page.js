import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import DoctorsApiForm from "@/components/DoctorsApiForm";
import { getDoctorDirectory } from "@/lib/doctorDirectory";
import { getJafzbizConnection, getJafzbizForm } from "@/lib/jafzbizSettings";
import { jafzbizDirectory } from "@/lib/jafzbiz";
import { bookingApiBase, summarise } from "@/lib/jafzbizRules";
import { checkBookingAccess } from "@/lib/jafzbizBookingCheck";

export const dynamic = "force-dynamic";

// Content > Doctors. The doctors are kept in JafzBiz: all this page holds is how to reach it.
export default async function AdminDoctorsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/admin/login");

  const [form, connection, directory] = await Promise.all([getJafzbizForm(), getJafzbizConnection(), getDoctorDirectory()]);

  // What the panels show, worked out here so that neither the key nor the whole list is sent to the browser.
  let live = null;
  if (directory.status === "ready") {
    const { data } = await jafzbizDirectory(connection);
    if (data) {
      live = {
        ...summarise(data),
        checkedAt: data.at,
        booking: await checkBookingAccess(bookingApiBase(connection.url, data.clinic), await headers()),
      };
    }
  }

  return (
    <div className="w-full max-w-5xl">
      <h1 className="text-xl font-bold text-foreground">Doctors</h1>
      <p className="mt-1 text-sm text-muted">
        Doctors come from JafzBiz. Add or change them there; this website keeps no doctor records.
      </p>
      <DoctorsApiForm form={form} status={directory.status} problem={directory.problem} live={live} />
    </div>
  );
}
