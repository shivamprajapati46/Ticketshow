import React from "react";
import { Link } from "react-router-dom";
import BrandLogo from "./BrandLogo";

const Footer = () => {
  return (
    <footer className="px-6 md:px-16 mt-20 lg:px-36 w-full text-gray-300 border-t border-white/10 pt-12 bg-white/[0.01]">
      <div className="flex flex-col md:flex-row justify-between w-full gap-10 border-b border-white/10 pb-12">
        <div className="md:max-w-96">
          <Link to="/" onClick={() => scrollTo(0, 0)}>
            <BrandLogo />
          </Link>
          <p className="mt-5 text-sm text-gray-400 leading-relaxed">
            Your one-stop destination for booking movie tickets at your favorite
            theaters. Enjoy seamless booking, latest releases, and exclusive
            offers on TicketShow.
          </p>
        </div>

        <div className="flex-1 flex items-start md:justify-end gap-16 md:gap-32">
          <div>
            <h2 className="font-semibold text-white mb-4">Company</h2>
            <ul className="text-sm space-y-2.5 text-gray-400">
              <li>
                <Link to="/" className="hover:text-primary transition">Home</Link>
              </li>
              <li>
                <Link to="/movies" className="hover:text-primary transition">Movies</Link>
              </li>
              <li>
                <Link to="/upcoming" className="hover:text-primary transition">Upcoming</Link>
              </li>
              <li>
                <Link to="/releases" className="hover:text-primary transition">Releases</Link>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="font-semibold text-white mb-4">Get in touch</h2>
            <div className="text-sm space-y-2.5 text-gray-400">
              <p>+91-234-567-8970</p>
              <p>shivamprajapati.code@gmail.com</p>
            </div>
          </div>
        </div>
      </div>

      <p className="py-5 text-center text-xs sm:text-sm text-gray-500">
        Copyright {new Date().getFullYear()} &copy; TicketShow. All Rights Reserved.
      </p>
    </footer>
  );
};

export default Footer;
