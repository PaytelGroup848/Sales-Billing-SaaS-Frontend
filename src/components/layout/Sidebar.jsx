import { NavLink, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  Users,
  FileText,
  X,
  UserRoundCheck,
  CloudSync,
  AlertTriangle,
  Building2,
  ScrollText,
  ChevronDown,
  UserX,
  Package,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";

const SUPPORT_PHONE = "9311472355";
const WHATSAPP_NUMBER = `91${SUPPORT_PHONE}`;
const SUPPORT_MESSAGE =
  "Hi, I need support regarding CtrlBooks billing software. Please help me.";

export const Sidebar = ({ isOpen, isCollapsed, onClose }) => {
  const { user } = useAuth();
  const location = useLocation();
  const sidebarNavRef = useRef(null);

  const [openMenus, setOpenMenus] = useState({});

  // Save sidebar scroll position
  const saveSidebarScroll = () => {
    if (!sidebarNavRef.current) return;

    const key = `${user?.role ?? "guest"}-sidebar-scroll`;

    sessionStorage.setItem(key, String(sidebarNavRef.current.scrollTop));
  };

  useEffect(() => {
    if (!sidebarNavRef.current) return;

    const key = `${user?.role ?? "guest"}-sidebar-scroll`;
    const savedScroll = Number(sessionStorage.getItem(key) ?? 0);

    if (Number.isFinite(savedScroll)) {
      sidebarNavRef.current.scrollTop = savedScroll;
    }
  }, [user?.role]);

  useEffect(() => {
    const nav = sidebarNavRef.current;
    if (!nav) return;

    const handleScroll = () => {
      const key = `${user?.role ?? "guest"}-sidebar-scroll`;

      sessionStorage.setItem(key, String(nav.scrollTop));
    };

    nav.addEventListener("scroll", handleScroll);

    return () => {
      nav.removeEventListener("scroll", handleScroll);
    };
  }, [user?.role]);

  // Navigation items based on user role
  const getNavItems = () => {
    if (user?.role === "superadmin") {
      return [
        {
          to: "/admin/dashboard",
          icon: LayoutDashboard,
          label: "Dashboard",
        },
        {
          to: "/admin/users",
          icon: Users,
          label: "Team Members",
        },
        {
          to: "/admin/company",
          icon: Building2,
          label: "Company & Bank",
        },
        {
          to: "/admin/clients",
          icon: UserRoundCheck,
          label: "All Parties",
        },
        {
          to: "/admin/items",
          icon: Package,
          label: "Items & Inventory",
        },
        {
          to: "/admin/bills",
          icon: FileText,
          label: "All Bills",
        },
        {
          to: "/admin/proforma-invoice",
          icon: ScrollText,
          label: "Proforma Invoice",
        },
        {
          to: "/admin/clients-without-bills",
          icon: AlertTriangle,
          label: "Parties Without Bills",
        },
        {
          to: "/billing-renewal",
          icon: CloudSync,
          label: "Upcoming Renewal",
        },
        {
          to: "/lost-clients",
          icon: UserX,
          label: "Lost Party",
        },
      ];
    }

    if (user?.role === "sales") {
      return [
        {
          to: "/sales/clients",
          icon: Users,
          label: "Party",
        },
        {
          to: "/sales/items",
          icon: Package,
          label: "Items & Inventory",
        },
        {
          to: "/sales/billing",
          icon: FileText,
          label: "Billing",
        },
        {
          to: "/sales/billing-renewal",
          icon: CloudSync,
          label: "Upcoming Renewal",
        },
        {
          to: "/lost-clients",
          icon: UserX,
          label: "Lost Party",
        },
      ];
    }

    if (user?.role === "accountant") {
      return [
        {
          to: "/admin/clients",
          icon: UserRoundCheck,
          label: "All Party",
        },
        {
          to: "/admin/items",
          icon: Package,
          label: "Items & Inventory",
        },
        {
          to: "/accountant/billing",
          icon: FileText,
          label: "Billing",
        },
        {
          to: "/billing-renewal",
          icon: CloudSync,
          label: "Upcoming Renewal",
        },
        {
          to: "/lost-clients",
          icon: UserX,
          label: "Lost Party",
        },
      ];
    }

    return [];
  };

  const navItems = getNavItems();

  // Check nested active child
  const hasActiveChild = (item) => {
    if (!item?.children) return false;

    return item.children.some((child) => {
      if (child.to) {
        return location.pathname === child.to;
      }

      if (child.type === "nested" || child.type === "nested-nested") {
        return hasActiveChild(child);
      }

      return false;
    });
  };

  const handleNavigation = () => {
    saveSidebarScroll();
    onClose?.();
  };

  // Normal navigation item
  const renderNormalItem = (item, level = 0) => {
    const isActive = location.pathname === item.to;

    const sizeClass =
      level === 0
        ? "px-3 py-2 text-[13px]"
        : level === 1
          ? "px-3 py-1.5 text-[12.5px]"
          : "px-3 py-1.5 text-[12px]";

    return (
      <NavLink
        key={item.to}
        to={item.to}
        title={isCollapsed && level === 0 ? item.label : ""}
        onClick={handleNavigation}
        className={`
          group relative flex items-center
          ${isCollapsed && level === 0 ? "justify-center" : "gap-3"}
          ${sizeClass}
          rounded-lg
          font-medium
          transition-all duration-200
          ${
            isActive
              ? "bg-blue-50 text-blue-700 font-semibold shadow-sm ring-1 ring-blue-100"
              : "text-slate-600 hover:bg-white hover:text-blue-700 hover:shadow-sm"
          }
        `}
      >
        {isActive && !isCollapsed && level === 0 && (
          <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-emerald-500" />
        )}

        {item.icon && (
          <item.icon
            className={`
              shrink-0 transition-colors
              ${level === 0 ? "h-[19px] w-[19px]" : "h-4 w-4"}
              ${
                isActive
                  ? "text-blue-600"
                  : "text-slate-500 group-hover:text-blue-600"
              }
            `}
            strokeWidth={isActive ? 2.3 : 1.9}
          />
        )}

        {!isCollapsed && <span className="truncate">{item.label}</span>}
      </NavLink>
    );
  };

  // Nested navigation item
  const renderNestedItem = (item, level = 0) => {
    const isParentActive = hasActiveChild(item);
    const isOpenMenu = openMenus[item.key] ?? isParentActive;

    const sizeClass =
      level === 0 ? "px-3 py-2 text-[13px]" : "px-3 py-1.5 text-[12.5px]";

    return (
      <div key={item.key} className="w-full">
        <button
          type="button"
          title={isCollapsed && level === 0 ? item.label : ""}
          onClick={() =>
            setOpenMenus((prev) => ({
              ...prev,
              [item.key]: !isOpenMenu,
            }))
          }
          className={`
            w-full flex items-center
            ${isCollapsed && level === 0 ? "justify-center" : "justify-between"}
            ${sizeClass}
            rounded-lg
            font-medium
            transition-all duration-200
            ${
              isParentActive
                ? "bg-blue-50 text-blue-700"
                : "text-slate-600 hover:bg-white hover:text-blue-700"
            }
          `}
        >
          <div className="flex items-center gap-3 min-w-0">
            {item.icon && (
              <item.icon className="h-[19px] w-[19px] shrink-0 text-slate-500" />
            )}

            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </div>

          {!isCollapsed && (
            <ChevronDown
              className={`
                h-4 w-4 shrink-0 transition-transform duration-200
                ${isOpenMenu ? "rotate-180" : ""}
              `}
            />
          )}
        </button>

        {!isCollapsed && isOpenMenu && (
          <div className="ml-3 mt-1 space-y-1 border-l-2 border-slate-200 pl-2">
            {item.children?.map((child) => {
              if (child.type === "nested" || child.type === "nested-nested") {
                return renderNestedItem(child, level + 1);
              }

              return renderNormalItem(child, level + 1);
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/40 backdrop-blur-sm md:hidden"
          onClick={onClose}
        />
      )}

      {/* Main Sidebar */}
      <aside
        className={`
          fixed md:static
          top-0 left-0
          h-[100dvh]
          ${isCollapsed ? "w-20" : "w-60"}
          bg-[#F7F9FC]
          border-r border-slate-200
          flex flex-col
          z-40
          transform
          transition-all duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0
          shrink-0
        `}
      >
        {/* Header / Logo */}
        <div className="h-19 shrink-0 px-3 border-b border-slate-200 bg-white flex items-center justify-between overflow-hidden">
          <div className="flex items-center min-w-0">
            {isCollapsed ? (
              <img
                src="/ctrlbooks.png"
                alt="CtrlBooks"
                className="h-11 w-11 ml-1 shrink-0 object-contain"
              />
            ) : (
              <img
                src="/ctrlbooksLogo.png"
                alt="CtrlBooks"
                className="h-11 w-auto max-w-[155px] ml-5 object-contain"
              />
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="md:hidden cursor-pointer text-slate-500 hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav
          ref={sidebarNavRef}
          className={`
            flex-1 min-h-0
            ${isCollapsed ? "px-2" : "px-3"}
            py-3
            space-y-1
            overflow-y-auto
            scrollbar-thin
            scrollbar-thumb-slate-300
            scrollbar-track-transparent
          `}
        >
          {navItems.map((item) => {
            if (item.type !== "nested" && item.type !== "nested-nested") {
              return renderNormalItem(item, 0);
            }

            return renderNestedItem(item, 0);
          })}
        </nav>

        {/* Compact Bottom WhatsApp Support */}
        <div
          className={`
            shrink-0
            border-t border-slate-200
            ${isCollapsed ? "p-2" : "px-3 py-2"}
            bg-white
          `}
        >
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(SUPPORT_MESSAGE)}`}
            target="_blank"
            rel="noopener noreferrer"
            title={
              isCollapsed
                ? `Contact Support - ${SUPPORT_PHONE}`
                : "Contact CtrlBooks Support on WhatsApp"
            }
            className={`
              group flex items-center
              ${isCollapsed ? "justify-center p-2" : "gap-2 px-2 py-2"}
              rounded-lg
              transition-all duration-200
              hover:bg-emerald-50
            `}
          >
            {/* WhatsApp Icon */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-5 w-5 shrink-0 text-[#25D366]"
              aria-hidden="true"
            >
              <path d="M20.52 3.48A11.87 11.87 0 0 0 12.07 0C5.49 0 .13 5.35.13 11.93c0 2.1.55 4.15 1.6 5.96L0 24l6.27-1.64a11.92 11.92 0 0 0 5.8 1.48h.01c6.58 0 11.93-5.35 11.93-11.93 0-3.19-1.24-6.19-3.49-8.43ZM12.08 21.8h-.01a9.9 9.9 0 0 1-5.05-1.39l-.36-.21-3.72.98.99-3.63-.23-.37a9.86 9.86 0 0 1-1.52-5.25c0-5.45 4.44-9.89 9.9-9.89a9.82 9.82 0 0 1 7 2.9 9.83 9.83 0 0 1 2.9 7c0 5.46-4.44 9.9-9.9 9.9Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.18.2-.35.22-.65.07-.3-.15-1.26-.47-2.4-1.48-.89-.8-1.49-1.78-1.67-2.08-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.03-.53-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.47 1.07 2.89 1.22 3.09.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.35.2 1.86.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.18-1.42-.08-.13-.28-.2-.58-.35Z" />
            </svg>

            {!isCollapsed && (
              <div className="min-w-0 flex flex-1 items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-slate-700 group-hover:text-emerald-700 whitespace-nowrap">
                  Contact Support
                </span>

                <span className="text-[10px] font-medium text-slate-500 whitespace-nowrap">
                  {SUPPORT_PHONE}
                </span>
              </div>
            )}
          </a>
        </div>
      </aside>
    </>
  );
};
