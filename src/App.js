import GetMissions from './Components/GetMissions/GetMissions';
import GetTicket from './Components/GetTicket/GetTicket';
import { HashRouter as Router, Routes, Route } from "react-router-dom";
import GlobalLayout from './Components/Layout/GlobalLayout';


function App() {
  return (
    <Router>
      <GlobalLayout>
        <Routes>
          <Route path="/" element={<GetMissions />} />
          <Route path="/ticket" element={<GetTicket />} />
        </Routes>
      </GlobalLayout>
    </Router>
  );
}

export default App;
