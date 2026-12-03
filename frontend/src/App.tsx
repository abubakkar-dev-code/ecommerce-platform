import AppRoutes from "./routes/AppRoutes";
import { Toaster } from "react-hot-toast";
import SessionBoundary from "./componenets/auth/SessionBoundary";

const App = () => {
  return (
    <div>
      <Toaster toastOptions={{ duration: 2600, style: {
        background: "var(--color-ink)", color: "white", borderRadius: "var(--radius-control)", fontSize: "0.875rem",
      } }} />
      <SessionBoundary><AppRoutes /></SessionBoundary>
    </div>
  );
};

export default App;
