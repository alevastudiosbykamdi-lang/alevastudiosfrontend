import SharedServiceBookings from "../SharedServices";

interface MakeupBookingsPageProps {
  type: "makeup" | "videography" | "rentals";
}

export default function MakeupBookingsPage({
  type,
}: MakeupBookingsPageProps) {
  return <SharedServiceBookings type={type} />;
}