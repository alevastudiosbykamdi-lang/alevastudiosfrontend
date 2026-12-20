"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

function PaystackCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference") || searchParams.get("trxref");
  const isServicePayment = reference?.startsWith("ALEVA-SERVICE-PAY-") ?? false;
  const isStudioPayment = reference?.startsWith("ALEVA-STUDIO-") ?? false;

  useEffect(() => {
    if (!reference || (!isServicePayment && !isStudioPayment)) return;

    const encodedReference = encodeURIComponent(reference);
    const destination = isServicePayment
      ? `/shared-service/payment/success?reference=${encodedReference}`
      : `/booking/payment/success?reference=${encodedReference}`;
    router.replace(destination);
  }, [isServicePayment, isStudioPayment, reference, router]);

  if (!reference) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f0e8] px-4">
        <section className="max-w-md text-center">
          <h1 className="font-serif text-3xl text-[#29251f]">Payment reference missing</h1>
          <p className="mt-3 text-sm leading-6 text-[#29251f]/65">
            We couldn&apos;t find a payment reference to confirm.
          </p>
          <Link href="/services" className="mt-7 inline-flex rounded-lg bg-[#29251f] px-6 py-3 text-sm font-medium text-white hover:bg-[#9b654b]">
            Back to services
          </Link>
        </section>
      </main>
    );
  }

  if (!isServicePayment && !isStudioPayment) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f0e8] px-4">
        <section className="max-w-md text-center">
          <h1 className="font-serif text-3xl text-[#29251f]">We don&apos;t recognise this payment reference</h1>
          <p className="mt-3 text-sm leading-6 text-[#29251f]/65">
            Return to Aleva and check your booking payment status.
          </p>
          <Link href="/" className="mt-7 inline-flex rounded-lg bg-[#29251f] px-6 py-3 text-sm font-medium text-white hover:bg-[#9b654b]">
            Back to website
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f0e8] px-4">
      <div className="flex items-center gap-3 text-sm text-[#29251f]/70" role="status">
        <Loader2 className="h-5 w-5 animate-spin text-[#9b654b]" />
        Confirming your payment...
      </div>
    </main>
  );
}

export default function PaystackCallbackPage() {
  return (
    <Suspense fallback={
      <main className="flex min-h-screen items-center justify-center bg-[#f7f0e8] px-4">
        <div className="flex items-center gap-3 text-sm text-[#29251f]/70" role="status">
          <Loader2 className="h-5 w-5 animate-spin text-[#9b654b]" />
          Confirming your payment...
        </div>
      </main>
    }>
      <PaystackCallbackContent />
    </Suspense>
  );
}
