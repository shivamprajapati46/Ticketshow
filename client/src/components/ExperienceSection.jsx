import React from "react";
import { useNavigate } from "react-router-dom";

const BOOKING_STEPS = [
  {
    title: "Choose a film and a showtime",
    body: "Pick a date and time that works for you.",
  },
  {
    title: "Pick your seats on the map",
    body: "Silver rows A–C sit nearest the screen, Gold D–G in the middle, Platinum H–J at the back.",
  },
  {
    title: "Pay while your seats are held",
    body: "Your seats are kept for you for 10 minutes, so nobody takes them mid-checkout.",
  },
  {
    title: "Get your ticket by email",
    body: "Your ticket arrives as soon as payment goes through. You'll also find it in My Bookings.",
  },
];

const ExperienceSection = () => {
  const navigate = useNavigate();

  return (
    <section className="px-4 sm:px-8 md:px-16 lg:px-36 pt-20 pb-28">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4">
          <h2 className="font-marquee text-4xl sm:text-5xl font-bold leading-none text-white">
            From the couch to row J in four steps
          </h2>
          <button
            type="button"
            onClick={() => {
              navigate("/movies");
              scrollTo(0, 0);
            }}
            className="mt-8 px-7 py-3 rounded-full bg-primary hover:bg-primary-dull text-on-accent font-medium transition cursor-pointer active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam"
          >
            Browse movies
          </button>
        </div>

        <ol className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-10">
          {BOOKING_STEPS.map((step, index) => (
            <li key={step.title} className="flex gap-5">
              <span className="font-marquee text-5xl font-extrabold leading-none text-white/20 tabular-nums">
                {index + 1}
              </span>
              <div>
                <h3 className="text-lg font-medium text-white">{step.title}</h3>
                <p className="mt-1.5 text-gray-400 leading-relaxed max-w-sm">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

export default ExperienceSection;
