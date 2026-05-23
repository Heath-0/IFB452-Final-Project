<<<<<<< HEAD
import VoterApp from "./votercontrol";

function App() {
  return <VoterApp />;
}

export default App;
=======
import { BrowserRouter, Routes, Route } from "react-router-dom";
import VoterControl from "./pages/VoterControl";
import BallotControl from "./pages/BallotControl";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<VoterControl />} />
        <Route path="/ballots" element={<BallotControl />} />
      </Routes>
    </BrowserRouter>
  );
}
>>>>>>> 1a69c5c (Update voting app)
