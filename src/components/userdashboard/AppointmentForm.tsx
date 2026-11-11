"use client";

import { useState } from "react";
import { format } from "date-fns";
import styled from "styled-components";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

import {
  LoaderCircle,
  Droplet,
  Clock,
  CalendarCheck,
  Info,
  CheckCircle2,
  PhoneCall,
  Mail,
} from "lucide-react";

import {
  CreateAppointment,
  useAppointments,
  useLatestAppointment,
} from "@/hooks/appointment";

interface Props {
  userId: string;
}

const AppointmentForm = ({ userId }: Props) => {
  const [date, setDate] = useState<Date | undefined>();
  const [bookedDate, setBookedDate] = useState<Date | undefined>();
  const [openDialog, setOpenDialog] = useState(false);

  const mutation = CreateAppointment();
  const { data: latest } = useLatestAppointment(userId);
  const { data: appointments } = useAppointments(userId);

  // Show only an appointment date that has passed; upcoming bookings are not donations yet.
  const today = format(new Date(), "yyyy-MM-dd");
  const lastDonation = appointments
    ?.filter((appointment: any) => appointment.donation_date < today)
    .sort((a: any, b: any) =>
      b.donation_date.localeCompare(a.donation_date),
    )[0];

  // Set minDate to the next eligible date, or today if they have never donated
  const minDate = latest?.next_eligibility_date
    ? new Date(latest.next_eligibility_date)
    : new Date();

  // Strip the time from today so they can book today if eligible
  minDate.setHours(0, 0, 0, 0);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!date) return;

    mutation.mutate(
      {
        user_id: userId,
        donation_date: format(date, "yyyy-MM-dd"),
      },
      {
        onSuccess: () => {
          setBookedDate(date); // Save the date
          setDate(undefined); // Reset the calendar input
          setOpenDialog(true); // Open the success dialog
        },
      },
    );
  };

  return (
    <div className="space-y-8 max-w-3xl mx-auto p-4 md:p-6 bg-white rounded-2xl shadow-sm border border-gray-100">
      {/* Header section */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Droplet className="w-6 h-6 text-red-600" fill="currentColor" />
          Donation Hub
        </h2>
        <p className="text-gray-500 mt-1">
          Manage your blood donation schedule and eligibility.
        </p>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Last Donation Card */}
        <div className="p-6 border border-gray-100 rounded-xl bg-gradient-to-br from-white to-gray-50 shadow-sm flex flex-col justify-center">
          <div className="flex items-center gap-2 text-sm text-gray-500 font-medium mb-2">
            <Clock className="w-4 h-4 text-gray-400" />
            Last Donation
          </div>
          <h3 className="text-2xl font-bold text-gray-900">
            {lastDonation?.donation_date
              ? format(
                new Date(`${lastDonation.donation_date}T00:00:00`),
                "MMM dd, yyyy",
              )
              : "No history"}
          </h3>
        </div>

        {/* Next Eligible Card */}
        <div className="p-6 border border-red-100 rounded-xl bg-gradient-to-br from-red-50/50 to-white shadow-sm flex flex-col justify-center">
          <div className="flex items-center gap-2 text-sm text-red-600 font-medium mb-2">
            <CalendarCheck className="w-4 h-4" />
            Next Eligible Date
          </div>
          <h3 className="text-2xl font-bold text-red-600">
            {latest?.next_eligibility_date
              ? format(new Date(latest.next_eligibility_date), "MMM dd, yyyy")
              : "Eligible right now"}
          </h3>
        </div>
      </div>

      {/* Warning/Info Banner */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-50 border border-blue-100 text-sm text-blue-800">
        <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <strong>Health Reminder:</strong> Donors are safely eligible to donate
          blood again after a <strong>90 day</strong> recovery period. Please
          ensure you are feeling healthy, hydrated, and well-rested before your
          next appointment.
        </div>
      </div>

      {/* Booking Section */}
      <form onSubmit={handleSubmit} className="pt-4 border-t border-gray-100">
        <h3 className="text-lg font-bold text-gray-900 mb-4">
          Book Your Next Appointment
        </h3>

        <div className="flex flex-col sm:flex-row gap-4">
          <Popover>
            <PopoverTrigger asChild>
              <div>
                <StyledWrapper>
                  <button className="button">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width={22}
                      height={22}
                      fill="none"
                      className="svg-icon"
                    >
                      <g strokeWidth={2} strokeLinecap="round" stroke="#fff">
                        <rect y={5} x={4} width={16} rx={2} height={16} />
                        <path d="m8 3v4" />
                        <path d="m16 3v4" />
                        <path d="m4 11h16" />
                      </g>
                    </svg>

                    <span className="label">
                      {date ? format(date, "PPP") : "Select a donation date"}
                    </span>
                  </button>
                </StyledWrapper>
              </div>
            </PopoverTrigger>

            <PopoverContent className="w-auto p-0 rounded-xl" align="start">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                disabled={(date) => date < minDate}
                initialFocus
                className="p-3"
              />
            </PopoverContent>
          </Popover>

          {/* Book Button */}
          <Button
            type="submit"
            className="h-12 px-8 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold shadow-md shadow-red-600/20 transition-all sm:w-auto w-full"
            disabled={mutation.isPending || !date}
          >
            {mutation.isPending ? (
              <LoaderCircle className="animate-spin h-5 w-5 mx-auto" />
            ) : (
              "Confirm Booking"
            )}
          </Button>
        </div>
      </form>

      {/* Success Dialog (The "Ticket") */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="max-w-md overflow-hidden rounded-3xl border-0 p-0 shadow-2xl">
          <div className="relative overflow-hidden bg-gradient-to-br from-emerald-600 to-green-500 px-6 pb-8 pt-9 text-center text-white">
            <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-white/10" />
            <div className="absolute -bottom-24 -left-10 h-44 w-44 rounded-full bg-white/10" />
            <div className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/30 shadow-lg">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <DialogTitle className="relative text-2xl font-bold tracking-tight text-white">
              Booking Confirmed
            </DialogTitle>
            <p className="relative mt-2 text-sm text-green-50">
              Thanks for taking a step toward saving a life.
            </p>
          </div>

          <div className="space-y-6 bg-white p-6 sm:p-7">
            <div className="rounded-2xl border border-green-100 bg-green-50/70 p-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-green-600 shadow-sm">
                  <CalendarCheck className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-green-700">
                    Appointment date
                  </p>
                  <p className="mt-1 text-lg font-bold text-gray-900">
                    {bookedDate ? format(bookedDate, "EEEE, MMMM do, yyyy") : ""}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 text-red-600">
                  <Info className="h-4 w-4" />
                </span>
                Before you arrive
              </p>
              <ul className="space-y-2.5 pl-2 text-sm text-gray-600">
                <li className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />Eat a healthy, iron-rich meal.</li>
                <li className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />Drink extra water and arrive well-rested.</li>
                <li className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />Bring a valid photo ID.</li>
              </ul>
            </div>

            <div className="grid grid-cols-1 gap-2 border-t border-gray-100 pt-4 sm:grid-cols-2">
              <a href="tel:+919876543210" className="flex items-center gap-3 rounded-xl border border-gray-100 p-3 transition hover:bg-gray-50">
                <PhoneCall className="h-4 w-4 shrink-0 text-gray-400" />
                <span className="min-w-0">
                  <span className="block text-xs text-gray-500">Call support</span>
                  <span className="block truncate text-sm font-semibold text-gray-900">+91 98765 43210</span>
                </span>
              </a>
              <a href="mailto:support@bloodneed.com" className="flex items-center gap-3 rounded-xl border border-gray-100 p-3 transition hover:bg-gray-50">
                <Mail className="h-4 w-4 shrink-0 text-gray-400" />
                <span className="min-w-0">
                  <span className="block text-xs text-gray-500">Email support</span>
                  <span className="block break-all text-sm font-semibold text-gray-900">support@bloodneed.com</span>
                </span>
              </a>
            </div>

            <Button
              className="h-12 w-full rounded-xl bg-gray-900 font-semibold text-white shadow-sm transition hover:bg-gray-800"
              onClick={() => setOpenDialog(false)}
            >
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AppointmentForm;

// this is date picker style univers.io

const StyledWrapper = styled.div`
  .button {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 16px;
    height: 48px;
    width: 100%;
    border: none;
    background: #ff342b;
    border-radius: 14px;
    cursor: pointer;
    justify-content: flex-start;
  }

  .label {
    font-size: 15px;
    color: #fff;
    font-weight: 500;
    letter-spacing: 0.5px;
  }

  .svg-icon {
    transition: 0.3s;
  }

  .button:hover {
    background: #e52e26;
  }

  .button:hover .svg-icon {
    animation: slope 0.6s linear infinite;
  }

  @keyframes slope {
    50% {
      transform: rotate(10deg);
    }
  }
`;
