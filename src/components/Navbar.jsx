import { Link } from "react-router-dom";

export default function Navbar() {
  return (
    <div style={{ padding: 10, background: "#222" }}>
      <Link to="/" style={{ color: "white", marginRight: 10 }}>
        Voter Control
      </Link>

      <Link to="/ballots" style={{ color: "white" }}>
        Ballots
      </Link>
    </div>
  );
}