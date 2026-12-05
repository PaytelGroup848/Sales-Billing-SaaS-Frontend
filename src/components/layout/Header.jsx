import { useAuth } from "../../context/AuthContext.jsx";
import { Button } from "../ui/Button.jsx";
import { LogOut, Menu } from "lucide-react";


export const Header = (props) => {
  const pageTitle = props.pageTitle || "";
  const { user, logout } = useAuth();


  return (
    <header className="h-19 bg-white border-b border-gray-200 px-4 flex items-center justify-between gap-4 sticky top-0 z-20">
      <div className="flex items-center gap-4 min-w-0">
        <button
          onClick={props.onMenuClick}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-blue-600 shadow-sm transition hover:bg-gray-50 hover:shadow-md cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h2 className="text-lg font-semibold text-gray-800 truncate">
          {pageTitle}
        </h2>
      </div>


      <div className="flex items-center gap-3 shrink-0">
    

        <div className="hidden sm:flex flex-col items-end mr-2">
          <span className="text-xs font-semibold text-gray-900 truncate max-w-[120px]">
            {user.name}
          </span>
          <span className="text-[10px] text-gray-500 capitalize">
            {user.role?.replace("_", " ")}
          </span>
        </div>

        <Button
          className="text-red-500 hover:bg-red-50 border-red-100"
          variant="outline"
          size="sm"
          onClick={logout}
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline ml-2">Logout</span>
        </Button>
      </div>
    </header>
  );
};
