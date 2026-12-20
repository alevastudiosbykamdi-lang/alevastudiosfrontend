import { redirect } from "next/navigation";

export default function SharedTransferPage() {
  redirect("/shared-service/payment/transfers");
}
