
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/src/components/ui/popover";
import {
  CircleUser,
  LogIn,
  RotateCcwClock,
  User,
  LayoutDashboard,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import LoginModal from "./modals/LoginModal";
import Link from "next/link";
import { logout as logoutSession } from "@/lib/auth-storage";
import { useAuth } from "@/src/providers/query-provider";
import { useGetAuth } from "@/src/api/features/auth";

interface isScrolled {
  scrolled: boolean;
}

const UserPop = ({ scrolled }: isScrolled) => {
  const { isAuthenticated: authenticated } = useAuth();
  const [openCheckoutModal, setOpenCheckoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [referralCode, setReferralCode] = useState<string | undefined>();
  const queryClient = useQueryClient();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const code = params.get("ref");
    if (code) {
      setReferralCode(code);
    }

    if (params.get("auth") !== "login") return;

    setOpenCheckoutModal(true);
    params.delete("auth");

    const query = params.toString();

    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
    );
  }, []);

  const { data, isLoading } = useGetAuth(authenticated);

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logoutSession();
      queryClient.clear();
      window.location.href = "/?auth=login";
    } catch {
      toast.error(
        "We couldn't sign you out. Please check your connection and try again.",
      );
      setLoggingOut(false);
    }
  };

  return (
    <>
      <Popover>
        <PopoverTrigger className="cursor-pointer">
          <CircleUser size={20} color={scrolled ? "black" : "white"} />
        </PopoverTrigger>

        <PopoverContent
          align="end"
          sideOffset={12}
          className="w-[280px] rounded-2xl border border-black/10 bg-white p-0 shadow-xl"
        >
          {authenticated ? (
            <div>
              <div className="border-b px-5 py-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black text-white">
                    <User size={20} />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-black">
                      {isLoading ? "Loading..." : data?.fullName}
                    </p>

                    <p className="truncate text-xs text-gray-500">
                      {data?.email}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-2">
                <button
                  onClick={() => (window.location.href = "/history")}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-1.5 text-sm text-gray-700 transition hover:bg-gray-100"
                >
                  <RotateCcwClock size={18} />
                  History
                </button>

                <Link
                  href="/dashboard"
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-1.5 text-sm text-gray-700 transition hover:bg-gray-100"
                >
                  <LayoutDashboard size={18} />
                  Dashboard
                </Link>

                <button
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-1.5 text-sm text-red-500 transition hover:bg-red-50"
                >
                  <LogIn size={18} />
                  {loggingOut ? "Signing out..." : "Logout"}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-5">
              <div className="mb-5">
                <h3 className="text-base font-semibold text-black">
                  Welcome back
                </h3>

                <p className="mt-1 text-xs leading-5 text-gray-500">
                  Sign in to access your account and continue shopping.
                </p>
              </div>

              <button
                onClick={() => setOpenCheckoutModal(true)}
                className="w-full rounded-full bg-black py-3 text-sm font-medium text-white transition hover:bg-gray-800"
              >
                Login
              </button>
            </div>
          )}
        </PopoverContent>
      </Popover>

      <LoginModal
        open={openCheckoutModal}
        onOpenChange={setOpenCheckoutModal}
        referralCode={referralCode}
      />
    </>
  );
};

export default UserPop;
