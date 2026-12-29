// Button para mag-sign out (ginagamit sa Settings page).
import { useNavigate } from "react-router-dom";
import { api } from "../../api/client.js";
import { useUser } from "../../context/UserContext.jsx";
import { Icon } from "../ui/Icon.jsx";

export function LogoutButton() {
  const navigate = useNavigate();
  const { setUser } = useUser();

  async function signOut() {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null);
    navigate("/login");
  }

  return (
    <button className="btn secondary" onClick={signOut}>
      <Icon name="logout" />
      Sign out
    </button>
  );
}
