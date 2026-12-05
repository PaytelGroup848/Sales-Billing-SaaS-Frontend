import { useState } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";

export const Layout = ({ pageTitle, children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar
        isOpen={sidebarOpen}
        isCollapsed={isCollapsed}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Header
          pageTitle={pageTitle}
          isCollapsed={isCollapsed}
          onMenuClick={() => {
            if (window.innerWidth < 768) {
              setSidebarOpen(true);
            } else {
              setIsCollapsed(!isCollapsed);
            }
          }}
        />
        <main className="flex-1 overflow-auto">
          <div className="p-4 sm:p-6  mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
};
