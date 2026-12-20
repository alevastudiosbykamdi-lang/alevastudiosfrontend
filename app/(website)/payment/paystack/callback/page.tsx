"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

function PaystackCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference") || searchParams.get("trxref");

  useEffect(() => {
    if (!reference) return;

    // The studio flow has no callback consumer, so all Paystack references
    // use the shared success verifier as the callback fallback.
    const destination = `/shared-service/payment/success?reference=${encodeURIComponent(reference)}`;
    router.replace(destination);
  }, [reference, router]);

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
