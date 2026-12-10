import React from "react";
import { Link } from "react-router-dom";
import BrandLogo from "./BrandLogo";

const FOOTER_LINKS = [
  { to: "/movies", label: "Now showing" },
  { to: "/upcoming", label: "Upcoming" },
  { to: "/releases", label: "Releases" },
  { to: "/my-bookings", label: "My bookings" },
];

const linkClass =
  "text-gray-400 hover:text-white transition-colors rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam";

const Footer = () => {
  return (
    <footer className="px-4 sm:px-8 md:px-16 lg:px-36 mt-20 w-full border-t border-white/10 pt-12">
      <div className="flex flex-col md:flex-row justify-between gap-10 pb-12">
        <div className="md:max-w-sm">
          <Link to="/" onClick={() => scrollTo(0, 0)} aria-label="TicketShow home" className="inline-block rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-beam">
            <BrandLogo />
          </Link>
          <p className="mt-5 text-sm text-gray-400 leading-relaxed">
            Choose a film, pick your exact seat on the map, and get your ticket by email
            as soon as you pay.
          </p>
        </div>

        <div className="flex gap-16 md:gap-24">
          <nav aria-labelledby="footer-browse">
            <h2 id="footer-browse" className="text-sm font-medium text-white mb-4">
              Browse
            </h2>
            <ul className="text-sm space-y-2.5">
              {FOOTER_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} onClick={() => scrollTo(0, 0)} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h2 className="text-sm font-medium text-white mb-4">Help with a booking</h2>
            <ul className="text-sm space-y-2.5">
              <li>
                <a href="tel:+918445053254" className={linkClass}>
                  +91 84450 53254
                </a>
              </li>
              <li>
                <a href="mailto:shivamprajapati.code@gmail.com" className={`${linkClass} break-all`}>
                  shivamprajapati.code@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <p className="py-5 border-t border-white/10 text-sm text-gray-500">
        © {new Date().getFullYear()} TicketShow
      </p>
    </footer>
  );
};

export default Footer;
