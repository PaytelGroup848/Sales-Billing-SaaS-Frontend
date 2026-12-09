import { NavLink, useLocation } from "react-router-dom";
import { useEffect, useRef } from "react";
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
  PackageSearch,
  Package,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";

export const Sidebar = ({ isOpen, isCollapsed, onClose }) => {
  const { user } = useAuth();
  const location = useLocation();
  const sidebarNavRef = useRef(null);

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

    return () => nav.removeEventListener("scroll", handleScroll);
  }, [user?.role]);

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

  const hasActiveChild = (item) => {
    if (!item?.children) {
      return false;
    }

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

  // Render normal route
  const renderNormalItem = (item, level = 0) => {
    const isActive = location.pathname === item.to;

    const sizeClass =
      level === 0
        ? "px-3 py-3 text-sm"
        : level === 1
          ? "px-3 py-2 text-[13px]"
          : "px-3 py-2 text-[12.5px]";

    return (
      <NavLink
        key={item.to}
        to={item.to}
        title={isCollapsed && level === 0 ? item.label : ""}
        onClick={() => {
          saveSidebarScroll();
          onClose?.();
        }}
        className={`
          flex items-center ${isCollapsed && level === 0 ? "justify-center" : "gap-2.5"}
          rounded-lg
          ${!isCollapsed ? "border-l-2" : ""}
          ${sizeClass}
          font-medium
          transition-all duration-200
          ${
            isActive
              ? "bg-indigo-50 text-indigo-700 font-semibold border-indigo-600"
              : "text-gray-600 hover:bg-gray-100 border-transparent"
          }
        `}
      >
        {item.icon && (
          <item.icon
            className={`
              shrink-0
              ${level === 0 ? "w-5 h-5" : "w-4 h-4"}
           
            `}
          />
        )}

        {!isCollapsed && <span className="truncate">{item.label}</span>}
      </NavLink>
    );
  };

  // Render nested / nested-nested menu
  const renderNestedItem = (item, level = 0) => {
    const isParentActive = hasActiveChild(item);

    const sizeClass =
      level === 0
        ? "px-3 py-3 text-sm"
        : level === 1
          ? "px-3 py-2 text-[13px]"
          : "px-3 py-2 text-[12.5px]";

    return (
      <div key={item.key} className="w-full">
        <button
          type="button"
          title={isCollapsed && level === 0 ? item.label : ""}
          className={`
            w-full
            flex items-center ${isCollapsed && level === 0 ? "justify-center" : "justify-between"}
            ${sizeClass}
            rounded-lg
            font-medium
            transition-all duration-200
            ${
              isParentActive
                ? "bg-indigo-50 text-indigo-700"
                : "text-gray-600 hover:bg-gray-100"
            }
          `}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {item.icon && (
              <item.icon
                className={`
                  shrink-0
                  ${level === 0 ? "w-5 h-5" : "w-4 h-4"}
                
                `}
              />
            )}

            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </div>

          {!isCollapsed && (
            <ChevronDown
              className={`
                w-4 h-4 shrink-0
                transition-transform duration-200
                ${isOpenMenu ? "rotate-180" : ""}
              `}
            />
          )}
        </button>

        {!isCollapsed && isOpenMenu && (
          <div
            className={`
              block
              w-full
              mt-1
              space-y-1
              border-l
              border-gray-200
              ml-3
              pl-2
            `}
          >
            {item.children?.map((child) => {
              // Child is another nested menu
              if (child.type === "nested" || child.type === "nested-nested") {
                return renderNestedItem(child, level + 1);
              }

              // Child is a normal route
              return renderNormalItem(child, level + 1);
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden backdrop-blur-sm"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div
        className={`
          fixed md:static
          top-0 left-0
          h-full
          ${isCollapsed ? "w-20" : "w-60"}
          bg-white
          border-r border-gray-200
          flex flex-col
          z-40
          transform
          transition-all
          duration-300
          ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0
        `}
      >
        {/* Header / Logo */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between overflow-hidden">
          <div className="flex items-center">
            {isCollapsed ? (
              <img
                src="/Cloudedatalogo.svg"
                alt="Cloudedata"
                className="h-11 w-11 shrink-0 object-contain"
              />
            ) : (
              <img
                src="/Cloudedata.svg"
                alt="Cloudedata"
                className="h-11 w-auto max-w-[160px] object-contain"
              />
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="md:hidden cursor-pointer text-gray-500 hover:text-gray-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav
          ref={sidebarNavRef}
          className={`flex-1 ${isCollapsed ? "px-2" : "p-4"} space-y-2 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300`}
        >
          {navItems.map((item) => {
            // Normal menu
            if (item.type !== "nested" && item.type !== "nested-nested") {
              return renderNormalItem(item, 0);
            }

            // Nested or nested-nested menu
            return renderNestedItem(item, 0);
          })}
        </nav>
      </div>
    </>
  );
};
