import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboardIcon,
  ListCollapseIcon,
  ListIcon,
  LogOutIcon,
  PlusSquareIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { assets } from "./../../assets/assets";
import { useAppContext } from "./../../context/AppContext";

const AdminSidebar = () => {
  const { user, logout } = useAppContext();

  const adminNavlinks = [
    { name: "Dashboard", path: "/admin", icon: LayoutDashboardIcon },
    { name: "Add Shows", path: "/admin/add-shows", icon: PlusSquareIcon },
    { name: "List Shows", path: "/admin/list-shows", icon: ListIcon },
    {
      name: "List Bookings",
      path: "/admin/list-bookings",
      icon: ListCollapseIcon,
    },
  ];

  const displayName = user?.name || "Admin";
  const displayEmail = user?.email || "";
  const avatar = user?.image || assets.profile;

  return (
    <aside className="h-[calc(100vh-64px)] flex flex-col justify-between w-16 md:w-64 shrink-0 border-r border-gray-300/20 bg-white/[0.02] py-6 text-sm select-none">
      <div>

        {/* Navigation Links */}
        <nav className="flex flex-col gap-1 px-2 md:px-3">
          {adminNavlinks.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === "/admin"}
                title={link.name}
                className={({ isActive }) =>
                  `relative flex items-center max-md:justify-center gap-3 w-full px-3 md:px-4 py-2.5 rounded-lg transition-all ${
                    isActive
                      ? "bg-primary/15 text-primary font-medium"
                      : "text-gray-400 hover:bg-white/5 hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className="w-5 h-5 shrink-0" />
                    <span className="max-md:hidden truncate">{link.name}</span>
                    {isActive && (
                      <span className=" right-0 absolute bg-primary" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

    </aside>
  );
};

export default AdminSidebar;
